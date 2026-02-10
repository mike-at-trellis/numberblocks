import Phaser from 'phaser';
import { BLOCK_SIZE, BLOCK_GAP, MAX_DISPLAY_HEIGHT, getColor, getLayout, getBlockColors } from '../data/numberblocks';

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
    const blockColors = getBlockColors(n);
    const size = BLOCK_SIZE;
    const gap = BLOCK_GAP;
    const cell = size + gap;

    const totalW = layout.cols * cell - gap;
    const totalH = layout.rows * cell - gap;
    const armW = size * 0.15;
    const armH = size * 0.35;
    const armPad = armW + 2; // extra width on each side for arms
    const feetH = size * 0.2;
    const textureW = totalW + armPad * 2;
    const textureH = totalH + feetH;
    const xOff = armPad; // offset all block drawing to leave room for left arm

    const gfx = scene.add.graphics();

    // Draw unit blocks in grid.
    // Texture coordinates are top-down: row 0 is the TOP row of the Numberblock.
    // We fill bottom-up logically: row 0 in our loop = bottom row of the character,
    // which maps to (rows - 1) in texture Y. Fill left-to-right, bottom-to-top.
    let blocksDrawn = 0;
    for (let row = 0; row < layout.rows; row++) {
        for (let col = 0; col < layout.cols; col++) {
            if (blocksDrawn >= n) break;

            const bx = xOff + col * cell;
            const by = (layout.rows - 1 - row) * cell;

            // Use per-block color (rainbow for 7, uniform for others)
            const blockColor = blockColors[blocksDrawn] ?? color;
            gfx.fillStyle(blockColor, 1);
            gfx.fillRoundedRect(bx, by, size, size, 4);
            gfx.lineStyle(2, 0x000000, 0.3);
            gfx.strokeRoundedRect(bx, by, size, size, 4);

            blocksDrawn++;
        }
    }

    // Face on the top block.
    const topRow = layout.rows - 1;
    const blocksInTopRow = n - (topRow * layout.cols);

    let topCol: number;
    if (layout.cols === 1) {
        topCol = 0;
    } else {
        topCol = (blocksInTopRow - 1) / 2;
    }

    const faceCx = xOff + topCol * cell + size / 2;
    const faceCy = size / 2;

    drawFace(gfx, faceCx, faceCy, size);

    // Arms — small rounded rectangles on the sides of the body
    // Position at the vertical middle of the block area, angled slightly down
    const armY = totalH * 0.4; // upper-mid body
    gfx.fillStyle(color, 1);
    // Left arm
    gfx.fillRoundedRect(xOff - armW - 1, armY, armW, armH, 3);
    gfx.lineStyle(2, 0x000000, 0.3);
    gfx.strokeRoundedRect(xOff - armW - 1, armY, armW, armH, 3);
    // Right arm
    gfx.fillStyle(color, 1);
    gfx.fillRoundedRect(xOff + totalW + 1, armY, armW, armH, 3);
    gfx.lineStyle(2, 0x000000, 0.3);
    gfx.strokeRoundedRect(xOff + totalW + 1, armY, armW, armH, 3);

    // Feet — centered on the full block width
    const footW = size * 0.3;
    const footH = size * 0.15;
    const feetY = totalH + 2;
    const blocksCenterX = xOff + totalW / 2;

    gfx.fillStyle(0x000000, 0.5);
    // Left foot
    gfx.fillRoundedRect(blocksCenterX - footW - size * 0.08, feetY, footW, footH, 2);
    // Right foot
    gfx.fillRoundedRect(blocksCenterX + size * 0.08, feetY, footW, footH, 2);

    gfx.generateTexture(key, textureW, textureH);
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
 * Creates a floating number label ("numberling") above a Numberblock sprite.
 * Returns the text object so callers can manage its position for moving sprites.
 */
export function createNumberling(
    scene: Phaser.Scene,
    x: number,
    y: number,
    n: number,
    spriteHeight: number
): Phaser.GameObjects.Text {
    const label = scene.add.text(x, y - spriteHeight - 12, String(n), {
        fontFamily: 'Arial Black, Arial, sans-serif',
        fontSize: '22px',
        color: '#ffffff',
        stroke: '#333333',
        strokeThickness: 4,
        align: 'center'
    });
    label.setOrigin(0.5, 1);

    // Gentle float animation
    scene.tweens.add({
        targets: label,
        y: label.y - 4,
        duration: 1200,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
    });

    return label;
}

/**
 * Creates a sprite at (x, y) using the cached texture for number `n`.
 * Origin is set to (0.5, 1) (bottom-center) for ground alignment.
 * If the texture's natural height exceeds MAX_DISPLAY_HEIGHT, scales the sprite down.
 * Adds a floating numberling above the sprite's head.
 * Returns both the sprite and the numberling for caller control.
 */
export function createNumberBlockSprite(
    scene: Phaser.Scene,
    x: number,
    y: number,
    n: number
): Phaser.GameObjects.Sprite & { numberling?: Phaser.GameObjects.Text } {
    const key = generateNumberBlockTexture(scene, n);
    const sprite = scene.add.sprite(x, y, key) as Phaser.GameObjects.Sprite & { numberling?: Phaser.GameObjects.Text };
    sprite.setOrigin(0.5, 1);

    const texture = scene.textures.get(key);
    const frame = texture.get();
    let displayHeight = frame.height;
    if (frame.height > MAX_DISPLAY_HEIGHT) {
        const scale = MAX_DISPLAY_HEIGHT / frame.height;
        sprite.setScale(scale);
        displayHeight = MAX_DISPLAY_HEIGHT;
    }

    const numLabel = createNumberling(scene, x, y, n, displayHeight);
    sprite.numberling = numLabel;

    return sprite;
}
