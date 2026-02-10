import Phaser from 'phaser';
import { generateAllTextures, createNumberBlockSprite } from '../rendering/NumberBlockRenderer';
import { LEVEL_STORY, TOWER_COLORS } from '../data/story';
import { BLOCK_SIZE, BLOCK_GAP } from '../data/numberblocks';

interface HubData {
    completedLevels: number[];
    justCompleted?: number;
}

/**
 * Level select hub scene with a growing Numberland Tower.
 * Completed levels add floors to the tower. Level nodes allow navigation.
 */
export class HubScene extends Phaser.Scene {
    constructor() {
        super({ key: 'HubScene' });
    }

    create(data: HubData): void {
        const completedLevels = data?.completedLevels ?? [];
        const justCompleted = data?.justCompleted;

        this.cameras.main.fadeIn(400);
        this.cameras.main.setBackgroundColor('#87CEEB');

        // Generate textures for Numberblock sprites
        generateAllTextures(this);

        const screenW = this.scale.width;
        const cx = screenW / 2;

        // --- Ground strip at bottom ---
        this.add.rectangle(cx, 690, screenW, 160, 0x55aa55);
        this.add.rectangle(cx, 610, screenW, 3, 0x449944).setDepth(0);

        // --- Tower structure (center of screen) ---
        const towerBaseX = cx;
        const towerBaseY = 600;
        const floorBlockCount = 4;
        const cell = BLOCK_SIZE + BLOCK_GAP;
        const floorWidth = floorBlockCount * cell - BLOCK_GAP;
        const floorSpacing = 100; // Generous vertical spacing between floors

        for (let i = 0; i < completedLevels.length; i++) {
            const floorIndex = i; // 0-based
            const floorColor = TOWER_COLORS[floorIndex] ?? 0xcccccc;
            const floorY = towerBaseY - floorIndex * floorSpacing;

            const isNewFloor = justCompleted != null && completedLevels[i] === justCompleted;

            for (let col = 0; col < floorBlockCount; col++) {
                const bx = towerBaseX - floorWidth / 2 + col * cell + BLOCK_SIZE / 2;
                const by = floorY;

                const block = this.add.rectangle(bx, by, BLOCK_SIZE, BLOCK_SIZE, floorColor);
                block.setDepth(1);

                // Stroke for visibility on white blocks
                const outline = this.add.graphics();
                outline.lineStyle(1, 0x999999, 0.5);
                outline.strokeRect(bx - BLOCK_SIZE / 2, by - BLOCK_SIZE / 2, BLOCK_SIZE, BLOCK_SIZE);
                outline.setDepth(2);

                if (isNewFloor) {
                    // Animate new floor appearing
                    block.setScale(0);
                    this.tweens.add({
                        targets: block,
                        scaleX: 1,
                        scaleY: 1,
                        duration: 400,
                        delay: col * 100,
                        ease: 'Back.easeOut',
                    });
                }
            }

            // Floor label
            const labelY = floorY;
            this.add.text(towerBaseX, labelY, String(floorIndex + 1), {
                fontFamily: 'Arial Black',
                fontSize: '16px',
                color: '#333333',
                stroke: '#ffffff',
                strokeThickness: 3,
            }).setOrigin(0.5).setDepth(3);
        }

        // --- Level select nodes (left side of tower) ---
        const nodeBaseX = cx - 200;
        const nextUnlocked = completedLevels.length + 1;

        for (let i = 0; i < LEVEL_STORY.length; i++) {
            const level = LEVEL_STORY[i];
            const nodeY = towerBaseY - i * floorSpacing;
            const nodeX = nodeBaseX;
            const isCompleted = completedLevels.includes(level.id);
            const isUnlocked = level.id === nextUnlocked;
            const isLocked = !isCompleted && !isUnlocked;

            // Dotted line connecting node to tower floor
            const lineGfx = this.add.graphics();
            lineGfx.lineStyle(2, 0x666666, 0.4);
            const lineStartX = nodeX + 32;
            const lineEndX = towerBaseX - floorWidth / 2 - 10;
            for (let dx = lineStartX; dx < lineEndX; dx += 10) {
                lineGfx.lineBetween(dx, nodeY, dx + 5, nodeY);
            }
            lineGfx.setDepth(0);

            if (isCompleted) {
                // Green circle with checkmark
                const circle = this.add.circle(nodeX, nodeY, 30, 0x44aa44);
                circle.setDepth(4);
                circle.setInteractive({ useHandCursor: true });

                // White checkmark drawn with lines
                const check = this.add.graphics();
                check.lineStyle(4, 0xffffff, 1);
                check.lineBetween(nodeX - 10, nodeY, nodeX - 2, nodeY + 10);
                check.lineBetween(nodeX - 2, nodeY + 10, nodeX + 12, nodeY - 8);
                check.setDepth(5);

                circle.on('pointerdown', () => {
                    this.cameras.main.fadeOut(300, 0, 0, 0);
                    this.cameras.main.once(
                        Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE,
                        () => {
                            this.scene.start('CutsceneScene', {
                                panels: level.introPanels,
                                nextScene: 'GameScene',
                                nextSceneData: { levelId: level.id, completedLevels },
                            });
                        }
                    );
                });
            } else if (isUnlocked) {
                // Bright yellow pulsing circle
                const circle = this.add.circle(nodeX, nodeY, 30, 0xffdd44);
                circle.setDepth(4);
                circle.setInteractive({ useHandCursor: true });

                this.tweens.add({
                    targets: circle,
                    scaleX: 1.15,
                    scaleY: 1.15,
                    duration: 600,
                    yoyo: true,
                    repeat: -1,
                    ease: 'Sine.easeInOut',
                });

                // Play icon inside
                const playIcon = this.add.graphics();
                playIcon.fillStyle(0xffffff, 1);
                playIcon.fillTriangle(
                    nodeX - 6, nodeY - 10,
                    nodeX - 6, nodeY + 10,
                    nodeX + 10, nodeY
                );
                playIcon.setDepth(5);

                circle.on('pointerdown', () => {
                    this.cameras.main.fadeOut(300, 0, 0, 0);
                    this.cameras.main.once(
                        Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE,
                        () => {
                            this.scene.start('CutsceneScene', {
                                panels: level.introPanels,
                                nextScene: 'GameScene',
                                nextSceneData: { levelId: level.id, completedLevels },
                            });
                        }
                    );
                });
            } else if (isLocked) {
                // Gray circle with lock icon
                const circle = this.add.circle(nodeX, nodeY, 30, 0x999999);
                circle.setDepth(4);

                // Simple lock: small rect body + circle top
                const lock = this.add.graphics();
                lock.fillStyle(0x666666, 1);
                lock.fillRect(nodeX - 8, nodeY - 2, 16, 14);
                lock.lineStyle(3, 0x666666, 1);
                lock.beginPath();
                lock.arc(nodeX, nodeY - 4, 8, Math.PI, 0, false);
                lock.strokePath();
                lock.setDepth(5);
            }

            // Level title text below node
            this.add.text(nodeX, nodeY + 38, level.title, {
                fontFamily: 'Arial',
                fontSize: '14px',
                color: '#333333',
                align: 'center',
            }).setOrigin(0.5, 0).setDepth(3);
        }

        // --- Decorative Numberblocks near the tower base ---
        const revealedCharacters: number[] = [];
        for (const levelId of completedLevels) {
            const story = LEVEL_STORY.find(l => l.id === levelId);
            if (story) {
                revealedCharacters.push(story.revealCharacter);
            }
        }

        for (let i = 0; i < revealedCharacters.length; i++) {
            const n = revealedCharacters[i];
            const decorX = towerBaseX + 140 + i * 60;
            const decorY = towerBaseY + 40; // standing on the ground
            const sprite = createNumberBlockSprite(this, decorX, decorY, n);
            sprite.setDepth(2);
            // Scale down for decoration
            const maxH = 60;
            if (sprite.displayHeight > maxH) {
                const ratio = maxH / sprite.displayHeight;
                sprite.setScale(sprite.scaleX * ratio, sprite.scaleY * ratio);
            }
        }

        // --- Home button (top-left) ---
        this.generateHomeIcon();

        const homeBtn = this.add.image(40, 40, 'icon-home');
        homeBtn.setDisplaySize(50, 50);
        homeBtn.setInteractive({ useHandCursor: true });
        homeBtn.setDepth(10);
        homeBtn.on('pointerdown', () => {
            this.cameras.main.fadeOut(300, 0, 0, 0);
            this.cameras.main.once(
                Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE,
                () => {
                    this.scene.start('StartScene');
                }
            );
        });

        // --- Title ---
        this.add.text(cx, 30, 'Numberland Tower', {
            fontFamily: 'Arial Black',
            fontSize: '36px',
            color: '#ffffff',
            stroke: '#333333',
            strokeThickness: 5,
        }).setOrigin(0.5, 0).setDepth(10);
    }

    /**
     * Generate the home icon texture if it doesn't exist.
     */
    private generateHomeIcon(): void {
        if (this.textures.exists('icon-home')) return;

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
