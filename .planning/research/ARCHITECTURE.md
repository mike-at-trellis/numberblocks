# Architecture Research

**Domain:** Phaser 3 puzzle platformer (Numberblocks combine/split mechanics)
**Researched:** 2026-02-10
**Confidence:** HIGH

## Standard Architecture

### System Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                        Scene Layer (Phaser Scenes)                  │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐           │
│  │  Boot    │  │  Menu    │  │  Level   │  │  UI      │           │
│  │  Scene   │  │  Scene   │  │  Scene   │  │  Scene   │           │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └────┬─────┘           │
│       │              │             │              │                 │
├───────┴──────────────┴─────────────┴──────────────┴─────────────────┤
│                        Manager Layer (Game Systems)                  │
│  ┌────────────┐  ┌────────────┐  ┌────────────┐  ┌────────────┐   │
│  │  Level     │  │  Number    │  │  Puzzle    │  │  Audio     │   │
│  │  Manager   │  │  Manager   │  │  Manager   │  │  Manager   │   │
│  └─────┬──────┘  └─────┬──────┘  └─────┬──────┘  └─────┬──────┘   │
│        │               │               │               │           │
├────────┴───────────────┴───────────────┴───────────────┴───────────┤
│                        Entity Layer (Game Objects)                   │
│  ┌───────────┐  ┌───────────┐  ┌───────────┐  ┌───────────┐       │
│  │  Player   │  │  NPC      │  │  Gate     │  │  Collect- │       │
│  │  Block    │  │  Block    │  │  Object   │  │  ible     │       │
│  └─────┬─────┘  └─────┬─────┘  └─────┬─────┘  └─────┬─────┘       │
│        │               │               │               │           │
├────────┴───────────────┴───────────────┴───────────────┴───────────┤
│                        Data Layer (State + Persistence)              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐              │
│  │  Game        │  │  Level       │  │  Save        │              │
│  │  Registry    │  │  Data (JSON) │  │  System      │              │
│  └──────────────┘  └──────────────┘  └──────────────┘              │
└─────────────────────────────────────────────────────────────────────┘
```

### Component Responsibilities

| Component | Responsibility | Typical Implementation |
|-----------|----------------|------------------------|
| BootScene | Asset preloading, audio unlock, save load | Single Phaser.Scene; runs once at startup |
| MenuScene | Level select, settings, story preamble | Phaser.Scene with simple UI containers |
| LevelScene | Gameplay: physics, player, NPCs, puzzles | Single reusable Phaser.Scene, receives level ID via `init(data)` |
| UIScene | HUD overlay: current number, undo button, collectible count | Parallel Phaser.Scene launched on top of LevelScene |
| LevelManager | Level registry, unlock state, level data loading | Plain JS class; reads level JSON definitions |
| NumberManager | Combine/split logic, number validation, decomposition options | Pure logic class; no Phaser dependency for testability |
| PuzzleManager | Gate conditions, puzzle state tracking, completion checks | Per-level instance; tracks which gates are solved |
| AudioManager | Music crossfade, SFX playback, volume settings | Wrapper around `scene.sound`; persists across scenes via registry |
| PlayerBlock | Player-controlled NumberBlock with physics body | Extends Phaser.GameObjects.Container with Arcade Physics body |
| NPCBlock | Stationary or patrolling NumberBlocks the player interacts with | Extends Phaser.GameObjects.Container with Arcade Physics body |
| GateObject | Number-gated obstacles: doors, bridges, walls | Static physics body + condition check + visual feedback |
| Collectible | Stars or items the player picks up | Static physics body with overlap detection |
| Game Registry | Global state: current level, total stars, settings | `this.registry` (Phaser's built-in Data Manager on Game) |
| Level Data | Per-level layout, NPC placements, gate definitions | JSON files loaded at runtime, one per level |
| SaveSystem | Persist/restore unlock state and collectibles | localStorage with JSON serialization; human-readable format |

## Recommended Project Structure

```
src/
├── scenes/                 # Phaser Scene classes
│   ├── BootScene.js        # Asset loading + save restoration
│   ├── MenuScene.js        # Level select + story intro
│   ├── LevelScene.js       # Single reusable gameplay scene
│   └── UIScene.js          # HUD overlay (runs parallel to LevelScene)
├── entities/               # Game object classes
│   ├── PlayerBlock.js      # Player-controlled NumberBlock
│   ├── NPCBlock.js         # Non-player NumberBlocks
│   ├── GateObject.js       # Number-gated obstacles
│   └── Collectible.js      # Pickups (stars, etc.)
├── managers/               # Game system logic
│   ├── LevelManager.js     # Level registry + unlock progression
│   ├── NumberManager.js    # Combine/split math logic (pure)
│   ├── PuzzleManager.js    # Per-level gate/puzzle state tracking
│   └── AudioManager.js     # Music + SFX wrapper
├── data/                   # Static data files
│   ├── levels/             # Per-level JSON definitions
│   │   ├── level-01.json   # Layout, NPCs, gates, collectibles
│   │   ├── level-02.json
│   │   └── ...
│   └── numberblocks.json   # Character data: colors, layouts, names
├── systems/                # Cross-cutting concerns
│   ├── SaveSystem.js       # localStorage persistence
│   ├── EventBus.js         # Shared EventEmitter instance
│   └── InputHandler.js     # Keyboard + click-to-move abstraction
├── ui/                     # UI component builders
│   ├── SplitPicker.js      # Modal for choosing decomposition
│   ├── DialogBox.js        # NPC speech bubbles / interaction text
│   └── NumberDisplay.js    # Shows player's current number
├── rendering/              # Visual construction
│   └── NumberBlock.js      # Evolved from existing — draws block graphics
├── index.html              # Entry point
└── main.js                 # Phaser Game config + scene registration
```

### Structure Rationale

- **scenes/:** One file per scene. LevelScene is reused for all levels (receives level ID in `init()`). UIScene runs in parallel via `scene.launch()`. This matches Phaser 3's intended scene architecture.
- **entities/:** Game objects with physics bodies. These extend `Phaser.GameObjects.Container` and encapsulate their own rendering + physics setup. Keeps LevelScene's `create()` method clean.
- **managers/:** Stateful logic classes that outlive individual frames. NumberManager is deliberately pure JS (no Phaser imports) so combine/split logic is unit-testable without a running game.
- **data/levels/:** Externalizing level definitions as JSON means levels can be authored, tweaked, and added without touching game code. Each file defines platform layout, NPC positions, gate conditions, collectible locations, and spawn point.
- **systems/:** Infrastructure that multiple components depend on. EventBus is a single shared `Phaser.Events.EventEmitter` instance — NOT `this.game.events` (which risks colliding with Phaser's internal event names).
- **ui/:** Presentation components owned by UIScene. SplitPicker is the critical UI for the decomposition mechanic.
- **rendering/:** Evolved from the existing `NumberBlock.js`. Separated from entities because rendering logic is shared between PlayerBlock, NPCBlock, and any preview/UI contexts.

## Architectural Patterns

### Pattern 1: Single Reusable LevelScene

**What:** One scene class handles all levels. Level-specific data comes from JSON loaded at boot, selected via `init({ levelId })`.
**When to use:** Always, for this game. Separate scene classes per level would be redundant and painful to maintain.
**Trade-offs:** Simpler codebase and consistent behavior across levels. Requires disciplined cleanup in `init()` (reset all state) since the scene instance may be reused.

**Example:**
```javascript
class LevelScene extends Phaser.Scene {
    init(data) {
        this.levelId = data.levelId;
        this.levelData = this.registry.get('levels')[this.levelId];
        // Reset all per-level state here
        this.puzzleManager = new PuzzleManager(this.levelData.gates);
    }

    create() {
        this.buildWorld(this.levelData);
        this.spawnPlayer(this.levelData.spawn);
        this.spawnNPCs(this.levelData.npcs);
        this.scene.launch('UIScene', { levelId: this.levelId });
    }
}
```

### Pattern 2: Parallel UI Scene

**What:** A separate UIScene runs on top of LevelScene via `scene.launch()`. It renders HUD elements (current number, undo button, collectible count) and listens for game events.
**When to use:** Any time UI must persist independently of gameplay camera movement or world state.
**Trade-offs:** Clean separation between gameplay and HUD. Communication requires an event bus or registry. Slightly more complex setup than in-scene UI, but prevents UI from scrolling with the camera and keeps LevelScene focused on gameplay.

**Example:**
```javascript
// In LevelScene — player number changes
eventBus.emit('player-number-changed', { number: 7 });

// In UIScene — update display
eventBus.on('player-number-changed', (data) => {
    this.numberDisplay.update(data.number);
});
```

### Pattern 3: Shared EventBus (Not game.events)

**What:** A dedicated `Phaser.Events.EventEmitter` instance shared across scenes and managers. Avoids using `this.game.events` which risks colliding with Phaser's internal events.
**When to use:** All cross-scene and cross-manager communication.
**Trade-offs:** Requires importing the same singleton instance. Prevents accidental interference with Phaser internals. Must clean up listeners on scene shutdown to avoid memory leaks.

**Example:**
```javascript
// systems/EventBus.js
const EventBus = new Phaser.Events.EventEmitter();
export default EventBus;

// Events emitted:
// 'player-number-changed'  { number }
// 'gate-check'             { gateId, playerNumber }
// 'gate-opened'            { gateId }
// 'level-complete'
// 'collectible-picked-up'  { type, total }
// 'split-requested'        { currentNumber }
// 'split-chosen'           { parts: [a, b] }
// 'combine-triggered'      { npcNumber }
// 'undo-requested'
```

### Pattern 4: Pure NumberManager (No Phaser Dependency)

**What:** All combine/split math logic lives in a plain JavaScript class with zero Phaser imports. It answers questions like "what are valid decompositions of 7?" and "what's the result of combining 3 and 4?"
**When to use:** Core game mechanic logic that must be correct and testable.
**Trade-offs:** Cannot directly manipulate game objects — must communicate via return values or events. This is the correct trade-off: math logic is unit-testable and the Phaser-coupled rendering/physics layer consumes its output.

**Example:**
```javascript
class NumberManager {
    combine(a, b) {
        return a + b; // Simple for now; could cap at max
    }

    getDecompositions(n) {
        // Returns all valid ways to split n into two positive integers
        // e.g., 5 → [[1,4], [2,3]]
        const results = [];
        for (let i = 1; i <= Math.floor(n / 2); i++) {
            results.push([i, n - i]);
        }
        return results;
    }

    isValidForGate(playerNumber, requiredNumber) {
        return playerNumber === requiredNumber;
    }
}
```

### Pattern 5: Undo Stack for No-Failure Design

**What:** Every combine and split operation pushes a snapshot onto an undo stack. The undo button pops the stack and restores previous state. This is critical for the no-failure design requirement.
**When to use:** Every state-changing player action (combine, split, collectible pickup).
**Trade-offs:** Memory grows with actions, but levels are small — 50-100 actions max per level is trivial. Requires careful definition of "what constitutes restorable state" (player number, position, NPC alive/consumed states, gate states).

## Data Flow

### Core Game Loop (Per Frame)

```
[Input Handler]
    ↓ (keyboard state / click target)
[PlayerBlock.update()]
    ↓ (velocity changes)
[Arcade Physics]
    ↓ (collision/overlap callbacks)
[LevelScene collision handlers]
    ├→ NPC overlap → [NumberManager.combine()] → EventBus 'player-number-changed'
    ├→ Gate overlap → [PuzzleManager.checkGate()] → EventBus 'gate-opened' or feedback
    └→ Collectible overlap → EventBus 'collectible-picked-up'
```

### Combine Flow

```
[Player walks into NPC]
    ↓ (Arcade Physics overlap callback)
[LevelScene.handleCombine(npc)]
    ↓
[NumberManager.combine(playerNum, npcNum)] → newNumber
    ↓
[UndoStack.push(snapshot)]
    ↓
[PlayerBlock.setNumber(newNumber)] → re-renders block graphics
    ↓
[NPC.destroy()] — consumed into player
    ↓
EventBus.emit('player-number-changed', { number: newNumber })
    ↓
[UIScene updates display]
```

### Split Flow

```
[Player presses split key OR clicks split button]
    ↓
EventBus.emit('split-requested', { currentNumber: 7 })
    ↓
[UIScene.SplitPicker] — shows decomposition options from NumberManager.getDecompositions(7)
    → [[1,6], [2,5], [3,4]]
    ↓ (player taps a choice)
EventBus.emit('split-chosen', { parts: [3, 4] })
    ↓
[LevelScene.handleSplit({ parts: [3, 4] })]
    ↓
[UndoStack.push(snapshot)]
    ↓
[PlayerBlock.setNumber(3)] → re-renders as 3
    ↓
[Spawn new NPCBlock(4) at player position] → becomes interactable NPC
    ↓
EventBus.emit('player-number-changed', { number: 3 })
```

### Gate Check Flow

```
[Player approaches gate]
    ↓ (Arcade Physics overlap callback)
[PuzzleManager.checkGate(gateId, playerNumber)]
    ├→ Match: gate opens → animation → EventBus 'gate-opened'
    └→ No match: visual feedback (gate shows required number, gentle shake)
         No punishment — player can try different numbers
```

### Save/Load Flow

```
[Level Complete]
    ↓
[LevelManager.completeLevel(levelId)]
    ↓
[SaveSystem.save({
    unlockedLevels: [1, 2, 3],
    stars: { level1: 3, level2: 2 },
    settings: { musicVolume: 0.8 }
})]
    ↓
[localStorage.setItem('numberblocks-save', JSON.stringify(data))]

[Game Boot]
    ↓
[SaveSystem.load()]
    ↓
[localStorage.getItem('numberblocks-save')]
    ↓
[JSON.parse() with fallback defaults]
    ↓
[registry.set('save', data)]
    ↓
[All scenes read from registry]
```

### Key Data Flows Summary

1. **Player state → UI:** Player number changes emit through EventBus; UIScene listens and updates HUD. Direction: LevelScene → EventBus → UIScene. Never the reverse.
2. **Level data → Scene:** JSON loaded in BootScene, stored in registry. LevelScene reads from registry in `init()`. Direction: Data files → BootScene → Registry → LevelScene.
3. **Game events → Save:** Level completion and collectible totals flow through LevelManager to SaveSystem. Direction: LevelScene → LevelManager → SaveSystem → localStorage.
4. **Input → Physics:** InputHandler translates keys/clicks to velocity. Phaser Arcade Physics handles movement and collision. Direction: InputHandler → PlayerBlock.body.velocity → Physics engine → Collision callbacks.

## Scaling Considerations

This is a single-player browser game for one child. Traditional "scaling" concerns do not apply. The relevant scaling dimensions are:

| Concern | At 5 levels | At 20 levels | At 50+ levels |
|---------|-------------|--------------|---------------|
| Level data loading | Load all at boot | Load all at boot (still small) | Lazy-load per level to reduce initial load |
| Asset memory | All spritesheets in memory | May need texture atlases | Unload unused level assets between scenes |
| Number range | 1-20 straightforward | 1-100, layout algorithm must handle larger numbers | Test rendering performance for tall stacks |
| Save data | Simple JSON, < 1KB | Simple JSON, still < 5KB | Still localStorage-friendly |

### Scaling Priorities

1. **First bottleneck:** NumberBlock rendering for large numbers (20+). A stack of 50 unit blocks is 50 graphics objects. Solution: switch to a texture-based approach for numbers > 10, or use pre-rendered sprite sheets.
2. **Second bottleneck:** Level data authoring, not runtime performance. At 20+ levels, manually writing JSON is tedious. Solution: adopt Tiled for level editing and export to JSON. Not needed for v1's 3-5 levels.

## Anti-Patterns

### Anti-Pattern 1: God Scene

**What people do:** Put all game logic — player movement, NPC behavior, puzzle checks, UI updates, audio triggers — directly in LevelScene's `create()` and `update()`.
**Why it's wrong:** LevelScene becomes a 1000+ line monolith. Every change risks breaking something unrelated. Impossible to test logic in isolation.
**Do this instead:** LevelScene is an orchestrator. It wires up entities, managers, and physics callbacks, but delegates logic to dedicated classes. LevelScene's `update()` calls `this.player.update()` and `this.puzzleManager.update()` — it does not contain the logic itself.

### Anti-Pattern 2: Using game.events for Custom Events

**What people do:** Emit custom game events on `this.game.events` because it's globally accessible.
**Why it's wrong:** Phaser uses `game.events` for internal lifecycle events (`step`, `blur`, `focus`, `destroy`). Custom event names can collide. Removing listeners carelessly can break Phaser internals.
**Do this instead:** Create a dedicated `EventBus` singleton — a standalone `Phaser.Events.EventEmitter` instance. Import it wherever needed. No collision risk.

### Anti-Pattern 3: Separate Scene Class Per Level

**What people do:** Create `Level1Scene`, `Level2Scene`, `Level3Scene`, each with nearly identical code but different data.
**Why it's wrong:** Duplicated code. Bug fixes must be applied N times. Adding a level means writing a new class.
**Do this instead:** One `LevelScene` class. Pass `{ levelId }` via `scene.start()`. Level-specific data lives in JSON files.

### Anti-Pattern 4: Putting Math Logic in Rendering Code

**What people do:** Calculate combine/split results inside the Phaser collision callback or inside the NumberBlock rendering class.
**Why it's wrong:** Cannot unit test the math without running Phaser. Makes the game's core mechanic dependent on rendering details.
**Do this instead:** NumberManager is a pure JS class. Collision callbacks call `NumberManager.combine()`, get a result, then update the game objects with that result.

### Anti-Pattern 5: Forgetting State Cleanup on Scene Restart

**What people do:** Set state in `create()` and assume it resets when the scene restarts.
**Why it's wrong:** In Phaser 3, scene instances persist. If using `scene.restart()`, the same instance runs again. Properties set on `this` in `create()` survive if not explicitly reset. Leads to stale NPC references, ghost collision handlers, and accumulated event listeners.
**Do this instead:** Initialize ALL per-level state in `init()`, not in the constructor. Remove event listeners on the scene's `shutdown` event. Use `this.events.on('shutdown', this.cleanup, this)`.

## Integration Points

### External Services

| Service | Integration Pattern | Notes |
|---------|---------------------|-------|
| localStorage | Direct `JSON.stringify`/`JSON.parse` via SaveSystem wrapper | 10MB limit is irrelevant — save data is < 5KB. Wrap in try/catch for private browsing mode. |
| Web Audio API | Via Phaser's Sound Manager (auto-detected) | Must handle browser autoplay lock: show "tap to start" on BootScene or MenuScene, check `this.sound.locked` |
| Tiled (future) | Export JSON tilemaps, load via `this.load.tilemapTiledJSON()` | Not needed for v1's 3-5 hand-coded levels. Adopt when level count grows. |

### Internal Boundaries

| Boundary | Communication | Direction | Notes |
|----------|---------------|-----------|-------|
| LevelScene ↔ UIScene | EventBus events | LevelScene → UIScene (one-way data), UIScene → LevelScene (user actions like undo, split choice) | Never import scene references directly |
| LevelScene ↔ Managers | Direct method calls | LevelScene calls manager methods, managers return values | Managers do not reference scenes; they receive data as arguments |
| Entities ↔ Physics | Phaser Arcade Physics | Bidirectional: entities set velocity, physics calls collision callbacks | Collision handlers live in LevelScene, not in entities |
| Managers ↔ Data | Registry reads, SaveSystem writes | Managers read from registry, SaveSystem writes to localStorage | Registry is populated at boot from SaveSystem.load() + level JSONs |
| Rendering ↔ Entities | Composition | Entities own a NumberBlock renderer instance | Renderer has no knowledge of physics or game state |

## Build Order (Dependency Chain)

The components have clear dependency ordering. Build in this sequence:

```
Phase 1: Foundation (no dependencies)
├── NumberManager (pure JS — testable immediately)
├── EventBus (one-line module)
├── SaveSystem (localStorage wrapper)
└── Evolve NumberBlock.js rendering (from existing code)

Phase 2: Core Gameplay (depends on Phase 1)
├── PlayerBlock entity (uses NumberBlock rendering + physics)
├── InputHandler (keyboard + click-to-move)
├── LevelScene (orchestrates player + physics + world)
└── Basic level JSON format (hand-authored)

Phase 3: Mechanics (depends on Phase 2)
├── NPCBlock entity (combine target)
├── Combine mechanic (collision → NumberManager → re-render)
├── Split mechanic (SplitPicker UI + spawn NPC)
├── Undo stack
└── UIScene (HUD showing current number)

Phase 4: Puzzle Layer (depends on Phase 3)
├── GateObject entity (number-gated obstacles)
├── PuzzleManager (gate state tracking)
├── Collectible entity
├── LevelManager (unlock progression)
└── Multiple level JSON files

Phase 5: Polish (depends on Phase 4)
├── AudioManager (music + SFX)
├── MenuScene (level select)
├── NPC dialog/interaction
├── Animations (combine/split/gate-open)
├── BootScene (asset preloading + save restoration)
└── Story thread across levels
```

**Why this order:**
- Phase 1 has zero Phaser coupling (except rendering). Everything is testable standalone.
- Phase 2 gets a player moving on screen — the earliest playable milestone.
- Phase 3 adds the core mechanic. Combining and splitting need a working player and NPCs first.
- Phase 4 turns mechanics into puzzles. Gates need combine/split to be working so puzzles are solvable.
- Phase 5 is polish. Audio, menus, and story are important for the final product but not for proving out the core mechanics.

**Key dependency insight:** NumberManager and the rendering system (NumberBlock.js) are the two foundational pieces everything else depends on. NumberManager validates the math; NumberBlock.js draws the result. Get these right first and the rest composes cleanly.

## Sources

- [Phaser 3 Scenes Concepts](https://docs.phaser.io/phaser/concepts/scenes) — Official documentation on scene lifecycle, parallel scenes, data passing (HIGH confidence)
- [Phaser 3 Data Manager](https://docs.phaser.io/phaser/concepts/data-manager) — Official documentation on registry, scene data, game object data (HIGH confidence)
- [Phaser 3 Events](https://docs.phaser.io/phaser/concepts/events) — Official documentation on EventEmitter architecture (HIGH confidence)
- [Phaser 3 Arcade Physics](https://docs.phaser.io/phaser/concepts/physics/arcade) — Official documentation on physics bodies, colliders, groups (HIGH confidence)
- [Phaser 3 Audio](https://docs.phaser.io/phaser/concepts/audio) — Official documentation on Sound Manager, Web Audio, autoplay restrictions (HIGH confidence)
- [Cross-Scene Communication](https://blog.ourcade.co/posts/2020/phaser3-how-to-communicate-between-scenes/) — Dedicated EventEmitter pattern for scene communication (MEDIUM confidence)
- [State Pattern in Phaser 3](https://blog.ourcade.co/posts/2020/state-pattern-character-movement-phaser-3/) — FSM pattern for player state management (MEDIUM confidence)
- [Modular Game Worlds in Phaser 3](https://medium.com/@michaelwesthadley/modular-game-worlds-in-phaser-3-tilemaps-1-958fc7e6bbd6) — Tilemap architecture for platformers (MEDIUM confidence)
- [Web Audio Best Practices](https://blog.ourcade.co/posts/2020/phaser-3-web-audio-best-practices-games/) — Browser autoplay handling (MEDIUM confidence)
- [Phaser Save/Load with localStorage](https://phaser.io/news/2019/07/save-and-load-progress-with-local-storage) — Persistence patterns (MEDIUM confidence)
- [Scene Lifecycle Deep Dive](https://deepwiki.com/phaserjs/phaser/3.1-scene-lifecycle) — Scene state machine details (MEDIUM confidence)

---
*Architecture research for: Numberblocks puzzle platformer*
*Researched: 2026-02-10*
