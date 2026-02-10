import Phaser from 'phaser';

/**
 * Simple deterministic pseudo-random based on position.
 * Returns a value between 0 and 1.
 */
function seededRandom(seed: number): number {
    // LCG-based hash
    let x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
    return x - Math.floor(x);
}

/**
 * Generate background decoration textures (clouds, hills, trees, flowers, bushes).
 * Only generates if they don't already exist in the texture manager.
 */
function generateBackgroundTextures(scene: Phaser.Scene): void {
    // Cloud -- white rounded rectangle
    if (!scene.textures.exists('bg-cloud')) {
        const gfx = scene.add.graphics();
        gfx.fillStyle(0xffffff, 0.8);
        gfx.fillRoundedRect(0, 0, 120, 50, 20);
        gfx.generateTexture('bg-cloud', 120, 50);
        gfx.destroy();
    }

    // Far hill -- large green dome
    if (!scene.textures.exists('bg-hill-far')) {
        const gfx = scene.add.graphics();
        gfx.fillStyle(0x88cc88, 1);
        gfx.beginPath();
        gfx.arc(150, 100, 150, Math.PI, 0, false);
        gfx.fillPath();
        gfx.generateTexture('bg-hill-far', 300, 100);
        gfx.destroy();
    }

    // Near hill -- darker, smaller dome
    if (!scene.textures.exists('bg-hill-near')) {
        const gfx = scene.add.graphics();
        gfx.fillStyle(0x66aa66, 1);
        gfx.beginPath();
        gfx.arc(100, 80, 100, Math.PI, 0, false);
        gfx.fillPath();
        gfx.generateTexture('bg-hill-near', 200, 80);
        gfx.destroy();
    }

    // Tree -- brown trunk + green circle top
    if (!scene.textures.exists('bg-tree')) {
        const gfx = scene.add.graphics();
        // Trunk
        gfx.fillStyle(0x8b6914, 1);
        gfx.fillRect(17, 30, 12, 40);
        // Foliage
        gfx.fillStyle(0x44aa44, 1);
        gfx.fillCircle(23, 22, 22);
        gfx.generateTexture('bg-tree', 46, 70);
        gfx.destroy();
    }

    // Flowers -- three color variants
    const flowerColors = [
        { key: 'bg-flower-red', color: 0xff4444 },
        { key: 'bg-flower-yellow', color: 0xffdd44 },
        { key: 'bg-flower-pink', color: 0xff88cc },
    ];

    for (const f of flowerColors) {
        if (!scene.textures.exists(f.key)) {
            const gfx = scene.add.graphics();
            // Stem
            gfx.fillStyle(0x44aa44, 1);
            gfx.fillRect(4, 10, 2, 18);
            // Flower head
            gfx.fillStyle(f.color, 1);
            gfx.fillCircle(5, 7, 5);
            // Center
            gfx.fillStyle(0xffff88, 1);
            gfx.fillCircle(5, 7, 2);
            gfx.generateTexture(f.key, 10, 28);
            gfx.destroy();
        }
    }

    // Bush -- dark green bumpy shape
    if (!scene.textures.exists('bg-bush')) {
        const gfx = scene.add.graphics();
        gfx.fillStyle(0x338833, 1);
        gfx.fillCircle(15, 20, 14);
        gfx.fillCircle(35, 18, 16);
        gfx.fillCircle(25, 14, 12);
        gfx.generateTexture('bg-bush', 52, 34);
        gfx.destroy();
    }
}

/**
 * Create and place all background decorations in the scene.
 * Uses parallax scroll factors for depth effect.
 *
 * Depth ordering:
 *   far bg = -30, mid bg = -20, near bg = -10
 */
export function createBackground(
    scene: Phaser.Scene,
    worldWidth: number,
    worldHeight: number
): void {
    generateBackgroundTextures(scene);

    // Ground level -- derived from worldHeight to stay consistent with GameScene
    const groundY = worldHeight - 68; // matches GROUND_Y = 700 with WORLD_HEIGHT = 768

    // --- Far layer (scrollFactor 0.2) ---

    // Clouds
    for (let x = 80; x < worldWidth; x += 400) {
        const seed = x * 7;
        const offsetY = seededRandom(seed) * 100 + 50; // Y between 50-150
        const scaleVar = 0.8 + seededRandom(seed + 1) * 0.5; // scale 0.8-1.3

        const cloud = scene.add.image(x, offsetY, 'bg-cloud');
        cloud.setScrollFactor(0.2);
        cloud.setDepth(-30);
        cloud.setScale(scaleVar);
        cloud.setAlpha(0.7 + seededRandom(seed + 2) * 0.3);
    }

    // Far hills
    const farHillPositions = [200, 900, 1800, 2700];
    for (const hx of farHillPositions) {
        const hill = scene.add.image(hx, groundY - 10, 'bg-hill-far');
        hill.setOrigin(0.5, 1);
        hill.setScrollFactor(0.2);
        hill.setDepth(-30);
        hill.setScale(1.0 + seededRandom(hx) * 0.5);
    }

    // --- Mid layer (scrollFactor 0.5) ---

    // Near hills
    const nearHillPositions = [500, 1400, 2300];
    for (const hx of nearHillPositions) {
        const hill = scene.add.image(hx, groundY - 5, 'bg-hill-near');
        hill.setOrigin(0.5, 1);
        hill.setScrollFactor(0.5);
        hill.setDepth(-20);
        hill.setScale(0.9 + seededRandom(hx + 10) * 0.4);
    }

    // Trees
    for (let x = 100; x < worldWidth; x += 200 + Math.floor(seededRandom(x * 3) * 100)) {
        const treeScale = 0.8 + seededRandom(x * 5) * 0.6; // 0.8-1.4
        const tree = scene.add.image(x, groundY - 2, 'bg-tree');
        tree.setOrigin(0.5, 1);
        tree.setScrollFactor(0.5);
        tree.setDepth(-20);
        tree.setScale(treeScale);
    }

    // --- Near layer (scrollFactor 1.0) ---

    // Flower clusters
    const flowerKeys = ['bg-flower-red', 'bg-flower-yellow', 'bg-flower-pink'];
    for (let x = 50; x < worldWidth; x += 150 + Math.floor(seededRandom(x * 11) * 80)) {
        // Cluster of 3-5 flowers
        const clusterSize = 3 + Math.floor(seededRandom(x * 13) * 3);
        for (let i = 0; i < clusterSize; i++) {
            const fx = x + (i - clusterSize / 2) * 12 + seededRandom(x + i) * 8;
            const flowerKey = flowerKeys[Math.floor(seededRandom(x + i * 7) * flowerKeys.length)];
            const flower = scene.add.image(fx, groundY - 2, flowerKey);
            flower.setOrigin(0.5, 1);
            flower.setScrollFactor(1.0);
            flower.setDepth(-10);
            flower.setScale(0.8 + seededRandom(fx) * 0.4);
        }
    }

    // Bushes
    for (let x = 180; x < worldWidth; x += 300 + Math.floor(seededRandom(x * 17) * 200)) {
        const bush = scene.add.image(x, groundY - 2, 'bg-bush');
        bush.setOrigin(0.5, 1);
        bush.setScrollFactor(1.0);
        bush.setDepth(-10);
        bush.setScale(0.7 + seededRandom(x * 19) * 0.5);
    }
}
