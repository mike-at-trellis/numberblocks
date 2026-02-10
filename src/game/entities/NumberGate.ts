import Phaser from 'phaser';
import { GateDef } from '../data/levels';
import { EventBus } from '../EventBus';
import { PlayerBlock } from './PlayerBlock';
import { getColor } from '../data/numberblocks';

/** Check if a number is a perfect square (within 1-20 range) */
function isSquare(n: number): boolean {
    return [1, 4, 9, 16].includes(n);
}

/** Lighten a hex color by mixing with white */
function lightenColor(color: number, amount: number): number {
    const r = (color >> 16) & 0xff;
    const g = (color >> 8) & 0xff;
    const b = color & 0xff;
    const lr = Math.min(255, Math.floor(r + (255 - r) * amount));
    const lg = Math.min(255, Math.floor(g + (255 - g) * amount));
    const lb = Math.min(255, Math.floor(b + (255 - b) * amount));
    return (lr << 16) | (lg << 8) | lb;
}

/** Darken a hex color */
function darkenColor(color: number, amount: number): number {
    const r = (color >> 16) & 0xff;
    const g = (color >> 8) & 0xff;
    const b = color & 0xff;
    return (Math.floor(r * (1 - amount)) << 16) |
           (Math.floor(g * (1 - amount)) << 8) |
           Math.floor(b * (1 - amount));
}

/**
 * Doorway barrier entity that blocks the player when they are the wrong number.
 * For 'doorway' type: player must be exactly the required number.
 * For 'square' type: player must be any square number (1, 4, 9, 16).
 *
 * Visual design: colorful candy-stripe barrier with a big number badge.
 * Visible portion is ~150px tall near ground level.
 * Invisible physics body extends 500px total to prevent jumping over.
 */
export class NumberGate extends Phaser.GameObjects.Container {
    private badgeGfx: Phaser.GameObjects.Graphics;
    private numberText: Phaser.GameObjects.Text;
    private gateBody: Phaser.Physics.Arcade.StaticBody | null = null;
    private gateType: 'doorway' | 'square';
    private requiredNumber: number;
    private gateIndex: number;
    public solved: boolean = false;
    private lastRejectTime: number = 0;
    private static readonly REJECT_COOLDOWN = 1000;
    private baseColor: number;

    constructor(
        scene: Phaser.Scene,
        x: number,
        groundY: number,
        config: GateDef,
        gateIndex: number
    ) {
        super(scene, x, groundY);

        this.gateType = config.type as 'doorway' | 'square';
        this.requiredNumber = config.requiredNumber;
        this.gateIndex = gateIndex;

        const gateWidth = config.width ?? 60;
        const visibleHeight = 150;

        // Use the Numberblock color for this number as the primary gate color
        this.baseColor = getColor(this.requiredNumber);
        const lightColor = lightenColor(this.baseColor, 0.5);
        const darkBorder = darkenColor(this.baseColor, 0.5);

        // --- Candy-stripe barrier (y=0 is ground, negative y goes up) ---
        const stripeGfx = scene.add.graphics();

        // Dark border around the barrier
        stripeGfx.lineStyle(2, darkBorder, 1);
        stripeGfx.strokeRect(-gateWidth / 2, -visibleHeight, gateWidth, visibleHeight);

        // Alternating candy stripes
        const stripeCount = 4;
        const stripeH = visibleHeight / stripeCount;
        for (let i = 0; i < stripeCount; i++) {
            const sy = -visibleHeight + i * stripeH;
            const color = i % 2 === 0 ? this.baseColor : lightColor;
            stripeGfx.fillStyle(color, 1);
            stripeGfx.fillRect(-gateWidth / 2, sy, gateWidth, stripeH);
        }

        // Re-draw border on top of stripes
        stripeGfx.lineStyle(2, darkBorder, 1);
        stripeGfx.strokeRect(-gateWidth / 2, -visibleHeight, gateWidth, visibleHeight);

        // Decorative dots at the four corners of the barrier
        stripeGfx.fillStyle(0xffffff, 0.7);
        stripeGfx.fillCircle(-gateWidth / 2 + 6, -visibleHeight + 6, 3);
        stripeGfx.fillCircle(gateWidth / 2 - 6, -visibleHeight + 6, 3);
        stripeGfx.fillCircle(-gateWidth / 2 + 6, -6, 3);
        stripeGfx.fillCircle(gateWidth / 2 - 6, -6, 3);

        this.add(stripeGfx);

        // --- Central badge ---
        const badgeCenterY = -visibleHeight / 2; // middle of visible barrier (~-75)

        this.badgeGfx = scene.add.graphics();

        if (this.gateType === 'square') {
            // Rounded square badge for square gates
            this.badgeGfx.fillStyle(0xffffff, 1);
            this.badgeGfx.fillRoundedRect(-22, badgeCenterY - 22, 44, 44, 8);
            this.badgeGfx.lineStyle(4, this.baseColor, 1);
            this.badgeGfx.strokeRoundedRect(-22, badgeCenterY - 22, 44, 44, 8);
        } else {
            // Circle badge for doorway gates
            this.badgeGfx.fillStyle(0xffffff, 1);
            this.badgeGfx.fillCircle(0, badgeCenterY, 35);
            this.badgeGfx.lineStyle(4, this.baseColor, 1);
            this.badgeGfx.strokeCircle(0, badgeCenterY, 35);
        }

        this.add(this.badgeGfx);

        // --- Number text on badge ---
        if (this.gateType === 'square') {
            // Small square icon above the number
            const squareIcon = scene.add.text(0, badgeCenterY - 14, '\u25a1', {
                fontFamily: 'Arial',
                fontSize: '16px',
                color: '#333333',
            });
            squareIcon.setOrigin(0.5);
            this.add(squareIcon);

            this.numberText = scene.add.text(0, badgeCenterY + 6, '?', {
                fontFamily: 'Arial Black',
                fontSize: '32px',
                color: '#000000',
            });
            this.numberText.setOrigin(0.5);
            this.add(this.numberText);
        } else {
            this.numberText = scene.add.text(0, badgeCenterY, String(this.requiredNumber), {
                fontFamily: 'Arial Black',
                fontSize: '40px',
                color: '#000000',
            });
            this.numberText.setOrigin(0.5);
            this.add(this.numberText);
        }

        scene.add.existing(this);
        this.setDepth(8);

        // --- Physics body: separate invisible rectangle ---
        // Full 500px height centered vertically so it blocks jumping over
        const physRect = scene.add.rectangle(x, groundY - 250, gateWidth, 500);
        physRect.setVisible(false);
        scene.physics.add.existing(physRect, true);
        this.gateBody = physRect.body as Phaser.Physics.Arcade.StaticBody;

        // Store physRect reference for cleanup
        (this as any)._physRect = physRect;
    }

    /** Get the physics body rectangle for collider setup */
    getPhysRect(): Phaser.GameObjects.Rectangle {
        return (this as any)._physRect;
    }

    /** Check if a player number meets the gate requirement */
    check(playerNumber: number): boolean {
        if (this.gateType === 'square') {
            return isSquare(playerNumber);
        }
        return playerNumber === this.requiredNumber;
    }

    /**
     * Called when the player collides with this gate.
     * Handles pass/reject logic internally.
     */
    onPlayerCollide(player: PlayerBlock): void {
        if (this.solved) return;

        const playerNumber = player.getNumber();

        if (this.check(playerNumber)) {
            // Pass -- open the gate
            this.solve();
        } else {
            // Reject -- bounce back with cooldown
            const now = this.scene.time.now;
            if (now - this.lastRejectTime < NumberGate.REJECT_COOLDOWN) return;
            this.lastRejectTime = now;

            this.reject(player);
        }
    }

    private solve(): void {
        this.solved = true;

        // Gate slides up by 200px (barrier moves out of view)
        this.scene.tweens.add({
            targets: this,
            y: this.y - 200,
            duration: 400,
            ease: 'Back.easeIn',
        });

        // Disable physics body
        if (this.gateBody) {
            this.gateBody.enable = false;
        }

        EventBus.emit('gate-solved', { gateIndex: this.gateIndex });
    }

    private reject(player: PlayerBlock): void {
        const body = player.body as Phaser.Physics.Arcade.Body;
        // Bounce player away from gate
        const dir = player.x < this.x ? -1 : 1;
        body.setVelocityX(dir * 150);

        // Flash the badge circle red briefly, then back to white
        // Ensure number text ALWAYS returns to alpha=1
        this.scene.tweens.killTweensOf(this.numberText);
        this.numberText.setAlpha(1);

        const visibleHeight = 150;
        const badgeCenterY = -visibleHeight / 2;

        // Redraw badge with red fill
        this.badgeGfx.clear();
        if (this.gateType === 'square') {
            this.badgeGfx.fillStyle(0xff4444, 1);
            this.badgeGfx.fillRoundedRect(-22, badgeCenterY - 22, 44, 44, 8);
            this.badgeGfx.lineStyle(4, this.baseColor, 1);
            this.badgeGfx.strokeRoundedRect(-22, badgeCenterY - 22, 44, 44, 8);
        } else {
            this.badgeGfx.fillStyle(0xff4444, 1);
            this.badgeGfx.fillCircle(0, badgeCenterY, 35);
            this.badgeGfx.lineStyle(4, this.baseColor, 1);
            this.badgeGfx.strokeCircle(0, badgeCenterY, 35);
        }

        // After 200ms, restore badge to white
        this.scene.time.delayedCall(200, () => {
            if (!this.scene) return;
            this.badgeGfx.clear();
            if (this.gateType === 'square') {
                this.badgeGfx.fillStyle(0xffffff, 1);
                this.badgeGfx.fillRoundedRect(-22, badgeCenterY - 22, 44, 44, 8);
                this.badgeGfx.lineStyle(4, this.baseColor, 1);
                this.badgeGfx.strokeRoundedRect(-22, badgeCenterY - 22, 44, 44, 8);
            } else {
                this.badgeGfx.fillStyle(0xffffff, 1);
                this.badgeGfx.fillCircle(0, badgeCenterY, 35);
                this.badgeGfx.lineStyle(4, this.baseColor, 1);
                this.badgeGfx.strokeCircle(0, badgeCenterY, 35);
            }
            // Guarantee text is fully visible
            this.numberText.setAlpha(1);
        });

        EventBus.emit('gate-rejected', { gate: this, requiredNumber: this.requiredNumber });
    }

    destroy(fromScene?: boolean): void {
        const physRect = (this as any)._physRect;
        if (physRect) {
            physRect.destroy();
        }
        super.destroy(fromScene);
    }
}
