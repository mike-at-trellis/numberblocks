import Phaser from 'phaser';
import { VFXSystem } from '../rendering/VFXSystem';
import { NPCBlock } from '../entities/NPCBlock';
import { PlayerBlock } from '../entities/PlayerBlock';
import { getLayout, getBlockColors, BLOCK_SIZE, BLOCK_GAP } from '../data/numberblocks';
import { createNumberBlockSprite } from '../rendering/NumberBlockRenderer';
import { CHARACTER_DATA } from '../data/characters';
import { SpeechBubble } from '../ui/SpeechBubble';

export interface CelebrationConfig {
    npcs: NPCBlock[];
    player: PlayerBlock;
    revealNumber?: number;
    revealX: number;
    revealY: number;
}

/**
 * Orchestrates celebration sequences: confetti, flash, dance, and character reveal.
 */
export class CelebrationSystem {
    private scene: Phaser.Scene;
    private vfx: VFXSystem;

    constructor(scene: Phaser.Scene, vfx: VFXSystem) {
        this.scene = scene;
        this.vfx = vfx;
    }

    /**
     * Play the full celebration sequence.
     */
    playCelebration(config: CelebrationConfig, onComplete: () => void): void {
        let completed = false;
        const safeComplete = () => {
            if (completed) return;
            completed = true;
            onComplete();
        };

        const cam = this.scene.cameras.main;

        // 1. 0ms: Confetti burst at screen center (world coordinates)
        const confettiX = cam.scrollX + this.scene.scale.width / 2;
        const confettiY = cam.scrollY + this.scene.scale.height / 3;
        this.vfx.playConfetti(confettiX, confettiY);

        // 2. 200ms: Screen flash
        this.scene.time.delayedCall(200, () => {
            if (!this.scene) return;
            this.vfx.playScreenFlash();
        });

        // 3. 300ms: All NPCs + player dance
        this.scene.time.delayedCall(300, () => {
            if (!this.scene) return;
            const danceTargets: Phaser.GameObjects.Sprite[] = [];
            for (const npc of config.npcs) {
                if (npc.active) danceTargets.push(npc);
            }
            if (config.player.active) danceTargets.push(config.player);
            this.vfx.playDanceAll(danceTargets, () => {
                // Dance complete, no action needed -- reveal follows on its own timer
            });
        });

        // 4. 1200ms: Character reveal (if revealNumber is set)
        if (config.revealNumber != null) {
            this.scene.time.delayedCall(1200, () => {
                if (!this.scene) return;
                this.playCharacterReveal(
                    config.revealNumber!,
                    config.revealX,
                    config.revealY,
                    safeComplete
                );
            });

            // 5. Safety timeout
            const totalRevealTime = config.revealNumber * 150 + 500 + 400 + 3000;
            const safetyTimeout = Math.max(5000, totalRevealTime + 1500);
            this.scene.time.delayedCall(safetyTimeout, safeComplete);
        } else {
            // No reveal -- just finish after dance
            this.scene.time.delayedCall(2000, safeComplete);

            // Safety timeout
            this.scene.time.delayedCall(5000, safeComplete);
        }
    }

    /**
     * Simplified celebration: just confetti + flash, no reveal. 1500ms total.
     */
    playQuickCelebration(onComplete: () => void): void {
        let completed = false;
        const safeComplete = () => {
            if (completed) return;
            completed = true;
            onComplete();
        };

        const cam = this.scene.cameras.main;
        const confettiX = cam.scrollX + this.scene.scale.width / 2;
        const confettiY = cam.scrollY + this.scene.scale.height / 3;

        this.vfx.playConfetti(confettiX, confettiY);

        this.scene.time.delayedCall(200, () => {
            if (!this.scene) return;
            this.vfx.playScreenFlash();
        });

        this.scene.time.delayedCall(1500, safeComplete);
    }

    /**
     * Reveal a new Numberblock character block-by-block, then show the full sprite.
     */
    private playCharacterReveal(
        n: number,
        x: number,
        y: number,
        onComplete: () => void
    ): void {
        const layout = getLayout(n);
        const blockColors = getBlockColors(n);
        const cell = BLOCK_SIZE + BLOCK_GAP;
        const blocks: Phaser.GameObjects.Rectangle[] = [];

        // Create individual colored blocks at the reveal position, each starting at scale 0
        let blockIndex = 0;
        for (let row = 0; row < layout.rows; row++) {
            for (let col = 0; col < layout.cols; col++) {
                if (blockIndex >= n) break;

                const bx = x + (col - layout.cols / 2) * cell;
                const by = y - row * cell; // bottom-up stacking
                const color = blockColors[blockIndex];

                const block = this.scene.add.rectangle(bx, by, BLOCK_SIZE, BLOCK_SIZE, color);
                block.setScale(0);
                block.setDepth(150);
                blocks.push(block);

                // Stagger-tween each block to scale 1
                this.scene.tweens.add({
                    targets: block,
                    scaleX: 1,
                    scaleY: 1,
                    duration: 300,
                    delay: blockIndex * 150,
                    ease: 'Back.easeOut',
                });

                blockIndex++;
            }
        }

        // After all blocks assembled, destroy rectangles and show the full sprite
        const totalDelay = n * 150 + 500;
        this.scene.time.delayedCall(totalDelay, () => {
            if (!this.scene) return;

            // Destroy individual blocks
            blocks.forEach(b => b.destroy());

            // Create the actual Numberblock sprite
            const sprite = createNumberBlockSprite(this.scene, x, y, n);
            sprite.setDepth(150);

            // Scale-bounce entrance
            sprite.setScale(0);
            this.scene.tweens.add({
                targets: sprite,
                scaleX: 1,
                scaleY: 1,
                duration: 400,
                ease: 'Back.easeOut',
                onComplete: () => {
                    // Show greeting speech bubble
                    const charData = CHARACTER_DATA[n];
                    if (charData) {
                        new SpeechBubble(
                            this.scene,
                            x,
                            y - sprite.displayHeight - 20,
                            charData.greetingLine,
                            3000
                        );
                    }

                    // Complete after speech bubble duration
                    this.scene.time.delayedCall(3000, () => {
                        onComplete();
                    });
                },
            });
        });
    }
}
