import Phaser from 'phaser';
import { generateAllTextures } from '../rendering/NumberBlockRenderer';
import { createBackground } from '../rendering/BackgroundRenderer';
import { PlayerBlock } from '../entities/PlayerBlock';
import { InputHandler } from '../systems/InputHandler';
import { RespawnSystem } from '../systems/RespawnSystem';
import { PlayerStateMachine } from '../systems/PlayerStateMachine';
import { NPCBlock } from '../entities/NPCBlock';
import { NumberManager } from '../managers/NumberManager';
import { ActionStack } from '../managers/ActionStack';
import { VFXSystem } from '../rendering/VFXSystem';
import { EventBus } from '../EventBus';

const WORLD_WIDTH = 3200;
const WORLD_HEIGHT = 768;
const GROUND_Y = 700;

export class GameScene extends Phaser.Scene {
    private player!: PlayerBlock;
    private inputHandler!: InputHandler;
    private respawnSystem!: RespawnSystem;
    private platforms!: Phaser.Physics.Arcade.StaticGroup;
    private stateMachine!: PlayerStateMachine;
    private numberManager!: NumberManager;
    private actionStack!: ActionStack;
    private vfx!: VFXSystem;
    private npcGroup!: Phaser.Physics.Arcade.Group;
    private jumpTarget: NPCBlock | null = null; // NPC we're jumping toward for combine

    // Bound EventBus listener references for cleanup
    private onSplitRequested!: () => void;
    private onSplitChosen!: (data: { parts: [number, number] }) => void;
    private onSplitCancelled!: () => void;
    private onSplitBackToStep1!: () => void;
    private onUndoRequested!: () => void;
    private onResetRequested!: () => void;

    constructor() {
        super({ key: 'GameScene' });
    }

    init(): void {
        // Reset per-scene state on every start/restart (research Pitfall 4)
        this.player = undefined!;
        this.inputHandler = undefined!;
        this.respawnSystem = undefined!;
        this.platforms = undefined!;
        this.stateMachine = undefined!;
        this.numberManager = undefined!;
        this.actionStack = undefined!;
        this.vfx = undefined!;
        this.npcGroup = undefined!;
        this.jumpTarget = null;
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

        // --- Core systems ---
        this.stateMachine = new PlayerStateMachine();
        this.numberManager = new NumberManager();
        this.actionStack = new ActionStack();
        this.vfx = new VFXSystem(this);

        // --- Input handler ---
        this.inputHandler = new InputHandler(this, this.player);
        this.inputHandler.setStateMachine(this.stateMachine);

        // --- Respawn system ---
        this.respawnSystem = new RespawnSystem(this.player, WORLD_HEIGHT, this.inputHandler);

        // --- Camera ---
        this.cameras.main.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
        this.cameras.main.startFollow(this.player, true, 0.1, 0.1);
        this.cameras.main.setDeadzone(200, 100);

        // --- NPC Numberblocks (physics-enabled for combine) ---
        const npcDefinitions = [
            { n: 1, x: 400 },
            { n: 2, x: 900 },
            { n: 4, x: 1500 },
            { n: 5, x: 2200 },
        ];

        this.npcGroup = this.physics.add.group();

        for (const npc of npcDefinitions) {
            const npcBlock = new NPCBlock(this, npc.x, GROUND_Y, npc.n);
            npcBlock.setDepth(5);
            this.npcGroup.add(npcBlock);
        }

        // NPC colliders (no overlap -- combine is now triggered by landing on top)
        this.physics.add.collider(this.npcGroup, this.platforms);

        // Click-on-NPC to jump and combine
        this.input.on('gameobjectdown', (_pointer: Phaser.Input.Pointer, gameObject: Phaser.GameObjects.GameObject) => {
            if (gameObject instanceof NPCBlock) {
                this.handleNPCClick(gameObject);
            }
        });

        // Snapshot initial state for undo/reset
        this.actionStack.setInitialState(
            this.player.getNumber(),
            npcDefinitions.map(npc => ({ n: npc.n, x: npc.x, y: GROUND_Y }))
        );

        // --- Launch HUD overlay scene ---
        this.scene.launch('HUDScene');

        // Emit initial player number for HUD
        EventBus.emit('player-number-changed', { number: this.player.getNumber() });

        // --- EventBus listeners for split / undo / reset ---
        this.onSplitRequested = () => this.handleSplitRequest();
        this.onSplitChosen = (data: { parts: [number, number] }) => this.handleSplitChosen(data.parts);
        this.onSplitCancelled = () => this.stateMachine.transition('IDLE');
        this.onSplitBackToStep1 = () => this.handleSplitBackToStep1();
        this.onUndoRequested = () => this.handleUndo();
        this.onResetRequested = () => this.handleReset();

        EventBus.on('split-requested', this.onSplitRequested);
        EventBus.on('split-chosen', this.onSplitChosen);
        EventBus.on('split-cancelled', this.onSplitCancelled);
        EventBus.on('split-back-to-step1', this.onSplitBackToStep1);
        EventBus.on('undo-requested', this.onUndoRequested);
        EventBus.on('reset-requested', this.onResetRequested);

        // Clean up on scene shutdown
        this.events.on('shutdown', () => {
            if (this.inputHandler) {
                this.inputHandler.destroy();
            }
            this.input.off('gameobjectdown');
            this.jumpTarget = null;
            EventBus.off('split-requested', this.onSplitRequested);
            EventBus.off('split-chosen', this.onSplitChosen);
            EventBus.off('split-cancelled', this.onSplitCancelled);
            EventBus.off('split-back-to-step1', this.onSplitBackToStep1);
            EventBus.off('undo-requested', this.onUndoRequested);
            EventBus.off('reset-requested', this.onResetRequested);
            this.scene.stop('HUDScene');
        });
    }

    private handleCombine(npc: NPCBlock): void {
        // Guard: only combine from valid states (IDLE/WALKING/JUMPING_TO_COMBINE)
        if (!this.stateMachine.canTransition('COMBINING')) return;

        // Clear jump target
        this.jumpTarget = null;

        const playerNum = this.player.getNumber();
        const npcNum = npc.getNumber();

        // Block combine if result would exceed 20 -- shake NPC as feedback
        if (!this.numberManager.canCombine(playerNum, npcNum)) {
            this.tweens.add({
                targets: npc,
                x: { from: npc.x - 3, to: npc.x + 3 },
                duration: 50,
                yoyo: true,
                repeat: 3,
                onComplete: () => {
                    npc.x = Math.round(npc.x); // snap back to clean position
                },
            });
            return;
        }

        // Lock state -- no further input or combines during animation
        this.stateMachine.transition('COMBINING');

        // Stop player movement on combine
        const playerBody = this.player.body as Phaser.Physics.Arcade.Body;
        playerBody.setVelocityX(0);
        playerBody.setVelocityY(0);

        const newNumber = this.numberManager.combine(playerNum, npcNum);

        // Record action for undo
        this.actionStack.push({
            type: 'combine',
            playerBefore: playerNum,
            playerAfter: newNumber,
            npcNumber: npcNum,
            npcX: npc.x,
            npcY: npc.y,
        });

        // Save NPC position before destroying
        const npcX = npc.x;
        const npcY = npc.y;

        // Destroy the NPC (removes from group, kills numberling)
        npc.destroy();

        // Transform the player to the new number
        this.player.setNumber(newNumber);

        // Play VFX and unlock state when animation completes
        this.vfx.playCombineEffect(this.player, npcX, npcY, () => {
            this.stateMachine.transition('IDLE');
        });

        // Notify UI/other systems
        EventBus.emit('player-number-changed', { number: newNumber });
        EventBus.emit('undo-state-changed', { canUndo: this.actionStack.canUndo });
    }

    /**
     * Handle clicking on an NPC: make the player jump/arc toward the NPC to land on top.
     */
    private handleNPCClick(npc: NPCBlock): void {
        // Guard: only from IDLE/WALKING states
        if (!this.stateMachine.canTransition('JUMPING_TO_COMBINE')) return;

        // Block if result would exceed 20
        const playerNum = this.player.getNumber();
        const npcNum = npc.getNumber();
        if (!this.numberManager.canCombine(playerNum, npcNum)) {
            // Shake feedback
            this.tweens.add({
                targets: npc,
                x: { from: npc.x - 3, to: npc.x + 3 },
                duration: 50,
                yoyo: true,
                repeat: 3,
                onComplete: () => { npc.x = Math.round(npc.x); },
            });
            return;
        }

        this.stateMachine.transition('JUMPING_TO_COMBINE');
        this.jumpTarget = npc;

        // Cancel any click-to-move target in input handler
        this.inputHandler.cancelTarget();

        const body = this.player.body as Phaser.Physics.Arcade.Body;

        // Calculate horizontal distance and jump arc
        const dx = npc.x - this.player.x;
        const absDx = Math.abs(dx);

        // Walk toward the NPC at increased speed
        const jumpSpeed = 280;
        body.setVelocityX(dx > 0 ? jumpSpeed : -jumpSpeed);
        this.player.setFlipX(dx < 0);

        // Jump upward -- higher arc for farther targets, minimum for close ones
        const jumpVel = Math.min(550, Math.max(400, 400 + absDx * 0.15));
        body.setVelocityY(-jumpVel);
    }

    /**
     * Check if player is landing on top of any NPC (called every frame).
     * Combine triggers when: player is falling, player bottom overlaps NPC top region.
     */
    private checkTopCollision(): void {
        const playerBody = this.player.body as Phaser.Physics.Arcade.Body;

        // Only check when player is falling downward
        if (playerBody.velocity.y <= 0) return;

        const npcs = this.npcGroup.getChildren() as NPCBlock[];
        for (const npc of npcs) {
            if (!npc.active) continue;

            const npcBody = npc.body as Phaser.Physics.Arcade.Body;

            // Player bottom (feet)
            const playerBottom = playerBody.y + playerBody.height;
            // NPC top
            const npcTop = npcBody.y;
            // NPC bottom (for vertical range check)
            const npcMidY = npcBody.y + npcBody.height * 0.5;

            // Horizontal overlap: player center must be within NPC body width (with tolerance)
            const playerCenterX = playerBody.x + playerBody.width / 2;
            const npcLeft = npcBody.x - 10;  // 10px tolerance
            const npcRight = npcBody.x + npcBody.width + 10;
            const horizontalOverlap = playerCenterX >= npcLeft && playerCenterX <= npcRight;

            // Vertical check: player bottom is within the top portion of the NPC
            const verticalHit = playerBottom >= npcTop && playerBottom <= npcMidY;

            if (horizontalOverlap && verticalHit) {
                this.handleCombine(npc);
                return; // Only combine with one NPC per frame
            }
        }
    }

    private handleSplitRequest(): void {
        // Guard: only split from valid states (IDLE/WALKING)
        if (!this.stateMachine.canTransition('CHOOSING_SPLIT')) return;

        // Can't split 1
        if (this.player.getNumber() < 2) return;

        this.stateMachine.transition('CHOOSING_SPLIT');

        const options = this.numberManager.getDecompositions(this.player.getNumber(), 3);

        EventBus.emit('show-split-chooser', {
            currentNumber: this.player.getNumber(),
            options,
        });
    }

    /**
     * Re-show the split chooser (Step 1) when the user clicks "Back" from Step 2.
     * The state machine is still in CHOOSING_SPLIT, so we just re-emit the options.
     */
    private handleSplitBackToStep1(): void {
        if (this.stateMachine.current !== 'CHOOSING_SPLIT') return;

        const options = this.numberManager.getDecompositions(this.player.getNumber(), 3);

        EventBus.emit('show-split-chooser', {
            currentNumber: this.player.getNumber(),
            options,
        });
    }

    private handleSplitChosen(parts: [number, number]): void {
        if (!this.stateMachine.transition('SPLITTING')) return;

        const [keepNumber, spawnNumber] = parts;
        const spawnX = this.player.x + 80;

        // Record action for undo
        this.actionStack.push({
            type: 'split',
            playerBefore: this.player.getNumber(),
            playerAfter: keepNumber,
            npcNumber: spawnNumber,
            npcX: spawnX,
            npcY: GROUND_Y,
        });

        // Update player to the kept number
        this.player.setNumber(keepNumber);

        // Spawn NPC with the other number
        const npcBlock = new NPCBlock(this, spawnX, GROUND_Y, spawnNumber);
        npcBlock.setDepth(5);
        this.npcGroup.add(npcBlock);
        this.physics.add.collider(npcBlock, this.platforms);

        // Play split VFX and return to IDLE when done
        this.vfx.playSplitEffect(this.player.x, this.player.y, () => {
            this.stateMachine.transition('IDLE');
        });

        // Notify UI
        EventBus.emit('player-number-changed', { number: keepNumber });
        EventBus.emit('undo-state-changed', { canUndo: this.actionStack.canUndo });
    }

    private handleUndo(): void {
        // Guard: can't undo if nothing to undo or during animations
        if (!this.actionStack.canUndo || this.stateMachine.isLocked) return;

        const action = this.actionStack.pop()!;

        if (action.type === 'combine') {
            // Undo combine: restore player to before, recreate the consumed NPC
            this.player.setNumber(action.playerBefore);

            const npcBlock = new NPCBlock(this, action.npcX, action.npcY, action.npcNumber);
            npcBlock.setDepth(5);
            this.npcGroup.add(npcBlock);
            this.physics.add.collider(npcBlock, this.platforms);
        } else if (action.type === 'split') {
            // Undo split: find and destroy the spawned NPC, restore player
            const children = this.npcGroup.getChildren() as NPCBlock[];
            for (const child of children) {
                if (
                    child.getNumber() === action.npcNumber &&
                    Math.abs(child.x - action.npcX) < 100 &&
                    child.active
                ) {
                    child.destroy();
                    break;
                }
            }
            this.player.setNumber(action.playerBefore);
        }

        EventBus.emit('player-number-changed', { number: action.playerBefore });
        EventBus.emit('undo-state-changed', { canUndo: this.actionStack.canUndo });
    }

    private handleReset(): void {
        // Guard: can't reset during animations
        if (this.stateMachine.isLocked) return;

        // Destroy all current NPCs
        this.npcGroup.clear(true, true);

        // Get initial state
        const initial = this.actionStack.getInitialState();
        if (!initial) return;

        // Restore player number
        this.player.setNumber(initial.playerNumber);

        // Recreate all initial NPCs
        for (const npcDef of initial.npcs) {
            const npcBlock = new NPCBlock(this, npcDef.x, npcDef.y, npcDef.n);
            npcBlock.setDepth(5);
            this.npcGroup.add(npcBlock);
            this.physics.add.collider(npcBlock, this.platforms);
        }

        // Clear the action stack
        this.actionStack.clear();

        // Notify UI
        EventBus.emit('player-number-changed', { number: initial.playerNumber });
        EventBus.emit('undo-state-changed', { canUndo: false });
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

        // Check for jump-to-combine arc tracking
        if (this.jumpTarget && this.jumpTarget.active) {
            const body = this.player.body as Phaser.Physics.Arcade.Body;
            // Steer horizontally toward the NPC during the jump arc
            const dx = this.jumpTarget.x - this.player.x;
            if (Math.abs(dx) > 5) {
                body.setVelocityX(dx > 0 ? 280 : -280);
                this.player.setFlipX(dx < 0);
            } else {
                body.setVelocityX(0);
            }

            // If player landed on the ground without hitting the NPC, cancel
            if (body.onFloor() && body.velocity.y >= 0) {
                this.jumpTarget = null;
                this.stateMachine.transition('IDLE');
            }
        } else if (this.jumpTarget && !this.jumpTarget.active) {
            // NPC was destroyed (e.g., by reset) during jump
            this.jumpTarget = null;
            if (this.stateMachine.current === 'JUMPING_TO_COMBINE') {
                this.stateMachine.transition('IDLE');
            }
        }

        // Check if player is landing on top of any NPC (combine trigger)
        if (this.player && this.npcGroup) {
            this.checkTopCollision();
        }
    }
}
