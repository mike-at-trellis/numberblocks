# Roadmap: Numberblocks Numberland Adventure

## Overview

Transform the existing Phaser 3 prototype (static Numberblock rendering) into a playable puzzle platformer where a 4.5-year-old physically combines and splits Numberblocks to solve puzzles. The journey moves from modernizing the codebase and getting a character walking around, through building the core combine/split mechanics, to establishing the characters and story that give the world meaning, and finally assembling complete puzzle levels driven by that narrative. Phase 3 defines why the player is solving puzzles; Phase 4 builds the puzzles around that answer.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

- [x] **Phase 1: Foundation + Movement** - Modernize to TypeScript/Vite, get a Numberblock walking and jumping around Numberland
- [x] **Phase 2: Core Mechanics** - Build combine/split with undo, visual feedback, and the HUD that supports it
- [x] **Phase 3: Characters + Story** - Add NPC personalities, story thread, and celebration moments so the world has meaning before levels are designed
- [ ] **Phase 4: Puzzles + Progression** - Assemble puzzle levels driven by the story, with gates, collectibles, audio, save system, and level select

## Phase Details

### Phase 1: Foundation + Movement
**Goal**: Player can control a Numberblock that walks, jumps, and navigates platforms in a modernized codebase ready for gameplay mechanics
**Depends on**: Nothing (first phase)
**Requirements**: MOVE-01, MOVE-02, MOVE-03, MOVE-04, MOVE-05, AUDIO-03, UI-01
**Success Criteria** (what must be TRUE):
  1. Player can walk left/right with arrow keys and jump with up/spacebar on platforms with forgiving physics
  2. Player can click a spot on screen and the character walks there automatically
  3. All clickable elements are at least 60x60px and the UI uses icons/numbers only (no text labels)
  4. Player respawns instantly at nearest safe spot after falling off a platform (no death, no delay)
  5. A click-to-start screen appears before gameplay, unlocking browser audio context
**Plans:** 2 plans

Plans:
- [x] 01-01-PLAN.md -- Vite + TypeScript + Phaser 3.90.0 migration with texture-cached Numberblock rendering
- [x] 01-02-PLAN.md -- Player movement, physics, click-to-move, respawn, and scene flow

### Phase 2: Core Mechanics
**Goal**: Player can combine with and split from other Numberblocks, with undo/reset, visual feedback, and a HUD -- the complete core gameplay loop
**Depends on**: Phase 1
**Requirements**: MECH-01, MECH-02, MECH-03, MECH-04, MECH-05, MECH-06, MECH-07, VFX-01, VFX-02, VFX-03, UI-03, UI-04, UI-05
**Success Criteria** (what must be TRUE):
  1. Player walks into an NPC Numberblock and they combine -- the avatar physically transforms to the new number (blocks, color, face all update)
  2. Player can split and choose from 2-3 visual decomposition options (block arrangements, not text) -- one piece stays as the player, the other becomes an NPC
  3. Player can undo the last combine/split, and these controls are always visible as icons (reset removed — undo sufficient for a child)
  4. Combine and split play satisfying animated transformations with particle effects
  5. HUD displays the player's current number at all times
**Plans:** 2 plans

Plans:
- [x] 02-01-PLAN.md -- State machine, NPC entities, NumberManager, combine mechanic with body-swap and VFX
- [x] 02-02-PLAN.md -- Split mechanic with visual chooser, undo/reset, HUD overlay, and split VFX

### Phase 3: Characters + Story
**Goal**: NPC Numberblocks have personality, a light story connects the levels, and celebration moments are defined -- the narrative foundation that puzzle levels will be designed around
**Depends on**: Phase 2
**Requirements**: CHAR-01, CHAR-02, CHAR-03, VFX-04
**Success Criteria** (what must be TRUE):
  1. NPC Numberblocks in levels have personality animations tied to their number (Four loves being square, Three juggles)
  2. A light story thread defines narrative purpose for each level (e.g. "help the Numberblocks find each other") -- this is the design blueprint that drives level creation in Phase 4
  3. Celebration sequence is built and testable: confetti, character dance animation, and musical sting trigger on demand
**Plans:** 1 plan

Plans:
- [x] 03-01-PLAN.md -- NPC personality system with idle animations and speech bubbles, celebration system with confetti/dance/character reveal, story data for 5 levels, CutsceneScene and HubScene

### Phase 4: Puzzles + Progression
**Goal**: 5 complete levels designed around the story thread, with number-gated puzzles, collectibles, audio, save system, and level select -- a playable game from start to finish
**Depends on**: Phase 3
**Requirements**: PUZZ-01, PUZZ-02, PUZZ-03, PUZZ-04, PUZZ-05, PROG-01, PROG-02, PROG-03, AUDIO-01, AUDIO-02, UI-02
**Success Criteria** (what must be TRUE):
  1. Levels contain number-gated obstacles (doors, gaps, bridges) that require the player to be a specific number to pass, with puzzles that serve the story thread established in Phase 3
  2. At least one level contains a shape-aware puzzle where being a square number (4, 9, 16) matters
  3. Completing a level triggers the celebration sequence from Phase 3, then unlocks the next level -- progress persists across browser sessions in a hand-editable JSON file
  4. Sound effects play for core actions (jump, combine, split, collect, solve) and each level has background music
  5. A level select screen shows locked/unlocked levels, and collectibles (stars) are scattered through levels with counts persisted in save
**Plans:** 2 plans

Plans:
- [ ] 04-01-PLAN.md -- Gate entities (NumberGate, ConditionalPlatform), PuzzleManager, LevelData definitions, data-driven GameScene, levels 1-2 playable
- [ ] 04-02-PLAN.md -- SaveManager, AudioManager, levels 3-5, tower-complete celebration, free play mode, full game integration

## Progress

**Execution Order:**
Phases execute in numeric order: 1 -> 2 -> 3 -> 4

| Phase | Plans Complete | Status | Completed |
|-------|---------------|--------|-----------|
| 1. Foundation + Movement | 2/2 | ✓ Complete | 2026-02-10 |
| 2. Core Mechanics | 2/2 | ✓ Complete | 2026-02-10 |
| 3. Characters + Story | 1/1 | ✓ Complete | 2026-02-10 |
| 4. Puzzles + Progression | 0/2 | Not started | - |
