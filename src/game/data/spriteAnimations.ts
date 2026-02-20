import Phaser from 'phaser';

export interface SpriteAnimConfig {
    /** Frame dimensions in source pixels (from 3x3 grid) */
    frameWidth: number;
    frameHeight: number;
    /** Spritesheet texture keys */
    walkRightKey: string;
    jumpKey: string;
    /** Idle animation keys (played in sequence when standing still) */
    idleKeys: string[];
    /** Animation keys registered with scene.anims */
    walkRightAnim: string;
    jumpAnim: string;
    /** Idle animation names (played in sequence) */
    idleAnims: string[];
    /** Single image texture key used when standing still */
    stillKey: string;
    /**
     * The display height the sprite should occupy (in game pixels).
     * Sprite frames will be scaled to match this height.
     */
    targetDisplayHeight: number;
    /** Actual character content height in source frame pixels (for numberling positioning) */
    contentHeight: number;
    /** Physics body width in display pixels */
    bodyWidth: number;
    /** Physics body height in display pixels */
    bodyHeight: number;
}

/**
 * Map of numberblock number -> sprite animation config.
 * Only numbers with sprite sheets are present here.
 */
export const SPRITE_ANIM_REGISTRY: Record<number, SpriteAnimConfig> = {
    1: {
        frameWidth: 313,
        frameHeight: 309,
        walkRightKey: 'nb1-walk-right',
        jumpKey: 'nb1-jump',
        idleKeys: ['nb1-idle-swing', 'nb1-idle-wave', 'nb1-idle-yawn'],
        walkRightAnim: 'nb1-walk-right',
        jumpAnim: 'nb1-jump',
        idleAnims: ['nb1-idle-swing', 'nb1-idle-wave', 'nb1-idle-yawn'],
        stillKey: 'nb1-still',
        targetDisplayHeight: 80,
        contentHeight: 251,
        bodyWidth: 40,
        bodyHeight: 60,
    },
    2: {
        frameWidth: 172,
        frameHeight: 278,
        walkRightKey: 'nb2-walk-right',
        jumpKey: 'nb2-jump',
        idleKeys: ['nb2-idle-1', 'nb2-idle-2', 'nb2-idle-3'],
        walkRightAnim: 'nb2-walk-right',
        jumpAnim: 'nb2-jump',
        idleAnims: ['nb2-idle-1', 'nb2-idle-2', 'nb2-idle-3'],
        stillKey: 'nb2-still',
        targetDisplayHeight: 160,
        contentHeight: 170,
        bodyWidth: 40,
        bodyHeight: 60,
    },
};

/** Returns true if a given number has sprite sheet animations available */
export function hasSpriteAnims(n: number): boolean {
    return n in SPRITE_ANIM_REGISTRY;
}

/** Load all registered sprite sheets. Call from StartScene.preload(). */
export function preloadSpriteSheets(scene: Phaser.Scene): void {
    for (const config of Object.values(SPRITE_ANIM_REGISTRY)) {
        const opts = { frameWidth: config.frameWidth, frameHeight: config.frameHeight };
        scene.load.image(config.stillKey, `assets/spritesheets/${config.stillKey}.png`);
        scene.load.spritesheet(config.walkRightKey, `assets/spritesheets/${config.walkRightKey}.png`, opts);
        scene.load.spritesheet(config.jumpKey, `assets/spritesheets/${config.jumpKey}.png`, opts);
        for (const key of config.idleKeys) {
            scene.load.spritesheet(key, `assets/spritesheets/${key}.png`, opts);
        }
    }
}

/** Create all Phaser animations from registered sprite sheets. Call from StartScene.create(). */
export function createSpriteAnimations(scene: Phaser.Scene): void {
    for (const config of Object.values(SPRITE_ANIM_REGISTRY)) {
        scene.anims.create({
            key: config.walkRightAnim,
            frames: scene.anims.generateFrameNumbers(config.walkRightKey, { start: 0, end: 8 }),
            frameRate: 12,
            repeat: -1,
        });
        scene.anims.create({
            key: config.jumpAnim,
            frames: scene.anims.generateFrameNumbers(config.jumpKey, { start: 0, end: 8 }),
            frameRate: 12,
            repeat: 0,
        });
        for (let i = 0; i < config.idleAnims.length; i++) {
            scene.anims.create({
                key: config.idleAnims[i],
                frames: scene.anims.generateFrameNumbers(config.idleKeys[i], { start: 0, end: 8 }),
                frameRate: 6,
                repeat: 0,
            });
        }
    }
}
