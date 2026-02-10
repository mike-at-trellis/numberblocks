# Phase 1: Foundation + Movement - Research

**Researched:** 2026-02-10
**Domain:** Vite/TypeScript/Phaser 3.90.0 migration, texture-cached rendering, Arcade Physics platformer movement, camera follow, scene flow
**Confidence:** HIGH

## Summary

Phase 1 modernizes the codebase from ES5/CDN globals to TypeScript + Vite + Phaser 3.90.0, converts the current Graphics-based Numberblock rendering to texture-cached sprites, extends rendering to support numbers 1-20 with show-faithful layouts, builds a scrolling platformer world with Arcade Physics, and implements player movement (walk, jump, click-to-move with auto-jump), instant respawn, and a two-scene flow (start screen + game scene).

The official Phaser TypeScript/Vite template (`phaserjs/template-vite-ts`) provides a verified starting point: Phaser 3.90.0 + Vite 6.3.1 + TypeScript 5.7.2. The migration from the current ES5 globals is straightforward because Phaser 3's API is identical in TypeScript -- it is the same library with type definitions, not a different API surface. The main conversion work is replacing `var` globals and `Phaser.Class` patterns with ES module `import`/`export` and TypeScript `class` syntax.

The critical technical risk is the Graphics-to-texture conversion. The current `NumberBlock.js` creates individual `scene.add.graphics()` objects per unit block -- for a Numberblock 20, that is 20+ Graphics objects. This must be converted to `graphics.generateTexture()` calls that bake each Numberblock into a single cached sprite texture before building animations on top.

**Primary recommendation:** Start from the official `phaserjs/template-vite-ts` template, port `NumberBlock.js` logic into TypeScript with `generateTexture()` caching, then build movement on Arcade Physics with texture-backed sprites.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- Mostly flat terrain with occasional raised platforms -- platforms exist but jumping is EASY, never a barrier
- Scrolling world -- camera follows the player, levels extend beyond the screen
- Show-faithful visual tone -- bright solid colors, simple shapes, sky blue background, looks like an episode of Numberblocks
- Decorated backgrounds -- trees, clouds, hills, flowers. Numberland should feel like a place, not a puzzle board
- Bouncy, springy jumps -- blocks hop playfully, higher than strictly needed, with a little squish on landing
- Click-to-move with auto-jump -- block walks toward click position and automatically jumps over small gaps or onto low platforms in the way
- Block size does NOT affect movement -- whether you're One or Twenty, walk speed and jump height stay the same. Simpler for a 4.5-year-old, avoids frustration
- No-failure respawn -- instant respawn at nearest safe spot if player falls, no death animation or delay

### Claude's Discretion
- Walk speed tuning (somewhere between leisurely and brisk -- easy to adjust later)
- Exact jump arc parameters (height, duration, gravity)
- Start screen layout and icon choices for wordless UI
- Scene transition style (fade, slide, etc.)
- Exact platform heights and gap widths
- Background decoration density and variety per level

### Deferred Ideas (OUT OF SCOPE)
None -- discussion stayed within phase scope
</user_constraints>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Phaser 3 | 3.90.0 | Game engine | Final Phaser 3 release (May 2025). Includes scale-mode fixes, physics bug fixes, Chrome 134 text rendering fix. The official template pins this exact version. **Confidence: HIGH** |
| Vite | 6.3.1 | Build tool, dev server, HMR | Official Phaser template uses Vite 6.3.1. Vite 7 exists but is untested with Phaser templates. Stick with 6.x. **Confidence: HIGH** |
| TypeScript | 5.7.2 | Language | User decision. Official Phaser template uses ~5.7.2. Phaser ships complete `.d.ts` type definitions. **Confidence: HIGH** |
| Terser | 5.39.0 | Production minification | Included in official template for tree-shaking Phaser's large bundle. **Confidence: HIGH** |
| Arcade Physics | (bundled) | Platformer physics | Built into Phaser. Handles rectangular bodies with gravity, velocity, bounce, and collision. Designed for platformers. Matter.js is overkill. **Confidence: HIGH** |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| ESLint | 9.x | Code quality | Use flat config (`eslint.config.js`). Add after migration is working. Not critical path. |
| Prettier | latest | Formatting | Consistent style. Pair with `eslint-config-prettier`. |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| TypeScript | JavaScript + JSDoc | Prior research recommended JS for project size, but user chose TS. No downside -- Phaser's TS support is excellent. |
| Vite 6.3.1 | Vite 7.x | Would likely work but untested with official Phaser template. No benefit worth the risk. |
| Arcade Physics | Matter.js | Matter handles rotation, joints, polygon shapes. Overkill for rectangular blocks on flat platforms. Arcade is faster and simpler. |

**Installation:**
```bash
npm init -y
npm install phaser@3.90.0 terser@^5.39.0
npm install -D typescript@~5.7.2 vite@^6.3.1
```

## Architecture Patterns

### Recommended Project Structure
```
number-blocks/
  index.html                    # Entry point (Vite serves this)
  package.json
  tsconfig.json
  vite/
    config.dev.mjs              # Vite dev config (port 8080, HMR)
    config.prod.mjs             # Vite prod config (terser, code splitting)
  public/
    assets/                     # Static assets (images, audio in future)
  src/
    main.ts                     # DOM bootstrap: import StartGame, wait for DOMContentLoaded
    game/
      main.ts                   # Phaser.Game config + scene registration
      EventBus.ts               # Shared Phaser.Events.EventEmitter singleton
      scenes/
        StartScene.ts           # Click-to-start screen (unlocks audio context)
        GameScene.ts            # Main gameplay scene: world, player, platforms, camera
      entities/
        PlayerBlock.ts          # Player-controlled Numberblock with physics body
      rendering/
        NumberBlockRenderer.ts  # Texture generation + caching for Numberblocks 1-20
        BackgroundRenderer.ts   # Parallax/decoration rendering (trees, clouds, hills)
      systems/
        InputHandler.ts         # Keyboard + click-to-move + auto-jump logic
        RespawnSystem.ts        # Track safe spots, handle out-of-bounds respawn
      data/
        numberblocks.ts         # Colors, layouts, face parameters for numbers 1-20
```

### Pattern 1: Texture-Cached Numberblock Rendering
**What:** Use `graphics.generateTexture(key, width, height)` to bake each Numberblock's visual into a single cached texture, then render as a `Phaser.GameObjects.Sprite`. Maintain a texture cache keyed by number.
**When to use:** Always. Every Numberblock on screen should be a sprite backed by a cached texture, not a container of live Graphics objects.
**Why:** The current code creates N Graphics objects per Numberblock (one per unit block + face + feet). For Numberblock 20, that is 20+ draw calls per frame. `generateTexture()` collapses this to 1 draw call.
**Example:**
```typescript
// Source: Phaser official docs + generateTexture API
function generateNumberBlockTexture(
  scene: Phaser.Scene,
  number: number,
  config: NumberBlockConfig
): string {
  const key = `numberblock-${number}`;

  // Skip if already cached
  if (scene.textures.exists(key)) return key;

  const { cols, rows } = getLayout(number);
  const size = config.blockSize;
  const gap = config.blockGap;
  const totalW = cols * (size + gap) - gap;
  const totalH = rows * (size + gap) - gap;
  const feetH = size * 0.15;

  const graphics = scene.add.graphics();

  // Draw unit blocks
  const color = getColor(number);
  let blocksDrawn = 0;
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      if (blocksDrawn >= number) break;
      const bx = col * (size + gap);
      const by = (rows - 1 - row) * (size + gap); // top-down for texture
      graphics.fillStyle(color, 1);
      graphics.fillRoundedRect(bx, by, size, size, 4);
      graphics.lineStyle(2, 0x000000, 0.3);
      graphics.strokeRoundedRect(bx, by, size, size, 4);
      blocksDrawn++;
    }
  }

  // Draw face on top block, feet at bottom...
  // (same logic as current NumberBlock.drawFace, adapted for top-down coords)

  graphics.generateTexture(key, totalW, totalH + feetH);
  graphics.destroy(); // Clean up the temporary Graphics object

  return key;
}
```

### Pattern 2: Uniform Physics Body Regardless of Visual Size
**What:** All Numberblocks use the same-sized physics body for movement, regardless of their visual size (number of blocks). The sprite scales visually but the collision body remains constant.
**When to use:** Phase 1 movement. This matches the locked decision that block size does NOT affect movement.
**Why:** A 4.5-year-old should not experience different jump heights or speeds depending on which number they are. Uniform physics body means identical movement for all numbers.
**Example:**
```typescript
// Source: Phaser Arcade Physics docs
class PlayerBlock extends Phaser.Physics.Arcade.Sprite {
  private currentNumber: number = 1;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'numberblock-1');
    scene.add.existing(this);
    scene.physics.add.existing(this);

    // Fixed body size for all numbers
    const BODY_W = 48;
    const BODY_H = 60;
    this.body!.setSize(BODY_W, BODY_H);
    this.setOrigin(0.5, 1); // Bottom-center origin for ground alignment
  }

  setNumber(n: number): void {
    this.currentNumber = n;
    const key = `numberblock-${n}`;
    this.setTexture(key);
    // Visual size changes, but body stays the same
    // Scale sprite to fit within standard display bounds
  }
}
```

### Pattern 3: Click-to-Move with Auto-Jump
**What:** When the player clicks a position in the world, the character walks toward that X position. If it encounters a wall (`body.blocked.right` or `body.blocked.left`) or a gap (ground detection fails ahead), it automatically jumps.
**When to use:** Primary input method alongside arrow keys.
**Why:** A 4.5-year-old finds click-to-move intuitive. Auto-jump removes the need to coordinate jump timing, which is a common frustration point.
**Implementation approach:**
1. On `pointerdown`, convert screen coordinates to world coordinates using `pointer.worldX`
2. Store target X position
3. In `update()`, walk toward target X by setting `body.setVelocityX()` in the target direction
4. Auto-jump trigger: check `body.blocked.right` or `body.blocked.left` while walking -- if blocked horizontally and on the floor, auto-trigger jump
5. Additionally, cast a small overlap check slightly ahead and below the player to detect gaps -- if the gap is small enough, trigger jump
6. Stop walking when within a threshold of target X
**Important:** Use `pointer.worldX` (not `pointer.x`) to get world-space coordinates, as the camera scrolls. Pointer worldX/worldY are updated during input events automatically.

### Pattern 4: Bouncy Jump with Landing Squish
**What:** Jump uses a negative Y velocity against gravity. On landing (transition from airborne to `body.onFloor()`), play a squash-and-stretch tween on the sprite's scale.
**When to use:** Every jump. This is the "bouncy, springy" feel from the locked decisions.
**Example:**
```typescript
// Jump initiation
if (body.onFloor() && jumpRequested) {
  this.setVelocityY(-JUMP_VELOCITY); // negative = up
}

// Landing detection in update()
if (body.onFloor() && this.wasAirborne) {
  this.wasAirborne = false;
  // Squish on landing
  this.scene.tweens.add({
    targets: this,
    scaleX: 1.2,
    scaleY: 0.8,
    duration: 80,
    yoyo: true,
    ease: 'Quad.easeOut'
  });
}
if (!body.onFloor()) {
  this.wasAirborne = true;
}
```

### Pattern 5: Camera Follow with Deadzone
**What:** Camera follows the player with lerp smoothing and a deadzone so small movements don't jiggle the view.
**Example:**
```typescript
// Source: Phaser Camera API docs
this.cameras.main.startFollow(this.player, true, 0.1, 0.1);
this.cameras.main.setDeadzone(200, 100);
this.cameras.main.setBounds(0, 0, worldWidth, worldHeight);
this.physics.world.setBounds(0, 0, worldWidth, worldHeight);
```

### Pattern 6: Instant Respawn System
**What:** Track safe positions (spawn point + platform surfaces). When player falls below the world or into a death zone, instantly teleport to the nearest safe position. No animation, no delay, no death feedback.
**Implementation:**
1. Maintain an array of safe positions, updated whenever the player is grounded on a platform
2. Record the last safe position every N frames (e.g., every 30 frames while `body.onFloor()` is true)
3. When `player.y > worldHeight + buffer`, immediately `player.setPosition(lastSafeX, lastSafeY)` and `player.setVelocity(0, 0)`
4. No screen shake, no fade, no respawn animation -- just instant teleport back

### Anti-Patterns to Avoid
- **Live Graphics for gameplay sprites:** Never use `scene.add.graphics()` for objects that persist on screen during gameplay. Always `generateTexture()` then destroy the Graphics object.
- **Container with physics:** Do not put a physics body on a `Phaser.GameObjects.Container`. Arcade Physics has known scaling/sizing bugs with containers. Use `Phaser.Physics.Arcade.Sprite` directly.
- **`game.events` for custom events:** Use a dedicated `EventBus` singleton (`new Phaser.Events.EventEmitter()`), not `this.game.events`, to avoid colliding with Phaser's internal event names.
- **Scene-local state without cleanup:** Always initialize per-scene state in `init()` or `create()`, and clean up event listeners on the scene's `shutdown` event.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Physics system | Custom collision detection, gravity simulation | Phaser Arcade Physics (bundled) | Gravity, velocity, bounce, collision, overlap -- all built in. Arcade handles platformer use case directly. |
| Sprite rendering pipeline | Manual canvas/WebGL draw calls | `graphics.generateTexture()` + `Phaser.Physics.Arcade.Sprite` | Phaser's texture pipeline is GPU-optimized. Manual rendering bypasses batching. |
| Camera follow | Manual scroll tracking in update() | `camera.startFollow()` + `camera.setDeadzone()` + `camera.setBounds()` | Built-in lerp, deadzone, and bounds. Hand-rolling this introduces edge-case jitter. |
| Input handling | Raw DOM event listeners | `this.input.keyboard.createCursorKeys()` + `this.input.on('pointerdown')` | Phaser normalizes input across browsers and handles focus/blur correctly. |
| Scene transitions | Manual alpha tweening between scenes | `camera.fadeOut()` / `camera.fadeIn()` + `Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE` | Built-in camera effects with event callbacks. |

**Key insight:** Phaser 3 has all the infrastructure needed for Phase 1. The entire phase is about wiring Phaser's existing systems together correctly (Arcade Physics, Camera, Sprites, Tweens, Input, Scenes), not building custom systems.

## Common Pitfalls

### Pitfall 1: Graphics Objects Instead of Textures (CRITICAL)
**What goes wrong:** The existing codebase creates `scene.add.graphics()` per unit block. During gameplay with movement, scrolling, and multiple entities, this causes frame drops because each Graphics object triggers per-frame path tessellation (WebGL) or context draw operations (Canvas).
**Why it happens:** Graphics is the easiest Phaser drawing API. The prototype works fine statically. Developers don't notice the cliff until animation.
**How to avoid:** Call `graphics.generateTexture(key, w, h)` immediately after drawing, use the resulting texture key for sprites, then `graphics.destroy()`. Generate textures once during scene preload or initialization, not per frame.
**Warning signs:** FPS drops below 60 when the player moves or camera scrolls. Chrome DevTools Performance panel shows many draw calls.

### Pitfall 2: Pointer Coordinates in Scrolling World
**What goes wrong:** Click-to-move uses `pointer.x` / `pointer.y` (screen coordinates) instead of `pointer.worldX` / `pointer.worldY` (world coordinates). When the camera has scrolled, clicks target the wrong world position.
**Why it happens:** In a non-scrolling prototype, screen and world coordinates are identical. The bug only manifests after adding camera follow.
**How to avoid:** Always use `pointer.worldX` / `pointer.worldY` for world-space calculations. These are automatically updated during input events.
**Warning signs:** Click-to-move sends the player to the wrong position after the camera has scrolled.

### Pitfall 3: Physics Body on Container
**What goes wrong:** A Numberblock might seem natural as a `Phaser.GameObjects.Container` (grouping unit block sprites). Adding a physics body to a Container works initially but has known bugs with sizing, offset, and scaling in Arcade Physics.
**Why it happens:** Container seems like the right abstraction for a composite game object. Phaser allows adding physics to containers but it is not well-tested.
**How to avoid:** Use `Phaser.Physics.Arcade.Sprite` for the player. The sprite's texture is a single pre-baked image from `generateTexture()`. No container needed.
**Warning signs:** Physics body doesn't align with visual, or body size is wrong after texture swap.

### Pitfall 4: Scene State Persisting Across Restarts
**What goes wrong:** Properties set on `this` in a scene's `create()` survive `scene.restart()` because Phaser reuses the same scene instance. Stale state from a previous run causes ghost collision handlers, duplicate event listeners, or incorrect initial positions.
**Why it happens:** Developers assume `create()` starts fresh. It does re-run, but the object instance is the same.
**How to avoid:** Reset ALL per-scene state in `init()` (which runs before `create()` on every start/restart). Clean up event listeners in `shutdown`: `this.events.on('shutdown', this.cleanup, this)`.
**Warning signs:** Bugs that only appear after restarting a scene (second playthrough, respawn, etc.).

### Pitfall 5: Auto-Jump Triggers on Every Wall
**What goes wrong:** The auto-jump logic checks `body.blocked.right/left` and jumps whenever blocked. This causes the player to jump against every wall they walk into, even tall walls they can't jump over, creating an uncontrolled bouncing effect.
**Why it happens:** `body.blocked` is true for any collision, not just "small obstacle the player should hop over."
**How to avoid:** Only auto-jump when the obstacle height is within jumpable range. Check by casting a small overlap test at jump-height above the blocking tile. If there is free space at jump height, the obstacle is small enough to auto-jump. If blocked at jump height too, do not jump -- the wall is too tall.
**Warning signs:** Player bounces repeatedly against a wall they cannot get over.

### Pitfall 6: Missing Numberblock Layouts for 11-20
**What goes wrong:** The existing `getLayout()` function only handles 1-10 (and only has special cases for 4 and 9). Numbers 11-20 are needed for this phase but have no layout rules, defaulting to a single-column stack which is visually wrong and very tall.
**Why it happens:** The prototype only renders 1-10. Layout rules for 11-20 require knowledge of the show's conventions.
**How to avoid:** Define layouts for every number 1-20 in the data module. See the "Numberblock Layouts 1-20" section below for show-faithful defaults.
**Warning signs:** Numberblock 20 renders as a 1x20 tower instead of a 2x10 rectangle.

## Code Examples

### Vite + TypeScript Project Bootstrap
```typescript
// src/main.ts
// Source: Official phaserjs/template-vite-ts
import { StartGame } from './game/main';

document.addEventListener('DOMContentLoaded', () => {
  StartGame('game-container');
});
```

```typescript
// src/game/main.ts
import Phaser from 'phaser';
import { StartScene } from './scenes/StartScene';
import { GameScene } from './scenes/GameScene';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  width: 1024,
  height: 768,
  backgroundColor: '#87CEEB',
  parent: 'game-container',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: 800 },
      debug: false // Toggle true during development
    }
  },
  scene: [StartScene, GameScene]
};

export function StartGame(parent: string): Phaser.Game {
  return new Phaser.Game({ ...config, parent });
}
```

### tsconfig.json
```json
// Source: Official phaserjs/template-vite-ts
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "module": "ESNext",
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "isolatedModules": true,
    "moduleDetection": "force",
    "noEmit": true,
    "strictPropertyInitialization": false,
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "noUncheckedSideEffectImports": true
  },
  "include": ["src"]
}
```

### Start Scene (Audio Context Unlock)
```typescript
// Source: Phaser camera fade API + audio unlock pattern
export class StartScene extends Phaser.Scene {
  constructor() {
    super({ key: 'StartScene' });
  }

  create(): void {
    // Sky blue background
    this.cameras.main.setBackgroundColor('#87CEEB');

    // Large play button icon (triangle in circle) -- no text
    const cx = this.scale.width / 2;
    const cy = this.scale.height / 2;

    // Play button as interactive sprite (generated texture or loaded asset)
    const playButton = this.add.circle(cx, cy, 60, 0x44aa44);
    playButton.setInteractive({ useHandCursor: true });

    // Triangle icon inside
    const triangle = this.add.triangle(cx + 8, cy, 0, -20, 0, 20, 30, 0, 0xffffff);

    playButton.on('pointerdown', () => {
      // This click unlocks the audio context
      this.cameras.main.fadeOut(300, 0, 0, 0);
      this.cameras.main.once(
        Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE,
        () => { this.scene.start('GameScene'); }
      );
    });
  }
}
```

### Arcade Physics Platformer Setup
```typescript
// Source: Phaser Arcade Physics docs
export class GameScene extends Phaser.Scene {
  private player!: Phaser.Physics.Arcade.Sprite;
  private platforms!: Phaser.Physics.Arcade.StaticGroup;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;

  create(): void {
    // World bounds (scrolling level, wider than screen)
    const WORLD_WIDTH = 3200;
    const WORLD_HEIGHT = 768;
    this.physics.world.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    // Platforms (static bodies)
    this.platforms = this.physics.add.staticGroup();
    // Ground: full-width platform at bottom
    // Add as a tiled sprite or series of sprites

    // Player
    this.player = this.physics.add.sprite(100, 600, 'numberblock-1');
    this.player.setOrigin(0.5, 1);
    this.player.setBounce(0.1);
    this.player.setCollideWorldBounds(true);
    this.player.body!.setSize(48, 60);

    // Collision
    this.physics.add.collider(this.player, this.platforms);

    // Camera
    this.cameras.main.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    this.cameras.main.startFollow(this.player, true, 0.1, 0.1);
    this.cameras.main.setDeadzone(200, 100);

    // Input
    this.cursors = this.input.keyboard!.createCursorKeys();
  }
}
```

### Click-to-Move with Auto-Jump
```typescript
// In InputHandler.ts or GameScene update
private targetX: number | null = null;

// On pointerdown
this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
  this.targetX = pointer.worldX; // World coords, not screen
});

// In update()
update(): void {
  const body = this.player.body as Phaser.Physics.Arcade.Body;
  const WALK_SPEED = 200;
  const JUMP_VELOCITY = 450;
  const ARRIVAL_THRESHOLD = 10;

  // Keyboard input (overrides click-to-move)
  if (this.cursors.left.isDown) {
    body.setVelocityX(-WALK_SPEED);
    this.targetX = null; // Cancel click-to-move
  } else if (this.cursors.right.isDown) {
    body.setVelocityX(WALK_SPEED);
    this.targetX = null;
  } else if (this.targetX !== null) {
    // Click-to-move
    const dx = this.targetX - this.player.x;
    if (Math.abs(dx) < ARRIVAL_THRESHOLD) {
      body.setVelocityX(0);
      this.targetX = null;
    } else {
      body.setVelocityX(dx > 0 ? WALK_SPEED : -WALK_SPEED);
    }
  } else {
    body.setVelocityX(0);
  }

  // Jump (manual)
  const jumpPressed = this.cursors.up.isDown || this.cursors.space?.isDown;
  if (jumpPressed && body.onFloor()) {
    body.setVelocityY(-JUMP_VELOCITY);
  }

  // Auto-jump (when walking via click and blocked by small obstacle)
  if (this.targetX !== null && body.onFloor()) {
    const movingRight = body.velocity.x > 0;
    const movingLeft = body.velocity.x < 0;
    if ((movingRight && body.blocked.right) || (movingLeft && body.blocked.left)) {
      // Check if obstacle is jumpable (free space above)
      // Simple version: just auto-jump. Refine later with height check.
      body.setVelocityY(-JUMP_VELOCITY);
    }
  }

  // Respawn check
  if (this.player.y > this.physics.world.bounds.height + 100) {
    this.respawnPlayer();
  }
}
```

### generateTexture for Numberblock
```typescript
// Source: Phaser Graphics API + generateTexture docs
function cacheNumberBlockTexture(scene: Phaser.Scene, n: number): string {
  const key = `numberblock-${n}`;
  if (scene.textures.exists(key)) return key;

  const layout = getLayout(n);
  const color = getColor(n);
  const SIZE = 40;
  const GAP = 2;
  const cell = SIZE + GAP;
  const totalW = layout.cols * cell - GAP;
  const totalH = layout.rows * cell - GAP;
  const feetH = SIZE * 0.2;
  const textureH = totalH + feetH;

  const gfx = scene.add.graphics();

  // Draw blocks (top-down texture coordinates)
  let drawn = 0;
  for (let row = 0; row < layout.rows; row++) {
    for (let col = 0; col < layout.cols; col++) {
      if (drawn >= n) break;
      const bx = col * cell;
      const by = row * cell;
      gfx.fillStyle(color, 1);
      gfx.fillRoundedRect(bx, by, SIZE, SIZE, 4);
      gfx.lineStyle(2, 0x000000, 0.3);
      gfx.strokeRoundedRect(bx, by, SIZE, SIZE, 4);
      drawn++;
    }
  }

  // Draw face on top-center block
  // Draw feet at bottom
  // Draw number on body

  gfx.generateTexture(key, totalW, textureH);
  gfx.destroy(); // Important: free the Graphics object

  return key;
}

// Pre-cache all textures during scene create
for (let n = 1; n <= 20; n++) {
  cacheNumberBlockTexture(this, n);
}
```

## Numberblock Layouts 1-20

Show-faithful default arrangements based on the BBC Numberblocks series. Each number has a canonical shape it appears as most of the time.

**Sources:** Numberblocks Wiki (Arrangements page), character pages for 11-20, show episode reference. Confidence: MEDIUM -- based on wiki descriptions and search results, not frame-by-frame show verification. The 4.5-year-old player will notice if shapes are wrong.

| Number | Cols | Rows | Shape Description | Color (hex) | Notes |
|--------|------|------|-------------------|-------------|-------|
| 1 | 1 | 1 | Single block | 0xFF0000 (red) | |
| 2 | 1 | 2 | Tall pair | 0xFF8800 (orange) | |
| 3 | 1 | 3 | Tall stack | 0xFFDD00 (yellow) | |
| 4 | 2 | 2 | Square | 0x00AA00 (green) | Square number, square eyes in show |
| 5 | 1 | 5 | Tall stack | 0x0055FF (blue) | Default is single column |
| 6 | 2 | 3 | Rectangle | 0x8800CC (purple) | 2 wide, 3 tall |
| 7 | 1 | 7 | Tall stack | 0xFF66AA (pink/rainbow) | Default single column; rainbow colors in show |
| 8 | 2 | 4 | Rectangle | 0x8B4513 (brown) | 2 wide, 4 tall |
| 9 | 3 | 3 | Square | 0x000088 (dark blue) | Square number |
| 10 | 2 | 5 | Rectangle | 0xFFFFFF (white) | White blocks with red border in show |
| 11 | * | * | 10-block (2x5) + 1 red block on top-right | 0xFFFFFF + 0xFF0000 | "Ten and One" -- composite. See note below. |
| 12 | 3 | 4 | Rectangle | 0xFFFFFF + 0xFF8800 | "Super rectangle" -- 3 wide, 4 tall |
| 13 | * | * | 10-block (2x5) + 3 yellow on top | 0xFFFFFF + 0xFFDD00 | Composite: ten plus three |
| 14 | 2 | 7 | Rectangle | 0xFFFFFF + 0x00FF00 | 2 wide, 7 tall |
| 15 | * | * | Step shape | 0xFFFFFF + 0x00DDDD | Staircase arrangement |
| 16 | 4 | 4 | Square | 0xFFFFFF + 0x4400AA | Square number (4x4) |
| 17 | * | * | 10-block (2x5) + 7 rainbow on top | 0xFFFFFF + rainbow | Composite: ten plus seven "hat" |
| 18 | 3 | 6 | Rectangle | 0xFFFFFF + 0xFF00FF | 3 wide, 6 tall |
| 19 | * | * | 10-block (tall) + 9 (3x3) | 0xFFFFFF + 0x888888 | Composite: ten and nine |
| 20 | 2 | 10 | Rectangle | 0xFFCC88 (apricot) | Two ten-blocks side by side |

**Implementation note for 11-20:** Numbers 11-20 in the show are "numberblock compound characters" -- they are visually composed of a Ten block (white with red border) plus a ones block (with that number's color). For the game rendering at this phase, a simplified approach is acceptable:
- **Simple approach (recommended for Phase 1):** Render 11-20 as uniform-color rectangles in their default arrangement. Use a single color per number (the ones digit's color). This is simpler to implement and still recognizable.
- **Show-faithful approach (Phase 2+):** Render with the white ten-block region and colored ones-block region. This requires multi-color rendering per Numberblock, which complicates the texture generation. Defer to when visual fidelity matters more (combine/split animations).

**Recommended `getLayout()` function for Phase 1:**
```typescript
function getLayout(n: number): { cols: number; rows: number } {
  const layouts: Record<number, { cols: number; rows: number }> = {
    1:  { cols: 1, rows: 1 },
    2:  { cols: 1, rows: 2 },
    3:  { cols: 1, rows: 3 },
    4:  { cols: 2, rows: 2 },
    5:  { cols: 1, rows: 5 },
    6:  { cols: 2, rows: 3 },
    7:  { cols: 1, rows: 7 },
    8:  { cols: 2, rows: 4 },
    9:  { cols: 3, rows: 3 },
    10: { cols: 2, rows: 5 },
    11: { cols: 3, rows: 4 }, // Simplified: 11 blocks in 3x4 grid (last spot empty)
    12: { cols: 3, rows: 4 },
    13: { cols: 3, rows: 5 }, // Simplified: 13 blocks in 3x5 grid (2 empty)
    14: { cols: 2, rows: 7 },
    15: { cols: 3, rows: 5 },
    16: { cols: 4, rows: 4 },
    17: { cols: 3, rows: 6 }, // Simplified: 17 blocks in 3x6 grid (1 empty)
    18: { cols: 3, rows: 6 },
    19: { cols: 4, rows: 5 }, // Simplified: 19 blocks in 4x5 grid (1 empty)
    20: { cols: 2, rows: 10 },
  };
  return layouts[n] ?? { cols: 1, rows: n }; // Fallback: single column
}
```

## Movement Parameter Recommendations (Claude's Discretion)

These are starting values. All should be exposed as constants that are easy to tune.

| Parameter | Recommended Value | Rationale |
|-----------|-------------------|-----------|
| Walk speed | 200 px/sec | Brisk enough to feel responsive, slow enough for a child to control. Between "leisurely" and "brisk" as specified. |
| Jump velocity | -450 px/sec (upward) | With gravity 800, this gives a peak height of ~126px (about 3 block-heights). "Higher than strictly needed." |
| Gravity | 800 px/sec^2 | Standard platformer feel. Lower than Mario-like (1200+), which makes jumps floatier and more forgiving. |
| Jump duration | ~0.56 sec (up) + ~0.56 sec (down) = ~1.12 sec total | Derived from velocity/gravity. Long enough to be bouncy, short enough to not feel floaty. |
| Bounce on body | 0.1 | Slight bounce on landing. Just enough to feel springy. |
| Landing squish duration | 80ms squash + 80ms restore (yoyo tween) | Quick pop. Use `Quad.easeOut` for natural deceleration. |
| Landing squish scale | scaleX: 1.2, scaleY: 0.8 | Noticeable but not cartoonishly exaggerated. |
| Camera lerp | 0.1 (both X and Y) | Smooth follow, not snappy. The camera glides. |
| Camera deadzone | 200px wide, 100px tall | Player can move within this zone without camera movement. Prevents jitter on small movements. |
| Arrival threshold (click-to-move) | 10px | How close to target before stopping. |
| Platform height | ~48-64px above ground | Low enough that the default jump easily clears it. |
| Gap width (auto-jumpable) | 64-96px | Small enough that walking speed carries the player across during a jump arc. |

## Scene Flow

### Start Screen -> Game Scene
1. **StartScene**: Sky blue background, large play button icon (circle with triangle), decorative Numberblocks standing around. No text. Touch/click the play button to start.
2. On click: `camera.fadeOut(300)`, then on `FADE_OUT_COMPLETE`, `scene.start('GameScene')`.
3. **GameScene**: `camera.fadeIn(300)` at start of `create()`. Player spawns, camera follows, gameplay begins.

### Transition Style Recommendation (Claude's Discretion)
**Fade to black** (300ms) between scenes. Simple, universal, works for a child. No slide or wipe -- those imply spatial relationships between scenes that don't exist yet.

### Start Screen Layout Recommendation (Claude's Discretion)
- Sky blue background with green ground strip
- Title: Numberblocks characters (a few rendered 1-5 standing on the ground) as decoration
- Center: Large circular play button (green circle, white triangle) -- minimum 120x120px click target
- No text labels anywhere

## Background Decoration (Claude's Discretion)

### Approach
Use simple geometric shapes rendered to textures, placed as sprites with parallax scrolling:
- **Far layer (0.2 scroll factor):** Clouds (white rounded rectangles), sun (yellow circle), distant hills (green curves)
- **Mid layer (0.5 scroll factor):** Trees (brown rectangle trunk + green circle/triangle top), small hills
- **Near layer (1.0 scroll factor):** Flowers (colored circles on thin stems), grass patches, bushes

### Density
- Clouds: 1 every ~400px, randomized Y and size
- Trees: 1 every ~200-300px, varied height
- Flowers: clusters of 3-5 every ~150px
- Hills: 2-3 per screen width in the far layer

### Visual Tone
All shapes should be bold, simple, and slightly oversized -- matching the show's "preschool illustration" aesthetic. No gradients, no realistic textures, no shadows. Pure solid fills with optional thin outlines.

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Phaser CDN via `<script>` tag | npm install + ES module import via Vite | Phaser templates updated 2024-2025 | All modern Phaser projects use bundlers. CDN is only for quick prototypes. |
| `Phaser.Class({})` for scenes | ES6/TS `class extends Phaser.Scene` | Phaser 3.x has supported both; TS template uses class syntax | Class syntax is cleaner, enables TypeScript, and is the documented pattern. |
| `var` globals for cross-file sharing | ES module `import`/`export` | Standard since ES2015, universal browser support | Eliminates global namespace pollution. Vite handles module bundling. |
| Graphics objects for all visuals | `generateTexture()` for static visuals, sprites for gameplay | Always been the recommended approach, but prototypes skip it | Critical for performance. Phase 1 must convert before Phase 2 adds animations. |
| Phaser 3.80.1 | Phaser 3.90.0 | May 2025 | Final Phaser 3 release. No breaking changes from 3.80.1. Bug fixes for scale modes and Chrome text rendering. |

**Deprecated/outdated:**
- `Phaser.Class({})` pattern: Still works but not the TypeScript way. Use `class extends Phaser.Scene`.
- `.eslintrc` config format: ESLint 9 requires flat config (`eslint.config.js`). Legacy format no longer supported.

## Open Questions

1. **Numbers 11-20 multi-color rendering**
   - What we know: The show renders 11-20 as composite characters with white ten-blocks and colored ones-blocks
   - What's unclear: How much visual fidelity is needed in Phase 1 vs Phase 2
   - Recommendation: Use simplified single-color rendering in Phase 1. The layout shapes are more important than the color composition for now. Revisit when combine/split animations need to show the ten-block separating.

2. **Auto-jump height detection**
   - What we know: `body.blocked.right/left` detects any wall collision. We need to distinguish jumpable obstacles from tall walls.
   - What's unclear: The exact mechanism for probing obstacle height in Arcade Physics (no built-in raycast)
   - Recommendation: Use a simple overlap check: place a temporary invisible body at jump-height ahead of the player. If it does not collide with the tilemap/platform, the obstacle is jumpable. Start with the simple "always auto-jump when blocked" approach and refine if it causes problems during testing.

3. **Numberblock visual scale in physics body**
   - What we know: All numbers share the same physics body size, but Numberblock 20 (2x10) is visually much taller than Numberblock 1 (1x1)
   - What's unclear: How to visually display a very tall Numberblock (like 20) while keeping the physics body small and consistent
   - Recommendation: Scale the sprite to fit within a maximum display height (e.g., 120px). The sprite becomes a visual representation, not a 1:1 pixel mapping. The physics body is always 48x60px regardless. This means smaller numbers have larger individual blocks visually, and larger numbers have smaller blocks -- which is an acceptable tradeoff for uniform movement.

## Sources

### Primary (HIGH confidence)
- [Phaser official Vite-TS template](https://github.com/phaserjs/template-vite-ts) -- project structure, package.json, tsconfig.json, Vite config verified
- [Phaser 3.90.0 release](https://phaser.io/news/2025/05/phaser-v390-released) -- version verification
- [Phaser Arcade Physics docs](https://docs.phaser.io/phaser/concepts/physics/arcade) -- body properties, colliders, static vs dynamic, onFloor(), blocked
- [Phaser Graphics docs](https://docs.phaser.io/phaser/concepts/gameobjects/graphics) -- generateTexture API, performance implications
- [Phaser Textures docs](https://docs.phaser.io/phaser/concepts/textures) -- Texture Manager, caching, addImage, max texture size
- [Phaser Camera API](https://docs.phaser.io/api-documentation/class/cameras-scene2d-camera) -- startFollow, setBounds, setDeadzone, lerp, fadeOut/fadeIn
- [Phaser Tweens docs](https://docs.phaser.io/phaser/concepts/tweens) -- tween config, ease functions, scaleX/scaleY, yoyo
- [Phaser Scenes docs](https://docs.phaser.io/phaser/concepts/scenes) -- lifecycle, init/create/update, scene.start, parallel scenes

### Secondary (MEDIUM confidence)
- [Ourcade -- Scene transition with fade](https://blog.ourcade.co/posts/2020/phaser-3-fade-out-scene-transition/) -- FADE_OUT_COMPLETE event pattern
- [Ourcade -- Camera follow examples (TypeScript)](https://examples.ourcade.co/phaser3-typescript/camera/) -- startFollow + deadzone TypeScript patterns
- [Numberblocks Wiki -- Arrangements](https://numberblocks.fandom.com/wiki/Arrangements) -- show-faithful block layouts (wiki was partially accessible)
- [Numberblocks Wiki -- Character pages (Eleven, Twelve, etc.)](https://numberblocks.fandom.com/wiki/Eleven_(character)) -- colors and default shapes for 11-20
- [Saricden -- Click to move in Phaser 3](https://saricden.github.io/phaser3-click-to-move) -- moveTo pointer pattern
- [Phaser forum -- Arcade vs Matter performance](https://phaser.discourse.group/t/arcade-vs-matterjs-performance/7218) -- confirms Arcade is correct for platformers

### Tertiary (LOW confidence)
- Numberblock layouts for 11-20: Based on wiki descriptions and search summaries, not frame-by-frame show verification. The specific `getLayout()` values for composite numbers (11, 13, 15, 17, 19) are simplified approximations. These should be verified visually with the target player.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- verified against official Phaser template, all versions confirmed
- Architecture: HIGH -- patterns from official docs and established community practice
- Pitfalls: HIGH -- verified via Phaser docs (generateTexture, container physics, scene lifecycle)
- Movement parameters: MEDIUM -- reasonable starting values but need playtesting to confirm
- Numberblock layouts 11-20: MEDIUM -- based on wiki descriptions, simplified for Phase 1

**Research date:** 2026-02-10
**Valid until:** 2026-03-10 (stable domain -- Phaser 3.90.0 is the final release, no further changes expected)
