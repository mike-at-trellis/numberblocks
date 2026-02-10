---
phase: 02-core-mechanics
plan: 01
subsystem: gameplay
tags: [phaser, state-machine, physics, particles, combine, undo-stack]

# Dependency graph
requires:
  - phase: 01-foundation-movement
    provides: "PlayerBlock entity, InputHandler, GameScene scaffold, NumberBlockRenderer textures"
provides:
  - "PlayerStateMachine with 5-state FSM and transition table"
  - "NPCBlock physics sprite entity with immovable body and numberling"
  - "NumberManager pure math logic for combine/split operations"
  - "ActionStack command pattern undo stack with initial state snapshot"
  - "VFXSystem with procedural particle textures and combine burst effect"
  - "Working combine mechanic: walk into NPC to add numbers with VFX"
affects: [02-core-mechanics, 03-characters-story]

# Tech tracking
tech-stack:
  added: []
  patterns: [state-machine-guard, body-swap-transform, command-pattern-undo, procedural-particles]

key-files:
  created:
    - src/game/systems/PlayerStateMachine.ts
    - src/game/managers/NumberManager.ts
    - src/game/managers/ActionStack.ts
    - src/game/entities/NPCBlock.ts
    - src/game/rendering/VFXSystem.ts
  modified:
    - src/game/scenes/GameScene.ts
    - src/game/systems/InputHandler.ts
    - src/game/entities/PlayerBlock.ts

key-decisions:
  - "PlayerBlock.baseScale made public for VFX animation access"
  - "NPC shake feedback (x oscillation) for blocked combines rather than text/sound"

patterns-established:
  - "State machine guard pattern: canTransition() check before any state-changing action"
  - "Body-swap transform: destroy NPC, call setNumber() on player, new texture/body/numberling"
  - "Command pattern: ActionStack records combine/split operations for undo/reset"
  - "VFX tween chain: absolute scale values from baseScale, not relative multiplication"

# Metrics
duration: 1min
completed: 2026-02-10
---

# Phase 2 Plan 1: Combine Mechanic Summary

**State machine-guarded combine mechanic with physics NPCs, star particle VFX, scale animation, and command pattern undo stack**

## Performance

- **Duration:** 1 min
- **Started:** 2026-02-10T10:32:25Z
- **Completed:** 2026-02-10T10:33:32Z
- **Tasks:** 2
- **Files modified:** 8

## Accomplishments
- PlayerStateMachine with 5 states (IDLE, WALKING, COMBINING, SPLITTING, CHOOSING_SPLIT) and explicit transition table that prevents double-triggers
- Physics-enabled NPCBlock entities replace decorative sprites, with immovable bodies and proper cleanup
- Complete combine flow: overlap detection, state machine guard, canCombine check, body-swap transform, particle burst, scale animation, state unlock
- Input fully locked during combine animation via state machine isLocked check in InputHandler
- ActionStack records every combine for future undo/reset support
- NPC shake feedback when combine would exceed 20

## Task Commits

Each task was committed atomically:

1. **Task 1: State machine, NumberManager, ActionStack, and NPCBlock entity** - `bd5f987` (feat)
2. **Task 2: Wire combine mechanic into GameScene with VFX and input locking** - `0263dcb` (feat)

## Files Created/Modified
- `src/game/systems/PlayerStateMachine.ts` - FSM with 5 states, transition table, isLocked guard
- `src/game/managers/NumberManager.ts` - Pure math: combine, canCombine, getDecompositions
- `src/game/managers/ActionStack.ts` - Command pattern undo stack with initial state snapshot
- `src/game/entities/NPCBlock.ts` - Physics sprite with immovable body, numberling, destroy cleanup
- `src/game/rendering/VFXSystem.ts` - Procedural particle textures, combine burst + scale tween chain
- `src/game/scenes/GameScene.ts` - Core systems wiring, NPC physics group, overlap handler, handleCombine
- `src/game/systems/InputHandler.ts` - State machine lock integration, blocks input during animations
- `src/game/entities/PlayerBlock.ts` - baseScale made public for VFX access

## Decisions Made
- PlayerBlock.baseScale changed from private to public so VFXSystem can read the current base scale for absolute tween targets (avoids compounding scale errors)
- NPC shake feedback uses x-position oscillation (3px, 3 repeats) rather than text overlay or sound -- minimal visual cue appropriate for children's game

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing Critical] Made PlayerBlock.baseScale public**
- **Found during:** Task 2 (VFXSystem needs to read baseScale for animation targets)
- **Issue:** baseScale was private, VFXSystem needed to read it for absolute scale tween values
- **Fix:** Changed `private baseScale` to `public baseScale` in PlayerBlock.ts
- **Files modified:** src/game/entities/PlayerBlock.ts
- **Verification:** TypeScript compiles with zero errors
- **Committed in:** 0263dcb (Task 2 commit)

---

**Total deviations:** 1 auto-fixed (1 missing critical)
**Impact on plan:** Minimal -- single visibility change required for correct VFX animation. No scope creep.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Combine mechanic complete, ready for split mechanic (Plan 02-02)
- ActionStack is populated with combine records, ready for undo/reset wiring
- State machine has SPLITTING and CHOOSING_SPLIT states already defined, ready for split transitions
- VFXSystem has split emitter pre-configured, just needs playSplitEffect method

## Self-Check: PASSED

All 8 files verified present. Both task commits (bd5f987, 0263dcb) verified in git log. TypeScript compiles with zero errors.

---
*Phase: 02-core-mechanics*
*Completed: 2026-02-10*
