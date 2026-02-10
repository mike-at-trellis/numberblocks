# Phase 2: Core Mechanics - Research

**Researched:** 2026-02-10
**Domain:** Combine/split mechanics, state machine, NPC entities, undo/reset, particle VFX, HUD overlay, split chooser UI -- all within Phaser 3.90.0 Arcade Physics
**Confidence:** HIGH

## Summary

Phase 2 transforms the walking Numberblock from Phase 1 into a game with its central mechanic: combining with NPC Numberblocks (addition) and splitting apart (subtraction). This requires NPC entities with physics bodies and overlap detection, a state machine to orchestrate multi-step animation sequences without race conditions, a body-swap approach for combine/split (destroy old sprite, create new sprite with the correct texture), an undo/reset stack using the command/memento pattern, particle effects for visual feedback, a HUD overlay scene displaying the player's current number, and a split chooser UI showing visual block arrangements.

The existing codebase from Phase 1 provides a solid foundation: texture-cached Numberblock sprites for numbers 1-20 (`NumberBlockRenderer.ts`), a `PlayerBlock` class extending `Phaser.Physics.Arcade.Sprite` with `setNumber()` that already handles texture swaps and scaling, `numberblocks.ts` data with colors/layouts for 1-20, an `EventBus` singleton for cross-scene communication, and an `InputHandler` with a clean priority chain. The combine mechanic can leverage the existing `PlayerBlock.setNumber()` method directly. NPC Numberblocks need to be promoted from the current decorative sprites (in `GameScene.ts`) to physics-enabled entities with overlap detection.

The critical technical risks are: (1) the animation state machine -- without it, combine/split animations will create race conditions and allow double-triggers; (2) the body-swap timing during combine/split -- the physics body offset must be recalculated after `setNumber()` changes the texture, and the player must be re-grounded; (3) the split chooser UI must use 80x80px+ click targets showing visual block arrangements, not text -- this is a child UX requirement, not optional polish.

**Primary recommendation:** Build the state machine first, then layer combine, split, undo, VFX, and HUD on top. The state machine is the architecture; everything else is implementation detail that slots into specific states.

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Phaser 3 | 3.90.0 | Game engine (already installed) | Final Phaser 3 release. All Phase 2 features use built-in Phaser systems: Arcade Physics overlap, TweenChain, ParticleEmitter, parallel Scenes. No additional libraries needed. **Confidence: HIGH** |
| Arcade Physics | (bundled) | Overlap detection for combine trigger, NPC collision | Already configured from Phase 1. `physics.add.overlap()` detects player-NPC intersection without separation. **Confidence: HIGH** |
| TweenChain | (bundled) | Sequenced combine/split animations | Built into Phaser since 3.60.0. Plays tweens in order, auto-destroys on completion. Replaces the old Timeline API. **Confidence: HIGH** |
| ParticleEmitter | (bundled) | Combine/split/solve particle effects | Modern API (3.60+) -- `this.add.particles(x, y, texture, config)` returns emitter directly on the display list. No ParticleEmitterManager. **Confidence: HIGH** |
| Parallel Scenes | (bundled) | HUD overlay via `scene.launch()` | Phaser scenes with no camera background color are transparent by default. HUD scene runs on top of GameScene. **Confidence: HIGH** |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| EventBus | (already exists) | Cross-scene communication | Player number changes, split requests, undo triggers. Already implemented as `new Phaser.Events.EventEmitter()` singleton. |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Custom state machine | xstate library | xstate is powerful but heavy for 5 states. A simple class with a transition table is sufficient and has zero dependencies. |
| Command pattern undo | Full memento snapshots | Memento captures entire game state which is overkill. Command pattern stores only the delta (what changed) and how to reverse it. |
| Parallel HUD scene | In-scene HUD with `setScrollFactor(0)` | ScrollFactor(0) works but mixes gameplay and UI in one scene. Parallel scene is cleaner and matches the architecture research recommendation. |

**Installation:**
```bash
# No new packages needed -- all features are built into Phaser 3.90.0
```

## Architecture Patterns

### Recommended Project Structure (Phase 2 additions)
```
src/game/
  entities/
    PlayerBlock.ts          # (existing) -- add state machine integration
    NPCBlock.ts             # NEW: Physics-enabled NPC Numberblock
  managers/
    NumberManager.ts        # NEW: Pure combine/split math logic (no Phaser dependency)
    ActionStack.ts          # NEW: Undo/reset command stack
  systems/
    InputHandler.ts         # (existing) -- add split trigger, undo/reset keybinds
    RespawnSystem.ts        # (existing) -- unchanged
    PlayerStateMachine.ts   # NEW: Player state machine (IDLE, WALKING, COMBINING, SPLITTING)
  rendering/
    NumberBlockRenderer.ts  # (existing) -- add particle texture generation
    VFXSystem.ts            # NEW: Particle effects for combine/split/solve
  ui/
    HUDScene.ts             # NEW: Parallel scene for current number, undo/reset buttons
    SplitChooser.ts         # NEW: Visual decomposition picker (block arrangements)
  scenes/
    GameScene.ts            # (existing) -- add NPC spawning, overlap detection, state machine wiring
    StartScene.ts           # (existing) -- unchanged
  data/
    numberblocks.ts         # (existing) -- unchanged (already has 1-20 data)
```

### Pattern 1: Player State Machine
**What:** Explicit finite state machine controlling what the player can do at any moment. States: `IDLE`, `WALKING`, `COMBINING`, `SPLITTING`, `CHOOSING_SPLIT`. Only certain transitions are allowed. Input is locked during `COMBINING` and `SPLITTING` states.
**When to use:** Always. Every player action (move, combine, split) checks the current state before executing.
**Why:** Without this, race conditions emerge: player presses split while a combine animation plays; player walks off a ledge during combine; two NPCs trigger combine simultaneously. The state machine prevents all of these by design.

```typescript
// Source: Ourcade state pattern adapted for this project's needs
type PlayerState = 'IDLE' | 'WALKING' | 'COMBINING' | 'SPLITTING' | 'CHOOSING_SPLIT';

const TRANSITIONS: Record<PlayerState, PlayerState[]> = {
    IDLE:           ['WALKING', 'COMBINING', 'CHOOSING_SPLIT'],
    WALKING:        ['IDLE', 'COMBINING', 'CHOOSING_SPLIT'],
    COMBINING:      ['IDLE'],          // Only returns to IDLE after animation completes
    SPLITTING:      ['IDLE'],          // Only returns to IDLE after animation completes
    CHOOSING_SPLIT: ['SPLITTING', 'IDLE'],  // Choose or cancel
};

class PlayerStateMachine {
    private state: PlayerState = 'IDLE';

    canTransition(to: PlayerState): boolean {
        return TRANSITIONS[this.state].includes(to);
    }

    transition(to: PlayerState): boolean {
        if (!this.canTransition(to)) return false;
        this.state = to;
        return true;
    }

    get current(): PlayerState { return this.state; }
    get isLocked(): boolean { return this.state === 'COMBINING' || this.state === 'SPLITTING'; }
}
```

### Pattern 2: Body-Swap Combine (NOT Resize)
**What:** When the player combines with an NPC, the approach is: (1) lock input via state machine, (2) play walk-toward animation, (3) destroy the NPC sprite, (4) call `PlayerBlock.setNumber(newNumber)` which swaps the texture and recalculates body offset, (5) play combine VFX (particles + scale tween), (6) push to undo stack, (7) return to IDLE state.
**When to use:** Every combine action.
**Why:** The existing `PlayerBlock.setNumber()` already handles texture swap, body offset recalculation, scaling, and numberling update. This is a body-swap approach (change the texture on the existing sprite) rather than destroying and recreating the player sprite, which would lose physics state and require re-registering colliders.

```typescript
// PlayerBlock.setNumber() already exists and handles:
// 1. this.setTexture('numberblock-' + n)
// 2. body.setOffset((this.width - BODY_W) / 2, this.height - BODY_H)
// 3. Scale adjustment for MAX_DISPLAY_HEIGHT
// 4. Numberling text update

// Combine flow in GameScene:
handleCombine(npc: NPCBlock): void {
    if (!this.stateMachine.transition('COMBINING')) return;

    const newNumber = this.numberManager.combine(
        this.player.getNumber(), npc.getNumber()
    );
    if (newNumber > 20) {
        this.stateMachine.transition('IDLE');
        return; // Cannot combine beyond 20
    }

    // Push undo snapshot BEFORE changing state
    this.actionStack.pushCombine(
        this.player.getNumber(), npc.getNumber(), npc.x, npc.y
    );

    // Destroy NPC
    npc.destroy();

    // Update player
    this.player.setNumber(newNumber);

    // Play combine VFX
    this.vfx.playCombineEffect(this.player.x, this.player.y, () => {
        this.stateMachine.transition('IDLE');
    });

    // Notify HUD
    EventBus.emit('player-number-changed', { number: newNumber });
}
```

### Pattern 3: Pure NumberManager (No Phaser Dependency)
**What:** All combine/split math in a plain TypeScript class. Answers: "What is 3 + 4?", "What are the valid decompositions of 7?", "Is 15 + 6 > 20?"
**When to use:** Every combine/split operation queries this class first.
**Why:** Unit-testable without running Phaser. The core game mechanic must be correct, and testability ensures it.

```typescript
class NumberManager {
    private readonly MAX_NUMBER = 20;

    combine(a: number, b: number): number {
        return a + b;
    }

    canCombine(a: number, b: number): boolean {
        return a + b <= this.MAX_NUMBER;
    }

    /** Returns 2-3 visual decomposition options for the split chooser */
    getDecompositions(n: number, maxOptions: number = 3): [number, number][] {
        if (n < 2) return [];
        const all: [number, number][] = [];
        for (let i = 1; i <= Math.floor(n / 2); i++) {
            all.push([i, n - i]);
        }
        // Select evenly spaced options if more than maxOptions
        if (all.length <= maxOptions) return all;
        const step = (all.length - 1) / (maxOptions - 1);
        const selected: [number, number][] = [];
        for (let j = 0; j < maxOptions; j++) {
            selected.push(all[Math.round(j * step)]);
        }
        return selected;
    }
}
```

### Pattern 4: Command Pattern Undo Stack
**What:** Each combine/split action is recorded as a reversible command. Undo pops the stack and restores the previous state. Reset replays all undos.
**When to use:** Every combine and split operation pushes to the stack. Undo button pops one. Reset button clears the stack and restores initial state.
**Why:** The no-failure design requires that a child can always get unstuck. Without undo, wrong combines create dead-end states.

```typescript
interface GameAction {
    type: 'combine' | 'split';
    // Combine: player was `playerBefore`, ate NPC `npcNumber` at (npcX, npcY)
    // Split: player was `playerBefore`, split into `playerAfter` + NPC `npcNumber` at (npcX, npcY)
    playerBefore: number;
    playerAfter: number;
    npcNumber: number;
    npcX: number;
    npcY: number;
}

class ActionStack {
    private stack: GameAction[] = [];
    private initialState: { playerNumber: number; npcs: Array<{n: number; x: number; y: number}> };

    push(action: GameAction): void {
        this.stack.push(action);
    }

    pop(): GameAction | undefined {
        return this.stack.pop();
    }

    clear(): void {
        this.stack.length = 0;
    }

    get canUndo(): boolean {
        return this.stack.length > 0;
    }
}
```

### Pattern 5: Parallel HUD Scene
**What:** A `HUDScene` launched via `scene.launch('HUDScene')` from GameScene. Renders on top of the game with a transparent background. Displays: current number (large), undo button (circular arrow icon), reset button (refresh icon), home button (house icon). Listens to EventBus for state changes.
**When to use:** Always running while GameScene is active.
**Why:** HUD elements must not scroll with the camera. A parallel scene with its own camera is the cleanest Phaser pattern for this.

```typescript
// Phaser scenes have transparent backgrounds by default.
// No special camera setup needed.
class HUDScene extends Phaser.Scene {
    constructor() {
        super({ key: 'HUDScene' });
    }

    create(): void {
        // Current number display (top-left)
        this.numberDisplay = this.add.text(20, 20, '3', {
            fontSize: '48px', fontFamily: 'Arial Black',
            color: '#ffffff', stroke: '#333333', strokeThickness: 6
        });

        // Undo button (bottom-right) -- 60x60px minimum
        this.undoButton = this.createIconButton(
            this.scale.width - 80, this.scale.height - 50,
            'undo-icon', () => EventBus.emit('undo-requested')
        );

        // Reset button
        this.resetButton = this.createIconButton(
            this.scale.width - 140, this.scale.height - 50,
            'reset-icon', () => EventBus.emit('reset-requested')
        );

        // Listen for state changes
        EventBus.on('player-number-changed', (data: { number: number }) => {
            this.numberDisplay.setText(String(data.number));
        });

        this.events.on('shutdown', () => {
            EventBus.off('player-number-changed');
        });
    }
}
```

### Pattern 6: Split Chooser UI
**What:** When the player triggers split, the game pauses (state = `CHOOSING_SPLIT`) and a visual overlay appears showing 2-3 decomposition options as miniature Numberblock arrangements. The child taps one to choose. Each option shows two small Numberblock sprites side by side (e.g., for 7: [4]+[3], [5]+[2], [6]+[1]). Click targets are 80x80px minimum.
**When to use:** Every split action. This is requirement UI-05.
**Why:** A 4.5-year-old cannot read "4+3" or "5+2". They need to SEE the block arrangements and tap the one they want.

```typescript
// Split chooser creates a modal overlay on the HUD scene
// Each option is a pair of mini Numberblock sprites
class SplitChooser {
    show(currentNumber: number, options: [number, number][], onChoose: (pair: [number, number]) => void): void {
        // Semi-transparent backdrop
        // For each option: render two mini Numberblock sprites side by side
        // Wrap each option pair in a large interactive container (80x80px+)
        // On tap: call onChoose with the selected pair, dismiss overlay
    }
}
```

### Anti-Patterns to Avoid
- **Boolean flags instead of state machine:** `isCombining`, `isSplitting`, `isAnimating` flags create contradictory states. Use the state machine with explicit transitions.
- **Resizing physics body in place:** Do not call `body.setSize()` during a tween animation. Wait until the animation completes, then update the body. The existing `setNumber()` handles this correctly when called at the right time.
- **Overlap callback without guard:** The `physics.add.overlap()` callback fires every frame two bodies overlap. Without a state machine guard, combine triggers repeatedly. Always check `stateMachine.canTransition('COMBINING')` before processing.
- **Modifying scene state from HUD scene:** HUD emits events (undo-requested, reset-requested). GameScene listens and handles the logic. HUD never directly modifies GameScene objects.
- **Creating particles every combine/split:** Generate particle textures once during scene creation (small colored circles via `generateTexture()`). Reuse the emitter with `emitter.explode()` at different positions.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Animation sequencing | Nested `onComplete` callbacks | `this.tweens.chain({ tweens: [...] })` | TweenChain handles sequencing, cleanup, and looping. Callbacks nest into unreadable spaghetti beyond 2 levels. |
| Particle effects | Manual sprite spawning + velocity + alpha tweening | `this.add.particles(x, y, texture, config)` with `.explode()` | ParticleEmitter handles pooling, lifecycle, gravity, alpha fade, scale ease -- all built in. |
| Overlap detection | Manual distance checks in `update()` | `this.physics.add.overlap(player, npcGroup, callback)` | Arcade Physics uses spatial hashing for broad-phase. Manual checks are O(n) per frame. |
| HUD positioning | `setScrollFactor(0)` on game objects | Parallel scene via `scene.launch('HUDScene')` | ScrollFactor(0) objects still live in the game scene's update loop and depth sorting. Parallel scene is cleaner. |
| Cross-scene communication | Direct scene references (`this.scene.get('GameScene')`) | EventBus singleton | Direct references create tight coupling. EventBus decouples sender from receiver. |

**Key insight:** Phase 2 adds zero new dependencies. Every feature (particles, tween chains, parallel scenes, overlap detection) is a built-in Phaser 3 system. The engineering challenge is wiring them together correctly through the state machine, not finding or building new tools.

## Common Pitfalls

### Pitfall 1: Overlap Callback Fires Repeatedly (CRITICAL)
**What goes wrong:** `physics.add.overlap()` fires its callback every frame that two bodies overlap. Without a guard, the combine handler triggers 30-60 times per second while the player stands on an NPC.
**Why it happens:** Overlap is a continuous check, not a one-shot event. Developers expect it to fire once like a DOM click handler.
**How to avoid:** Guard the callback with the state machine: `if (!stateMachine.canTransition('COMBINING')) return;`. The first call transitions to COMBINING, which locks out all subsequent calls until the animation completes and transitions back to IDLE.
**Warning signs:** Player number jumps from 3 to 120+ when touching an NPC. Console shows hundreds of combine log messages.

### Pitfall 2: Physics Body Misalignment After setNumber() (CRITICAL)
**What goes wrong:** After `setNumber()` changes the texture, the physics body offset may be wrong if the new texture has different dimensions. The player floats above the ground or clips through platforms.
**Why it happens:** `PlayerBlock.setNumber()` already recalculates `body.setOffset()`, but if the texture width/height changes and the sprite is mid-air or mid-tween when `setNumber()` is called, the offset calculation uses stale `this.width`/`this.height` values.
**How to avoid:** Call `setNumber()` only when the player is on the ground and all tweens have completed (i.e., at the end of the COMBINING state animation, not during it). Verify with `body.onFloor()` and re-ground the player after the swap: `this.player.y = groundY; body.setVelocityY(0);`.
**Warning signs:** Player floats 10-20px above ground after combining. Enable Arcade Physics debug overlay (`debug: true`) to see body offset.

### Pitfall 3: State Machine Bypass via Input (CRITICAL)
**What goes wrong:** The input handler continues processing keyboard/click events during COMBINING or SPLITTING states. The player walks away mid-combine or triggers a split during a combine.
**Why it happens:** `InputHandler.update()` runs every frame regardless of state. Without checking the state machine, it applies velocity even during locked states.
**How to avoid:** Add a `isLocked` check at the top of `InputHandler.update()`: `if (stateMachine.isLocked) { body.setVelocityX(0); return; }`. This stops all input processing during animation states.
**Warning signs:** Player sprite moves during combine animation. Two animations overlap visually.

### Pitfall 4: NPC Destroyed But Collider Still Active
**What goes wrong:** After combining with an NPC, the NPC sprite is destroyed but the overlap collider between player and that NPC still references it. Phaser may throw errors or the collider may silently check against a null body.
**Why it happens:** `physics.add.overlap()` returns a Collider object that holds references. Destroying the game object removes it from the display list but may not clean up the collider reference immediately.
**How to avoid:** Use a Phaser physics group for NPCs (`this.physics.add.group()`). Add NPCs to the group. Set up one overlap between player and the group: `physics.add.overlap(player, npcGroup, callback)`. When an NPC is destroyed, Phaser's group automatically handles cleanup. Alternatively, call `npc.disableBody(true, true)` instead of `npc.destroy()` to deactivate rather than destroy, making undo easier.
**Warning signs:** Console errors about null body access after combining. Undo fails because the NPC sprite no longer exists.

### Pitfall 5: Split Chooser Click Targets Too Small
**What goes wrong:** The decomposition options are rendered as small block arrangements that a 4.5-year-old cannot reliably tap. The child taps between options or misses entirely, becoming frustrated.
**Why it happens:** Developer renders options at "natural" Numberblock size (40px blocks), resulting in tiny click targets. What looks fine on a developer's screen is unusable for a preschooler.
**How to avoid:** Each decomposition option must have a minimum 80x80px interactive area (larger than the 60px minimum for other UI because this is a critical decision moment). Wrap each option in a container with a visible background/border so the child can see the click target. Space options 20px+ apart to prevent misclicks.
**Warning signs:** During playtesting, the child taps the wrong option or taps between options. The child asks for help to "press the right one."

### Pitfall 6: Undo Does Not Restore NPC Position
**What goes wrong:** After combining (player 3 + NPC 4 = player 7), undo sets the player back to 3 but does not recreate the NPC 4 at its original position. The NPC is gone forever.
**Why it happens:** The combine handler destroys the NPC sprite. Undo only reverses the player's number, forgetting to respawn the consumed NPC. This is the most common undo bug in combine mechanics.
**How to avoid:** The undo action for a combine must: (1) set player back to `playerBefore`, (2) spawn a new NPC at `(npcX, npcY)` with number `npcNumber`, (3) add the new NPC to the physics group. Store all necessary NPC restoration data in the action stack entry. Prefer `disableBody(true, true)` over `destroy()` so the NPC object can be re-enabled for undo.
**Warning signs:** After undo, the world has fewer NPCs than it started with.

### Pitfall 7: VFX Too Subtle for 4.5-Year-Old
**What goes wrong:** Combine/split effects are a brief particle puff that the child does not notice. The transformation happens but the child does not register it as a special event.
**Why it happens:** Adult developers calibrate feedback to adult perception thresholds.
**How to avoid:** Apply the "3x rule" from the pitfalls research: make effects three times more prominent than adult instincts suggest. Combine effects should include: (1) scale tween (grow briefly to 1.3x then settle), (2) particle burst (20+ particles), (3) brief color flash on the sprite. Duration should be 400-600ms, not 100ms. The child should have no doubt that something magical happened.
**Warning signs:** Child does not react to combine/split. Child does not understand that their number changed.

## Code Examples

### NPC Entity with Physics Group

```typescript
// Source: Phaser Arcade Physics group + overlap pattern
class NPCBlock extends Phaser.Physics.Arcade.Sprite {
    private value: number;
    private numberling: Phaser.GameObjects.Text;

    constructor(scene: Phaser.Scene, x: number, y: number, n: number) {
        super(scene, x, y, `numberblock-${n}`);
        this.value = n;

        scene.add.existing(this);
        scene.physics.add.existing(this);

        this.setOrigin(0.5, 1);
        this.setImmovable(true);  // NPCs don't move when player walks into them

        const body = this.body as Phaser.Physics.Arcade.Body;
        body.setSize(48, 60);
        body.setOffset((this.width - 48) / 2, this.height - 60);
        body.setAllowGravity(false);  // NPCs stand in place

        // Scale for tall numbers
        const frame = scene.textures.get(`numberblock-${n}`).get();
        if (frame.height > 120) {
            this.setScale(120 / frame.height);
        }

        // Floating numberling
        this.numberling = createNumberling(scene, x, y, n,
            Math.min(frame.height, 120));
    }

    getNumber(): number { return this.value; }

    destroy(fromScene?: boolean): void {
        if (this.numberling) {
            this.scene.tweens.killTweensOf(this.numberling);
            this.numberling.destroy();
        }
        super.destroy(fromScene);
    }
}

// In GameScene.create():
this.npcGroup = this.physics.add.group({ classType: NPCBlock });

// Spawn NPCs
for (const npcDef of npcDefinitions) {
    const npc = new NPCBlock(this, npcDef.x, GROUND_Y, npcDef.n);
    this.npcGroup.add(npc);
}

// Single overlap for all NPCs
this.physics.add.overlap(this.player, this.npcGroup, (player, npc) => {
    this.handleCombine(npc as NPCBlock);
});
```

### Combine Animation with TweenChain

```typescript
// Source: Phaser TweenChain API + ParticleEmitter
playCombineEffect(
    player: PlayerBlock,
    npcX: number, npcY: number,
    onComplete: () => void
): void {
    // Step 1: Brief scale-up "absorb" effect
    this.scene.tweens.chain({
        targets: player,
        tweens: [
            {
                scaleX: player.scaleX * 1.3,
                scaleY: player.scaleY * 1.3,
                duration: 150,
                ease: 'Back.easeOut'
            },
            {
                scaleX: player.scaleX,  // baseScale value
                scaleY: player.scaleY,
                duration: 200,
                ease: 'Bounce.easeOut'
            }
        ],
        onComplete
    });

    // Step 2: Particle burst at combine point
    this.combineEmitter.explode(20, npcX, npcY);
}
```

### Particle Texture Generation

```typescript
// Source: Phaser Graphics.generateTexture + ParticleEmitter
function generateParticleTextures(scene: Phaser.Scene): void {
    if (scene.textures.exists('particle-star')) return;

    // Small white circle for generic particles
    const gfx = scene.add.graphics();
    gfx.fillStyle(0xffffff, 1);
    gfx.fillCircle(8, 8, 8);
    gfx.generateTexture('particle-white', 16, 16);
    gfx.destroy();

    // Small star shape for combine effects
    const star = scene.add.graphics();
    star.fillStyle(0xffff44, 1);
    // Simple 4-point star
    star.fillTriangle(8, 0, 6, 8, 10, 8);  // top
    star.fillTriangle(0, 8, 8, 6, 8, 10);  // left
    star.fillTriangle(16, 8, 8, 6, 8, 10); // right
    star.fillTriangle(8, 16, 6, 8, 10, 8); // bottom
    star.generateTexture('particle-star', 16, 16);
    star.destroy();
}

// Create reusable emitters in VFXSystem
this.combineEmitter = scene.add.particles(0, 0, 'particle-star', {
    speed: { min: 50, max: 200 },
    angle: { min: 0, max: 360 },
    scale: { start: 1, end: 0 },
    alpha: { start: 1, end: 0 },
    lifespan: 600,
    gravityY: 100,
    tint: [0xffff44, 0xffaa00, 0xff6600],
    emitting: false  // Only emit on explode() calls
});
this.combineEmitter.setDepth(100);  // Above everything

this.splitEmitter = scene.add.particles(0, 0, 'particle-white', {
    speed: { min: 100, max: 300 },
    angle: { min: 0, max: 360 },
    scale: { start: 0.8, end: 0 },
    alpha: { start: 1, end: 0 },
    lifespan: 500,
    tint: [0xffffff, 0xaaddff, 0x88ffff],
    emitting: false
});
this.splitEmitter.setDepth(100);
```

### Split Flow with Chooser

```typescript
// In GameScene: player triggers split
handleSplitRequest(): void {
    if (!this.stateMachine.transition('CHOOSING_SPLIT')) return;

    const current = this.player.getNumber();
    if (current < 2) {
        this.stateMachine.transition('IDLE');
        return;
    }

    const options = this.numberManager.getDecompositions(current, 3);

    // Show split chooser overlay (on HUD scene)
    EventBus.emit('show-split-chooser', {
        currentNumber: current,
        options
    });
}

// HUD scene listens and shows the chooser
EventBus.on('show-split-chooser', (data) => {
    this.splitChooser.show(data.currentNumber, data.options, (chosen) => {
        EventBus.emit('split-chosen', { parts: chosen });
    });
});

// GameScene handles the choice
EventBus.on('split-chosen', (data: { parts: [number, number] }) => {
    if (!this.stateMachine.transition('SPLITTING')) return;

    const [keepNumber, spawnNumber] = data.parts;

    // Push undo snapshot
    this.actionStack.pushSplit(
        this.player.getNumber(), keepNumber, spawnNumber,
        this.player.x, this.player.y
    );

    // Update player to keep one part
    this.player.setNumber(keepNumber);

    // Spawn NPC with the other part (offset to the right)
    const spawnX = this.player.x + 80;
    const npc = new NPCBlock(this, spawnX, GROUND_Y, spawnNumber);
    this.npcGroup.add(npc);

    // Play split VFX
    this.vfx.playSplitEffect(this.player.x, this.player.y, () => {
        this.stateMachine.transition('IDLE');
    });

    EventBus.emit('player-number-changed', { number: keepNumber });
});
```

### Undo Implementation

```typescript
// In GameScene
handleUndo(): void {
    if (!this.actionStack.canUndo) return;
    if (this.stateMachine.isLocked) return;

    const action = this.actionStack.pop()!;

    if (action.type === 'combine') {
        // Reverse combine: player becomes smaller, NPC respawns
        this.player.setNumber(action.playerBefore);

        const npc = new NPCBlock(this, action.npcX, action.npcY, action.npcNumber);
        this.npcGroup.add(npc);

        EventBus.emit('player-number-changed', { number: action.playerBefore });
    } else if (action.type === 'split') {
        // Reverse split: player becomes larger, spawned NPC is removed
        // Find and destroy the NPC that was spawned
        const npcToRemove = this.findNPCAt(action.npcX, action.npcY, action.npcNumber);
        if (npcToRemove) npcToRemove.destroy();

        this.player.setNumber(action.playerBefore);
        EventBus.emit('player-number-changed', { number: action.playerBefore });
    }
}

handleReset(): void {
    if (this.stateMachine.isLocked) return;

    // Destroy all current NPCs
    this.npcGroup.clear(true, true);

    // Restore initial state
    const initial = this.actionStack.getInitialState();
    this.player.setNumber(initial.playerNumber);

    for (const npcDef of initial.npcs) {
        const npc = new NPCBlock(this, npcDef.x, npcDef.y, npcDef.n);
        this.npcGroup.add(npc);
    }

    this.actionStack.clear();
    EventBus.emit('player-number-changed', { number: initial.playerNumber });
}
```

### HUD Icon Generation (No External Assets)

```typescript
// Generate undo/reset/home icons as textures (no image files needed)
function generateHUDIcons(scene: Phaser.Scene): void {
    // Undo icon: circular arrow
    if (!scene.textures.exists('icon-undo')) {
        const gfx = scene.add.graphics();
        gfx.lineStyle(4, 0xffffff, 1);
        gfx.beginPath();
        gfx.arc(20, 20, 14, -0.5, Math.PI * 1.5, false);
        gfx.strokePath();
        // Arrowhead
        gfx.fillStyle(0xffffff, 1);
        gfx.fillTriangle(14, 2, 22, 6, 18, 14);
        gfx.generateTexture('icon-undo', 40, 40);
        gfx.destroy();
    }

    // Reset icon: two circular arrows
    if (!scene.textures.exists('icon-reset')) {
        const gfx = scene.add.graphics();
        gfx.lineStyle(3, 0xffffff, 1);
        gfx.beginPath();
        gfx.arc(20, 20, 12, -0.3, Math.PI * 0.8, false);
        gfx.strokePath();
        gfx.beginPath();
        gfx.arc(20, 20, 12, Math.PI - 0.3, Math.PI * 1.8, false);
        gfx.strokePath();
        gfx.fillStyle(0xffffff, 1);
        gfx.fillTriangle(28, 12, 34, 16, 28, 20);
        gfx.fillTriangle(12, 28, 6, 24, 12, 20);
        gfx.generateTexture('icon-reset', 40, 40);
        gfx.destroy();
    }

    // Home icon: simple house
    if (!scene.textures.exists('icon-home')) {
        const gfx = scene.add.graphics();
        gfx.fillStyle(0xffffff, 1);
        // Roof (triangle)
        gfx.fillTriangle(20, 4, 4, 22, 36, 22);
        // Body (rectangle)
        gfx.fillRect(8, 22, 24, 16);
        // Door
        gfx.fillStyle(0x333333, 1);
        gfx.fillRect(16, 26, 8, 12);
        gfx.generateTexture('icon-home', 40, 40);
        gfx.destroy();
    }
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `ParticleEmitterManager` + child emitters | `this.add.particles()` returns `ParticleEmitter` directly | Phaser 3.60.0 (2023) | Manager removed. Emitter is a standalone Game Object on the display list. Old code using `scene.add.particles(key).createEmitter(config)` breaks. |
| `Phaser.Tweens.Timeline` | `this.tweens.chain()` returning `TweenChain` | Phaser 3.60.0 (2023) | Timeline removed. TweenChain is the replacement for sequential tween execution. |
| Boolean flags for animation states | State machine pattern | Community best practice | Eliminates race conditions, simplifies debugging, makes transitions explicit |
| Resize physics body during animation | Body-swap: change texture, recalculate offset after animation | Phase 1 established this pattern | `PlayerBlock.setNumber()` already does the right thing. Do not try to resize during tweens. |

**Deprecated/outdated:**
- `scene.add.particles(key).createEmitter({})` -- pre-3.60 API. Use `scene.add.particles(x, y, key, config)` instead.
- `Phaser.Tweens.Timeline` -- removed in 3.60. Use `this.tweens.chain()` instead.
- `ParticleEmitterManager` -- removed entirely. Each emitter is its own Game Object now.

## Open Questions

1. **Split NPC spawn position when near a wall**
   - What we know: Split spawns the new NPC 80px to the right of the player. If the player is near the right edge of a platform or wall, the NPC could spawn inside a wall or in mid-air.
   - What's unclear: Should the NPC always spawn on the same platform as the player? Should we check for valid spawn positions?
   - Recommendation: Start with naive "spawn 80px right" approach. If playtesting reveals issues near walls, add a position validation check that tries right first, then left, then finds the nearest valid ground position. This is a refinement, not a blocker.

2. **What happens when combine result exceeds 20?**
   - What we know: MECH-07 says numbers 1-20 supported. No textures exist for 21+.
   - What's unclear: Should the combine be silently blocked? Should there be visual feedback (shake, buzz)?
   - Recommendation: Block the combine and provide gentle visual feedback: the NPC briefly shakes and the player bounces back slightly. No combine happens, no error message. The child learns "I can't get bigger than 20" through experience.

3. **Split chooser position relative to player**
   - What we know: The chooser must show 2-3 visual options. It runs on the HUD scene.
   - What's unclear: Should it appear at the center of the screen, or near the player's position? If near the player, it might overlap with other Numberblocks.
   - Recommendation: Center the chooser on screen with a semi-transparent backdrop. This is a modal interaction -- the game pauses while choosing. Screen-center is the clearest position for a 4.5-year-old.

4. **NPC Numberblock initial values for testing**
   - What we know: Phase 2 needs NPCs to combine with. No level system exists yet (Phase 4).
   - What's unclear: What numbers should NPCs be for the test/demo level?
   - Recommendation: Place 4-5 NPCs with numbers that create interesting combine/split scenarios: 1, 2, 3, 4, 5. Player starts as 3. This lets the child explore: 3+1=4, 3+2=5, 3+4=7, then split 7 back into components.

## Sources

### Primary (HIGH confidence)
- Phaser 3.90.0 API (already installed in project) -- ParticleEmitter, TweenChain, Arcade Physics overlap, Scene.launch
- [Phaser Particles Concepts](https://docs.phaser.io/phaser/concepts/gameobjects/particles) -- modern particle emitter API (post-3.60), configuration, explode/flow modes
- [Phaser ParticleEmitter API](https://docs.phaser.io/api-documentation/class/gameobjects-particles-particleemitter) -- full method and property reference
- [Phaser TweenChain API](https://docs.phaser.io/api-documentation/class/tweens-tweenchain) -- chain creation, sequential execution, events, persist
- [Phaser Arcade Physics Concepts](https://docs.phaser.io/phaser/concepts/physics/arcade) -- overlap vs collide, groups, callbacks, body management
- [Phaser Scene launch](https://newdocs.phaser.io/docs/3.80.0/focus/Phaser.Scenes.ScenePlugin-launch) -- parallel scene execution for HUD overlay
- [Phaser Camera transparency](https://newdocs.phaser.io/docs/3.55.2/focus/Phaser.Cameras.Scene2D.Camera-transparent) -- scenes are transparent by default

### Secondary (MEDIUM confidence)
- [Ourcade -- Command Pattern for Undo in Phaser 3](https://blog.ourcade.co/posts/2020/command-pattern-undo-player-actions/) -- TypeScript implementation of undo stack with command pattern
- [Ourcade -- State Pattern for Character Movement](https://blog.ourcade.co/posts/2020/state-pattern-character-movement-phaser-3/) -- FSM pattern for player states
- [Rex Rainbow -- Phaser 3 Particle Notes](https://rexrainbow.github.io/phaser3-rex-notes/docs/site/particles/) -- comprehensive particle emitter reference with modern API
- [Phaser Forum -- HUD scene overlay](https://phaser.discourse.group/t/hud-scene-multiple-scenes/6348) -- parallel scene transparency behavior
- [DeepWiki -- Phaser Tween System](https://deepwiki.com/phaserjs/phaser/9.1-tween-system) -- TweenChain architecture details

### Tertiary (LOW confidence)
- Split chooser UI layout specifics: No Phaser-specific reference for visual decomposition pickers exists. The layout (2-3 options centered on screen with mini Numberblock sprites) is derived from the project's UX requirements (80px+ targets, visual not text, preschool audience) and general child UX research from Phase 1 pitfalls research.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- all features are built-in Phaser 3 systems verified via official docs
- Architecture patterns: HIGH -- state machine, command pattern, and parallel scenes are established Phaser community patterns verified with official docs
- Pitfalls: HIGH -- verified via existing project codebase analysis + Phaser API behavior (overlap callbacks, body offsets, scene transparency)
- Code examples: HIGH -- based on existing codebase patterns (PlayerBlock.setNumber, generateTexture) extended with verified Phaser APIs
- Split chooser UI: MEDIUM -- no standard reference; design derived from requirements and child UX principles
- VFX calibration (3x rule): MEDIUM -- derived from Phase 1 pitfalls research; needs validation with playtesting

**Research date:** 2026-02-10
**Valid until:** 2026-03-10 (stable domain -- Phaser 3.90.0 is the final release)
