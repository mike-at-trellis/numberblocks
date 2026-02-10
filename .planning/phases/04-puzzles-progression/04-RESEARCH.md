# Phase 4: Puzzles + Progression - Research

**Researched:** 2026-02-10
**Domain:** Level design patterns, number-gated puzzle mechanics, localStorage save system, procedural audio (Web Audio API), Phaser 3.90.0
**Confidence:** HIGH

## Summary

Phase 4 assembles the final playable game from existing mechanics (combine/split/undo from Phase 2, characters/story from Phase 3). The codebase already has a complete GameScene with physics, NPCs, combine/split, undo, celebrations, a CutsceneScene for story panels, and a HubScene for level select. The GameScene currently has hardcoded platform/NPC layouts and no concept of puzzle gates -- it is essentially a sandbox. This phase must transform GameScene into a data-driven level loader, add number-gated obstacle entities (doorway barriers and conditional platforms), wire up the HubScene with a localStorage-backed save system, and layer on procedural audio.

The architecture strategy is straightforward: create a `LevelData` interface defining platforms, NPCs, gates, and star positions per level; build gate entities that check the player's current number; build a `SaveManager` singleton wrapping localStorage; build an `AudioManager` for procedural sound effects using the Web Audio API's AudioContext (accessible via Phaser's `sound.context` property). No new npm dependencies are needed -- everything builds on Phaser 3.90.0 + the raw Web Audio API.

The biggest risk is scope -- 5 complete levels with puzzle design, audio, and save/progression is the largest single phase. The planner should split work into at minimum 2 plans: (1) puzzle gate entities + PuzzleManager + level data + first 2 levels, and (2) save system + audio + remaining 3 levels + tower-complete celebration.

**Primary recommendation:** Build data-driven level definitions, gate entities with number-checking logic, a PuzzleManager coordinating gate state and star tracking, a SaveManager wrapping localStorage, and an AudioManager using Web Audio API oscillators for procedural SFX and a simple melody loop.

<user_constraints>

## User Constraints (from CONTEXT.md)

### Locked Decisions
- Two types of number gates: walk-through doorway barriers (with a number displayed) AND number-conditional platforms/bridges that appear only when the player is the right number
- Wrong number at a gate: player bounces back gently, gate flashes the needed number, AND a nearby NPC gives a hint ("You need to be a 4!")
- Difficulty: gentle ramp -- Level 1 puzzles require just 1 combine/split, later levels may need 2 steps
- At least one level contains a shape-aware puzzle where being a square number (4, 9) matters -- Claude decides the specific mechanic (square hole gate, square platform, etc.)
- Linear left-to-right layout -- classic platformer progression through obstacles
- 5 levels total, matching the story data from Phase 3 (one per tower floor)
- Each level should take a 4.5-year-old roughly 2-4 minutes to complete
- Sound effects for: jump/land, combine/split, gate open/collect star, celebration
- Simple procedural looping melody as background music during levels
- No mute button
- localStorage for save data -- persists across browser sessions
- Collectible stars appear as puzzle rewards (earned by solving each gate), not scattered along the path
- Completed levels are always replayable from the hub
- Completing all 5 levels triggers both: a big tower-complete celebration on the hub AND unlocks free play mode for replaying any level
- Level select on hub (already built in Phase 3) shows locked/unlocked/completed states

### Claude's Discretion
- Specific shape-puzzle mechanic for square numbers
- Puzzle count per level (within 2-4 minute target)
- Audio implementation approach (procedural, free assets, or hybrid)
- Exact level designs and NPC placement per level
- Star placement relative to gate puzzles
- Tower completion celebration choreography

### Deferred Ideas (OUT OF SCOPE)
None -- discussion stayed within phase scope

</user_constraints>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Phaser | 3.90.0 | Everything -- scenes, physics, tweens, particles, text, input | Already in project |
| Web Audio API | Browser built-in | Procedural sound effects and background music | No extra dependency, accessible via `(this.sound as Phaser.Sound.WebAudioSoundManager).context` |
| localStorage | Browser built-in | Save data persistence | Simplest cross-session storage, hand-editable JSON |

### Supporting
No new npm packages needed. All features build on:
- **Phaser Physics (Arcade)** -- gate collision detection, player bounce-back
- **Phaser Tweens** -- gate flash animations, gate open animations, star collect animations
- **Phaser Graphics** -- gate visual rendering, star rendering, conditional platform rendering
- **Phaser Events / EventBus** -- gate solved events, star collected events, level complete events
- **Web Audio API OscillatorNode + GainNode** -- procedural SFX synthesis

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Raw Web Audio API | jsfxr library | jsfxr adds ~20KB, provides preset game sounds (jump, coin, etc.) but less control; raw Web Audio is zero-dependency and adequate for simple effects |
| Procedural music | Pre-recorded audio files | Files need hosting/loading; procedural is zero-asset, matches the existing procedural-rendering approach |
| localStorage directly | Phaser DataManager plugin | Plugin adds abstraction but localStorage is simpler for 1 JSON blob |

**Installation:**
```bash
# No new packages needed
```

## Architecture Patterns

### Recommended Project Structure
```
src/game/
├── data/
│   ├── levels.ts          # LevelData[] -- platform, NPC, gate, star definitions per level
│   ├── story.ts           # (existing) LEVEL_STORY with introPanels/outroPanels
│   ├── characters.ts      # (existing) CHARACTER_DATA
│   └── numberblocks.ts    # (existing) layout/color data
├── entities/
│   ├── PlayerBlock.ts     # (existing)
│   ├── NPCBlock.ts        # (existing)
│   ├── NumberGate.ts       # NEW: doorway barrier with number requirement
│   └── ConditionalPlatform.ts  # NEW: platform visible only when player is correct number
├── managers/
│   ├── ActionStack.ts     # (existing) undo stack
│   ├── NumberManager.ts   # (existing) combine/split math
│   ├── PuzzleManager.ts   # NEW: tracks gate state, star collection, level completion
│   ├── SaveManager.ts     # NEW: localStorage read/write
│   └── AudioManager.ts    # NEW: procedural SFX + background music
├── scenes/
│   ├── GameScene.ts       # MODIFIED: data-driven level loading, gate integration
│   ├── HubScene.ts        # MODIFIED: save-aware level select, tower-complete celebration
│   ├── StartScene.ts      # MODIFIED: load save on start
│   └── CutsceneScene.ts   # (existing, minor: outro triggers save)
├── systems/               # (existing systems unchanged)
├── rendering/             # (existing renderers unchanged)
└── ui/                    # (existing HUD/SplitChooser unchanged)
```

### Pattern 1: Data-Driven Level Definitions
**What:** Each level is defined as a plain TypeScript object specifying all platforms, NPCs, gates, and stars. GameScene reads this data to build the level dynamically instead of hardcoding layouts.
**When to use:** Always -- all 5 levels use the same GameScene class with different data.
**Example:**
```typescript
// Source: project architecture pattern
export interface GateDefinition {
    type: 'doorway' | 'conditional-platform';
    x: number;
    y: number;
    width: number;
    height: number;
    requiredNumber: number;
    isSquareGate?: boolean;  // requires any square number (4, 9, 16)
    hintNpcIndex?: number;   // index into npcDefinitions for hint-giving NPC
    starReward?: boolean;    // solving this gate awards a star
}

export interface LevelDefinition {
    id: number;
    worldWidth: number;
    groundY: number;
    playerStartX: number;
    playerStartNumber: number;
    platforms: { x: number; y: number; width: number; height: number; oneWay?: boolean }[];
    npcs: { n: number; x: number }[];
    gates: GateDefinition[];
    goalX: number;           // reaching this X triggers level complete
}
```

### Pattern 2: Gate Entity with Number Check
**What:** A visual barrier (doorway) or invisible platform toggle (conditional) that checks the player's current number. Doorway gates block passage; conditional platforms appear/disappear reactively.
**When to use:** Every puzzle element in every level.
**Example:**
```typescript
// Source: Phaser 3 Arcade physics overlap/collide pattern
export class NumberGate extends Phaser.GameObjects.Container {
    private requiredNumber: number;
    private isSquareGate: boolean;
    private solved: boolean = false;
    private barrierBody: Phaser.Physics.Arcade.Body;

    checkNumber(playerNumber: number): boolean {
        if (this.solved) return true;
        if (this.isSquareGate) {
            const sqrt = Math.sqrt(playerNumber);
            return Number.isInteger(sqrt);
        }
        return playerNumber === this.requiredNumber;
    }

    solve(): void {
        this.solved = true;
        // Animate gate opening: slide up or fade out
        // Emit 'gate-solved' event for star reward
    }

    rejectPlayer(): void {
        // Flash the required number
        // Bounce player back gently
        // Trigger hint NPC speech
    }
}
```

### Pattern 3: SaveManager Singleton
**What:** Wraps localStorage with typed read/write for a single JSON blob. Provides methods for level completion, star tracking, and reset.
**When to use:** On level complete, on star collect, on game start (load), on hub display.
**Example:**
```typescript
// Source: standard localStorage pattern
export interface SaveData {
    completedLevels: number[];
    stars: Record<number, number>;  // levelId -> star count
    totalStars: number;
    allComplete: boolean;           // all 5 levels done
}

export class SaveManager {
    private static readonly KEY = 'numberblocks-save';

    static load(): SaveData {
        try {
            const raw = localStorage.getItem(SaveManager.KEY);
            if (raw) return JSON.parse(raw);
        } catch { /* corrupted data */ }
        return { completedLevels: [], stars: {}, totalStars: 0, allComplete: false };
    }

    static save(data: SaveData): void {
        localStorage.setItem(SaveManager.KEY, JSON.stringify(data, null, 2));
    }

    static completeLevel(levelId: number, starsEarned: number): SaveData {
        const data = SaveManager.load();
        if (!data.completedLevels.includes(levelId)) {
            data.completedLevels.push(levelId);
        }
        data.stars[levelId] = Math.max(data.stars[levelId] ?? 0, starsEarned);
        data.totalStars = Object.values(data.stars).reduce((a, b) => a + b, 0);
        data.allComplete = data.completedLevels.length >= 5;
        SaveManager.save(data);
        return data;
    }
}
```

### Pattern 4: Procedural Audio with Web Audio API
**What:** Use the AudioContext exposed by Phaser's WebAudioSoundManager to create oscillator-based sound effects and a simple melody loop. No audio files needed.
**When to use:** All game audio -- SFX triggers on game events, music loops during levels.
**Example:**
```typescript
// Source: Web Audio API + Phaser 3 WebAudioSoundManager.context
export class AudioManager {
    private ctx: AudioContext;
    private masterGain: GainNode;

    constructor(scene: Phaser.Scene) {
        // Access Phaser's existing AudioContext
        const soundManager = scene.sound as Phaser.Sound.WebAudioSoundManager;
        this.ctx = soundManager.context;
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.3;
        this.masterGain.connect(this.ctx.destination);
    }

    playJump(): void {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(300, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(600, this.ctx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.2, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.15);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.15);
    }

    playCoinCollect(): void {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(1760, this.ctx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.3, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.2);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.2);
    }
}
```

### Pattern 5: Level Flow Integration
**What:** The complete flow from hub to level to completion to hub, with save persistence.
**When to use:** Core game loop.
**Flow:**
```
HubScene (load SaveData)
  -> click level node
  -> CutsceneScene (intro panels)
  -> GameScene (level data loaded by levelId)
    -> player solves gates (stars awarded)
    -> player reaches goal X
    -> PuzzleManager emits 'level-complete'
    -> CelebrationSystem plays celebration
    -> SaveManager.completeLevel()
  -> CutsceneScene (outro panels)
  -> HubScene (updated SaveData, tower grows)
    -> if allComplete: tower-complete celebration + free play mode
```

### Anti-Patterns to Avoid
- **Hardcoding level layouts in GameScene:** All level-specific data must live in `levels.ts`. GameScene is a generic level runner.
- **Checking gate conditions in update loop every frame:** Use overlap/collider callbacks, not per-frame distance checks. Gates only check when player physically contacts them.
- **Storing save data in Phaser scene data:** Use a standalone SaveManager class that reads/writes localStorage directly. Scene data doesn't persist across page refreshes.
- **Creating new AudioContext instances:** Reuse Phaser's existing AudioContext via `sound.context`. Creating additional contexts wastes resources and may fail on mobile.
- **Playing audio before user interaction:** Browser autoplay policies block audio before the first user gesture. Phaser handles unlocking automatically, but the AudioManager must check `sound.locked` before playing.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Audio context management | Custom AudioContext creation/unlock | Phaser's `sound.context` + `sound.locked` check | Phaser already handles context lifecycle, unlock-on-click, and suspension on blur |
| Collision detection for gates | Manual distance checks in update() | Phaser Arcade physics overlap/collider | Built-in, handles edge cases, integrates with physics bodies |
| Tween sequencing | setTimeout chains | Phaser `tweens.chain()` | Handles scene destruction, pause/resume, time scaling |
| JSON serialization for save | Custom serialization | `JSON.stringify/parse` with hand-editable pretty-print | Built-in, reliable, human-readable |
| Square number detection | Lookup table | `Number.isInteger(Math.sqrt(n))` | Mathematical, handles any number, no maintenance |

**Key insight:** This phase is primarily a content and integration phase, not a technology phase. The core tech (physics, rendering, tweens, scenes) is already proven. The new technical components (gates, save, audio) are thin wrappers around browser/Phaser built-ins.

## Common Pitfalls

### Pitfall 1: Audio Context Locked on Mobile
**What goes wrong:** Procedural audio plays on desktop but fails silently on mobile Safari/Chrome.
**Why it happens:** Browsers require a user gesture before any AudioContext operation. Phaser unlocks its context on first interaction, but if you try to play audio before that, oscillators fail silently.
**How to avoid:** Check `this.sound.locked` before any AudioManager calls. Listen for `Phaser.Sound.Events.UNLOCKED` to enable audio. The StartScene play button already provides the first user gesture -- audio should work from HubScene onward.
**Warning signs:** Silence on mobile but working on desktop.

### Pitfall 2: Gate Collision Firing Multiple Times
**What goes wrong:** Player touches a gate barrier, the rejection/solve logic fires repeatedly as physics overlap triggers every frame.
**Why it happens:** Phaser Arcade overlap callbacks fire every frame while bodies overlap.
**How to avoid:** Use a cooldown flag or debounce timer on gate interaction. Set a `lastCheckedTime` and ignore re-checks within 500ms. Or use `collider` (not `overlap`) for doorway barriers so the player physically stops.
**Warning signs:** Hint NPC speech bubble spawning multiple times, gate flash animation retriggering.

### Pitfall 3: Save Data Corruption on Parse
**What goes wrong:** `JSON.parse(localStorage.getItem(...))` throws if data is manually edited incorrectly or corrupted.
**Why it happens:** The user decision says "hand-editable JSON file" -- users might break the JSON syntax.
**How to avoid:** Wrap `JSON.parse` in try/catch, fall back to default save data on any error. Validate the parsed object has expected fields before using it.
**Warning signs:** White screen or crash on game load after manual save editing.

### Pitfall 4: GameScene State Not Reset Between Levels
**What goes wrong:** Replaying a level or going to a different level retains gate-solved states, star counts, or NPC positions from the previous run.
**Why it happens:** GameScene `init()` must reset ALL new state (gate states, star count, puzzle manager) in addition to existing resets (player, action stack, etc.).
**How to avoid:** Audit GameScene.init() -- every new piece of state must be reset there. The existing codebase already follows this pattern (see lines 49-65 of current GameScene).
**Warning signs:** Gates already solved on level start, stars pre-collected.

### Pitfall 5: Conditional Platforms Causing Physics Instability
**What goes wrong:** Platforms appearing/disappearing while the player stands on them causes the player to fall through or get stuck.
**Why it happens:** Enabling/disabling physics bodies mid-frame can cause edge cases in Arcade physics.
**How to avoid:** When toggling conditional platforms, check if the player is currently standing on them. If removing a platform the player is on, give them a brief grace period or gentle upward impulse. If adding a platform, ensure the player isn't inside it.
**Warning signs:** Player teleporting, falling through ground, or getting stuck in geometry.

### Pitfall 6: Oscillator Garbage Collection
**What goes wrong:** Memory slowly grows as hundreds of oscillators accumulate from repeated sound effects.
**Why it happens:** OscillatorNode instances that have been `stop()`-ed are not automatically garbage collected if still connected to the audio graph.
**How to avoid:** Call `osc.disconnect()` after the oscillator stops. Use the `onended` event or schedule disconnect after the stop time. Keep sound effect functions self-contained so references are released.
**Warning signs:** Memory usage growing during extended play sessions.

### Pitfall 7: Level Completion Race Condition
**What goes wrong:** Player reaches the goal while in the middle of a combine/split animation, causing the celebration to fire with the state machine locked.
**Why it happens:** Goal-X check runs in update() regardless of player state.
**How to avoid:** Only check goal completion when `stateMachine.current === 'IDLE'` or `'WALKING'`. Block goal checks during locked states.
**Warning signs:** Celebration not playing, or input permanently locked after level complete.

## Code Examples

Verified patterns from official sources and existing codebase:

### Accessing Phaser's AudioContext
```typescript
// Source: Phaser docs - WebAudioSoundManager.context property
const soundManager = this.sound as Phaser.Sound.WebAudioSoundManager;
const audioContext: AudioContext = soundManager.context;
// audioContext is the standard Web Audio API AudioContext
// Use it to create OscillatorNode, GainNode, etc.
```

### Procedural Jump Sound Effect
```typescript
// Source: Web Audio API MDN documentation + game audio patterns
playJump(ctx: AudioContext, masterGain: GainNode): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    // Rising pitch = upward motion feel
    osc.frequency.setValueAtTime(300, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(600, ctx.currentTime + 0.1);
    // Quick fade out to avoid click
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start();
    osc.stop(ctx.currentTime + 0.15);
    // Clean up to prevent memory leak
    osc.onended = () => osc.disconnect();
}
```

### Procedural Coin/Star Collect Sound
```typescript
// Source: Web Audio API MDN documentation
playStarCollect(ctx: AudioContext, masterGain: GainNode): void {
    // Two-tone chime: C6 then E6
    const freqs = [1047, 1319];
    freqs.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.2, ctx.currentTime + i * 0.1);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.1 + 0.2);
        osc.connect(gain);
        gain.connect(masterGain);
        osc.start(ctx.currentTime + i * 0.1);
        osc.stop(ctx.currentTime + i * 0.1 + 0.2);
        osc.onended = () => osc.disconnect();
    });
}
```

### Procedural Gate Open Sound
```typescript
// Source: Web Audio API patterns
playGateOpen(ctx: AudioContext, masterGain: GainNode): void {
    // Ascending sweep = "unlocking" feel
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(200, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(800, ctx.currentTime + 0.3);
    gain.gain.setValueAtTime(0.2, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start();
    osc.stop(ctx.currentTime + 0.4);
    osc.onended = () => osc.disconnect();
}
```

### Simple Procedural Background Melody Loop
```typescript
// Source: Web Audio API scheduling patterns (MDN Advanced Techniques)
private melodyNotes = [
    { freq: 523, dur: 0.3 },  // C5
    { freq: 587, dur: 0.3 },  // D5
    { freq: 659, dur: 0.3 },  // E5
    { freq: 523, dur: 0.3 },  // C5
    { freq: 659, dur: 0.3 },  // E5
    { freq: 698, dur: 0.3 },  // F5
    { freq: 784, dur: 0.6 },  // G5
];

startMelodyLoop(ctx: AudioContext, masterGain: GainNode): void {
    const melodyGain = ctx.createGain();
    melodyGain.gain.value = 0.08; // Very quiet background
    melodyGain.connect(masterGain);

    let startTime = ctx.currentTime;
    const scheduleLoop = () => {
        for (const note of this.melodyNotes) {
            const osc = ctx.createOscillator();
            const noteGain = ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.value = note.freq;
            noteGain.gain.setValueAtTime(0.08, startTime);
            noteGain.gain.exponentialRampToValueAtTime(0.001, startTime + note.dur - 0.05);
            osc.connect(noteGain);
            noteGain.connect(melodyGain);
            osc.start(startTime);
            osc.stop(startTime + note.dur);
            osc.onended = () => osc.disconnect();
            startTime += note.dur;
        }
    };

    // Schedule first loop and set interval for repeating
    scheduleLoop();
    // Re-schedule periodically (Web Audio lookahead pattern)
}
```

### localStorage Save/Load Pattern
```typescript
// Source: standard browser localStorage API
const SAVE_KEY = 'numberblocks-save';

function loadSave(): SaveData {
    try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (raw) {
            const parsed = JSON.parse(raw);
            // Validate expected shape
            if (Array.isArray(parsed.completedLevels)) {
                return parsed as SaveData;
            }
        }
    } catch (e) {
        console.warn('Save data corrupted, using defaults:', e);
    }
    return { completedLevels: [], stars: {}, totalStars: 0, allComplete: false };
}

function writeSave(data: SaveData): void {
    // Pretty-print for hand-editability (user requirement)
    localStorage.setItem(SAVE_KEY, JSON.stringify(data, null, 2));
}
```

### Gate Rejection with Player Bounce-Back
```typescript
// Source: Phaser Arcade physics patterns
private handleGateCollision(player: PlayerBlock, gate: NumberGate): void {
    if (gate.isSolved()) return;

    const playerNum = player.getNumber();
    if (gate.checkNumber(playerNum)) {
        gate.solve();
        // Award star, play gate-open sound
        return;
    }

    // Bounce player back gently
    const body = player.body as Phaser.Physics.Arcade.Body;
    const direction = player.x < gate.x ? -1 : 1;
    body.setVelocityX(direction * 150);
    body.setVelocityY(-100);

    // Flash required number on gate
    gate.flashRequired();

    // Trigger hint NPC
    EventBus.emit('gate-hint', {
        gateId: gate.gateId,
        requiredNumber: gate.getRequired(),
    });
}
```

### Square Number Detection
```typescript
// Source: mathematical definition
function isSquareNumber(n: number): boolean {
    if (n <= 0) return false;
    const sqrt = Math.sqrt(n);
    return Number.isInteger(sqrt);
}
// 1, 4, 9, 16 -> true; 2, 3, 5, 6, 7, 8, 10... -> false
```

## Discretionary Recommendations

### Shape-Puzzle Mechanic for Square Numbers
**Recommendation:** Use a "square hole gate" -- a gate whose opening is a perfect square shape that only a square-shaped Numberblock can fit through. Visually, the gate shows a square-shaped cutout and the text "Only squares can pass!" Numbers 4 (2x2) and 9 (3x3) have square layouts and can pass. Mechanically, this is just `isSquareNumber(playerNumber)` but the visual tells the educational story.

Place this in Level 2 ("Five Comes Alive") where the story already mentions Four being a square. The player starts as 1, combines with 3 to make 4 (a square), and passes through the square gate. This reinforces the narrative while teaching the square number concept.

### Puzzle Count Per Level
Based on the 2-4 minute target for a 4.5-year-old (slow reading, deliberate movement, some experimentation):

| Level | Gates | Steps to Solve | Estimated Time |
|-------|-------|-----------------|----------------|
| 1: The First Floor | 1 doorway | 1 combine (1+2=3) | ~2 min |
| 2: Five Comes Alive | 2 gates (1 doorway + 1 square gate) | 1-2 combines | ~2.5 min |
| 3: Dice and Rainbows | 2 gates (1 doorway + 1 conditional platform) | 1-2 steps | ~3 min |
| 4: Super Blocks | 3 gates (2 doorways + 1 conditional platform) | 2 steps each | ~3.5 min |
| 5: Blast Off! | 3 gates (mixed types) | 2 steps, includes split | ~4 min |

### Audio Approach
**Recommendation: Fully procedural (Web Audio API).** Reasons:
1. Zero asset files -- matches existing zero-asset approach (all textures are procedural)
2. No loading time -- sounds are generated instantly
3. Small code footprint -- each effect is 10-15 lines
4. Easy to tweak -- change a frequency or duration, no re-recording
5. Fits the child-friendly aesthetic -- simple, chirpy, retro-ish tones

The SFX palette:
- **Jump:** Short rising square wave (300-600Hz, 150ms)
- **Land:** Short thud sine wave (100-60Hz, 100ms)
- **Combine:** Two-note ascending chime + chord (400-800Hz, 300ms)
- **Split:** Descending sweep (600-200Hz, 200ms)
- **Gate open:** Ascending triangle sweep (200-800Hz, 400ms)
- **Star collect:** Two-tone high chime (C6-E6, 200ms)
- **Celebration:** Ascending arpeggio (C-E-G-C, 600ms)

Background music: Simple 4-bar melody using triangle wave at low volume (gain 0.08), looping. Use the Web Audio API scheduling pattern to pre-schedule notes ahead of time.

### Level Design Sketches

**Level 1: The First Floor (tutorial)**
```
Player(1) -> NPC(2) -> [Gate: need 3] -> NPC(1) -> GOAL
```
Only 1 gate. Player must combine with 2 to become 3. Extremely simple -- teaches the basic gate mechanic. NPC after the gate is just decorative (a One waving hello).

**Level 2: Five Comes Alive**
```
Player(1) -> NPC(3) -> [Gate: need 4] -> [SquareGate: need square] -> NPC(1) -> GOAL
```
Two gates. Player combines 1+3=4 (a square number), passes through the normal gate, then the square gate accepts them because 4 is square. Story reveals Five.

**Level 3: Dice and Rainbows**
```
Player(2) -> NPC(4) -> [Gate: need 6] -> [ConditionalPlatform: need 6] -> NPC(2) -> GOAL
```
First conditional platform. Player combines 2+4=6 to pass the gate and reveal the bridge platform. Story reveals Seven.

**Level 4: Super Blocks**
```
Player(3) -> NPC(5) -> [Gate: need 8] -> split to get NPC -> [Gate: need 5] -> GOAL
```
First level requiring split. Player combines 3+5=8, passes first gate, then must split 8 into 5+3 (keeping 5) to pass the second gate. Story reveals Nine.

**Level 5: Blast Off!**
```
Player(4) -> NPC(6) -> [Gate: need 10] -> [Gate: need 9] -> NPC(1) -> [ConditionalPlatform: need 10] -> GOAL
```
Multi-step finale. Player combines 4+6=10, passes first gate. Must split 10 into 9+1 (keeping 9) for second gate. Then recombine with NPC(1) to become 10 again for the final conditional platform. Story reveals Ten, triggers tower-complete celebration.

### Star Placement
One star per gate solve, appearing at the gate position when it opens. Stars per level: Level 1: 1, Level 2: 2, Level 3: 2, Level 4: 2, Level 5: 3. Total: 10 stars.

### Tower Completion Celebration
When all 5 levels are completed and the player returns to the hub:
1. All 5 tower floors animate in with stagger (blocks scale in from 0)
2. Confetti explosion (reuse existing VFX)
3. All revealed characters (4, 5, 7, 9, 10) do a dance
4. Banner text: "Tower Complete!" with rainbow colors
5. All level nodes turn gold (free play mode)
6. Hub remains on screen with all characters visible -- no auto-redirect

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Pre-recorded WAV/MP3 files | Procedural Web Audio API | 2020+ | Zero-dependency audio, no asset pipeline |
| Cookie-based saves | localStorage | 2015+ | 10MB storage, simpler API, cross-tab access |
| Level-specific scene classes | Data-driven single scene + level data | Standard pattern | One codebase, many levels |
| Tilemap-based levels | Programmatic rectangle-based levels | Project decision (Phase 1) | Matches existing procedural approach |

**Deprecated/outdated:**
- Phaser `scene.add.particles(x, y, key, config)` signature: Still works in 3.90.0 (used in existing VFXSystem). The older `ParticleEmitterManager` pattern is deprecated.

## Open Questions

1. **Melody composition**
   - What we know: Procedural Web Audio API melody is feasible; triangle wave at low volume is appropriate
   - What's unclear: The specific notes and rhythm that sound "right" for a children's number game
   - Recommendation: Start with a simple C-major pentatonic 4-bar loop (C-D-E-G-A range), test with the target audience, iterate. The melody is cosmetic -- getting it "good enough" is fine for first implementation.

2. **Conditional platform visual feedback**
   - What we know: Platform appears when player is the right number, disappears otherwise
   - What's unclear: Should the platform be completely invisible when inactive, or shown as a ghost/outline?
   - Recommendation: Show as a translucent ghost outline (alpha 0.3) with the required number displayed -- this gives the child a visual hint that something exists there. When the player is the right number, it solidifies (alpha 1.0) with a brief tween.

3. **Gate collision approach**
   - What we know: Doorway gates need to physically block the player
   - What's unclear: Use `collider` (physical stop) or `overlap` (detection then manual bounce)?
   - Recommendation: Use `collider` for doorway gates (natural physical stop) with an overlap zone slightly in front for the number check. When the player enters the overlap zone with the wrong number, play the rejection feedback. When correct, destroy/disable the gate body. This avoids the "firing every frame" pitfall while giving clear physical feedback.

## Sources

### Primary (HIGH confidence)
- Phaser 3.90.0 in project `package.json` -- confirmed version
- [Phaser WebAudioSoundManager API](https://docs.phaser.io/api-documentation/class/sound-webaudiosoundmanager) -- `context` property returns AudioContext
- [Phaser Audio Concepts](https://docs.phaser.io/phaser/concepts/audio) -- Sound Manager usage, auto-unlock behavior
- Existing codebase (`GameScene.ts`, `HubScene.ts`, `story.ts`, `CelebrationSystem.ts`, etc.) -- read directly, patterns verified

### Secondary (MEDIUM confidence)
- [MDN Web Audio API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API) -- OscillatorNode, GainNode, frequency ramping
- [MDN Audio for Web Games](https://developer.mozilla.org/en-US/docs/Games/Techniques/Audio_for_Web_Games) -- best practices, autoplay policy
- [Ourcade Phaser 3 Web Audio Best Practices](https://blog.ourcade.co/posts/2020/phaser-3-web-audio-best-practices-games/) -- audio context lifecycle
- [Generate Sounds Programmatically with JavaScript](https://marcgg.com/blog/2016/11/01/javascript-audio/) -- oscillator patterns, click prevention

### Tertiary (LOW confidence)
- [jsfxr library](https://github.com/chr15m/jsfxr) -- evaluated but not recommended (raw Web Audio preferred)

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- No new dependencies, all Phaser 3.90.0 + Web Audio API built-in
- Architecture: HIGH -- Patterns follow existing codebase conventions (data-driven, EventBus, scene separation)
- Level design: MEDIUM -- Puzzle counts and timing are estimates based on game design heuristics, not playtesting
- Audio: MEDIUM -- Procedural audio patterns are well-documented but specific tone/frequency choices need tuning
- Pitfalls: HIGH -- Based on direct codebase analysis and known Web Audio/localStorage gotchas

**Research date:** 2026-02-10
**Valid until:** 2026-03-10 (stable -- Phaser 3.90 is current, Web Audio API is mature)
