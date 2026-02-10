import Phaser from 'phaser';
import { EventBus } from '../EventBus';

/**
 * Platform that appears/disappears based on the player's current number.
 * When the player matches the required number, the platform fades in and becomes solid.
 * Once "solved" (player steps on it while active), it stays visible permanently.
 */
export class ConditionalPlatform extends Phaser.GameObjects.Rectangle {
    private requiredNumber: number;
    private gateIndex: number;
    public solved: boolean = false;
    private platformBody: Phaser.Physics.Arcade.StaticBody;
    private label: Phaser.GameObjects.Text;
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
        super(scene, x, y, width, 20, 0x44aaff);

        this.requiredNumber = requiredNumber;
        this.gateIndex = gateIndex;

        scene.add.existing(this);
        scene.physics.add.existing(this, true);

        this.platformBody = this.body as Phaser.Physics.Arcade.StaticBody;

        // One-way platform: only collide from top
        this.platformBody.checkCollision.down = false;
        this.platformBody.checkCollision.left = false;
        this.platformBody.checkCollision.right = false;

        // Start hidden
        this.setAlpha(0);
        this.platformBody.enable = false;

        this.setDepth(3);

        // Number label on the platform
        this.label = scene.add.text(x, y, String(requiredNumber), {
            fontFamily: 'Arial Black',
            fontSize: '14px',
            color: '#ffffff',
            stroke: '#2266aa',
            strokeThickness: 2,
        });
        this.label.setOrigin(0.5);
        this.label.setAlpha(0);
        this.label.setDepth(4);

        // Listen for player number changes
        this.onNumberChanged = (data: { number: number }) => {
            if (this.solved) return;

            if (data.number === this.requiredNumber) {
                this.fadeIn();
            } else {
                this.fadeOut();
            }
        };

        EventBus.on('player-number-changed', this.onNumberChanged);
    }

    private fadeIn(): void {
        if (!this.scene) return;

        this.scene.tweens.add({
            targets: [this, this.label],
            alpha: 1,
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

    private fadeOut(): void {
        if (!this.scene) return;

        // Cancel grace timer if still pending
        if (this.graceTimer) {
            this.graceTimer.destroy();
            this.graceTimer = null;
        }

        this.scene.tweens.add({
            targets: [this, this.label],
            alpha: 0,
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

        // Ensure fully visible
        this.setAlpha(1);
        this.label.setAlpha(1);
        this.platformBody.enable = true;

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
        super.destroy(fromScene);
    }
}
