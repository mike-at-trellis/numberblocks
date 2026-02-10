# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-02-10)

**Core value:** Solving math puzzles by physically transforming -- combining blocks to add, splitting to subtract -- so the player *does* math rather than answering questions about it.
**Current focus:** Phase 3 complete -- NPC personalities, celebrations, story thread, CutsceneScene, HubScene. Phase 4 next (puzzles + progression).

## Current Position

Phase: 3 of 4 (Characters + Story) -- COMPLETE
Plan: 1 of 1 in current phase
Status: Phase 3 complete, ready for Phase 4
Last activity: 2026-02-10 -- Completed Phase 3 (characters + story: NPC personalities, celebrations, story data, scene flow)

Progress: [########..] 75%

## Performance Metrics

**Velocity:**
- Total plans completed: 5
- Average duration: ~13min
- Total execution time: ~1h 7min

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| 01-foundation-movement | 2/2 | 7min | 3.5min |
| 02-core-mechanics | 2/2 | ~46min | ~23min |
| 03-characters-story | 1/1 | 7min | 7min |

**Recent Trend:**
- Last 5 plans: 01-02 (5min), 02-01 (1min), 02-02 (~45min), 03-01 (7min)
- Phase 3 Plan 1 executed cleanly with zero deviations

*Updated after each plan completion*

## Accumulated Context

### Decisions

Decisions are logged in PROJECT.md Key Decisions table.
Recent decisions affecting current work:

- TypeScript chosen as language (developer preference)
- Existing codebase is ES5 JS with Phaser 3.80.1 CDN -- migration to TypeScript + Vite + Phaser 3.90.0 needed
- Graphics-based rendering must convert to texture-cached sprites before building animations (research pitfall 1)
- Combine/split must use body-swap approach, not resize (research pitfall 2)
- Characters + Story phase moved before Puzzles + Progression -- narrative drives level design, not the other way around
- Simplified single-color rendering for 11-20 (ones digit color) -- multi-color deferred to Phase 2
- Number text overlay skipped from baked textures -- face and shape sufficient for Phase 1
- MAX_DISPLAY_HEIGHT=240px with uniform scaling for tall Numberblocks
- Fixed 48x60px physics body base, dynamic width based on column count
- Arms and feet baked into texture, walk animation via body tilt tween
- Floating numberlings above all Numberblocks for identification
- Respawn cancels pending click-to-move targets
- PlayerBlock.baseScale made public for VFX animation access
- NPC shake feedback (x oscillation) for blocked combines rather than text/sound
- Combine triggers on jump landing within 70px of NPC (not walk-through overlap) -- intentional action
- Click NPC to walk close then jump-arc toward it -- child-friendly interaction
- Two-step split chooser: Step 1 pick decomposition pair, Step 2 pick which half to keep
- Symmetric splits skip Step 2 automatically
- Show ALL decomposition options in grid layout
- Reset button removed -- undo alone is sufficient for a child
- HUD has exactly 3 buttons: split, home, undo
- Rainbow 7 with per-block colors, color 5 adjusted to cyan (0x00aaff)
- One-way raised platforms: jump through from below, collide only from top
- Smart click-to-move: auto-jump only for clicks above raised platforms or when walking off gap edges
- Data-driven NPCPersonality system rather than behavior in NPCBlock entity
- SpeechBubble in game scene (world coords) rather than HUD scene
- Safety timeout on celebrations prevents permanent input lock
- StartScene routes through HubScene as central navigation point
- levelId stored in GameScene for Phase 4 level-specific NPC layouts

### Pending Todos

None yet.

### Blockers/Concerns

None yet.

## Session Continuity

Last session: 2026-02-10
Stopped at: Phase 3 complete, Phase 4 ready to plan
Resume file: .planning/phases/03-characters-story/03-01-SUMMARY.md
