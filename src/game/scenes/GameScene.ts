import Phaser from 'phaser';
import { generateAllTextures, createNumberBlockSprite } from '../rendering/NumberBlockRenderer';

export class GameScene extends Phaser.Scene {
    constructor() {
        super({ key: 'GameScene' });
    }

    create(): void {
        this.cameras.main.setBackgroundColor('#87CEEB');

        // Generate and cache all 20 Numberblock textures
        generateAllTextures(this);

        // Ground
        const ground = this.add.graphics();
        ground.fillStyle(0x55aa55, 1);
        ground.fillRect(0, 650, 1024, 118);

        // Render Numberblocks 1-10 across the screen (replicates old scene layout)
        const startX = 70;
        const spacing = 95;
        const groundY = 648;

        for (let n = 1; n <= 10; n++) {
            const x = startX + (n - 1) * spacing;
            createNumberBlockSprite(this, x, groundY, n);
        }

        // Render Numberblocks 11-20 in a second row to verify they work
        const row2Y = 500;
        for (let n = 11; n <= 20; n++) {
            const x = startX + (n - 11) * spacing;
            createNumberBlockSprite(this, x, row2Y, n);
        }
    }
}
