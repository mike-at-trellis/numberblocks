---
phase: 01-foundation-movement
plan: 02
subsystem: movement
tags: [player, physics, input, respawn, camera, background, start-screen]

# Dependency graph
requires: [01-01]
provides:
  - "Player-controlled Numberblock with walk, jump, and click-to-move"
  - "Instant respawn system on fall"
  - "Parallax scrolling background with clouds, trees, hills, flowers"
  - "Wordless start screen with play button (audio context unlock)"
  - "Camera follow with deadzone"
  - "Walk animation and landing squish"
  - "Floating numberlings above all Numberblocks"
affects: [02-combine-split, 03-characters, 04-puzzles]

# Tech tracking
tech-stack:
  added: []
  patterns: [arcade-physics-sprite, input-priority-chain, click-to-move-worldX, parallax-scrollFactor, safe-position-respawn]

key-files:
  created:
    - src/game/entities/PlayerBlock.ts
    - src/game/systems/InputHandler.ts
    - src/game/systems/RespawnSystem.ts
    - src/game/rendering/BackgroundRenderer.ts
  modified:
    - src/game/scenes/StartScene.ts
    - src/game/scenes/GameScene.ts
    - src/game/rendering/NumberBlockRenderer.ts

key-decisions:
  - "Fixed 48x60px physics body for all Numberblock numbers -- uniform collision regardless of visual size"
  - "Arms and feet rendered as part of baked texture, walk animation via body tilt tween"
  - "Floating numberlings (number labels) above all Numberblocks for identification"
  - "Ground gap at x=2100 for respawn testing, bottom world bounds disabled"
  - "Play button triangle drawn with Graphics at exact circle center for pixel-perfect alignment"
  - "Respawn cancels pending click-to-move targets to prevent walk-into-gap loops"

patterns-established:
  - "PlayerBlock extends Arcade.Sprite with baseScale tracking for tween safety"
  - "InputHandler priority: keyboard > click-to-move > idle"
  - "RespawnSystem records safe positions periodically when grounded"
  - "BackgroundRenderer uses deterministic pseudo-random placement with scrollFactor layers"
  - "createNumberling helper for floating number labels with gentle bob animation"

# Metrics
duration: 5min
completed: 2026-02-10
---

# Phase 1 Plan 2: Player Movement + Scene Flow Summary

**Player walking, jumping, click-to-move, respawn, parallax backgrounds, and wordless start screen**

## Performance

- **Duration:** ~5 min (including checkpoint fixes)
- **Completed:** 2026-02-10
- **Tasks:** 3 (2 auto + 1 human verification)
- **Files modified:** 7

## Accomplishments
- Built PlayerBlock entity with Arcade Physics, walk animation (tilt), and landing squish
- Implemented keyboard movement (arrows + spacebar) with click-to-move and auto-jump
- Built instant respawn system that cancels pending move targets
- Created parallax background with clouds, hills, trees, flowers, and bushes
- Replaced placeholder start screen with wordless play button (120px, pulsing, fade transition)
- Added arms, centered feet, and floating numberlings to all Numberblock sprites
- Split ground with gap for respawn testing, disabled bottom world bounds

## Task Commits

1. **Task 1: Player entity, input, respawn, GameScene** - `4ee294e` (feat)
2. **Task 2: Start screen, backgrounds, UI polish** - `09fac5a` (feat)
3. **Checkpoint fixes: squish, arms, feet, numberlings, respawn** - `80274e4` (fix)

## Files Created/Modified
- `src/game/entities/PlayerBlock.ts` - Player-controlled Numberblock with physics, squish, walk tilt, numberling
- `src/game/systems/InputHandler.ts` - Keyboard + click-to-move with auto-jump and cancelTarget
- `src/game/systems/RespawnSystem.ts` - Safe position tracking, instant respawn, move cancellation
- `src/game/rendering/BackgroundRenderer.ts` - Parallax background decoration generator
- `src/game/scenes/StartScene.ts` - Wordless start screen with pulsing play button
- `src/game/scenes/GameScene.ts` - Full gameplay scene with world, platforms, camera, gap, NPCs
- `src/game/rendering/NumberBlockRenderer.ts` - Added arms, centered feet, numberling helper

## Deviations from Plan

### Checkpoint Fixes (user-requested)

**1. Landing squish compounding**
- **Issue:** Tween multiplied current scale each landing, progressively shrinking the sprite
- **Fix:** Store baseScale, tween to absolute values, reset on complete

**2. Feet not centered on wide blocks**
- **Issue:** Feet positioned relative to single block width, not total grid width
- **Fix:** Center feet on blocksCenterX

**3. Arms added**
- **Issue:** Numberblocks had no arms
- **Fix:** Added colored rounded rectangles on body sides, widened texture to accommodate

**4. Walk animation added**
- **Issue:** No movement feedback
- **Fix:** Gentle angle tween (-2 to +2 degrees) when walking on ground

**5. Floating numberlings added**
- **Issue:** No way to identify which number a Numberblock is
- **Fix:** Added createNumberling helper with floating text above all sprites

**6. Play button triangle centering**
- **Issue:** Phaser Triangle object bounding box center != geometric center
- **Fix:** Replaced with Graphics.fillTriangle at exact circle center coordinates

**7. Respawn loop**
- **Issue:** Click-to-move target persisted through respawn, causing walk-into-gap loop
- **Fix:** RespawnSystem calls inputHandler.cancelTarget() on respawn

---

**Total deviations:** 7 checkpoint fixes (all user-requested improvements)

## Issues Encountered
None critical -- all issues caught during human verification checkpoint.

## Self-Check: PASSED

All 7 files verified present. All 3 commits (4ee294e, 09fac5a, 80274e4) verified in git history.

---
*Phase: 01-foundation-movement*
*Completed: 2026-02-10*
