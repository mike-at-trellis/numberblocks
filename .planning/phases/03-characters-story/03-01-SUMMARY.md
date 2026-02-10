---
phase: 03-characters-story
plan: 01
subsystem: gameplay
tags: [phaser, tweens, particles, scenes, npc-personality, celebrations, story-data, speech-bubbles]

# Dependency graph
requires:
  - phase: 02-core-mechanics
    provides: "NPCBlock entity, VFXSystem, PlayerStateMachine, GameScene, EventBus pattern"
provides:
  - "CHARACTER_DATA personality config for all 10 Numberblocks (1-10)"
  - "LEVEL_STORY data defining 5 levels with narrative, cutscene panels, and character reveals"
  - "SpeechBubble reusable UI component with auto-dismiss"
  - "NPCPersonality system driving idle animations and proximity greetings"
  - "CelebrationSystem with confetti, dance, and block-by-block character reveal"
  - "CutsceneScene for picture-book panel display between levels"
  - "HubScene for level select with growing tower structure"
  - "CELEBRATING state in PlayerStateMachine"
  - "Scene flow: StartScene -> HubScene -> CutsceneScene -> GameScene"
affects: [04-puzzles-progression]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Data-driven personality system (CHARACTER_DATA drives NPC behavior)"
    - "Orchestrated celebration sequences (timed delayedCall chains, not setTimeout)"
    - "Scene flow with camera fades (scene.start + camera fadeIn/fadeOut)"
    - "Safety timeouts on locked state transitions"

key-files:
  created:
    - src/game/data/characters.ts
    - src/game/data/story.ts
    - src/game/ui/SpeechBubble.ts
    - src/game/systems/NPCPersonality.ts
    - src/game/systems/CelebrationSystem.ts
    - src/game/scenes/CutsceneScene.ts
    - src/game/scenes/HubScene.ts
  modified:
    - src/game/entities/NPCBlock.ts
    - src/game/rendering/VFXSystem.ts
    - src/game/systems/PlayerStateMachine.ts
    - src/game/scenes/GameScene.ts
    - src/game/scenes/StartScene.ts
    - src/game/main.ts

key-decisions:
  - "Data-driven NPCPersonality system rather than behavior in NPCBlock entity"
  - "SpeechBubble in game scene (world coords) rather than HUD scene"
  - "Safety timeout on celebrations prevents permanent input lock"
  - "StartScene routes through HubScene as central navigation point"
  - "levelId stored in GameScene for Phase 4 level-specific NPC layouts"

patterns-established:
  - "Data-driven NPC behavior: CHARACTER_DATA[n] lookup for personality traits"
  - "Celebration orchestration: delayedCall chain with safety timeout guard"
  - "Scene flow: fade out -> FADE_OUT_COMPLETE -> scene.start (consistent with existing pattern)"
  - "NPCBlock.originalY for bounce animations that don't drift"

# Metrics
duration: 7min
completed: 2026-02-10
---

# Phase 3 Plan 01: Characters + Story Summary

**Data-driven NPC personalities with idle animations and speech bubbles, celebration system with confetti/dance/block-by-block character reveal, story data for 5 levels, CutsceneScene and HubScene for narrative flow**

## Performance

- **Duration:** 7 min
- **Started:** 2026-02-10T12:01:47Z
- **Completed:** 2026-02-10T12:09:38Z
- **Tasks:** 3
- **Files modified:** 13

## Accomplishments
- All 10 Numberblocks (1-10) have personality data: unique idle animations, catchphrases, greeting lines, and signature moves
- NPCPersonality system drives idle animations (bounce, sway, juggle, pulse, rhythm, tilt, shimmer, flex, shake, countdown) and proximity-triggered greetings with speech bubbles
- CelebrationSystem orchestrates confetti burst, screen flash, NPC+player dance, and block-by-block character reveal sequence with greeting speech bubble
- Story data defines 5 levels building a Numberland Tower, with cutscene panels, character reveal order, and NPC assignments
- CutsceneScene displays picture-book panels with Numberblock illustrations and click-to-advance navigation
- HubScene shows level select with growing tower, locked/unlocked/completed level nodes, and decorative revealed characters
- Complete scene flow: StartScene -> HubScene -> CutsceneScene -> GameScene

## Task Commits

Each task was committed atomically:

1. **Task 1: Character data, SpeechBubble, NPCPersonality, NPCBlock extension** - `2f03d3d` (feat)
2. **Task 2: CelebrationSystem with confetti, dance, character reveal** - `ba3faf2` (feat)
3. **Task 3: Story data, CutsceneScene, HubScene, scene registration** - `09bd19b` (feat)

## Files Created/Modified
- `src/game/data/characters.ts` - CHARACTER_DATA with personality traits for all 10 Numberblocks
- `src/game/data/story.ts` - LEVEL_STORY data for 5 levels with cutscene panels and TOWER_COLORS
- `src/game/ui/SpeechBubble.ts` - Reusable speech bubble: Graphics+Text container, fade-in, auto-dismiss
- `src/game/systems/NPCPersonality.ts` - Drives idle animations and proximity greetings from CHARACTER_DATA
- `src/game/systems/CelebrationSystem.ts` - Orchestrates confetti/flash/dance/character-reveal sequences
- `src/game/scenes/CutsceneScene.ts` - Picture-book panel display with Numberblock illustrations
- `src/game/scenes/HubScene.ts` - Level select map with growing tower structure
- `src/game/entities/NPCBlock.ts` - Added baseScale, originalY, getBaseScale() for animation support
- `src/game/rendering/VFXSystem.ts` - Added confetti emitter, playConfetti, playScreenFlash, playDanceAll
- `src/game/systems/PlayerStateMachine.ts` - Added CELEBRATING state with input lock
- `src/game/scenes/GameScene.ts` - Wired NPCPersonality, CelebrationSystem, debug 'C' key, levelId
- `src/game/scenes/StartScene.ts` - Routes to HubScene instead of GameScene
- `src/game/main.ts` - Registered HubScene and CutsceneScene in scene config

## Decisions Made
- Data-driven NPCPersonality system keeps NPCBlock lean; personality behavior lives in a separate system
- SpeechBubble added to game scene (world coordinates, scrollFactor 1.0) so it scrolls with the camera correctly
- Safety timeout on celebration sequences (5s or total reveal time + 1.5s, whichever is larger) prevents permanent input lock
- StartScene routes through HubScene as the central navigation point (per 03-RESEARCH.md scene flow pattern)
- levelId field on GameScene stored as public for Phase 4 level-specific NPC loading

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
- TypeScript `noUnusedLocals` flagged `levelId` (intentionally stored for Phase 4) - resolved by making it public
- TypeScript flagged `nextSceneData?: unknown` as incompatible with `scene.start()` object parameter - resolved by changing type to `object`
- Unused `screenH` variable in HubScene - removed

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- Phase 4 has complete narrative foundation: CHARACTER_DATA for all 10 numbers, LEVEL_STORY for 5 levels, celebration system ready for level-completion triggers
- levelId stored in GameScene; Phase 4 will use it to load level-specific NPC layouts from LEVEL_STORY.npcNumbers
- CelebrationSystem.playCelebration() ready to be called on level completion with the level's revealCharacter
- HubScene reads completedLevels from scene data; Phase 4 will add save system for persistence

## Self-Check: PASSED

All 7 created files verified present. All 3 task commit hashes verified in git log.

---
*Phase: 03-characters-story*
*Completed: 2026-02-10*
