import Phaser from 'phaser';
import { PlayerBlock } from '../entities/PlayerBlock';
import { PlayerStateMachine } from './PlayerStateMachine';
import { EventBus } from '../EventBus';

const WALK_SPEED = 200;
const JUMP_VELOCITY = 450;
const ARRIVAL_THRESHOLD = 10;

export class InputHandler {
    private scene: Phaser.Scene;
    private player: PlayerBlock;
    private cursors: Phaser.Types.Input.Keyboard.CursorKeys;
    private spaceKey: Phaser.Input.Keyboard.Key;
    private splitKey: Phaser.Input.Keyboard.Key;
    private targetX: number | null = null;
    private targetY: number | null = null;
    private wasOnFloor: boolean = true;
    private stateMachine: PlayerStateMachine | null = null;
    private platforms: Phaser.Physics.Arcade.StaticGroup | null = null;

    constructor(scene: Phaser.Scene, player: PlayerBlock) {
        this.scene = scene;
        this.player = player;

        this.cursors = scene.input.keyboard!.createCursorKeys();
        this.spaceKey = scene.input.keyboard!.addKey('SPACE');
        this.splitKey = scene.input.keyboard!.addKey('S');

        scene.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
            // Block clicks during locked states (combining/splitting)
            if (this.stateMachine?.isLocked) return;
            // Use world coords for correct position in scrolling world (research Pitfall 2)
            this.targetX = pointer.worldX;
            this.targetY = pointer.worldY;
        });
    }

    setStateMachine(sm: PlayerStateMachine): void {
        this.stateMachine = sm;
    }

    setPlatforms(platforms: Phaser.Physics.Arcade.StaticGroup): void {
        this.platforms = platforms;
    }

    /** Check if the click target is above a raised platform's X range */
    private isTargetAbovePlatform(): boolean {
        if (!this.platforms || this.targetX === null || this.targetY === null) return false;

        const playerY = this.player.y;
        const children = this.platforms.getChildren() as Phaser.GameObjects.GameObject[];
        for (const plat of children) {
            const body = plat.body as Phaser.Physics.Arcade.StaticBody;
            const left = body.x;
            const right = body.x + body.width;
            const top = body.y;

            // Skip ground-level platforms (only care about raised ones)
            if (top >= playerY - 10) continue;

            // Click X within platform bounds (with margin) and click Y at or above the surface
            if (this.targetX >= left - 20 && this.targetX <= right + 20 &&
                this.targetY <= top + 20) {
                return true;
            }
        }
        return false;
    }

    /** Set click-to-move target externally (e.g., walk toward NPC before jumping) */
    setTarget(x: number, y: number): void {
        this.targetX = x;
        this.targetY = y;
    }

    update(): void {
        // Block all input during locked states (combining/splitting animation)
        if (this.stateMachine?.isLocked) {
            const body = this.player.body as Phaser.Physics.Arcade.Body;
            body.setVelocityX(0);
            return;
        }

        // Split key (S) -- request split if not locked
        if (Phaser.Input.Keyboard.JustDown(this.splitKey)) {
            EventBus.emit('split-requested');
        }

        const body = this.player.body as Phaser.Physics.Arcade.Body;

        // Movement priority: keyboard > click-to-move > idle
        if (this.cursors.left.isDown) {
            body.setVelocityX(-WALK_SPEED);
            this.targetX = null;
            this.targetY = null;
            this.player.setFlipX(true);
        } else if (this.cursors.right.isDown) {
            body.setVelocityX(WALK_SPEED);
            this.targetX = null;
            this.targetY = null;
            this.player.setFlipX(false);
        } else if (this.targetX !== null) {
            // Click-to-move
            const dx = this.targetX - this.player.x;

            if (Math.abs(dx) < ARRIVAL_THRESHOLD) {
                body.setVelocityX(0);
                this.targetX = null;
                this.targetY = null;
            } else {
                body.setVelocityX(dx > 0 ? WALK_SPEED : -WALK_SPEED);
                this.player.setFlipX(dx < 0);
            }
        } else {
            body.setVelocityX(0);
        }

        // Jump (manual) -- up arrow or spacebar while on floor
        const jumpPressed = this.cursors.up.isDown || this.spaceKey.isDown;

        if (jumpPressed && body.onFloor()) {
            body.setVelocityY(-JUMP_VELOCITY);
            // Keyboard jump cancels click-to-move (manual override)
            this.targetX = null;
            this.targetY = null;
        }

        // Auto-jump (click-to-move only): walls, platforms, and gaps
        if (this.targetX !== null && body.onFloor()) {
            const movingRight = body.velocity.x > 0;
            const movingLeft = body.velocity.x < 0;

            // Wall auto-jump: jump when walking into a solid wall
            if ((movingRight && body.blocked.right) || (movingLeft && body.blocked.left)) {
                body.setVelocityY(-JUMP_VELOCITY);
            }

            // Platform auto-jump: only if click is above a raised platform's X range
            // One-way platforms have no side collision, so player walks under them —
            // jump up through the platform from below to land on top
            if (this.targetY !== null && this.isTargetAbovePlatform()) {
                const heightDiff = this.player.y - this.targetY;
                if (heightDiff > 30) {
                    const horizDist = Math.abs(this.targetX - this.player.x);
                    if (horizDist < 80) {
                        body.setVelocityY(-JUMP_VELOCITY);
                    }
                }
            }
        }

        // Gap auto-jump: detect walking off an edge during click-to-move
        // If player was on floor last frame but isn't now (and isn't already jumping),
        // they just walked off a ledge — give them an immediate jump impulse
        if (this.targetX !== null && this.wasOnFloor && !body.onFloor() && body.velocity.y >= 0) {
            // Only auto-jump if target is at same level or above (don't jump when dropping down)
            if (this.targetY === null || this.targetY <= this.player.y + 20) {
                body.setVelocityY(-JUMP_VELOCITY);
            }
        }
        this.wasOnFloor = body.onFloor();
    }

    /** Cancel any active click-to-move target */
    cancelTarget(): void {
        this.targetX = null;
        this.targetY = null;
    }

    destroy(): void {
        this.scene.input.off('pointerdown');
    }
}
