import Phaser from 'phaser';
import { GateDef } from '../data/levels';
import { EventBus } from '../EventBus';
import { PlayerBlock } from './PlayerBlock';

/** Check if a number is a perfect square (within 1-20 range) */
function isSquare(n: number): boolean {
    return [1, 4, 9, 16].includes(n);
}

/**
 * Doorway barrier entity that blocks the player when they are the wrong number.
 * For 'doorway' type: player must be exactly the required number.
 * For 'square' type: player must be any square number (1, 4, 9, 16).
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

        // Gate frame -- wood-like appearance
        this.gateFrame = scene.add.rectangle(0, -gateHeight / 2, gateWidth, gateHeight, 0x886644);
        this.gateFrame.setStrokeStyle(3, 0x664422);
        this.add(this.gateFrame);

        // Number display on the gate
        if (this.gateType === 'square') {
            // For square gates, show a grid icon hint
            const gridSize = 12;
            const gridGap = 3;
            const gridOffsetX = -(gridSize + gridGap / 2);
            const gridOffsetY = -gateHeight / 2 - 10;

            for (let r = 0; r < 2; r++) {
                for (let c = 0; c < 2; c++) {
                    const cellX = gridOffsetX + c * (gridSize + gridGap);
                    const cellY = gridOffsetY + r * (gridSize + gridGap);
                    const cell = scene.add.rectangle(cellX, cellY, gridSize, gridSize);
                    cell.setStrokeStyle(2, 0xffffff);
                    cell.setFillStyle(0xffffff, 0.3);
                    this.add(cell);
                }
            }

            // Number text below the grid
            this.numberText = scene.add.text(0, -gateHeight / 2 + 25, '?', {
                fontFamily: 'Arial Black',
                fontSize: '36px',
                color: '#ffffff',
                stroke: '#333333',
                strokeThickness: 3,
            });
            this.numberText.setOrigin(0.5);
            this.add(this.numberText);
        } else {
            // Standard doorway gate -- large number
            this.numberText = scene.add.text(0, -gateHeight / 2, String(this.requiredNumber), {
                fontFamily: 'Arial Black',
                fontSize: '48px',
                color: '#ffffff',
                stroke: '#333333',
                strokeThickness: 4,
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

        // Flash the number text
        this.scene.tweens.add({
            targets: this.numberText,
            alpha: { from: 0, to: 1 },
            duration: 100,
            yoyo: true,
            repeat: 2,
        });

        // Flash gate frame red momentarily
        this.scene.tweens.add({
            targets: this.gateFrame,
            fillColor: { from: 0xcc4444, to: 0x886644 },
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
