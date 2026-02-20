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
import { NPCPersonality } from '../systems/NPCPersonality';
import { CelebrationSystem } from '../systems/CelebrationSystem';
import { PuzzleManager } from '../managers/PuzzleManager';
import { NumberGate } from '../entities/NumberGate';
import { ConditionalPlatform } from '../entities/ConditionalPlatform';
import { AudioManager } from '../managers/AudioManager';
import { LEVEL_DATA, LevelData } from '../data/levels';
import { EventBus } from '../EventBus';

const WORLD_HEIGHT = 768;

export class GameScene extends Phaser.Scene {
    private player!: PlayerBlock;
    private inputHandler!: InputHandler;
    private respawnSystem!: RespawnSystem;
    private platforms!: Phaser.Physics.Arcade.StaticGroup;
    private stateMachine!: PlayerStateMachine;
    private numberManager!: NumberManager;
    private actionStack!: ActionStack;
    private vfx!: VFXSystem;
    private personality!: NPCPersonality;
    private celebration!: CelebrationSystem;
    private npcGroup!: Phaser.Physics.Arcade.Group;
    private puzzleManager!: PuzzleManager;
    private audioManager!: AudioManager;
    private gates: NumberGate[] = [];
    private conditionalPlatforms: ConditionalPlatform[] = [];
    /** Current level ID */
    public levelId: number = 1;
    /** Completed levels passed through from HubScene */
    public completedLevels: number[] = [];
    private jumpTarget: NPCBlock | null = null;
    private pendingCombineTarget: NPCBlock | null = null;
    /** Track previous frame floor state for audio jump/land detection */
    private prevOnFloor: boolean = true;

    // Bound EventBus listener references for cleanup
    private onSplitRequested!: () => void;
    private onSplitChosen!: (data: { parts: [number, number] }) => void;
    private onSplitCancelled!: () => void;
    private onSplitBackToStep1!: () => void;
    private onUndoRequested!: () => void;
    private onCelebrationTriggered!: () => void;

    constructor() {
        super({ key: 'GameScene' });
    }

    init(data?: { levelId?: number; completedLevels?: number[] }): void {
        this.levelId = data?.levelId ?? 1;
        this.completedLevels = data?.completedLevels ?? [];
        // Reset per-scene state on every start/restart (research Pitfall 4)
        this.player = undefined!;
        this.inputHandler = undefined!;
        this.respawnSystem = undefined!;
        this.platforms = undefined!;
        this.stateMachine = undefined!;
        this.numberManager = undefined!;
        this.actionStack = undefined!;
        this.vfx = undefined!;
        this.personality = undefined!;
        this.celebration = undefined!;
        this.npcGroup = undefined!;
        this.puzzleManager = undefined!;
        this.audioManager = undefined!;
        this.gates = [];
        this.conditionalPlatforms = [];
        this.jumpTarget = null;
        this.pendingCombineTarget = null;
        this.wasPlayerAirborne = false;
        this.prevOnFloor = true;
    }

    create(): void {
        // Load level data
        const levelData: LevelData = LEVEL_DATA[this.levelId] ?? LEVEL_DATA[1];
        const GROUND_Y = levelData.groundY;
        const worldWidth = levelData.worldWidth;

        // Fade in from black on scene start
        this.cameras.main.fadeIn(300);

        // Generate/cache all Numberblock textures (idempotent)
        generateAllTextures(this);

        // Physics world bounds -- disable bottom so player can fall and respawn
        this.physics.world.setBounds(0, 0, worldWidth, WORLD_HEIGHT);
        this.physics.world.setBoundsCollision(true, true, true, false);

        // --- Background decorations (behind everything) ---
        createBackground(this, worldWidth, WORLD_HEIGHT);

        // --- Platforms ---
        this.platforms = this.physics.add.staticGroup();

        // Build ground from level data
        const groundHeight = WORLD_HEIGHT - GROUND_Y;
        const gaps = levelData.groundGaps ?? [];

        if (gaps.length === 0) {
            // Full-width ground, no gaps
            const ground = this.add.rectangle(
                worldWidth / 2, GROUND_Y + groundHeight / 2,
                worldWidth, groundHeight, 0x55aa55
            );
            this.physics.add.existing(ground, true);
            this.platforms.add(ground);
            this.add.rectangle(worldWidth / 2, GROUND_Y, worldWidth, 3, 0x449944).setDepth(0);
        } else {
            // Build ground sections around gaps
            // Sort gaps by x position
            const sortedGaps = [...gaps].sort((a, b) => a.x - b.x);

            let sectionStart = 0;
            for (const gap of sortedGaps) {
                const gapLeft = gap.x - gap.width / 2;
                const gapRight = gap.x + gap.width / 2;

                if (gapLeft > sectionStart) {
                    const sectionW = gapLeft - sectionStart;
                    const sectionCX = sectionStart + sectionW / 2;
                    const section = this.add.rectangle(
                        sectionCX, GROUND_Y + groundHeight / 2,
                        sectionW, groundHeight, 0x55aa55
                    );
                    this.physics.add.existing(section, true);
                    this.platforms.add(section);
                    this.add.rectangle(sectionCX, GROUND_Y, sectionW, 3, 0x449944).setDepth(0);
                }
                sectionStart = gapRight;
            }

            // Final section after last gap
            if (sectionStart < worldWidth) {
                const sectionW = worldWidth - sectionStart;
                const sectionCX = sectionStart + sectionW / 2;
                const section = this.add.rectangle(
                    sectionCX, GROUND_Y + groundHeight / 2,
                    sectionW, groundHeight, 0x55aa55
                );
                this.physics.add.existing(section, true);
                this.platforms.add(section);
                this.add.rectangle(sectionCX, GROUND_Y, sectionW, 3, 0x449944).setDepth(0);
            }
        }

        // Raised platforms from level data
        for (const pDef of levelData.platforms) {
            const plat = this.add.rectangle(pDef.x, pDef.y + 10, pDef.width, 20, 0x66bb66);
            this.physics.add.existing(plat, true);
            this.platforms.add(plat);

            // One-way platform: only collide from top
            const platBody = plat.body as Phaser.Physics.Arcade.StaticBody;
            if (pDef.oneWay !== false) {
                platBody.checkCollision.down = false;
                platBody.checkCollision.left = false;
                platBody.checkCollision.right = false;
            }

            // Dark top edge
            this.add.rectangle(pDef.x, pDef.y, pDef.width, 3, 0x449944).setDepth(0);
        }

        // --- Player ---
        this.player = new PlayerBlock(this, levelData.playerStart.x, GROUND_Y);
        this.player.setDepth(10);

        // Set starting number if not the default (3)
        if (levelData.playerStart.n !== 3) {
            this.player.setNumber(levelData.playerStart.n);
        }

        this.physics.add.collider(this.player, this.platforms);

        // --- Core systems ---
        this.stateMachine = new PlayerStateMachine();
        this.numberManager = new NumberManager();
        this.actionStack = new ActionStack();
        this.vfx = new VFXSystem(this);

        // --- Audio system ---
        this.audioManager = new AudioManager(this);

        // --- NPC Personality system ---
        this.personality = new NPCPersonality(this, this.player, this.stateMachine);

        // --- Celebration system ---
        this.celebration = new CelebrationSystem(this, this.vfx);

        // --- Input handler ---
        this.inputHandler = new InputHandler(this, this.player);
        this.inputHandler.setStateMachine(this.stateMachine);
        this.inputHandler.setPlatforms(this.platforms);

        // --- Respawn system ---
        this.respawnSystem = new RespawnSystem(this.player, WORLD_HEIGHT, this.inputHandler);

        // --- Camera ---
        this.cameras.main.setBounds(0, 0, worldWidth, WORLD_HEIGHT);
        this.cameras.main.startFollow(this.player, true, 0.1, 0.1);
        this.cameras.main.setDeadzone(200, 100);

        // --- NPC Numberblocks from level data ---
        this.npcGroup = this.physics.add.group();

        for (const npcDef of levelData.npcs) {
            const npcBlock = new NPCBlock(this, npcDef.x, GROUND_Y, npcDef.n);
            npcBlock.setDepth(5);
            this.npcGroup.add(npcBlock);
            this.personality.register(npcBlock);
        }

        // NPC colliders
        this.physics.add.collider(this.npcGroup, this.platforms);

        // Click-on-NPC to jump and combine
        this.input.on('gameobjectdown', (_pointer: Phaser.Input.Pointer, gameObject: Phaser.GameObjects.GameObject) => {
            if (gameObject instanceof NPCBlock) {
                this.handleNPCClick(gameObject);
            }
        });

        // --- NumberGates and ConditionalPlatforms from level data ---
        this.gates = [];
        this.conditionalPlatforms = [];

        for (let i = 0; i < levelData.gates.length; i++) {
            const gateDef = levelData.gates[i];

            if (gateDef.type === 'conditional-platform') {
                // Create ConditionalPlatform
                const platY = gateDef.platformY ?? (GROUND_Y - 80);
                const cp = new ConditionalPlatform(
                    this,
                    gateDef.x,
                    platY,
                    gateDef.width ?? 200,
                    gateDef.requiredNumber,
                    i
                );
                this.conditionalPlatforms.push(cp);

                // Collider between player and conditional platform
                this.physics.add.collider(this.player, cp);
            } else {
                // Create NumberGate (doorway or square)
                const gate = new NumberGate(this, gateDef.x, GROUND_Y, gateDef, i);
                this.gates.push(gate);

                // Collider between player and gate physics rect
                const physRect = gate.getPhysRect();
                this.physics.add.collider(this.player, physRect, () => {
                    gate.onPlayerCollide(this.player);
                });
            }
        }

        // --- PuzzleManager ---
        this.puzzleManager = new PuzzleManager(
            this,
            this.player,
            levelData,
            this.celebration,
            this.stateMachine,
            this.npcGroup,
            this.conditionalPlatforms,
            this.completedLevels,
            this.audioManager
        );

        // Start background music
        this.audioManager.startMusic();

        // Snapshot initial state for undo/reset
        this.actionStack.setInitialState(
            levelData.playerStart.n,
            levelData.npcs.map(npc => ({ n: npc.n, x: npc.x, y: GROUND_Y }))
        );

        // --- Launch HUD overlay scene ---
        this.scene.launch('HUDScene');

        // Emit initial player number for HUD
        EventBus.emit('player-number-changed', { number: this.player.getNumber() });

        // --- EventBus listeners for split / undo ---
        this.onSplitRequested = () => this.handleSplitRequest();
        this.onSplitChosen = (data: { parts: [number, number] }) => this.handleSplitChosen(data.parts, GROUND_Y);
        this.onSplitCancelled = () => this.stateMachine.transition('IDLE');
        this.onSplitBackToStep1 = () => this.handleSplitBackToStep1();
        this.onUndoRequested = () => this.handleUndo(GROUND_Y);

        EventBus.on('split-requested', this.onSplitRequested);
        EventBus.on('split-chosen', this.onSplitChosen);
        EventBus.on('split-cancelled', this.onSplitCancelled);
        EventBus.on('split-back-to-step1', this.onSplitBackToStep1);
        EventBus.on('undo-requested', this.onUndoRequested);

        // --- Celebration trigger (debug key) ---
        this.onCelebrationTriggered = () => this.handleCelebration(GROUND_Y);
        EventBus.on('trigger-celebration', this.onCelebrationTriggered);

        const celebKey = this.input.keyboard!.addKey('C');
        celebKey.on('down', () => {
            EventBus.emit('trigger-celebration');
        });

        // Clean up on scene shutdown (music continues -- next scene handles track switch)
        this.events.on('shutdown', () => {
            if (this.personality) {
                this.personality.destroy();
            }
            if (this.inputHandler) {
                this.inputHandler.destroy();
            }
            if (this.puzzleManager) {
                this.puzzleManager.destroy();
            }
            // Destroy gates
            for (const gate of this.gates) {
                gate.destroy();
            }
            this.gates = [];
            // Destroy conditional platforms
            for (const cp of this.conditionalPlatforms) {
                cp.destroy();
            }
            this.conditionalPlatforms = [];

            this.input.off('gameobjectdown');
            this.jumpTarget = null;
            this.pendingCombineTarget = null;
            EventBus.off('split-requested', this.onSplitRequested);
            EventBus.off('split-chosen', this.onSplitChosen);
            EventBus.off('split-cancelled', this.onSplitCancelled);
            EventBus.off('split-back-to-step1', this.onSplitBackToStep1);
            EventBus.off('undo-requested', this.onUndoRequested);
            EventBus.off('trigger-celebration', this.onCelebrationTriggered);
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

        // Play combine audio
        this.audioManager.playCombine();

        // Play VFX and unlock state when animation completes
        this.vfx.playCombineEffect(this.player, npcX, npcY, () => {
            this.stateMachine.transition('IDLE');
        });

        // Notify UI/other systems
        EventBus.emit('player-number-changed', { number: newNumber });
        EventBus.emit('undo-state-changed', { canUndo: this.actionStack.canUndo });
    }

    private static readonly JUMP_RANGE = 120; // px -- close enough to start jump arc

    /**
     * Handle clicking on an NPC: walk toward it first, then jump/arc to combine.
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

        const absDx = Math.abs(npc.x - this.player.x);

        if (absDx <= GameScene.JUMP_RANGE) {
            // Already close -- jump immediately
            this.launchCombineJump(npc);
        } else {
            // Far away -- walk toward NPC first, jump when close
            this.pendingCombineTarget = npc;
            this.inputHandler.setTarget(npc.x, npc.y);
        }
    }

    /**
     * Launch the jump arc toward an NPC for combining.
     */
    private launchCombineJump(npc: NPCBlock): void {
        this.stateMachine.transition('JUMPING_TO_COMBINE');
        this.jumpTarget = npc;
        this.pendingCombineTarget = null;

        // Cancel click-to-move
        this.inputHandler.cancelTarget();

        const body = this.player.body as Phaser.Physics.Arcade.Body;
        const dx = npc.x - this.player.x;
        const absDx = Math.abs(dx);

        // Walk toward the NPC at increased speed
        body.setVelocityX(dx > 0 ? 280 : -280);
        this.player.setFlipX(dx < 0);

        // Jump upward -- higher arc for farther targets, minimum for close ones
        const jumpVel = Math.min(550, Math.max(400, 400 + absDx * 0.15));
        body.setVelocityY(-jumpVel);
    }

    /**
     * Check if the player just landed from a jump near any NPC.
     * Combine triggers when: player was airborne, just landed, and is within proximity of an NPC.
     */
    private wasPlayerAirborne: boolean = false;

    private checkLandingCombine(): void {
        const playerBody = this.player.body as Phaser.Physics.Arcade.Body;

        // Track airborne state
        if (!playerBody.onFloor()) {
            this.wasPlayerAirborne = true;
            return;
        }

        // Player just landed
        if (!this.wasPlayerAirborne) return;
        this.wasPlayerAirborne = false;

        // Check proximity to any NPC
        const COMBINE_RANGE = 70; // pixels -- generous range for a child
        const npcs = this.npcGroup.getChildren() as NPCBlock[];
        let closest: NPCBlock | null = null;
        let closestDist = Infinity;

        for (const npc of npcs) {
            if (!npc.active) continue;
            const dist = Math.abs(this.player.x - npc.x);
            if (dist < COMBINE_RANGE && dist < closestDist) {
                closest = npc;
                closestDist = dist;
            }
        }

        if (closest) {
            this.handleCombine(closest);
        }
    }

    private handleSplitRequest(): void {
        // Guard: only split from valid states (IDLE/WALKING)
        if (!this.stateMachine.canTransition('CHOOSING_SPLIT')) return;

        // Can't split 1
        if (this.player.getNumber() < 2) return;

        this.stateMachine.transition('CHOOSING_SPLIT');

        const options = this.numberManager.getDecompositions(this.player.getNumber());

        EventBus.emit('show-split-chooser', {
            currentNumber: this.player.getNumber(),
            options,
        });
    }

    /**
     * Re-show the split chooser (Step 1) when the user clicks "Back" from Step 2.
     */
    private handleSplitBackToStep1(): void {
        if (this.stateMachine.current !== 'CHOOSING_SPLIT') return;

        const options = this.numberManager.getDecompositions(this.player.getNumber());

        EventBus.emit('show-split-chooser', {
            currentNumber: this.player.getNumber(),
            options,
        });
    }

    private handleSplitChosen(parts: [number, number], groundY: number): void {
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
            npcY: groundY,
        });

        // Update player to the kept number
        this.player.setNumber(keepNumber);

        // Play split audio
        this.audioManager.playSplit();

        // Spawn NPC with the other number
        const npcBlock = new NPCBlock(this, spawnX, groundY, spawnNumber);
        npcBlock.setDepth(5);
        this.npcGroup.add(npcBlock);
        this.physics.add.collider(npcBlock, this.platforms);
        this.personality.register(npcBlock);

        // Play split VFX and return to IDLE when done
        this.vfx.playSplitEffect(this.player.x, this.player.y, () => {
            this.stateMachine.transition('IDLE');
        });

        // Notify UI
        EventBus.emit('player-number-changed', { number: keepNumber });
        EventBus.emit('undo-state-changed', { canUndo: this.actionStack.canUndo });
    }

    private handleUndo(_groundY: number): void {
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
            this.personality.register(npcBlock);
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

    private handleCelebration(groundY: number): void {
        if (!this.stateMachine.canTransition('CELEBRATING')) return;
        this.stateMachine.transition('CELEBRATING');

        this.celebration.playCelebration(
            {
                npcs: this.npcGroup.getChildren() as NPCBlock[],
                player: this.player,
                revealNumber: 4,
                revealX: this.player.x + 150,
                revealY: groundY,
            },
            () => {
                this.stateMachine.transition('IDLE');
            }
        );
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
        if (this.personality) {
            this.personality.update();
        }

        // Check puzzle goal
        if (this.puzzleManager && this.player) {
            this.puzzleManager.checkGoalReached(this.player.x);
        }

        // Check if player has walked close enough to pending NPC combine target
        if (this.pendingCombineTarget) {
            if (!this.pendingCombineTarget.active) {
                // NPC was destroyed while walking toward it
                this.pendingCombineTarget = null;
            } else {
                const dist = Math.abs(this.player.x - this.pendingCombineTarget.x);
                if (dist <= GameScene.JUMP_RANGE) {
                    this.launchCombineJump(this.pendingCombineTarget);
                }
            }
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

            // If player landed -- checkLandingCombine will handle combining if in range
            if (body.onFloor() && body.velocity.y >= 0) {
                this.jumpTarget = null;
                if (this.stateMachine.current === 'JUMPING_TO_COMBINE') {
                    this.stateMachine.transition('IDLE');
                }
            }
        } else if (this.jumpTarget && !this.jumpTarget.active) {
            // NPC was destroyed during jump
            this.jumpTarget = null;
            if (this.stateMachine.current === 'JUMPING_TO_COMBINE') {
                this.stateMachine.transition('IDLE');
            }
        }

        // Check if player just landed from a jump near any NPC (combine trigger)
        if (this.player && this.npcGroup) {
            this.checkLandingCombine();
        }

        // --- Audio: jump/land detection ---
        if (this.player && this.audioManager) {
            const body = this.player.body as Phaser.Physics.Arcade.Body;
            const onFloor = body.onFloor();

            if (this.prevOnFloor && !onFloor && body.velocity.y < 0) {
                // Just left the ground with upward velocity = jump
                this.audioManager.playJump();
            } else if (!this.prevOnFloor && onFloor) {
                // Just touched the ground = land
                this.audioManager.playLand();
            }

            this.prevOnFloor = onFloor;
        }
    }
}
