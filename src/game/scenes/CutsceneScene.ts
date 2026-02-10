import Phaser from 'phaser';
import { generateAllTextures, createNumberBlockSprite } from '../rendering/NumberBlockRenderer';
import { CutscenePanel } from '../data/story';
import { AudioManager } from '../managers/AudioManager';

interface CutsceneData {
    panels: CutscenePanel[];
    nextScene: string;
    nextSceneData?: object;
}

/**
 * Picture-book panel scene displayed between levels.
 * Shows illustrated panels with Numberblock characters and narration text.
 * Click to advance through panels, then transitions to the next scene.
 */
export class CutsceneScene extends Phaser.Scene {
    private audioManager: AudioManager | null = null;

    constructor() {
        super({ key: 'CutsceneScene' });
    }

    create(data: CutsceneData): void {
        // Ensure Numberblock textures exist
        generateAllTextures(this);

        this.cameras.main.fadeIn(300);

        // Start hub/cutscene music
        this.audioManager = new AudioManager(this);
        this.audioManager.startHubMusic();

        // Stop music on shutdown
        this.events.on('shutdown', () => {
            if (this.audioManager) {
                this.audioManager.stopMusic();
                this.audioManager = null;
            }
        });

        let panelIndex = 0;

        const showPanel = (index: number) => {
            // Clear all existing children
            this.children.removeAll(true);

            const panel = data.panels[index];
            const cx = this.scale.width / 2;

            // Background: full-screen colored rectangle
            this.add.rectangle(cx, this.scale.height / 2, this.scale.width, this.scale.height, panel.background);

            // Panel frame: cream/parchment colored rounded rect
            const frameX = cx - 400;
            const frameY = 80;
            const frameW = 800;
            const frameH = 450;

            const frame = this.add.graphics();
            // Frame fill
            frame.fillStyle(0xffeedd, 1);
            frame.fillRoundedRect(frameX, frameY, frameW, frameH, 20);
            // Brown border stroke
            frame.lineStyle(6, 0x886633, 1);
            frame.strokeRoundedRect(frameX, frameY, frameW, frameH, 20);

            // Draw Numberblock illustrations inside the frame
            const numblocks = panel.numberblocks;
            const totalWidth = frameW - 80; // padding inside frame
            const spacing = totalWidth / (numblocks.length + 1);
            const illustrationY = frameY + frameH - 60; // near bottom of frame, standing on "ground"

            for (let i = 0; i < numblocks.length; i++) {
                const nx = frameX + 40 + spacing * (i + 1);
                const sprite = createNumberBlockSprite(this, nx, illustrationY, numblocks[i]);
                sprite.setDepth(2);
                // Scale down for panel illustration
                const maxSpriteH = 120;
                if (sprite.displayHeight > maxSpriteH) {
                    const ratio = maxSpriteH / sprite.displayHeight;
                    sprite.setScale(sprite.scaleX * ratio, sprite.scaleY * ratio);
                }
                // Reposition numberling to match scaled-down sprite
                const numLabel = (sprite as any).numberling as Phaser.GameObjects.Text | undefined;
                if (numLabel) {
                    const actualHeight = sprite.displayHeight;
                    this.tweens.killTweensOf(numLabel);
                    numLabel.setPosition(nx, illustrationY - actualHeight - 6);
                    numLabel.setFontSize('16px');
                    numLabel.setDepth(3);
                    this.tweens.add({
                        targets: numLabel,
                        y: illustrationY - actualHeight - 10,
                        duration: 1200,
                        yoyo: true,
                        repeat: -1,
                        ease: 'Sine.easeInOut',
                    });
                }
            }

            // Narration text below the panel frame
            this.add.text(cx, frameY + frameH + 30, panel.narration, {
                fontFamily: 'Arial Black',
                fontSize: '28px',
                color: '#ffffff',
                stroke: '#333333',
                strokeThickness: 5,
                align: 'center',
                wordWrap: { width: 700 },
            }).setOrigin(0.5, 0).setDepth(3);

            // "Tap!" prompt at bottom with pulsing alpha
            const prompt = this.add.text(cx, this.scale.height - 40, 'Tap!', {
                fontFamily: 'Arial',
                fontSize: '20px',
                color: '#aaaacc',
            }).setOrigin(0.5).setDepth(3);

            this.tweens.add({
                targets: prompt,
                alpha: { from: 0.4, to: 1 },
                duration: 800,
                yoyo: true,
                repeat: -1,
            });

            // Click handler to advance
            this.input.once('pointerdown', () => {
                panelIndex++;
                if (panelIndex < data.panels.length) {
                    // Fade out, then show next panel
                    this.cameras.main.fadeOut(200, 0, 0, 0);
                    this.cameras.main.once(
                        Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE,
                        () => {
                            this.cameras.main.fadeIn(200);
                            showPanel(panelIndex);
                        }
                    );
                } else {
                    // All panels shown -- transition to next scene
                    this.cameras.main.fadeOut(300, 0, 0, 0);
                    this.cameras.main.once(
                        Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE,
                        () => {
                            this.scene.start(data.nextScene, data.nextSceneData);
                        }
                    );
                }
            });
        };

        showPanel(0);
    }
}
