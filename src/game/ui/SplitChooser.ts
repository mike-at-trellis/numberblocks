import Phaser from 'phaser';
import { EventBus } from '../EventBus';

/**
 * Visual decomposition picker overlay.
 * Shows 2-3 options as mini Numberblock sprite pairs for the player to choose from.
 * All click targets are 80px+ tall for preschooler usability (UI-05).
 */
export class SplitChooser {
    private scene: Phaser.Scene;
    private backdrop: Phaser.GameObjects.Rectangle | null = null;
    private container: Phaser.GameObjects.Container | null = null;

    constructor(scene: Phaser.Scene) {
        this.scene = scene;
    }

    /**
     * Show the split chooser overlay with decomposition options.
     * @param currentNumber The player's current number being split
     * @param options Array of [a, b] pairs representing possible splits
     * @param onChoose Callback when a pair is selected
     */
    show(
        _currentNumber: number,
        options: [number, number][],
        onChoose: (pair: [number, number]) => void
    ): void {
        // Clean up any previous display
        this.hide();

        const w = this.scene.scale.width;
        const h = this.scene.scale.height;

        // Semi-transparent backdrop covering entire screen, blocks clicks through
        this.backdrop = this.scene.add.rectangle(w / 2, h / 2, w, h, 0x000000, 0.6);
        this.backdrop.setDepth(200);
        this.backdrop.setInteractive(); // blocks clicks to game below
        this.backdrop.setScrollFactor(0); // fixed to camera

        // Container for all option rows + cancel button
        this.container = this.scene.add.container(0, 0);
        this.container.setDepth(201);
        this.container.setScrollFactor(0); // fixed to camera

        const optionHeight = 100;
        const spacing = 20;
        const totalHeight = options.length * optionHeight + (options.length - 1) * spacing;
        const startY = h / 2 - totalHeight / 2;

        for (let i = 0; i < options.length; i++) {
            const pair = options[i];
            const rowY = startY + i * (optionHeight + spacing);

            // Create a sub-container for each option row so we can scale it as a unit
            const rowContainer = this.scene.add.container(w / 2, rowY);

            // Rounded rectangle background as click target (minimum 200x90)
            const bg = this.scene.add.graphics();
            const bgW = 260;
            const bgH = 90;
            bg.fillStyle(0x4488cc, 0.8);
            bg.fillRoundedRect(-bgW / 2, -bgH / 2, bgW, bgH, 12);
            rowContainer.add(bg);

            // Invisible hit zone for interaction
            const hitZone = this.scene.add.rectangle(0, 0, bgW, bgH);
            hitZone.setInteractive({ useHandCursor: true });
            hitZone.setAlpha(0.001); // invisible but interactive
            rowContainer.add(hitZone);

            // Left mini Numberblock sprite
            const leftKey = 'numberblock-' + pair[0];
            const leftSprite = this.scene.add.image(-70, 0, leftKey);
            this.scaleToFit(leftSprite, 60, 60);
            rowContainer.add(leftSprite);

            // "+" text between
            const plusText = this.scene.add.text(0, 0, '+', {
                fontSize: '32px',
                fontFamily: 'Arial Black',
                color: '#ffffff',
                stroke: '#333333',
                strokeThickness: 4,
            }).setOrigin(0.5);
            rowContainer.add(plusText);

            // Right mini Numberblock sprite
            const rightKey = 'numberblock-' + pair[1];
            const rightSprite = this.scene.add.image(70, 0, rightKey);
            this.scaleToFit(rightSprite, 60, 60);
            rowContainer.add(rightSprite);

            this.container.add(rowContainer);

            // Hover: scale the whole row container
            hitZone.on('pointerover', () => {
                rowContainer.setScale(1.05);
            });

            hitZone.on('pointerout', () => {
                rowContainer.setScale(1.0);
            });

            // Click: choose this pair
            hitZone.on('pointerdown', () => {
                onChoose(pair);
                this.hide();
            });
        }

        // Cancel "X" button -- top-right of the panel area
        const cancelBg = this.scene.add.circle(w / 2 + 150, startY - 50, 25, 0xcc4444, 0.9);
        cancelBg.setInteractive({ useHandCursor: true });
        cancelBg.setScrollFactor(0);
        const cancelText = this.scene.add.text(w / 2 + 150, startY - 50, 'X', {
            fontSize: '28px',
            fontFamily: 'Arial Black',
            color: '#ffffff',
        }).setOrigin(0.5);
        cancelText.setScrollFactor(0);

        this.container.add([cancelBg, cancelText]);

        cancelBg.on('pointerdown', () => {
            EventBus.emit('split-cancelled');
            this.hide();
        });
    }

    /**
     * Destroy all split chooser game objects.
     */
    hide(): void {
        if (this.backdrop) {
            this.backdrop.destroy();
            this.backdrop = null;
        }
        if (this.container) {
            this.container.destroy(true);
            this.container = null;
        }
    }

    /**
     * Scale a sprite to fit within a max width and height, maintaining aspect ratio.
     */
    private scaleToFit(sprite: Phaser.GameObjects.Image, maxW: number, maxH: number): void {
        const scaleX = maxW / sprite.width;
        const scaleY = maxH / sprite.height;
        const scale = Math.min(scaleX, scaleY);
        sprite.setScale(scale);
    }
}
