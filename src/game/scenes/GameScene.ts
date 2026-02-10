import Phaser from 'phaser';
import { generateAllTextures, createNumberBlockSprite } from '../rendering/NumberBlockRenderer';
import { createBackground } from '../rendering/BackgroundRenderer';
import { PlayerBlock } from '../entities/PlayerBlock';
import { InputHandler } from '../systems/InputHandler';
import { RespawnSystem } from '../systems/RespawnSystem';

const WORLD_WIDTH = 3200;
const WORLD_HEIGHT = 768;
const GROUND_Y = 700;

export class GameScene extends Phaser.Scene {
    private player!: PlayerBlock;
    private inputHandler!: InputHandler;
    private respawnSystem!: RespawnSystem;
    private platforms!: Phaser.Physics.Arcade.StaticGroup;

    constructor() {
        super({ key: 'GameScene' });
    }

    init(): void {
        // Reset per-scene state on every start/restart (research Pitfall 4)
        this.player = undefined!;
        this.inputHandler = undefined!;
        this.respawnSystem = undefined!;
        this.platforms = undefined!;
    }

    create(): void {
        // Fade in from black on scene start
        this.cameras.main.fadeIn(300);

        // Generate/cache all Numberblock textures (idempotent)
        generateAllTextures(this);

        // Physics world bounds — disable bottom so player can fall and respawn
        this.physics.world.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
        this.physics.world.setBoundsCollision(true, true, true, false);

        // --- Background decorations (behind everything) ---
        createBackground(this, WORLD_WIDTH, WORLD_HEIGHT);

        // --- Platforms ---
        this.platforms = this.physics.add.staticGroup();

        // Ground: two sections with a gap for the player to fall through
        const groundHeight = WORLD_HEIGHT - GROUND_Y;
        const GAP_X = 2100;
        const GAP_W = 120;

        // Left ground section
        const leftW = GAP_X - GAP_W / 2;
        const leftGround = this.add.rectangle(
            leftW / 2, GROUND_Y + groundHeight / 2,
            leftW, groundHeight, 0x55aa55
        );
        this.physics.add.existing(leftGround, true);
        this.platforms.add(leftGround);
        this.add.rectangle(leftW / 2, GROUND_Y, leftW, 3, 0x449944).setDepth(0);

        // Right ground section
        const rightStart = GAP_X + GAP_W / 2;
        const rightW = WORLD_WIDTH - rightStart;
        const rightGround = this.add.rectangle(
            rightStart + rightW / 2, GROUND_Y + groundHeight / 2,
            rightW, groundHeight, 0x55aa55
        );
        this.physics.add.existing(rightGround, true);
        this.platforms.add(rightGround);
        this.add.rectangle(rightStart + rightW / 2, GROUND_Y, rightW, 3, 0x449944).setDepth(0);

        // Raised platforms -- easily jumpable heights (48-64px above ground)
        const platformConfigs = [
            { x: 600,  w: 200, h: 52 },
            { x: 1200, w: 150, h: 48 },
            { x: 1800, w: 250, h: 60 },
            { x: 2600, w: 200, h: 56 },
        ];

        for (const cfg of platformConfigs) {
            const platY = GROUND_Y - cfg.h;
            const plat = this.add.rectangle(cfg.x, platY + 10, cfg.w, 20, 0x66bb66);
            this.physics.add.existing(plat, true);
            this.platforms.add(plat);

            // Dark top edge on each platform
            this.add.rectangle(cfg.x, platY, cfg.w, 3, 0x449944).setDepth(0);
        }

        // --- Player ---
        this.player = new PlayerBlock(this, 100, GROUND_Y);
        this.player.setDepth(10);
        this.physics.add.collider(this.player, this.platforms);

        // --- Input handler ---
        this.inputHandler = new InputHandler(this, this.player);

        // --- Respawn system ---
        this.respawnSystem = new RespawnSystem(this.player, WORLD_HEIGHT, this.inputHandler);

        // --- Camera ---
        this.cameras.main.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
        this.cameras.main.startFollow(this.player, true, 0.1, 0.1);
        this.cameras.main.setDeadzone(200, 100);

        // --- Decorative NPC Numberblocks ---
        const npcPositions = [
            { n: 1, x: 400 },
            { n: 2, x: 900 },
            { n: 4, x: 1500 },
            { n: 5, x: 2200 },
        ];

        for (const npc of npcPositions) {
            const sprite = createNumberBlockSprite(this, npc.x, GROUND_Y, npc.n);
            sprite.setDepth(5);
        }

        // Clean up on scene shutdown
        this.events.on('shutdown', () => {
            if (this.inputHandler) {
                this.inputHandler.destroy();
            }
        });
    }

    update(): void {
        if (this.inputHandler) {
            this.inputHandler.update();
        }
        if (this.player) {
            this.player.update();
        }
        if (this.respawnSystem) {
            this.respawnSystem.update();
        }
    }
}
