---
phase: 04-puzzles-progression
plan: 02
subsystem: gameplay
tags: [save-system, audio, web-audio-api, level-design, progression, phaser]

# Dependency graph
requires:
  - phase: 04-01
    provides: "NumberGate, ConditionalPlatform, PuzzleManager, LevelData, data-driven GameScene"
provides:
  - "SaveManager for localStorage persistence of level completion and stars"
  - "AudioManager with procedural SFX and two seamless looping melodies"
  - "5 fully playable levels with increasing puzzle complexity"
  - "Tower-complete celebration and free play mode"
  - "Complete game flow from start screen through all levels"
affects: []

# Tech tracking
tech-stack:
  added: [web-audio-api-scheduling]
  patterns: [lookahead-scheduling, procedural-audio, data-driven-levels]

key-files:
  created:
    - src/game/managers/SaveManager.ts
    - src/game/managers/AudioManager.ts
  modified:
    - src/game/data/levels.ts
    - src/game/entities/NumberGate.ts
    - src/game/entities/ConditionalPlatform.ts
    - src/game/scenes/GameScene.ts
    - src/game/scenes/HubScene.ts
    - src/game/scenes/CutsceneScene.ts
    - src/game/managers/PuzzleManager.ts
    - src/game/ui/HUDScene.ts
    - src/game/rendering/NumberBlockRenderer.ts

key-decisions:
  - "Web Audio lookahead scheduling for seamless music loops (no setTimeout gap)"
  - "Two distinct melodies: upbeat for gameplay, calmer for hub/cutscene"
  - "Gates 500px tall with full-height physics to prevent jumping over"
  - "Conditional platforms always visible (ghostly 0.35 alpha when wrong number)"
  - "Level 3 redesigned: gate(6) then platform(3) forces split action"
  - "All levels doubled in length with more gates and steeper difficulty ramp"

patterns-established:
  - "AudioManager.startHubMusic() for non-gameplay scenes"
  - "createNumberBlockSprite returns numberling reference for post-creation positioning"

# Metrics
duration: 7min
completed: 2026-02-10
---

# Phase 4 Plan 2: Save System, Audio, Levels 3-5, and Playtest Fixes Summary

**Complete 5-level game with SaveManager persistence, seamless procedural audio (gameplay + hub melodies), doubled level lengths, colorful gate visuals, always-visible conditional platforms, and 13 playtest bug fixes**

## Performance

- **Duration:** ~7 min (post-playtest fixes only; total plan including Tasks 1-2: ~20 min)
- **Started:** 2026-02-10T13:28:45Z
- **Completed:** 2026-02-10T13:36:00Z
- **Tasks:** 3 (2 auto + 1 checkpoint with 13 fixes)
- **Files modified:** 11

## Accomplishments

- SaveManager persists level completion and star counts to localStorage across browser refresh
- AudioManager plays procedural SFX for jump, land, combine, split, gate open, star collect, celebration, and gate rejection
- Two seamless looping melodies: upbeat for gameplay, calmer whimsical for hub/cutscene scenes
- All 5 levels playable with doubled length, more gates, and steeper difficulty ramp
- Level 3 redesigned so every obstacle requires player action (split after gate)
- Tower-complete celebration with golden glow, confetti, and "Free Play!" banner
- Gates redesigned with Numberblock colors, decorative archways, and prominent numbers
- Conditional platforms always visible (ghostly hint when wrong number)
- Gates 500px tall to prevent jumping over

## Task Commits

Each task was committed atomically:

1. **Task 1: SaveManager, AudioManager, and scene flow integration** - `7e0d57c` (feat)
2. **Task 2: Levels 3-5, tower-complete celebration, and final integration** - `d051da6` (feat)
3. **Task 3 fixes (post-playtest) -- 3 atomic commits:**
   - `749b010` - Level design: doubled lengths, Level 3 redesign, unjumpable gates (fix)
   - `ba8dc7b` - Audio: seamless loop, hub/cutscene melody, gate rejection sound (fix)
   - `70ccff8` - Visuals: gate colors, always-visible platforms, stars, numberlings (fix)

## Files Created/Modified

- `src/game/managers/SaveManager.ts` - localStorage wrapper for level completion and star persistence
- `src/game/managers/AudioManager.ts` - Procedural SFX and two seamless looping melodies via Web Audio API
- `src/game/data/levels.ts` - All 5 levels doubled in length with more gates and NPCs
- `src/game/entities/NumberGate.ts` - Colorful 500px-tall gates with Numberblock colors and archways
- `src/game/entities/ConditionalPlatform.ts` - Always-visible platforms with ghostly/solid states
- `src/game/scenes/GameScene.ts` - Audio integration, jump/land detection, scene lifecycle
- `src/game/scenes/HubScene.ts` - Save-aware hub, star display, hub music, numberling fixes
- `src/game/scenes/CutsceneScene.ts` - Hub music, numberling positioning after sprite scaling
- `src/game/managers/PuzzleManager.ts` - Gate rejection sound, platform alpha threshold fix
- `src/game/ui/HUDScene.ts` - Home button routes to HubScene with save data
- `src/game/rendering/NumberBlockRenderer.ts` - createNumberBlockSprite returns numberling reference

## Decisions Made

- **Web Audio lookahead scheduling**: Pre-schedule next melody iteration 2 seconds ahead using `setInterval` + `ctx.currentTime` comparison, eliminating the gap between loop iterations that `setTimeout` caused
- **Two melodies**: Gameplay uses C4-E4-G4-C5-G4-E4-D4-F4 (upbeat), hub/cutscene uses G4-F4-E4-C4-D4-E4-F4-G4 (calmer, descending-ascending)
- **Gate rejection sound**: Sawtooth wave descending from 300Hz to 150Hz over 250ms -- distinct "wrong answer" buzzer
- **Conditional platforms always visible**: Alpha 0.35 ghostly state with number label hint when wrong number, alpha 1.0 solid when correct -- gives children a visual clue about what number is needed
- **Level 3 redesign**: Gate(6) -> split to 3 -> conditional platform(3) -> combine 3+4=7 -> gate(7). Every obstacle requires player transformation, unlike the original where gate(6) and platform(6) were redundant
- **Gates 500px tall**: Physics body matches full height, preventing any jump arc from clearing them. Solve animation moves gate 520px upward to fully clear the screen

## Deviations from Plan

None -- all 13 fixes were explicitly requested by the human playtester in the checkpoint feedback. The plan's Task 3 was designed as a human-verify checkpoint with the explicit `<resume-signal>` allowing for fix requests.

## Issues Encountered

- `musicType` field in AudioManager caused an unused-variable TypeScript error -- removed since it wasn't read externally
- `isActive` field in ConditionalPlatform caused the same -- removed as it wasn't read by any caller

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- All 5 levels fully playable with correct puzzle logic
- Save system persists progress across browser refresh
- Audio provides feedback for all core game actions
- Tower-complete celebration and free play mode functional
- This completes Phase 4 (the final phase). The game is feature-complete for milestone v1.0.

## Post-Playtest Visual Fix Pass (2026-02-10)

A second round of playtesting identified 5 additional visual/UI issues. Three atomic commits addressed them:

### Commits

1. **`19ff860`** - fix(04-02): add Numberblocks logo to splash screen
2. **`c096407`** - fix(04-02): redesign gates as colorful candy-stripe barriers with number badges
3. **`a22b7e6`** - fix(04-02): fix hub star display and numberling positioning

### Fixes Applied

1. **Splash screen logo**: Added `preload()` to load `nb.jpg`, displayed centered at y=180 with 400px width, play button shifted down
2. **Gate visual redesign**: Replaced rocket-style gates with candy-stripe barriers (150px visible, 500px physics). Doorway gates get circular white badge with number; square gates get rounded-square badge with square icon. Badge flashes red 200ms on rejection, number text always returns to alpha=1
3. **Hub star display**: Replaced broken mini-star graphics (tiny shapes spanning full width) with clean "★ N" yellow text label at nodeY+36
4. **Numberling positioning**: Kill all tweens immediately after scaling decorative sprites, recalculate position from actual displayHeight, set depth above sprite, restart bob with 4px amplitude from corrected position
5. **Home button verification**: Confirmed hub home -> StartScene and in-game home -> HubScene both work correctly (no code change needed)

### Files Modified

- `src/game/scenes/StartScene.ts` - Logo preload and display, play button repositioned
- `src/game/entities/NumberGate.ts` - Complete visual rewrite with candy-stripe barrier design
- `src/game/scenes/HubScene.ts` - Star text label, title offset, numberling fix

## Self-Check: PASSED

- All source files verified on disk
- All 8 commits verified in git log (7e0d57c, d051da6, 749b010, ba8dc7b, 70ccff8, 19ff860, c096407, a22b7e6)
- `npx tsc --noEmit` passes with zero errors

---
*Phase: 04-puzzles-progression*
*Completed: 2026-02-10*
