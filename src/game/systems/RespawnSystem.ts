import { PlayerBlock } from '../entities/PlayerBlock';
import { InputHandler } from './InputHandler';

const SAFE_CHECK_INTERVAL = 30;
const FALL_BUFFER = 100;

export class RespawnSystem {
    private player: PlayerBlock;
    private inputHandler: InputHandler;
    private worldHeight: number;
    private lastSafeX: number;
    private lastSafeY: number;
    private safeCheckTimer: number = 0;

    constructor(player: PlayerBlock, worldHeight: number, inputHandler: InputHandler) {
        this.player = player;
        this.inputHandler = inputHandler;
        this.worldHeight = worldHeight;
        this.lastSafeX = player.x;
        this.lastSafeY = player.y;
    }

    update(): void {
        const body = this.player.body as Phaser.Physics.Arcade.Body;

        this.safeCheckTimer++;

        // Record safe position periodically when grounded
        if (body.onFloor() && this.safeCheckTimer >= SAFE_CHECK_INTERVAL) {
            this.lastSafeX = this.player.x;
            this.lastSafeY = this.player.y;
            this.safeCheckTimer = 0;
        }

        // Respawn when falling below the world
        if (this.player.y > this.worldHeight + FALL_BUFFER) {
            this.respawn();
        }
    }

    private respawn(): void {
        // Instant teleport -- no animation, no delay (locked decision)
        this.player.setPosition(this.lastSafeX, this.lastSafeY);
        this.player.setVelocity(0, 0);
        this.inputHandler.cancelTarget();
    }
}
