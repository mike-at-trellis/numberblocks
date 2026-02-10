# Phase 3: Characters + Story - Research

**Researched:** 2026-02-10
**Domain:** NPC personality systems, speech bubbles, idle animations, cutscene scenes, hub/map screens, celebration VFX (Phaser 3.90.0)
**Confidence:** HIGH

## Summary

Phase 3 adds personality, narrative, and celebration to a codebase that already has a working NPC entity (`NPCBlock`), a tween-based VFX system (`VFXSystem`), a parallel overlay scene pattern (`HUDScene`), and an `EventBus` for cross-scene communication. The existing architecture is well-suited for extension: NPCBlock needs idle animation loops and speech bubble display; VFXSystem needs confetti/dance celebration effects; the scene system needs two new scenes (CutsceneScene for picture-book panels, HubScene for level select/map). No new libraries are needed -- everything can be built with Phaser 3.90.0's built-in tweens, Graphics, Text, particle emitters, and scene management.

The biggest technical risk is complexity creep in the NPCBlock entity. Each NPC needs per-number idle animations, proximity-triggered greeting reactions, and speech bubble management -- all layered on top of existing combine/split interaction. The right approach is a data-driven personality system where each number's traits (idle animation type, catchphrase, greeting reaction) are defined in a static data file, and a single `NPCPersonality` system reads that data to drive behavior. This keeps NPCBlock lean and makes adding/tweaking personalities trivial.

**Primary recommendation:** Build a data-driven `CharacterData` config (personality traits, catchphrases, idle animation params per number), a `SpeechBubble` reusable component using Phaser Graphics+Text, extend NPCBlock with personality behaviors, create a `CelebrationSystem` for confetti/dance/reveal sequences, and add CutsceneScene + HubScene as new Phaser scenes.

<user_constraints>

## User Constraints (from CONTEXT.md)

### Locked Decisions
- Each Numberblock has a unique idle animation tied to their number (Four spins/pulses like a square, Seven shimmers rainbow, etc.)
- NPCs do a greeting reaction when the player walks close -- face the player, little wave or bounce
- NPCs have speech bubbles with easy-to-read short words (the player is 4.5 but beginning to read)
- Speech content is both personality catchphrases when idle AND gameplay hints when relevant to the puzzle
- Example: Four might say "I'm a square!" as a greeting, but "Need a 4?" when the puzzle requires it
- The Numberblocks are building a structure in Numberland together -- each level contributes materials (numbers as building blocks)
- Story told through simple cutscene panels between levels (2-3 illustrated panels with short text, picture-book style)
- Hub/map screen shows the structure growing as levels are completed -- doubles as level select
- Each level has narrative purpose: "help gather blocks for the bridge" or "find the missing piece for the tower"
- Big and joyful: confetti explosion, all Numberblocks on screen dance, screen-filling moment
- Main reward: meet a new Numberblock character you haven't encountered yet
- New character introduction is a dramatic reveal: assembles block-by-block with fanfare, says their catchphrase, does their signature move
- No star rating -- the reward is the character, not performance grading
- Inspired by the show, not an exact replica -- general vibes and key traits, simplified/adapted for gameplay
- All core ten (1-10) are well-known to the player, personalities should be recognizable
- Signature catchphrase lines that reference number properties (Four: "I'm a square!", Six: "Rectangles are great!")
- Numberland environment should feel show-faithful: blocky landscapes, bright colors, the show's visual identity

### Claude's Discretion
- Celebration audio: whether to include sound effects/music in this phase or defer to Phase 4
- Specific idle animation design per character (as long as it ties to their number property)
- Cutscene panel art style and implementation approach
- Hub/map visual design
- Which new character is revealed at which level

### Deferred Ideas (OUT OF SCOPE)
None -- discussion stayed within phase scope

</user_constraints>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Phaser | 3.90.0 | Everything -- tweens, particles, Graphics, Text, scenes | Already in use, no additions needed |

### Supporting
No new libraries needed. All features build on existing Phaser 3 capabilities:
- **Tweens** (`scene.tweens.add`, `scene.tweens.chain`) -- idle animations, greeting bounces, dance sequences
- **Graphics** (`scene.add.graphics`) -- speech bubble shapes, cutscene panel borders, hub map elements
- **Text** (`scene.add.text`) -- speech bubble content, cutscene narration, hub labels
- **ParticleEmitter** (`scene.add.particles`) -- confetti celebration, character reveal sparkles
- **Scene management** (`scene.launch`, `scene.start`, `scene.stop`) -- CutsceneScene, HubScene

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Custom Graphics speech bubbles | rex-ui TextBox plugin | Adds dependency; custom is simple enough for short catchphrases |
| Procedural cutscene panels | Pre-rendered image assets | Images look better but require art pipeline; procedural matches existing style |
| Tween-based animations | Sprite sheet frame animations | Sprite sheets need art; tweens work great for scale/rotation/color effects on existing textures |

**Installation:**
```bash
# No new packages needed
```

## Architecture Patterns

### Recommended Project Structure
```
src/game/
├── data/
│   ├── numberblocks.ts           # Existing: colors, layouts, block sizes
│   ├── characters.ts             # NEW: personality data per number (catchphrases, idle type, etc.)
│   └── story.ts                  # NEW: level narrative data, cutscene panel content, hub structure
├── entities/
│   ├── PlayerBlock.ts            # Existing: player entity
│   └── NPCBlock.ts              # EXTEND: add idle animation, greeting, speech bubble
├── rendering/
│   ├── NumberBlockRenderer.ts    # Existing: texture generation
│   ├── VFXSystem.ts              # EXTEND: add celebration effects (confetti, dance)
│   └── BackgroundRenderer.ts     # Existing: parallax background
├── systems/
│   ├── NPCPersonality.ts         # NEW: drives idle/greeting/speech from character data
│   ├── CelebrationSystem.ts      # NEW: orchestrates confetti + dance + reveal sequences
│   ├── PlayerStateMachine.ts     # Existing
│   ├── InputHandler.ts           # Existing
│   └── RespawnSystem.ts          # Existing
├── ui/
│   ├── SpeechBubble.ts           # NEW: reusable speech bubble component
│   ├── HUDScene.ts               # Existing: gameplay overlay
│   └── SplitChooser.ts           # Existing: split decomposition picker
├── scenes/
│   ├── StartScene.ts             # Existing: title/play button
│   ├── GameScene.ts              # Existing: main gameplay
│   ├── CutsceneScene.ts          # NEW: picture-book panels between levels
│   └── HubScene.ts               # NEW: level select map with growing structure
├── managers/
│   ├── NumberManager.ts          # Existing
│   └── ActionStack.ts            # Existing
├── EventBus.ts                   # Existing
└── main.ts                       # MODIFY: register new scenes
```

### Pattern 1: Data-Driven Character Personalities
**What:** Define all per-number personality traits in a static data file. A runtime system reads this data and applies behaviors.
**When to use:** When multiple entities share the same behavior pattern but differ in parameters.
**Example:**
```typescript
// src/game/data/characters.ts
export interface CharacterPersonality {
    catchphrases: string[];           // Idle speech lines
    hintTemplate: string;             // e.g. "Need a {n}?"
    idleAnimation: IdleAnimationType; // 'pulse' | 'shimmer' | 'bounce' | 'spin' | 'juggle' | 'flex'
    idleParams: Record<string, number>; // Animation-specific params
    greetingLine: string;             // What they say when player approaches
    signatureMove: string;            // For character reveal celebration
}

export type IdleAnimationType = 'pulse' | 'shimmer' | 'bounce' | 'spin' | 'juggle' | 'flex' | 'wave' | 'sneeze' | 'countdown';

export const CHARACTER_DATA: Record<number, CharacterPersonality> = {
    1: {
        catchphrases: ["I'm One!", "That was fun!"],
        hintTemplate: "Need a 1?",
        idleAnimation: 'bounce',
        idleParams: { scaleAmount: 0.08, duration: 800 },
        greetingLine: "Hi there!",
        signatureMove: 'wave',
    },
    4: {
        catchphrases: ["I'm a square!", "2 by 2!"],
        hintTemplate: "Need a 4?",
        idleAnimation: 'spin',
        idleParams: { angle: 360, duration: 2000 },
        greetingLine: "I'm a square!",
        signatureMove: 'spin',
    },
    // ... etc for all 1-10
};
```

### Pattern 2: Speech Bubble as Reusable Component
**What:** A self-contained class that creates/positions/destroys a speech bubble with Graphics + Text.
**When to use:** Any time an NPC needs to display text above themselves.
**Example:**
```typescript
// src/game/ui/SpeechBubble.ts
export class SpeechBubble {
    private bubble: Phaser.GameObjects.Graphics;
    private text: Phaser.GameObjects.Text;
    private container: Phaser.GameObjects.Container;

    constructor(scene: Phaser.Scene, x: number, y: number, message: string) {
        const padding = 10;
        const arrowHeight = 10;

        // Measure text first to size bubble
        this.text = scene.add.text(0, 0, message, {
            fontFamily: 'Arial Black',
            fontSize: '18px',
            color: '#333333',
            align: 'center',
            wordWrap: { width: 160 },
        });
        this.text.setOrigin(0.5, 0.5);

        const bubbleW = this.text.width + padding * 2;
        const bubbleH = this.text.height + padding * 2;

        this.bubble = scene.add.graphics();
        // Shadow
        this.bubble.fillStyle(0x222222, 0.3);
        this.bubble.fillRoundedRect(3, 3, bubbleW, bubbleH, 10);
        // Bubble body
        this.bubble.fillStyle(0xffffff, 0.95);
        this.bubble.fillRoundedRect(0, 0, bubbleW, bubbleH, 10);
        this.bubble.lineStyle(2, 0x666666, 1);
        this.bubble.strokeRoundedRect(0, 0, bubbleW, bubbleH, 10);
        // Arrow pointer
        this.bubble.fillStyle(0xffffff, 0.95);
        this.bubble.fillTriangle(
            bubbleW / 2 - 8, bubbleH,
            bubbleW / 2 + 8, bubbleH,
            bubbleW / 2, bubbleH + arrowHeight
        );

        // Position text centered in bubble
        this.text.setPosition(bubbleW / 2, bubbleH / 2);

        this.container = scene.add.container(
            x - bubbleW / 2, y - bubbleH - arrowHeight,
            [this.bubble, this.text]
        );
        this.container.setDepth(50);
    }

    setPosition(x: number, y: number): void { /* reposition */ }
    destroy(): void { this.container.destroy(true); }
}
```

### Pattern 3: Celebration as Orchestrated Sequence
**What:** A system that chains multiple effects (confetti burst, screen flash, NPC dance, character reveal) using tween chains and delayed calls.
**When to use:** Multi-step celebration sequences that must play in order.
**Example:**
```typescript
// Celebration flow:
// 1. Confetti particle burst (immediate)
// 2. All NPCs play dance tween (200ms delay)
// 3. Screen flash (500ms)
// 4. New character reveal: block-by-block assembly with scale-in tweens (1000ms)
// 5. New character says catchphrase in speech bubble (2500ms)
// 6. Complete callback fires (3500ms)

playCelebration(onComplete: () => void): void {
    this.confettiEmitter.explode(80, cx, cy);
    this.scene.time.delayedCall(200, () => this.danceAllNPCs());
    this.scene.time.delayedCall(1000, () => this.revealCharacter(newNumber));
    this.scene.time.delayedCall(3500, onComplete);
}
```

### Pattern 4: Scene Flow for Hub + Cutscene + Level
**What:** Hub scene is the central navigation point. Completing a level triggers: GameScene -> CutsceneScene -> HubScene (updated).
**When to use:** Level progression with narrative beats.
```
StartScene --> HubScene --> GameScene (level N) --> CutsceneScene --> HubScene (updated)
                  ^                                                       |
                  |_______________________________________________________|
```

### Anti-Patterns to Avoid
- **Putting personality logic in NPCBlock directly:** NPCBlock should remain a rendering/physics entity. Personality behavior belongs in a system that operates on NPCBlocks.
- **Hardcoding catchphrases in speech bubble creation calls:** Use the data-driven CHARACTER_DATA lookup. Makes editing/translating trivial.
- **Creating new scenes without registering in main.ts:** Every new scene must be added to the `scene` array in the Phaser config.
- **Forgetting EventBus cleanup on scene shutdown:** The codebase already follows this pattern (see GameScene.shutdown, HUDScene.shutdown). New scenes must do the same.
- **Using scene.transition() for cutscenes:** The codebase uses `scene.start()` with camera fade effects. Stay consistent -- don't introduce `scene.transition()` which has different lifecycle semantics.

## Existing Code Infrastructure Analysis

### What Already Exists (Build On These)

| System | File | What It Provides | How Phase 3 Uses It |
|--------|------|------------------|---------------------|
| NPCBlock entity | `entities/NPCBlock.ts` | Physics sprite with numberling, clickable, destroy cleanup | Extend with idle tweens, greeting detection, speech bubble |
| VFXSystem | `rendering/VFXSystem.ts` | Particle emitters, procedural textures, tween chains | Add confetti emitter, dance tween method, screen flash |
| EventBus | `EventBus.ts` | Cross-scene communication (Phaser EventEmitter) | Celebration events, cutscene triggers, hub updates |
| HUDScene | `ui/HUDScene.ts` | Parallel overlay scene pattern, procedural icons | Pattern for CutsceneScene overlay |
| PlayerStateMachine | `systems/PlayerStateMachine.ts` | FSM with transition guards | Add CELEBRATING state to lock input during celebrations |
| NumberBlockRenderer | `rendering/NumberBlockRenderer.ts` | Texture generation, createNumberBlockSprite, createNumberling | Reuse for cutscene panels, hub icons, character reveal |
| BackgroundRenderer | `rendering/BackgroundRenderer.ts` | Procedural background with parallax layers | Pattern for hub scene background |
| Scene config | `main.ts` | Scene registration array | Add CutsceneScene, HubScene |

### What Needs Extending

1. **NPCBlock** -- needs: idle animation loop (tween), proximity detection for greeting, speech bubble attachment point, greeting reaction tween
2. **VFXSystem** -- needs: confetti particle emitter (multi-color rectangles falling), screen flash effect, dance tween method for multiple sprites
3. **PlayerStateMachine** -- needs: CELEBRATING state (locks all input), transitions from IDLE to CELEBRATING and back
4. **GameScene** -- needs: proximity check in update() for NPC greetings, celebration trigger on level completion, scene transition to cutscene/hub
5. **main.ts** -- needs: CutsceneScene and HubScene added to scene array

### What Must Be Created New

1. **CharacterData** (`data/characters.ts`) -- personality config per number
2. **StoryData** (`data/story.ts`) -- level narrative, cutscene content, hub structure progression
3. **SpeechBubble** (`ui/SpeechBubble.ts`) -- reusable speech bubble component
4. **NPCPersonality** (`systems/NPCPersonality.ts`) -- drives idle/greeting/speech from character data on NPCBlocks
5. **CelebrationSystem** (`systems/CelebrationSystem.ts`) -- confetti + dance + reveal orchestration
6. **CutsceneScene** (`scenes/CutsceneScene.ts`) -- picture-book panel display between levels
7. **HubScene** (`scenes/HubScene.ts`) -- level select with growing structure

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Text wrapping in speech bubbles | Custom line-break calculation | Phaser Text `wordWrap` config | Built-in, handles edge cases, supports `wordWrap: { width: N }` |
| Particle physics | Manual position updates for confetti | Phaser ParticleEmitter with gravity, speed, rotation | Built-in physics, performance-optimized, GPU-accelerated in WebGL |
| Animation sequencing | Manual setTimeout chains | `scene.tweens.chain()` + `scene.time.delayedCall()` | Tied to Phaser's game clock, pauses correctly, proper cleanup |
| Scene lifecycle | Manual show/hide of game objects | Phaser Scene system (`scene.start`, `scene.launch`, `scene.stop`) | Handles memory cleanup, input routing, render order automatically |
| Easing functions | Custom math for bounce/elastic curves | Phaser's built-in ease strings ('Bounce.easeOut', 'Back.easeOut', etc.) | 20+ easing functions built in, well-tested |

**Key insight:** Phaser's tween system is the workhorse for Phase 3. Idle animations, greeting reactions, dance sequences, character reveals, and celebration effects are all tween-driven. Don't use raw `setInterval` or manual position updates -- always use `scene.tweens.add()` or `scene.tweens.chain()`.

## Common Pitfalls

### Pitfall 1: Tween Accumulation on NPCs
**What goes wrong:** Creating a new idle tween every frame or every time the player enters/leaves proximity, without killing the previous one. Tweens stack and the NPC jitters wildly.
**Why it happens:** NPCBlock.update() runs every frame; if idle tween creation isn't guarded, it fires repeatedly.
**How to avoid:** Store tween reference on the NPC. Check `if (this.idleTween) return;` before creating. Kill existing tween before creating replacement. Use `this.scene.tweens.killTweensOf(this)` on state changes.
**Warning signs:** NPC vibrating, scale growing uncontrollably, performance degradation over time.

### Pitfall 2: Speech Bubble Positioning After Camera Scroll
**What goes wrong:** Speech bubble appears at correct position initially but doesn't follow the NPC when the camera scrolls.
**Why it happens:** If the speech bubble is created with screen coordinates instead of world coordinates, or if it's added to a fixed-scroll container.
**How to avoid:** Add speech bubbles to the scene's default display list (scrollFactor 1.0), not to a UI/HUD scene. Position them relative to the NPC's world position. Update position in the NPC's update loop if the NPC moves.
**Warning signs:** Bubble stays in one spot while NPC scrolls away.

### Pitfall 3: Proximity Detection Performance
**What goes wrong:** Checking distance from player to every NPC every frame with expensive calculations.
**Why it happens:** Naive O(n) distance check in update().
**How to avoid:** With only 4-6 NPCs per level, this is not actually a performance problem. Simple `Math.abs(player.x - npc.x)` is perfectly fine. Don't over-engineer spatial partitioning for < 10 entities.
**Warning signs:** N/A -- just noting that this is a non-issue at this scale.

### Pitfall 4: Scene Cleanup on Transition
**What goes wrong:** EventBus listeners from GameScene still fire after transitioning to CutsceneScene or HubScene, causing null reference errors.
**Why it happens:** Forgetting to remove EventBus listeners in the scene's shutdown handler.
**How to avoid:** Follow the existing pattern in GameScene and HUDScene: bind listeners to named references in `create()`, remove them in `this.events.on('shutdown', ...)`. Every new scene that uses EventBus must do this.
**Warning signs:** Console errors about accessing properties of destroyed objects after scene transitions.

### Pitfall 5: Celebration Blocking Input Forever
**What goes wrong:** Celebration sequence starts, locks input via state machine, but an error in the tween chain prevents the onComplete from firing, leaving the game permanently locked.
**Why it happens:** A tween target is destroyed mid-animation, or a delayedCall references a destroyed scene.
**How to avoid:** Use a safety timeout. After the maximum expected celebration duration (e.g., 5 seconds), force-transition back to IDLE regardless. Check `this.scene` exists before accessing it in delayed callbacks.
**Warning signs:** Game freezes after level completion, no input response.

### Pitfall 6: CutsceneScene Camera Interference
**What goes wrong:** Starting CutsceneScene while GameScene's camera fade is still running causes visual glitches.
**Why it happens:** Camera effects don't auto-cancel on scene stop.
**How to avoid:** Wait for camera fade to complete (listen for FADE_OUT_COMPLETE) before starting the next scene. The codebase already does this in StartScene -- follow the same pattern.
**Warning signs:** Black screen, flickering, or partially transparent scenes.

## Code Examples

### Idle Animation: Per-Number Tween Configurations
```typescript
// Each animation type maps to a tween config factory
function createIdleTween(
    scene: Phaser.Scene,
    target: NPCBlock,
    type: IdleAnimationType,
    params: Record<string, number>
): Phaser.Tweens.Tween {
    switch (type) {
        case 'pulse': // Four: square pulse
            return scene.tweens.add({
                targets: target,
                scaleX: target.scaleX * (1 + (params.scaleAmount ?? 0.05)),
                scaleY: target.scaleY * (1 + (params.scaleAmount ?? 0.05)),
                duration: params.duration ?? 1000,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.easeInOut',
            });
        case 'shimmer': // Seven: rainbow shimmer via tint cycling
            return scene.tweens.add({
                targets: target,
                alpha: { from: 0.85, to: 1 },
                duration: params.duration ?? 600,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.easeInOut',
            });
        case 'bounce': // One, Two: gentle vertical bob
            return scene.tweens.add({
                targets: target,
                y: target.y - (params.height ?? 6),
                duration: params.duration ?? 500,
                yoyo: true,
                repeat: -1,
                ease: 'Quad.easeInOut',
            });
        case 'spin': // Four: slow rotation
            return scene.tweens.add({
                targets: target,
                angle: { from: -3, to: 3 },
                duration: params.duration ?? 1500,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.easeInOut',
            });
        // ... more types
    }
}
```

### Greeting Reaction: Bounce + Face Player
```typescript
// In NPCPersonality system, called when player enters greeting range
function playGreeting(scene: Phaser.Scene, npc: NPCBlock, playerX: number): void {
    // Face the player
    npc.setFlipX(playerX < npc.x);

    // Bounce reaction
    scene.tweens.add({
        targets: npc,
        y: npc.y - 15,
        duration: 150,
        yoyo: true,
        ease: 'Back.easeOut',
        onComplete: () => {
            // Show speech bubble after bounce
            showSpeechBubble(scene, npc, getGreetingLine(npc.getNumber()));
        }
    });
}
```

### Confetti Celebration Emitter
```typescript
// Procedural confetti particle texture (small colored rectangle)
function generateConfettiTexture(scene: Phaser.Scene): void {
    if (scene.textures.exists('particle-confetti')) return;
    const gfx = scene.add.graphics();
    gfx.fillStyle(0xffffff, 1);
    gfx.fillRect(0, 0, 8, 12); // Small rectangle
    gfx.generateTexture('particle-confetti', 8, 12);
    gfx.destroy();
}

// Confetti emitter config
const confettiEmitter = scene.add.particles(0, 0, 'particle-confetti', {
    speed: { min: 100, max: 350 },
    angle: { min: 250, max: 290 }, // Mostly upward spread
    gravityY: 300,
    rotate: { min: 0, max: 360 },
    scale: { start: 1, end: 0.3 },
    alpha: { start: 1, end: 0.6 },
    lifespan: 2500,
    tint: [0xff0000, 0xff8800, 0xffdd00, 0x00aa00, 0x0055ff, 0x8800cc, 0xff44aa],
    emitting: false,
});
confettiEmitter.setDepth(200);

// Trigger: burst from screen center
confettiEmitter.explode(80, scene.scale.width / 2, scene.scale.height / 3);
```

### Character Reveal: Block-by-Block Assembly
```typescript
// Reveal a new Numberblock by assembling blocks one at a time
function playCharacterReveal(
    scene: Phaser.Scene,
    n: number,
    x: number,
    y: number,
    onComplete: () => void
): void {
    const layout = getLayout(n);
    const blockColors = getBlockColors(n);
    const BLOCK_SIZE = 40;
    const GAP = 2;
    const blocks: Phaser.GameObjects.Rectangle[] = [];

    // Create blocks invisible, then tween them in one by one
    let blockIndex = 0;
    for (let row = 0; row < layout.rows; row++) {
        for (let col = 0; col < layout.cols; col++) {
            if (blockIndex >= n) break;
            const bx = x + (col - layout.cols / 2) * (BLOCK_SIZE + GAP);
            const by = y - row * (BLOCK_SIZE + GAP); // bottom-up
            const color = blockColors[blockIndex];

            const block = scene.add.rectangle(bx, by, BLOCK_SIZE, BLOCK_SIZE, color);
            block.setScale(0);
            block.setDepth(150);
            blocks.push(block);

            // Stagger: each block pops in after 150ms delay
            scene.tweens.add({
                targets: block,
                scaleX: 1,
                scaleY: 1,
                duration: 300,
                delay: blockIndex * 150,
                ease: 'Back.easeOut',
            });

            blockIndex++;
        }
    }

    // After all blocks assembled, brief pause then show the real sprite
    const totalDelay = n * 150 + 500;
    scene.time.delayedCall(totalDelay, () => {
        // Destroy individual blocks
        blocks.forEach(b => b.destroy());
        // Show the actual Numberblock sprite
        const sprite = createNumberBlockSprite(scene, x, y, n);
        sprite.setDepth(150);
        // Scale-bounce entrance
        sprite.setScale(0);
        scene.tweens.add({
            targets: sprite,
            scaleX: 1,
            scaleY: 1,
            duration: 400,
            ease: 'Back.easeOut',
            onComplete,
        });
    });
}
```

### CutsceneScene: Picture-Book Panels
```typescript
// Simple cutscene scene showing 2-3 illustrated panels with text
export class CutsceneScene extends Phaser.Scene {
    constructor() { super({ key: 'CutsceneScene' }); }

    create(data: { panels: CutscenePanel[], nextScene: string }): void {
        this.cameras.main.fadeIn(300);
        let panelIndex = 0;

        const showPanel = (index: number) => {
            // Clear previous panel
            this.children.removeAll(true);

            const panel = data.panels[index];

            // Background
            this.add.rectangle(512, 384, 1024, 768, 0x2a1a4a);

            // Panel frame (picture-book style)
            const frame = this.add.graphics();
            frame.fillStyle(0xffeedd, 1);
            frame.fillRoundedRect(112, 80, 800, 450, 20);
            frame.lineStyle(6, 0x886633, 1);
            frame.strokeRoundedRect(112, 80, 800, 450, 20);

            // Scene illustration (procedural, using Numberblock sprites)
            this.renderPanelIllustration(panel);

            // Narration text below the panel
            this.add.text(512, 590, panel.text, {
                fontFamily: 'Arial Black',
                fontSize: '28px',
                color: '#ffffff',
                stroke: '#333333',
                strokeThickness: 5,
                align: 'center',
                wordWrap: { width: 700 },
            }).setOrigin(0.5, 0);

            // "Tap to continue" prompt
            const prompt = this.add.text(512, 720, 'Tap!', {
                fontFamily: 'Arial',
                fontSize: '20px',
                color: '#aaaacc',
            }).setOrigin(0.5);

            this.tweens.add({
                targets: prompt,
                alpha: { from: 0.4, to: 1 },
                duration: 800,
                yoyo: true,
                repeat: -1,
            });

            // Click anywhere to advance
            this.input.once('pointerdown', () => {
                panelIndex++;
                if (panelIndex < data.panels.length) {
                    this.cameras.main.fadeOut(200, 0, 0, 0);
                    this.cameras.main.once('camerafadeoutcomplete', () => {
                        this.cameras.main.fadeIn(200);
                        showPanel(panelIndex);
                    });
                } else {
                    // All panels shown -- transition to next scene
                    this.cameras.main.fadeOut(300, 0, 0, 0);
                    this.cameras.main.once('camerafadeoutcomplete', () => {
                        this.scene.start(data.nextScene);
                    });
                }
            });
        };

        showPanel(0);
    }
}
```

## Character Personality Reference

Show-faithful personality data for the core ten Numberblocks (1-10).

| # | Name | Personality | Catchphrase(s) | Idle Animation | Number Property |
|---|------|-------------|-----------------|----------------|-----------------|
| 1 | One | Brave, adventurous, always first | "I'm One!" / "That was fun!" | Gentle bounce | First number, smallest |
| 2 | Two | Friendly, loves dancing, reliable | "One-two, one-two!" | Side-to-side sway (dancing) | Pairs, even number |
| 3 | Three | Performer, juggler, entertainer | "Easy peasy lemon squeezy!" | Juggle bob (three-beat oscillation) | Odd, triangle number |
| 4 | Four | Square-obsessed, scared of circles | "I'm a square!" / "2 by 2!" | Square pulse (uniform scale) | First square number |
| 5 | Five | Singer, musical, star quality | "Hi-five!" / "I feel alive!" | Rhythmic bob (musical beat) | Hand/fingers, odd |
| 6 | Six | Game lover, dice roller, rhymer | "Roll the dice!" | Gentle roll/tilt | Perfect number, dice faces |
| 7 | Seven | Lucky, rainbow-colored, cheerful | "Lucky Seven!" | Rainbow shimmer (alpha pulse) | Lucky number, rainbow |
| 8 | Eight | Superhero "Octoblock", shape-shifter | "Octoblock!" | Heroic flex (width pulse) | Cube number (2x2x2) |
| 9 | Nine | Square like Four but bigger, sneezy | "Ah-choo!" | Sneeze build-up (slight shake) | Square number (3x3) |
| 10 | Ten | Rocket launcher, counts on fingers | "Blast off!" / "Touchdown!" | Countdown sway | Base-10, two hands |

### Discretion: Celebration Audio
**Recommendation:** Defer celebration audio (sound effects, musical stings) to Phase 4 where the full audio system is built. Phase 3 builds the visual celebration system (confetti, dance, reveal) and exposes hooks where audio can be plugged in later. This avoids building a partial audio system that gets rebuilt.

### Discretion: Cutscene Panel Art Style
**Recommendation:** Use procedural rendering with existing Numberblock sprites placed in simple illustrated scenes (colored rectangle backgrounds, basic shapes for ground/sky/structures). This matches the existing art style (all procedural Graphics-based) and avoids needing an external art pipeline. Each panel is composed from: background color, ground rectangle, Numberblock sprites via `createNumberBlockSprite()`, and simple shape decorations.

### Discretion: Hub/Map Visual Design
**Recommendation:** A vertical or horizontal scrolling map showing connected level nodes (circles/rectangles) with the growing structure in the center. Completed levels show a checkmark. The structure is a simple Numberland building assembled from colored blocks -- each completed level adds a section. Use the existing parallax background pattern for the hub's sky/hills.

### Discretion: Character Reveal Order
**Recommendation:** The player starts knowing 1-3 (the simplest). New characters are revealed as level rewards:
- Level 1 completion: Meet **Four** (introduces square numbers)
- Level 2 completion: Meet **Five** (introduces hi-five/hand counting)
- Level 3 completion: Meet **Six** and **Seven** (bigger numbers, rainbow)
- Level 4 completion: Meet **Eight** and **Nine** (superhero, squares again)
- Level 5 completion: Meet **Ten** (the grand finale, blast off!)

This gives a natural progression and keeps reveals exciting through all 5 planned levels.

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Phaser 3 ParticleManager (add.particles returns ParticleEmitterManager) | `scene.add.particles(x, y, texture, config)` returns ParticleEmitter directly | Phaser 3.60+ | Old ParticleManager API removed; use new direct emitter API (already used in VFXSystem) |
| `scene.transition()` with duration/camera | `scene.start()` + manual camera fadeIn/fadeOut | Varies | `scene.transition()` works but has complex lifecycle; manual fade is simpler and more predictable |
| Sprite sheet frame animations for characters | Tween-based procedural animations on static textures | N/A (project decision) | No sprite sheets to manage; all animation via scale/rotation/alpha tweens |

**Deprecated/outdated:**
- `ParticleEmitterManager` class -- removed in Phaser 3.60. Use `scene.add.particles()` directly. The existing VFXSystem already uses the correct API.
- `Phaser.GameObjects.Particles.ParticleEmitterManager` -- no longer exists. Particle emitters are now standalone GameObjects.

## Open Questions

1. **How many NPCs per level in Phase 4?**
   - What we know: Current GameScene has 4 NPCs (1, 2, 4, 5). Phase 3 builds the personality system; Phase 4 designs actual levels.
   - What's unclear: Whether levels will have more/fewer NPCs, affecting performance of proximity checks and idle tween counts.
   - Recommendation: Design the system to handle up to 8 NPCs per level. At that count, per-frame proximity checks and active tweens are negligible.

2. **Hub structure visual complexity**
   - What we know: The structure grows as levels complete. It doubles as level select.
   - What's unclear: How visually complex the structure needs to be to feel rewarding.
   - Recommendation: Start simple -- a tower of colored blocks that grows taller with each level. Each level adds a "floor" of blocks. The tower is built from Numberblock-colored rectangles matching the level's theme.

3. **Speech bubble duration and triggering**
   - What we know: NPCs say catchphrases when idle and hints when relevant to puzzles.
   - What's unclear: When exactly to show hints vs. catchphrases, and how long bubbles should stay visible.
   - Recommendation: Show catchphrase on first greeting (player enters 150px range), display for 3 seconds, then hide. Hint bubbles are triggered by puzzle context (Phase 4 integration). Don't show bubbles during combine/split animations (check state machine).

## Sources

### Primary (HIGH confidence)
- Phaser 3.90.0 source code -- existing codebase patterns (EventBus, VFXSystem, HUDScene, NPCBlock)
- [Phaser Official Docs: Tweens](https://docs.phaser.io/phaser/concepts/tweens) -- tween config, chain, ease functions
- [Phaser Official Docs: Particles](https://docs.phaser.io/phaser/concepts/gameobjects/particles) -- emitter config, explode, gravity, tint
- [Phaser Official Docs: Cross Scene Communication](https://docs.phaser.io/phaser/concepts/scenes/cross-scene-communication) -- EventEmitter pattern
- [Rex Notes: Tween](https://rexrainbow.github.io/phaser3-rex-notes/docs/site/tween/) -- comprehensive tween reference

### Secondary (MEDIUM confidence)
- [Phaser Speech Bubble Example](https://phaser.io/examples/v3.85.0/game-objects/text/view/speech-bubble) -- Graphics + Text speech bubble pattern
- [Phaser Forum: Confetti Effect](https://phaser.discourse.group/t/confetti-effect/9943) -- community particle config for confetti
- [Numberblocks Wiki](https://numberblocks.fandom.com/wiki/Numberblocks_(characters)) -- character personalities and catchphrases
- [Ourcade: Scene Communication](https://blog.ourcade.co/posts/2020/phaser3-how-to-communicate-between-scenes/) -- parallel scene patterns

### Tertiary (LOW confidence)
- [Numberblocks TV Tropes](https://tvtropes.org/pmwiki/pmwiki.php/Characters/Numberblocks) -- character personality details (fan-maintained, may have inaccuracies)

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- no new libraries, all built on existing Phaser 3.90.0 features already proven in the codebase
- Architecture: HIGH -- extends established patterns (NPCBlock, VFXSystem, EventBus, parallel scenes)
- Character personalities: MEDIUM -- based on show knowledge and fan wiki; player is familiar with the show, so any small inaccuracies are acceptable for "inspired by, not exact replica"
- Pitfalls: HIGH -- based on direct analysis of existing codebase patterns and known Phaser 3 behavior

**Research date:** 2026-02-10
**Valid until:** 2026-03-10 (stable -- Phaser 3 APIs are mature, character data is static)
