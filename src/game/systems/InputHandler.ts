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
    private stateMachine: PlayerStateMachine | null = null;

    constructor(scene: Phaser.Scene, player: PlayerBlock) {
        this.scene = scene;
        this.player = player;

        this.cursors = scene.input.keyboard!.createCursorKeys();
        this.spaceKey = scene.input.keyboard!.addKey('SPACE');
        this.splitKey = scene.input.keyboard!.addKey('S');

        scene.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
            // Block clicks during locked states (combining/splitting)
            if (this.stateMachine?.isLocked) return;
            // Use worldX for correct position in scrolling world (research Pitfall 2)
            this.targetX = pointer.worldX;
        });
    }

    setStateMachine(sm: PlayerStateMachine): void {
        this.stateMachine = sm;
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
            this.player.setFlipX(true);
        } else if (this.cursors.right.isDown) {
            body.setVelocityX(WALK_SPEED);
            this.targetX = null;
            this.player.setFlipX(false);
        } else if (this.targetX !== null) {
            // Click-to-move
            const dx = this.targetX - this.player.x;

            if (Math.abs(dx) < ARRIVAL_THRESHOLD) {
                body.setVelocityX(0);
                this.targetX = null;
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
        }

        // Auto-jump (click-to-move only): jump when walking into a wall
        if (this.targetX !== null && body.onFloor()) {
            const movingRight = body.velocity.x > 0;
            const movingLeft = body.velocity.x < 0;

            if ((movingRight && body.blocked.right) || (movingLeft && body.blocked.left)) {
                body.setVelocityY(-JUMP_VELOCITY);
            }
        }
    }

    /** Cancel any active click-to-move target */
    cancelTarget(): void {
        this.targetX = null;
    }

    destroy(): void {
        this.scene.input.off('pointerdown');
    }
}
