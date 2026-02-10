import Phaser from 'phaser';
import { EventBus } from '../EventBus';

/**
 * Two-step visual decomposition picker overlay.
 *
 * Step 1: Show decomposition options as visual block pairs (e.g., [1]+[3], [2]+[2]).
 *         The child picks HOW to split.
 *
 * Step 2: After picking the decomposition, show the two resulting numbers as large
 *         separate blocks. The child taps which one they want to KEEP/BECOME.
 *         The other becomes the NPC.
 *
 * All click targets are 80x80px+ for preschooler usability (UI-05).
 */
export class SplitChooser {
    private scene: Phaser.Scene;
    private backdrop: Phaser.GameObjects.Rectangle | null = null;
    private container: Phaser.GameObjects.Container | null = null;

    constructor(scene: Phaser.Scene) {
        this.scene = scene;
    }

    /**
     * Show the two-step split chooser overlay.
     * @param currentNumber The player's current number being split
     * @param options Array of [a, b] pairs representing possible splits
     * @param onChoose Callback when a pair AND keep-choice are selected.
     *                 Receives the pair and the index of the number to keep (0 or 1).
     */
    show(
        currentNumber: number,
        options: [number, number][],
        onChoose: (pair: [number, number], keepIndex: number) => void
    ): void {
        // Clean up any previous display
        this.hide();

        const w = this.scene.scale.width;
        const h = this.scene.scale.height;

        // Semi-transparent backdrop covering entire screen, blocks clicks through
        this.backdrop = this.scene.add.rectangle(w / 2, h / 2, w, h, 0x000000, 0.6);
        this.backdrop.setDepth(200);
        this.backdrop.setInteractive(); // blocks clicks to game below
        this.backdrop.setScrollFactor(0);

        // Container for all UI elements
        this.container = this.scene.add.container(0, 0);
        this.container.setDepth(201);
        this.container.setScrollFactor(0);

        // Show Step 1: decomposition options
        this.showStep1(currentNumber, options, onChoose, w, h);
    }

    /**
     * Step 1: Show decomposition options as visual block pairs.
     * "How do you want to split?"
     */
    private showStep1(
        _currentNumber: number,
        options: [number, number][],
        onChoose: (pair: [number, number], keepIndex: number) => void,
        w: number,
        h: number
    ): void {
        // Clear container contents (keep backdrop)
        if (this.container) {
            this.container.removeAll(true);
        }

        // Title text
        const title = this.scene.add.text(w / 2, h * 0.15, 'Split into...', {
            fontSize: '36px',
            fontFamily: 'Arial Black',
            color: '#ffffff',
            stroke: '#333333',
            strokeThickness: 5,
        }).setOrigin(0.5);
        title.setScrollFactor(0);
        this.container!.add(title);

        // Grid layout: 2 columns when 5+ options, 1 column otherwise
        const cols = options.length >= 5 ? 2 : 1;
        const rows = Math.ceil(options.length / cols);
        const cellW = 260;
        const cellH = 80;
        const gapX = 20;
        const gapY = 14;
        const gridW = cols * cellW + (cols - 1) * gapX;
        const gridH = rows * cellH + (rows - 1) * gapY;
        const gridStartX = w / 2 - gridW / 2 + cellW / 2;
        const gridStartY = h / 2 - gridH / 2 + cellH / 2 + 10;

        for (let i = 0; i < options.length; i++) {
            const pair = options[i];
            const col = i % cols;
            const row = Math.floor(i / cols);
            const cellX = gridStartX + col * (cellW + gapX);
            const cellY = gridStartY + row * (cellH + gapY);

            const cellContainer = this.scene.add.container(cellX, cellY);

            // Rounded rectangle background
            const bg = this.scene.add.graphics();
            bg.fillStyle(0x4488cc, 0.85);
            bg.fillRoundedRect(-cellW / 2, -cellH / 2, cellW, cellH, 12);
            cellContainer.add(bg);

            // Hit zone
            const hitZone = this.scene.add.rectangle(0, 0, cellW, cellH);
            hitZone.setInteractive({ useHandCursor: true });
            hitZone.setAlpha(0.001);
            cellContainer.add(hitZone);

            // Left mini Numberblock
            const leftSprite = this.scene.add.image(-70, 0, 'numberblock-' + pair[0]);
            this.scaleToFit(leftSprite, 55, 55);
            cellContainer.add(leftSprite);

            // "+" text
            const plusText = this.scene.add.text(0, 0, '+', {
                fontSize: '28px',
                fontFamily: 'Arial Black',
                color: '#ffffff',
                stroke: '#333333',
                strokeThickness: 3,
            }).setOrigin(0.5);
            cellContainer.add(plusText);

            // Right mini Numberblock
            const rightSprite = this.scene.add.image(70, 0, 'numberblock-' + pair[1]);
            this.scaleToFit(rightSprite, 55, 55);
            cellContainer.add(rightSprite);

            this.container!.add(cellContainer);

            hitZone.on('pointerover', () => { cellContainer.setScale(1.06); });
            hitZone.on('pointerout', () => { cellContainer.setScale(1.0); });

            hitZone.on('pointerdown', () => {
                if (pair[0] === pair[1]) {
                    onChoose(pair, 0);
                    this.hide();
                } else {
                    this.showStep2(pair, onChoose, w, h);
                }
            });
        }

        // Cancel "X" button
        this.addCancelButton(w / 2 + gridW / 2 + 30, gridStartY - cellH / 2 - 50);
    }

    /**
     * Step 2: Show the two resulting numbers as large separate blocks.
     * "Which one do you want to be?"
     */
    private showStep2(
        pair: [number, number],
        onChoose: (pair: [number, number], keepIndex: number) => void,
        w: number,
        h: number
    ): void {
        // Clear container contents (keep backdrop)
        if (this.container) {
            this.container.removeAll(true);
        }

        // Title text
        const title = this.scene.add.text(w / 2, h * 0.15, 'Which one are you?', {
            fontSize: '36px',
            fontFamily: 'Arial Black',
            color: '#ffffff',
            stroke: '#333333',
            strokeThickness: 5,
        }).setOrigin(0.5);
        title.setScrollFactor(0);
        this.container!.add(title);

        // Two large block options side by side
        const centerY = h / 2;
        const blockSize = 120; // Large blocks for easy tapping
        const gap = 60; // Gap between the two blocks

        for (let idx = 0; idx < 2; idx++) {
            const blockX = w / 2 + (idx === 0 ? -(blockSize / 2 + gap / 2) : (blockSize / 2 + gap / 2));
            const blockY = centerY;

            // Create a sub-container for each block choice
            const blockContainer = this.scene.add.container(blockX, blockY);

            // Rounded rectangle background
            const bg = this.scene.add.graphics();
            const bgW = blockSize + 40;
            const bgH = blockSize + 40;
            bg.fillStyle(0x44aa66, 0.85);
            bg.fillRoundedRect(-bgW / 2, -bgH / 2, bgW, bgH, 16);
            blockContainer.add(bg);

            // Invisible hit zone for interaction
            const hitZone = this.scene.add.rectangle(0, 0, bgW, bgH);
            hitZone.setInteractive({ useHandCursor: true });
            hitZone.setAlpha(0.001);
            blockContainer.add(hitZone);

            // Large Numberblock sprite
            const key = 'numberblock-' + pair[idx];
            const sprite = this.scene.add.image(0, 0, key);
            this.scaleToFit(sprite, blockSize, blockSize);
            blockContainer.add(sprite);

            this.container!.add(blockContainer);

            // Hover: scale up
            hitZone.on('pointerover', () => {
                blockContainer.setScale(1.1);
            });
            hitZone.on('pointerout', () => {
                blockContainer.setScale(1.0);
            });

            // Click: choose this number to keep
            const keepIdx = idx;
            hitZone.on('pointerdown', () => {
                onChoose(pair, keepIdx);
                this.hide();
            });
        }

        // "Back" button to return to Step 1
        const backBg = this.scene.add.graphics();
        const backW = 100;
        const backH = 44;
        const backX = w / 2;
        const backY = centerY + blockSize / 2 + 80;
        backBg.fillStyle(0x666688, 0.8);
        backBg.fillRoundedRect(backX - backW / 2, backY - backH / 2, backW, backH, 10);
        backBg.setScrollFactor(0);
        this.container!.add(backBg);

        const backHitZone = this.scene.add.rectangle(backX, backY, backW, backH);
        backHitZone.setInteractive({ useHandCursor: true });
        backHitZone.setAlpha(0.001);
        backHitZone.setScrollFactor(0);
        this.container!.add(backHitZone);

        const backText = this.scene.add.text(backX, backY, 'Back', {
            fontSize: '24px',
            fontFamily: 'Arial Black',
            color: '#ffffff',
            stroke: '#333333',
            strokeThickness: 3,
        }).setOrigin(0.5);
        backText.setScrollFactor(0);
        this.container!.add(backText);

        backHitZone.on('pointerdown', () => {
            // We need the original options to go back -- emit a re-request
            EventBus.emit('split-back-to-step1');
        });

        // Cancel "X" button -- top-right
        this.addCancelButton(w / 2 + 170, h * 0.15 - 20);
    }

    /**
     * Add a cancel "X" button at the given position.
     */
    private addCancelButton(x: number, y: number): void {
        const cancelBg = this.scene.add.circle(x, y, 28, 0xcc4444, 0.9);
        cancelBg.setInteractive({ useHandCursor: true });
        cancelBg.setScrollFactor(0);
        const cancelText = this.scene.add.text(x, y, 'X', {
            fontSize: '28px',
            fontFamily: 'Arial Black',
            color: '#ffffff',
        }).setOrigin(0.5);
        cancelText.setScrollFactor(0);

        this.container!.add([cancelBg, cancelText]);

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
