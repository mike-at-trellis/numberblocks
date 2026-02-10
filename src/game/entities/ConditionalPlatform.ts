import Phaser from 'phaser';
import { EventBus } from '../EventBus';
import { getColor } from '../data/numberblocks';

/**
 * Platform that changes state based on the player's current number.
 * ALWAYS visible:
 *   - Wrong number: semi-transparent (alpha 0.35) with number displayed as hint
 *   - Correct number: fully opaque (alpha 1.0) with physics enabled
 * Once "solved" (player steps on it while active), it stays solid permanently.
 */
export class ConditionalPlatform extends Phaser.GameObjects.Rectangle {
    private requiredNumber: number;
    private gateIndex: number;
    public solved: boolean = false;
    private platformBody: Phaser.Physics.Arcade.StaticBody;
    private label: Phaser.GameObjects.Text;
    private hintText: Phaser.GameObjects.Text;
    private onNumberChanged: (data: { number: number }) => void;
    private graceTimer: Phaser.Time.TimerEvent | null = null;

    constructor(
        scene: Phaser.Scene,
        x: number,
        y: number,
        width: number,
        requiredNumber: number,
        gateIndex: number
    ) {
        // Use the Numberblock color for this required number
        const platColor = getColor(requiredNumber);
        super(scene, x, y, width, 20, platColor);

        this.requiredNumber = requiredNumber;
        this.gateIndex = gateIndex;

        scene.add.existing(this);
        scene.physics.add.existing(this, true);

        this.platformBody = this.body as Phaser.Physics.Arcade.StaticBody;

        // One-way platform: only collide from top
        this.platformBody.checkCollision.down = false;
        this.platformBody.checkCollision.left = false;
        this.platformBody.checkCollision.right = false;

        // Start visible but ghostly (semi-transparent) with physics disabled
        this.setAlpha(0.35);
        this.platformBody.enable = false;


        this.setDepth(3);

        // Number label on the platform -- always visible as a hint
        this.label = scene.add.text(x, y, String(requiredNumber), {
            fontFamily: 'Arial Black',
            fontSize: '22px',
            color: '#ffffff',
            stroke: '#333333',
            strokeThickness: 4,
        });
        this.label.setOrigin(0.5);
        this.label.setAlpha(0.6);
        this.label.setDepth(4);

        // Floating "Be a N!" hint above the platform
        this.hintText = scene.add.text(x, y - 60, `Be a ${requiredNumber}!`, {
            fontFamily: 'Arial Black',
            fontSize: '20px',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4,
            backgroundColor: '#00000066',
            padding: { x: 8, y: 4 },
        });
        this.hintText.setOrigin(0.5);
        this.hintText.setAlpha(0.8);
        this.hintText.setDepth(4);

        // Gentle pulse on the hint
        scene.tweens.add({
            targets: this.hintText,
            scaleX: 1.08,
            scaleY: 1.08,
            duration: 900,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut',
        });

        // Listen for player number changes
        this.onNumberChanged = (data: { number: number }) => {
            if (this.solved) return;

            if (data.number === this.requiredNumber) {
                this.solidify();
            } else {
                this.ghostify();
            }
        };

        EventBus.on('player-number-changed', this.onNumberChanged);
    }

    /** Make the platform solid and walkable */
    private solidify(): void {
        if (!this.scene) return;

        this.scene.tweens.add({
            targets: this,
            alpha: 1,
            duration: 200,
            ease: 'Quad.easeOut',
        });
        this.scene.tweens.add({
            targets: this.label,
            alpha: 1,
            duration: 200,
            ease: 'Quad.easeOut',
        });
        // Hide hint when platform is active
        this.scene.tweens.add({
            targets: this.hintText,
            alpha: 0,
            duration: 200,
            ease: 'Quad.easeOut',
        });

        // Grace period: enable physics 200ms after appearing (research pitfall 5)
        this.graceTimer = this.scene.time.delayedCall(200, () => {
            if (this.platformBody) {
                this.platformBody.enable = true;
            }
            this.graceTimer = null;
        });
    }

    /** Make the platform ghostly -- visible but not walkable */
    private ghostify(): void {
        if (!this.scene) return;

        // Cancel grace timer if still pending
        if (this.graceTimer) {
            this.graceTimer.destroy();
            this.graceTimer = null;
        }

        this.scene.tweens.add({
            targets: this,
            alpha: 0.35,
            duration: 200,
            ease: 'Quad.easeIn',
        });
        this.scene.tweens.add({
            targets: this.label,
            alpha: 0.6,
            duration: 200,
            ease: 'Quad.easeIn',
        });
        // Show hint when platform is ghostly
        this.scene.tweens.add({
            targets: this.hintText,
            alpha: 0.8,
            duration: 200,
            ease: 'Quad.easeIn',
        });

        this.platformBody.enable = false;
    }

    /**
     * Called from PuzzleManager when player is standing on this platform.
     * Marks it as solved -- stays visible permanently.
     */
    markSolved(): void {
        if (this.solved) return;
        this.solved = true;

        // Stop listening to number changes
        EventBus.off('player-number-changed', this.onNumberChanged);

        // Ensure fully visible and active
        this.setAlpha(1);
        this.label.setAlpha(1);
        this.platformBody.enable = true;

        // Hide hint permanently
        if (this.hintText) {
            this.scene.tweens.killTweensOf(this.hintText);
            this.hintText.setAlpha(0);
        }

        EventBus.emit('gate-solved', { gateIndex: this.gateIndex });
    }

    destroy(fromScene?: boolean): void {
        EventBus.off('player-number-changed', this.onNumberChanged);
        if (this.graceTimer) {
            this.graceTimer.destroy();
            this.graceTimer = null;
        }
        if (this.label) {
            this.label.destroy();
        }
        if (this.hintText) {
            this.scene?.tweens.killTweensOf(this.hintText);
            this.hintText.destroy();
        }
        super.destroy(fromScene);
    }
}
