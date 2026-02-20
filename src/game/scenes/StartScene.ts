import Phaser from 'phaser';
import { generateAllTextures, createNumberBlockSprite } from '../rendering/NumberBlockRenderer';
import { preloadSpriteSheets, createSpriteAnimations } from '../data/spriteAnimations';
import { SaveManager } from '../managers/SaveManager';
import { AudioManager } from '../managers/AudioManager';

export class StartScene extends Phaser.Scene {
    constructor() {
        super({ key: 'StartScene' });
    }

    preload(): void {
        this.load.image('nb-logo', 'assets/nb.jpg');
        this.load.audio('music-game', 'assets/in-game.mp3');
        this.load.audio('music-hub', 'assets/splash-etc.mp3');
        preloadSpriteSheets(this);
    }

    create(): void {
        this.cameras.main.setBackgroundColor('#4ccded');

        // Generate and cache all Numberblock textures so GameScene doesn't need to
        generateAllTextures(this);
        createSpriteAnimations(this);

        // Start hub music on the splash screen (continues into HubScene)
        new AudioManager(this).startHubMusic();

        const cx = this.scale.width / 2;
        const cy = this.scale.height / 2;

        // Green ground strip at bottom
        this.add.rectangle(
            this.scale.width / 2, 690,
            this.scale.width, 160,
            0x55aa55
        );

        // Ground top edge
        this.add.rectangle(
            this.scale.width / 2, 610,
            this.scale.width, 3,
            0x449944
        );

        // Decorative Numberblocks standing on the ground
        const decorPositions = [
            { n: 6, x: 150 },
            { n: 7, x: 300 },
            { n: 8, x: cx },     // center behind play button
            { n: 4, x: 724 },
            { n: 9, x: 874 },
        ];

        for (const d of decorPositions) {
            const sprite = createNumberBlockSprite(this, d.x, 610, d.n);
            sprite.setDepth(0);
        }

        // --- Numberblocks logo above the play button ---
        const logo = this.add.image(cx, 180, 'nb-logo');
        logo.setDisplaySize(400, 400 * (logo.height / logo.width)); // maintain aspect ratio
        logo.setDepth(5);

        // --- Play button ---
        // Large green circle (radius 60 = 120px diameter, well above 60px minimum)
        const playCircle = this.add.circle(cx, cy + 20, 60, 0x44aa44);
        playCircle.setDepth(5);
        playCircle.setInteractive({ useHandCursor: true });

        // White triangle (play icon) drawn at circle center
        const btnCx = cx;
        const btnCy = cy + 20;
        const tri = this.add.graphics();
        tri.fillStyle(0xffffff, 1);
        tri.fillTriangle(
            btnCx - 10, btnCy - 20,
            btnCx - 10, btnCy + 20,
            btnCx + 20, btnCy
        );
        tri.setDepth(6);

        // Subtle idle pulse animation on the play button
        this.tweens.add({
            targets: playCircle,
            scaleX: 1.05,
            scaleY: 1.05,
            duration: 800,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });

        // Play button click handler
        let buttonClicked = false;

        playCircle.on('pointerdown', () => {
            if (buttonClicked) return; // prevent double-click
            buttonClicked = true;

            // This click unlocks the browser audio context (AUDIO-03)
            const save = SaveManager.load();
            this.cameras.main.fadeOut(300, 0, 0, 0);
            this.cameras.main.once(
                Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE,
                () => {
                    this.scene.start('HubScene', {
                        completedLevels: save.completedLevels,
                        starsByLevel: save.starsByLevel,
                        allComplete: save.allComplete,
                    });
                }
            );
        });
    }
}
