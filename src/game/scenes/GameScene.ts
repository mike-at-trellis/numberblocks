import Phaser from 'phaser';

export class GameScene extends Phaser.Scene {
    constructor() {
        super({ key: 'GameScene' });
    }

    create(): void {
        this.cameras.main.setBackgroundColor('#87CEEB');
    }
}
