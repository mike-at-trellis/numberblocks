---
phase: 02-core-mechanics
plan: 02
subsystem: gameplay
tags: [phaser, split, undo, hud, ui, particles, click-to-move, platformer]

# Dependency graph
requires:
  - phase: 02-core-mechanics
    provides: "PlayerStateMachine, NPCBlock, NumberManager, ActionStack, VFXSystem, combine mechanic"
provides:
  - "Split mechanic with two-step visual chooser (pick decomposition, pick which half to keep)"
  - "HUD overlay scene with current number display, split/home/undo icon buttons"
  - "Undo system reversing combine and split operations with correct NPC restoration"
  - "Split VFX with particle burst and flash"
  - "Jump-based combine trigger (land within 70px of NPC) replacing walk-through overlap"
  - "Click-on-NPC walk-then-jump-arc combine interaction"
  - "Smart click-to-move with platform auto-jump, gap auto-jump, and walk-to-NPC-then-leap"
  - "Dynamic physics body width based on number column count"
  - "One-way raised platforms (jump through from below)"
  - "Rainbow 7 with per-block colors, corrected color 5 to cyan"
  - "MAX_DISPLAY_HEIGHT 240px for proportional tall Numberblocks"
affects: [03-characters-story, 04-puzzles-progression]

# Tech tracking
tech-stack:
  added: []
  patterns: [two-step-chooser, event-bus-ui, parallel-scene-hud, edge-detection-auto-jump]

key-files:
  created:
    - src/game/ui/HUDScene.ts
    - src/game/ui/SplitChooser.ts
  modified:
    - src/game/scenes/GameScene.ts
    - src/game/systems/InputHandler.ts
    - src/game/rendering/VFXSystem.ts
    - src/game/main.ts
    - src/game/entities/NPCBlock.ts
    - src/game/data/numberblocks.ts
    - src/game/entities/PlayerBlock.ts

key-decisions:
  - "Combine triggers on jump landing within 70px of NPC, not walk-through overlap — intentional action for child"
  - "Click NPC to walk close then jump-arc toward it — child-friendly interaction"
  - "Two-step split chooser: Step 1 pick decomposition pair, Step 2 pick which half to keep"
  - "Symmetric splits (e.g. 2+2) skip Step 2 automatically"
  - "Show ALL decomposition options in grid layout, no cap"
  - "Removed reset button — undo is sufficient for a child, less UI complexity"
  - "HUD has exactly 3 buttons: split (leftmost), home, undo (rightmost)"
  - "Rainbow 7: per-block colors (red, orange, yellow, green, blue, indigo, violet bottom-to-top)"
  - "Color 5 changed to light cyan (0x00aaff) for show accuracy"
  - "MAX_DISPLAY_HEIGHT raised from 120px to 240px"
  - "Dynamic body width from column count — wide numbers collide on edges properly"
  - "One-way platforms: pass through from below, collide only from top"
  - "Smart click-to-move: auto-jump only for clicks above raised platforms or when walking off gap edges"

patterns-established:
  - "Two-step chooser: decomposition selection then side selection, with symmetric skip"
  - "Parallel HUD scene: overlay with EventBus communication, independent lifecycle"
  - "Edge-detection auto-jump: track wasOnFloor, jump on edge walk-off during click-to-move"
  - "Platform-aware click-to-move: check click position against platform geometry before auto-jumping"
  - "Walk-then-jump NPC interaction: pendingCombineTarget walks close, launchCombineJump at range"

# Metrics
duration: ~45min (4 checkpoint iterations with user feedback)
completed: 2026-02-10
---

# Phase 2 Plan 2: Split Mechanic, Undo, HUD, and Click-to-Move Polish

**Two-step visual split chooser, jump-based combine trigger, undo system, HUD overlay with split/home/undo buttons, and smart click-to-move with platform and gap auto-jumping**

## Performance

- **Duration:** ~45 min (iterative with user playtesting)
- **Started:** 2026-02-10
- **Completed:** 2026-02-10
- **Tasks:** 2 (code + human verification)
- **Files modified:** 9

## Accomplishments
- Complete split mechanic with two-step visual chooser: pick a decomposition pair, then pick which half to keep (symmetric pairs auto-skip step 2)
- Jump-based combine replacing walk-through overlap — player jumps near NPC to combine, click-on-NPC walks close then launches jump arc
- HUD overlay scene with current number display, split/home/undo icon buttons (no text, child-friendly)
- Undo reverses both combine and split with correct NPC restoration/removal
- Smart click-to-move: auto-jumps onto raised platforms (detects click above platform X range) and auto-jumps over gaps (detects walking off edges)
- Visual polish: rainbow 7, corrected color 5, MAX_DISPLAY_HEIGHT 240px, dynamic body widths, one-way platforms

## Task Commits

Iterative development with user feedback across multiple commits:

1. **Task 1: HUD, split chooser, split mechanic, undo, VFX** - `ae2feb8` (feat)
2. **Combine changed to jump mechanic** - `140327e` (feat)
3. **Two-step split chooser, home button, rainbow 7** - `9f4778a`, `5974c4c` (fix)
4. **Scaling, colors, dynamic body width, one-way platforms** - `2b4e4d4`, `2ac4af5` (fix)
5. **All decomposition options in grid** - `d7f56e3` (fix)
6. **Home button freeze fix** - `91332f6`, `2c3f5d2` (fix)
7. **Smart click-to-move auto-jump** - `0d731f1` (fix)

## Files Created/Modified
- `src/game/ui/HUDScene.ts` - Parallel overlay scene with number display, split/home/undo buttons, EventBus listeners
- `src/game/ui/SplitChooser.ts` - Two-step visual decomposition picker with mini Numberblock sprites
- `src/game/scenes/GameScene.ts` - Split/undo wiring, jump-based combine, pendingCombineTarget walk-then-jump, EventBus listeners
- `src/game/systems/InputHandler.ts` - Split key, smart click-to-move with platform/gap auto-jump, setTarget/setPlatforms
- `src/game/rendering/VFXSystem.ts` - playSplitEffect with particle burst and flash
- `src/game/main.ts` - HUDScene registered in Phaser config
- `src/game/entities/NPCBlock.ts` - destroy() guarded against undefined scene during shutdown
- `src/game/data/numberblocks.ts` - Rainbow 7 colors, color 5 fix, MAX_DISPLAY_HEIGHT 240px
- `src/game/entities/PlayerBlock.ts` - Dynamic body width from column count

## Decisions Made
- Combine trigger changed from walk-into overlap to jump-landing proximity (70px range) — user wanted intentional action, not accidental walk-by combines
- Click-on-NPC now walks close first (using click-to-move), then launches jump arc at 120px range — prevents leaping from far away
- Two-step split UI: Step 1 shows all decomposition pairs as mini Numberblock sprites, Step 2 asks which half to keep — clearer for 4.5-year-old
- Reset button removed — undo alone is sufficient and reduces cognitive load for a child
- Smart click-to-move auto-jump: only triggers for clicks above raised platforms (checks platform geometry) or when walking off gap edges (edge detection via wasOnFloor tracking)

## Deviations from Plan

Significant design iteration based on user playtesting feedback:

- Combine mechanic redesigned from walk-through to jump-based (user requested intentional action)
- Split chooser expanded from 3-option limit to showing all decompositions in a grid
- Two-step split chooser added (pick pair, then pick side) — not in original plan
- Reset button removed — user decided undo alone was sufficient
- Rainbow 7, color corrections, height adjustments — show-accuracy feedback
- Dynamic body width — physics fix discovered during playtesting with large numbers
- One-way platforms — gameplay feel improvement
- Smart click-to-move — usability fix for platform and gap navigation

**Impact on plan:** All deviations improved the gameplay based on user testing. Core requirements (split, undo, HUD) delivered plus significant UX polish.

## Issues Encountered
- Home button caused freeze: NPCBlock.destroy() called during scene shutdown when this.scene was already undefined. Fixed with guard check.
- Scene transition from HUD: EventBus approach caused race conditions. Fixed by having HUDScene own the transition directly.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Complete core gameplay loop: combine + split + undo all working with VFX
- HUD overlay provides persistent UI foundation for future features
- NPC system ready for personality animations (Phase 3)
- Platform and navigation system ready for puzzle level design (Phase 4)
- EventBus pattern established for cross-scene communication

## Self-Check: PASSED

All files verified present. TypeScript compiles with zero errors. Gameplay loop approved by user.

---
*Phase: 02-core-mechanics*
*Completed: 2026-02-10*
