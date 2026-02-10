import Phaser from 'phaser';
import { PlayerBlock } from '../entities/PlayerBlock';

/**
 * Manages reusable particle emitters for combine/split visual effects.
 * Creates particle textures procedurally and exposes one-shot burst methods.
 */
export class VFXSystem {
    private scene: Phaser.Scene;
    private combineEmitter: Phaser.GameObjects.Particles.ParticleEmitter;
    private splitEmitter: Phaser.GameObjects.Particles.ParticleEmitter;

    constructor(scene: Phaser.Scene) {
        this.scene = scene;

        // Generate particle textures procedurally
        this.generateParticleTextures();

        // Combine emitter -- yellow/orange star particles
        this.combineEmitter = scene.add.particles(0, 0, 'particle-star', {
            speed: { min: 50, max: 200 },
            angle: { min: 0, max: 360 },
            scale: { start: 1, end: 0 },
            alpha: { start: 1, end: 0 },
            lifespan: 600,
            gravityY: 100,
            tint: [0xffff44, 0xffaa00, 0xff6600],
            emitting: false,
        });
        this.combineEmitter.setDepth(100);

        // Split emitter -- white/blue circle particles
        this.splitEmitter = scene.add.particles(0, 0, 'particle-white', {
            speed: { min: 100, max: 300 },
            angle: { min: 0, max: 360 },
            scale: { start: 0.8, end: 0 },
            alpha: { start: 1, end: 0 },
            lifespan: 500,
            tint: [0xffffff, 0xaaddff, 0x88ffff],
            emitting: false,
        });
        this.splitEmitter.setDepth(100);
    }

    private generateParticleTextures(): void {
        // Star texture (4-point star for combine)
        if (!this.scene.textures.exists('particle-star')) {
            const gfx = this.scene.add.graphics();
            gfx.fillStyle(0xffffff, 1);

            // Draw a 4-point star shape
            gfx.beginPath();
            gfx.moveTo(8, 0);   // top
            gfx.lineTo(10, 6);
            gfx.lineTo(16, 8);  // right
            gfx.lineTo(10, 10);
            gfx.lineTo(8, 16);  // bottom
            gfx.lineTo(6, 10);
            gfx.lineTo(0, 8);   // left
            gfx.lineTo(6, 6);
            gfx.closePath();
            gfx.fillPath();

            gfx.generateTexture('particle-star', 16, 16);
            gfx.destroy();
        }

        // White circle texture (for split)
        if (!this.scene.textures.exists('particle-white')) {
            const gfx = this.scene.add.graphics();
            gfx.fillStyle(0xffffff, 1);
            gfx.fillCircle(8, 8, 8);
            gfx.generateTexture('particle-white', 16, 16);
            gfx.destroy();
        }
    }

    /**
     * Burst star particles at the player position and play a scale-up/bounce animation.
     * Calls onComplete when the animation chain finishes (~350ms).
     */
    playCombineEffect(player: PlayerBlock, _npcX: number, _npcY: number, onComplete: () => void): void {
        // Burst particles at player position
        this.combineEmitter.explode(20, player.x, player.y - 30);

        // Scale tween chain: scale up then bounce back
        const targetScale = player.baseScale;
        this.scene.tweens.chain({
            targets: player,
            tweens: [
                {
                    scaleX: targetScale * 1.3,
                    scaleY: targetScale * 1.3,
                    duration: 150,
                    ease: 'Back.easeOut',
                },
                {
                    scaleX: targetScale,
                    scaleY: targetScale,
                    duration: 200,
                    ease: 'Bounce.easeOut',
                },
            ],
            onComplete: () => {
                onComplete();
            },
        });
    }

    /**
     * Burst circle particles at (x, y) with a brief white flash effect.
     * Calls onComplete after 300ms.
     */
    playSplitEffect(x: number, y: number, onComplete: () => void): void {
        // Burst particles
        this.splitEmitter.explode(25, x, y - 30);

        // Brief white flash rectangle
        const flash = this.scene.add.rectangle(x, y, 60, 80, 0xffffff, 0.5);
        flash.setDepth(99);
        this.scene.tweens.add({
            targets: flash,
            scaleX: 2,
            scaleY: 2,
            alpha: 0,
            duration: 150,
            ease: 'Quad.easeOut',
            onComplete: () => {
                flash.destroy();
            },
        });

        // Call onComplete after 300ms
        this.scene.time.delayedCall(300, () => {
            onComplete();
        });
    }
}
