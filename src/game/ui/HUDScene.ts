import Phaser from 'phaser';
import { EventBus } from '../EventBus';
import { SplitChooser } from './SplitChooser';

/**
 * Parallel overlay scene for HUD elements.
 * Displays current number, undo/reset/home/split buttons, and hosts the SplitChooser.
 * Launched alongside GameScene -- runs on top as a UI layer.
 */
export class HUDScene extends Phaser.Scene {
    private numberDisplay!: Phaser.GameObjects.Text;
    private undoButton!: Phaser.GameObjects.Image;
    private resetButton!: Phaser.GameObjects.Image;
    private homeButton!: Phaser.GameObjects.Image;
    private splitButton!: Phaser.GameObjects.Image;
    private splitChooser!: SplitChooser;
    private currentPlayerNumber: number = 3;

    // Store bound listener references for cleanup
    private onPlayerNumberChanged!: (data: { number: number }) => void;
    private onUndoStateChanged!: (data: { canUndo: boolean }) => void;
    private onShowSplitChooser!: (data: {
        currentNumber: number;
        options: [number, number][];
    }) => void;

    constructor() {
        super({ key: 'HUDScene' });
    }

    create(): void {
        // --- Current number display (top-left, 20px from edges) ---
        this.numberDisplay = this.add.text(20, 20, '3', {
            fontSize: '48px',
            fontFamily: 'Arial Black',
            color: '#ffffff',
            stroke: '#333333',
            strokeThickness: 6,
        });

        // --- Generate icon textures procedurally ---
        this.generateIconTextures();

        // --- Buttons (bottom-right corner) ---
        const screenW = this.scale.width;
        const screenH = this.scale.height;

        // Button layout: split (leftmost), home, reset, undo (rightmost)
        // Positioned from right to left with 60px spacing between centers

        // Undo button -- 60px from right edge, 50px from bottom
        this.undoButton = this.add.image(screenW - 60, screenH - 50, 'icon-undo');
        this.undoButton.setDisplaySize(60, 60);
        this.undoButton.setInteractive({ useHandCursor: true });
        this.undoButton.setAlpha(0.5); // dimmed initially (no actions to undo)
        this.undoButton.on('pointerover', () => {
            this.undoButton.setScale(this.undoButton.scaleX * 1.1, this.undoButton.scaleY * 1.1);
        });
        this.undoButton.on('pointerout', () => {
            this.undoButton.setDisplaySize(60, 60);
        });
        this.undoButton.on('pointerdown', () => {
            EventBus.emit('undo-requested');
        });

        // Reset button -- next to undo
        this.resetButton = this.add.image(screenW - 130, screenH - 50, 'icon-reset');
        this.resetButton.setDisplaySize(60, 60);
        this.resetButton.setInteractive({ useHandCursor: true });
        this.resetButton.on('pointerover', () => {
            this.resetButton.setScale(this.resetButton.scaleX * 1.1, this.resetButton.scaleY * 1.1);
        });
        this.resetButton.on('pointerout', () => {
            this.resetButton.setDisplaySize(60, 60);
        });
        this.resetButton.on('pointerdown', () => {
            EventBus.emit('reset-requested');
        });

        // Home button -- next to reset
        this.homeButton = this.add.image(screenW - 200, screenH - 50, 'icon-home');
        this.homeButton.setDisplaySize(60, 60);
        this.homeButton.setInteractive({ useHandCursor: true });
        this.homeButton.on('pointerover', () => {
            this.homeButton.setScale(this.homeButton.scaleX * 1.1, this.homeButton.scaleY * 1.1);
        });
        this.homeButton.on('pointerout', () => {
            this.homeButton.setDisplaySize(60, 60);
        });
        this.homeButton.on('pointerdown', () => {
            // Use the global scene manager to avoid issues with stopping scenes mid-handler
            this.game.scene.stop('GameScene');
            this.game.scene.stop('HUDScene');
            this.game.scene.start('StartScene');
        });

        // Split button -- next to home (leftmost)
        this.splitButton = this.add.image(screenW - 270, screenH - 50, 'icon-split');
        this.splitButton.setDisplaySize(60, 60);
        this.splitButton.setInteractive({ useHandCursor: true });
        this.updateSplitButtonState();
        this.splitButton.on('pointerover', () => {
            this.splitButton.setScale(this.splitButton.scaleX * 1.1, this.splitButton.scaleY * 1.1);
        });
        this.splitButton.on('pointerout', () => {
            this.splitButton.setDisplaySize(60, 60);
        });
        this.splitButton.on('pointerdown', () => {
            if (this.currentPlayerNumber > 1) {
                EventBus.emit('split-requested');
            }
        });

        // --- Split chooser ---
        this.splitChooser = new SplitChooser(this);

        // --- EventBus listeners ---
        this.onPlayerNumberChanged = (data: { number: number }) => {
            this.currentPlayerNumber = data.number;
            this.numberDisplay.setText(String(data.number));
            this.updateSplitButtonState();
        };

        this.onUndoStateChanged = (data: { canUndo: boolean }) => {
            this.undoButton.setAlpha(data.canUndo ? 1 : 0.5);
        };

        this.onShowSplitChooser = (data: {
            currentNumber: number;
            options: [number, number][];
        }) => {
            this.splitChooser.show(
                data.currentNumber,
                data.options,
                (pair: [number, number], keepIndex: number) => {
                    // keepIndex: 0 means keep first, 1 means keep second
                    const keepNumber = pair[keepIndex];
                    const spawnNumber = pair[1 - keepIndex];
                    EventBus.emit('split-chosen', { parts: [keepNumber, spawnNumber] });
                }
            );
        };

        EventBus.on('player-number-changed', this.onPlayerNumberChanged);
        EventBus.on('undo-state-changed', this.onUndoStateChanged);
        EventBus.on('show-split-chooser', this.onShowSplitChooser);

        // --- Cleanup on shutdown ---
        this.events.on('shutdown', () => {
            EventBus.off('player-number-changed', this.onPlayerNumberChanged);
            EventBus.off('undo-state-changed', this.onUndoStateChanged);
            EventBus.off('show-split-chooser', this.onShowSplitChooser);
            this.splitChooser.hide();
        });
    }

    /**
     * Update split button appearance based on current player number.
     * Dimmed when player is 1 (can't split).
     */
    private updateSplitButtonState(): void {
        if (this.splitButton) {
            this.splitButton.setAlpha(this.currentPlayerNumber > 1 ? 1 : 0.35);
        }
    }

    /**
     * Generate procedural icon textures using Phaser graphics.
     * Each icon is 40x40 white on transparent.
     */
    private generateIconTextures(): void {
        // --- Undo icon: circular arrow ---
        if (!this.textures.exists('icon-undo')) {
            const gfx = this.add.graphics();

            // Arc (circular arrow body)
            gfx.lineStyle(3, 0xffffff, 1);
            gfx.beginPath();
            gfx.arc(20, 20, 12, Phaser.Math.DegToRad(-90), Phaser.Math.DegToRad(180), false);
            gfx.strokePath();

            // Arrowhead triangle at the end of the arc (top)
            gfx.fillStyle(0xffffff, 1);
            gfx.fillTriangle(14, 5, 22, 8, 18, 15);

            gfx.generateTexture('icon-undo', 40, 40);
            gfx.destroy();
        }

        // --- Reset icon: double arrow (rewind/replay style) ---
        if (!this.textures.exists('icon-reset')) {
            const gfx = this.add.graphics();

            // Two leftward-pointing triangles (like a rewind/reset symbol)
            gfx.fillStyle(0xffffff, 1);
            // First triangle (left)
            gfx.fillTriangle(4, 20, 18, 8, 18, 32);
            // Second triangle (right)
            gfx.fillTriangle(18, 20, 32, 8, 32, 32);
            // Small vertical bar at the far left
            gfx.fillRect(2, 10, 3, 20);

            gfx.generateTexture('icon-reset', 40, 40);
            gfx.destroy();
        }

        // --- Home icon: simple house ---
        if (!this.textures.exists('icon-home')) {
            const gfx = this.add.graphics();

            // Triangle roof
            gfx.fillStyle(0xffffff, 1);
            gfx.fillTriangle(20, 4, 4, 20, 36, 20);

            // Rectangle body
            gfx.fillRect(8, 20, 24, 16);

            // Dark door cutout
            gfx.fillStyle(0x333333, 1);
            gfx.fillRect(16, 24, 8, 12);

            gfx.generateTexture('icon-home', 40, 40);
            gfx.destroy();
        }

        // --- Split icon: scissors / split-apart ---
        if (!this.textures.exists('icon-split')) {
            const gfx = this.add.graphics();

            gfx.lineStyle(3, 0xffffff, 1);

            // Left block outline
            gfx.strokeRect(3, 8, 14, 24);
            // Right block outline
            gfx.strokeRect(23, 8, 14, 24);

            // Arrows pointing outward from center
            gfx.fillStyle(0xffffff, 1);
            // Left arrow (pointing left from center)
            gfx.fillTriangle(17, 20, 22, 15, 22, 25);
            // Right arrow (pointing right from center)
            gfx.fillTriangle(23, 20, 18, 15, 18, 25);

            gfx.generateTexture('icon-split', 40, 40);
            gfx.destroy();
        }
    }
}
