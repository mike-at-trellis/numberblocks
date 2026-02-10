import Phaser from 'phaser';
import { EventBus } from '../EventBus';
import { SplitChooser } from './SplitChooser';

/**
 * Parallel overlay scene for HUD elements.
 * Displays current number, undo/reset/home buttons, and hosts the SplitChooser.
 * Launched alongside GameScene -- runs on top as a UI layer.
 */
export class HUDScene extends Phaser.Scene {
    private numberDisplay!: Phaser.GameObjects.Text;
    private undoButton!: Phaser.GameObjects.Image;
    private resetButton!: Phaser.GameObjects.Image;
    private homeButton!: Phaser.GameObjects.Image;
    private splitChooser!: SplitChooser;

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

        // Undo button -- 80px from right edge, 50px from bottom
        this.undoButton = this.add.image(screenW - 80, screenH - 50, 'icon-undo');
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

        // Reset button -- next to undo, 140px from right edge
        this.resetButton = this.add.image(screenW - 140, screenH - 50, 'icon-reset');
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

        // Home button -- next to reset, 200px from right edge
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
            this.scene.stop('HUDScene');
            this.scene.stop('GameScene');
            this.scene.start('StartScene');
        });

        // --- Split chooser ---
        this.splitChooser = new SplitChooser(this);

        // --- EventBus listeners ---
        this.onPlayerNumberChanged = (data: { number: number }) => {
            this.numberDisplay.setText(String(data.number));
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
                (pair: [number, number]) => {
                    EventBus.emit('split-chosen', { parts: pair });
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

        // --- Reset icon: two circular arrows ---
        if (!this.textures.exists('icon-reset')) {
            const gfx = this.add.graphics();

            // First arc (top-right)
            gfx.lineStyle(3, 0xffffff, 1);
            gfx.beginPath();
            gfx.arc(20, 20, 12, Phaser.Math.DegToRad(-90), Phaser.Math.DegToRad(90), false);
            gfx.strokePath();

            // First arrowhead
            gfx.fillStyle(0xffffff, 1);
            gfx.fillTriangle(14, 5, 22, 8, 18, 15);

            // Second arc (bottom-left)
            gfx.beginPath();
            gfx.arc(20, 20, 12, Phaser.Math.DegToRad(90), Phaser.Math.DegToRad(270), false);
            gfx.strokePath();

            // Second arrowhead
            gfx.fillTriangle(26, 35, 18, 32, 22, 25);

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
    }
}
