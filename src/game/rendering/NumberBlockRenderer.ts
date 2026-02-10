import Phaser from 'phaser';
import { BLOCK_SIZE, BLOCK_GAP, MAX_DISPLAY_HEIGHT, getColor, getLayout } from '../data/numberblocks';

/**
 * Generates a single cached texture for Numberblock `n`.
 * Returns the texture key (`numberblock-${n}`).
 * If the texture already exists, skips generation and returns the key.
 */
export function generateNumberBlockTexture(scene: Phaser.Scene, n: number): string {
    const key = `numberblock-${n}`;

    if (scene.textures.exists(key)) {
        return key;
    }

    const layout = getLayout(n);
    const color = getColor(n);
    const size = BLOCK_SIZE;
    const gap = BLOCK_GAP;
    const cell = size + gap;

    const totalW = layout.cols * cell - gap;
    const totalH = layout.rows * cell - gap;
    const feetH = size * 0.2;
    const textureH = totalH + feetH;

    const gfx = scene.add.graphics();

    // Draw unit blocks in grid.
    // Texture coordinates are top-down: row 0 is the TOP row of the Numberblock.
    // We fill bottom-up logically: row 0 in our loop = bottom row of the character,
    // which maps to (rows - 1) in texture Y. Fill left-to-right, bottom-to-top.
    let blocksDrawn = 0;
    for (let row = 0; row < layout.rows; row++) {
        for (let col = 0; col < layout.cols; col++) {
            if (blocksDrawn >= n) break;

            const bx = col * cell;
            // row 0 = bottom of character = bottom of texture's block area
            const by = (layout.rows - 1 - row) * cell;

            gfx.fillStyle(color, 1);
            gfx.fillRoundedRect(bx, by, size, size, 4);
            gfx.lineStyle(2, 0x000000, 0.3);
            gfx.strokeRoundedRect(bx, by, size, size, 4);

            blocksDrawn++;
        }
    }

    // Face on the top block.
    // The top row is the highest row that has at least one block.
    const topRow = layout.rows - 1;
    const blocksInTopRow = n - (topRow * layout.cols);

    // Face goes on the center of the top row's blocks
    let topCol: number;
    if (layout.cols === 1) {
        topCol = 0;
    } else {
        topCol = (blocksInTopRow - 1) / 2;
    }

    // In texture coordinates, the top row is at y=0
    const faceCx = topCol * cell + size / 2;
    const faceCy = size / 2; // center of the topmost row in texture

    drawFace(gfx, faceCx, faceCy, size);

    // Feet at the bottom of the texture (below the block area)
    const footW = size * 0.3;
    const footH = size * 0.15;
    const feetY = totalH + 2; // small gap below blocks

    gfx.fillStyle(0x000000, 0.5);
    // Left foot -- positioned relative to bottom-left of the block grid
    gfx.fillRoundedRect(size * 0.1, feetY, footW, footH, 2);
    // Right foot
    gfx.fillRoundedRect(size * 0.6, feetY, footW, footH, 2);

    gfx.generateTexture(key, totalW, textureH);
    gfx.destroy();

    return key;
}

/**
 * Draw face (eyes and smile) on the graphics object at the given center position.
 * Ported from the old NumberBlock.drawFace with exact pixel math.
 */
function drawFace(gfx: Phaser.GameObjects.Graphics, cx: number, cy: number, size: number): void {
    const eyeSpacing = size * 0.2;
    const eyeY = cy - size * 0.08;
    const eyeR = size * 0.07;

    // Left eye -- white circle with black pupil
    gfx.fillStyle(0xffffff, 1);
    gfx.fillCircle(cx - eyeSpacing, eyeY, eyeR + 1);
    gfx.fillStyle(0x000000, 1);
    gfx.fillCircle(cx - eyeSpacing, eyeY, eyeR * 0.55);

    // Right eye
    gfx.fillStyle(0xffffff, 1);
    gfx.fillCircle(cx + eyeSpacing, eyeY, eyeR + 1);
    gfx.fillStyle(0x000000, 1);
    gfx.fillCircle(cx + eyeSpacing, eyeY, eyeR * 0.55);

    // Smile arc
    const smileY = cy + size * 0.12;
    gfx.lineStyle(2, 0x000000, 0.8);
    gfx.beginPath();
    gfx.arc(cx, smileY - size * 0.04, size * 0.15, 0.2, Math.PI - 0.2, false);
    gfx.strokePath();
}

/**
 * Generates cached textures for all Numberblocks 1-20.
 */
export function generateAllTextures(scene: Phaser.Scene): void {
    for (let n = 1; n <= 20; n++) {
        generateNumberBlockTexture(scene, n);
    }
}

/**
 * Creates a sprite at (x, y) using the cached texture for number `n`.
 * Origin is set to (0.5, 1) (bottom-center) for ground alignment.
 * If the texture's natural height exceeds MAX_DISPLAY_HEIGHT, scales the sprite down.
 */
export function createNumberBlockSprite(
    scene: Phaser.Scene,
    x: number,
    y: number,
    n: number
): Phaser.GameObjects.Sprite {
    const key = generateNumberBlockTexture(scene, n);
    const sprite = scene.add.sprite(x, y, key);
    sprite.setOrigin(0.5, 1);

    // Scale down tall Numberblocks to fit within MAX_DISPLAY_HEIGHT
    const texture = scene.textures.get(key);
    const frame = texture.get();
    if (frame.height > MAX_DISPLAY_HEIGHT) {
        const scale = MAX_DISPLAY_HEIGHT / frame.height;
        sprite.setScale(scale);
    }

    return sprite;
}
