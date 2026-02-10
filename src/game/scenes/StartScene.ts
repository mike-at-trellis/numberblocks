import Phaser from 'phaser';

export class StartScene extends Phaser.Scene {
    constructor() {
        super({ key: 'StartScene' });
    }

    create(): void {
        this.cameras.main.setBackgroundColor('#87CEEB');

        const cx = this.scale.width / 2;
        const cy = this.scale.height / 2;

        // Temporary placeholder text -- will be replaced with a wordless play button in Plan 01-02
        const startText = this.add.text(cx, cy, 'Start', {
            fontFamily: 'Arial Black, Arial, sans-serif',
            fontSize: '48px',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        startText.setInteractive({ useHandCursor: true });

        startText.on('pointerdown', () => {
            this.scene.start('GameScene');
        });

        // Also allow clicking anywhere to start
        this.input.on('pointerdown', () => {
            this.scene.start('GameScene');
        });
    }
}
