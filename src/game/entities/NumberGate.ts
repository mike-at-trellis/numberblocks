import Phaser from 'phaser';
import { GateDef } from '../data/levels';
import { EventBus } from '../EventBus';
import { PlayerBlock } from './PlayerBlock';
import { getColor } from '../data/numberblocks';

/** Check if a number is a perfect square (within 1-20 range) */
function isSquare(n: number): boolean {
    return [1, 4, 9, 16].includes(n);
}

/**
 * Doorway barrier entity that blocks the player when they are the wrong number.
 * For 'doorway' type: player must be exactly the required number.
 * For 'square' type: player must be any square number (1, 4, 9, 16).
 *
 * Gates are tall (500px) to prevent jumping over.
 * Visuals are colorful and child-friendly, using the Numberblock color palette.
 */
export class NumberGate extends Phaser.GameObjects.Container {
    private gateFrame: Phaser.GameObjects.Rectangle;
    private gateBody: Phaser.Physics.Arcade.StaticBody | null = null;
    private numberText: Phaser.GameObjects.Text;
    private gateType: 'doorway' | 'square';
    private requiredNumber: number;
    private gateIndex: number;
    public solved: boolean = false;
    private lastRejectTime: number = 0;
    private static readonly REJECT_COOLDOWN = 1000;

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
        const gateHeight = 500; // Tall enough to prevent jumping over

        // Use the Numberblock color for this number as the primary gate color
        const gateColor = getColor(this.requiredNumber);
        // Darker shade for the border
        const r = (gateColor >> 16) & 0xff;
        const g = (gateColor >> 8) & 0xff;
        const b = gateColor & 0xff;
        const darkColor = ((Math.floor(r * 0.5)) << 16) | ((Math.floor(g * 0.5)) << 8) | Math.floor(b * 0.5);

        // Gate frame -- colorful with the number's Numberblock color
        this.gateFrame = scene.add.rectangle(0, -gateHeight / 2, gateWidth, gateHeight, gateColor);
        this.gateFrame.setStrokeStyle(4, darkColor);
        this.add(this.gateFrame);

        // Decorative archway at the top of the visible portion
        const archY = -gateHeight + 450; // near player-visible height
        const archGfx = scene.add.graphics();

        if (this.gateType === 'doorway') {
            // Colorful archway shape -- rounded top with stripes
            archGfx.fillStyle(gateColor, 0.7);
            // Left column highlight
            archGfx.fillRoundedRect(-gateWidth / 2 - 8, archY - 20, 10, 140, 4);
            // Right column highlight
            archGfx.fillRoundedRect(gateWidth / 2 - 2, archY - 20, 10, 140, 4);
            // Arch top - semicircle
            archGfx.fillStyle(darkColor, 0.6);
            archGfx.beginPath();
            archGfx.arc(0, archY - 20, gateWidth / 2 + 8, Math.PI, 0, false);
            archGfx.fillPath();
            // Inner lighter arch
            archGfx.fillStyle(gateColor, 0.5);
            archGfx.beginPath();
            archGfx.arc(0, archY - 20, gateWidth / 2 - 2, Math.PI, 0, false);
            archGfx.fillPath();
        } else {
            // Square gate -- grid pattern motif
            const gridCellSize = 10;
            const gridRows = 3;
            const gridCols = 3;
            const gridW = gridCols * (gridCellSize + 2);
            const gridH = gridRows * (gridCellSize + 2);
            const gridStartX = -gridW / 2;
            const gridStartY = archY - gridH - 10;

            for (let row = 0; row < gridRows; row++) {
                for (let col = 0; col < gridCols; col++) {
                    const cx = gridStartX + col * (gridCellSize + 2);
                    const cy = gridStartY + row * (gridCellSize + 2);
                    archGfx.fillStyle(0xffffff, 0.4);
                    archGfx.fillRect(cx, cy, gridCellSize, gridCellSize);
                    archGfx.lineStyle(1, 0xffffff, 0.7);
                    archGfx.strokeRect(cx, cy, gridCellSize, gridCellSize);
                }
            }
        }
        this.add(archGfx);

        // Sparkle dots decorating the gate
        const sparkleGfx = scene.add.graphics();
        sparkleGfx.fillStyle(0xffffff, 0.6);
        const sparklePositions = [
            { x: -15, y: archY + 10 },
            { x: 15, y: archY + 30 },
            { x: -10, y: archY + 60 },
            { x: 12, y: archY + 80 },
            { x: -8, y: archY + 110 },
        ];
        for (const sp of sparklePositions) {
            sparkleGfx.fillCircle(sp.x, sp.y, 3);
        }
        this.add(sparkleGfx);

        // Number display on the gate -- large and prominent
        if (this.gateType === 'square') {
            // Show the "?" with a square shape border
            this.numberText = scene.add.text(0, archY + 50, '?', {
                fontFamily: 'Arial Black',
                fontSize: '52px',
                color: '#ffffff',
                stroke: '#333333',
                strokeThickness: 5,
            });
            this.numberText.setOrigin(0.5);
            this.add(this.numberText);

            // "Square" hint label
            const squareHint = scene.add.text(0, archY + 90, 'square!', {
                fontFamily: 'Arial',
                fontSize: '14px',
                color: '#ffffff',
                stroke: '#333333',
                strokeThickness: 2,
            });
            squareHint.setOrigin(0.5);
            this.add(squareHint);
        } else {
            // Standard doorway gate -- big colorful number
            this.numberText = scene.add.text(0, archY + 50, String(this.requiredNumber), {
                fontFamily: 'Arial Black',
                fontSize: '56px',
                color: '#ffffff',
                stroke: '#333333',
                strokeThickness: 5,
            });
            this.numberText.setOrigin(0.5);
            this.add(this.numberText);
        }

        scene.add.existing(this);
        this.setDepth(8);

        // Create a physics body for the gate frame
        // We create a separate invisible rectangle for physics since Container doesn't have physics
        // Use full gate height for physics to prevent jumping over
        const physRect = scene.add.rectangle(x, groundY - gateHeight / 2, gateWidth, gateHeight);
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

        // Gate slides up (open animation)
        this.scene.tweens.add({
            targets: this,
            y: this.y - 520,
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

        // Flash the number text -- ensure it ends at alpha = 1 (Issue 11)
        this.scene.tweens.killTweensOf(this.numberText);
        this.scene.tweens.add({
            targets: this.numberText,
            alpha: { from: 0.2, to: 1 },
            duration: 100,
            yoyo: true,
            repeat: 2,
            onComplete: () => {
                // Guarantee text is fully visible after flash
                this.numberText.setAlpha(1);
            },
        });

        // Flash gate frame red momentarily
        this.scene.tweens.add({
            targets: this.gateFrame,
            fillColor: { from: 0xcc4444, to: this.gateFrame.fillColor },
            duration: 300,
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
