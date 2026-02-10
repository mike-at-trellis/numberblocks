# Requirements: Numberblocks Numberland Adventure

**Defined:** 2026-02-10
**Core Value:** Solving math puzzles by physically transforming -- combining blocks to add, splitting to subtract -- so the player *does* math rather than answering questions about it.

## v1 Requirements

Requirements for initial release. Each maps to roadmap phases.

### Movement

- [ ] **MOVE-01**: Player can walk left/right using arrow keys with responsive, forgiving physics
- [ ] **MOVE-02**: Player can jump using up arrow or spacebar with forgiving arc
- [ ] **MOVE-03**: Player can click a spot to walk there automatically
- [ ] **MOVE-04**: All interactive elements have minimum 60x60px click targets
- [ ] **MOVE-05**: Player respawns instantly at nearest safe spot if they fall off a platform

### Core Mechanics

- [ ] **MECH-01**: Player can walk into another Numberblock to combine (add) and physically become the new larger number
- [ ] **MECH-02**: Player can split and choose the decomposition from 2-3 visual options (e.g. 7 -> 4+3 or 5+2 or 6+1)
- [ ] **MECH-03**: Combine transforms the player's avatar -- block count, shape, color, and face update to match the new number
- [ ] **MECH-04**: Split produces two separate Numberblocks -- player controls one, the other stays in place
- [ ] **MECH-05**: Player can undo the last combine or split action
- [ ] **MECH-06**: Player can reset the entire room/puzzle to its initial state
- [ ] **MECH-07**: Numbers 1-20 supported for all combine/split operations

### Puzzles

- [ ] **PUZZ-01**: Number-gated obstacles -- doors/gaps/bridges that require the player to be a specific number to pass
- [ ] **PUZZ-02**: Shape-aware puzzles -- obstacles where being a square number (4, 9, 16) or specific shape matters
- [ ] **PUZZ-03**: 3-5 linear levels with increasing puzzle complexity
- [ ] **PUZZ-04**: Each level introduces a new concept or mechanic layer
- [ ] **PUZZ-05**: Collectible items (stars or Numberblobs) scattered in levels -- bonus, not required to progress

### Progression

- [ ] **PROG-01**: Completing a level unlocks the next level
- [ ] **PROG-02**: Level unlock state persists in a simple hand-editable file (JSON)
- [ ] **PROG-03**: Collectible count per level persists in save file

### Audio

- [ ] **AUDIO-01**: Sound effects for core actions -- jump, land, combine, split, collect item, puzzle solve, level complete
- [ ] **AUDIO-02**: Background music -- one looping track per level, not annoying on repeat
- [ ] **AUDIO-03**: Click-to-start screen to satisfy browser autoplay policy before any audio plays

### Visual Feedback

- [ ] **VFX-01**: Animated combine transformation -- blocks physically stack with satisfying motion
- [ ] **VFX-02**: Animated split transformation -- blocks physically separate with pop/flash effect
- [ ] **VFX-03**: Particle effects on combine, split, and puzzle solve
- [ ] **VFX-04**: Celebration moment on level complete -- confetti, character dance, musical sting

### Characters & Story

- [ ] **CHAR-01**: NPC Numberblocks in levels that the player can walk up to and interact with
- [ ] **CHAR-02**: Each NPC has a personality animation tied to their number (Four loves being square, Three juggles, etc.)
- [ ] **CHAR-03**: Light story thread connecting levels -- narrative purpose to each level (e.g. "help the Numberblocks find each other")

### UI

- [ ] **UI-01**: All UI is wordless / icon-based -- numbers are fine, no text labels
- [ ] **UI-02**: Level select screen showing locked/unlocked levels
- [ ] **UI-03**: In-game HUD showing current number, collectible count
- [ ] **UI-04**: Retry button (circular arrow icon) and home button (house icon) always visible
- [ ] **UI-05**: Split chooser UI -- visual block arrangements the child picks from (not text)

## v2 Requirements

Deferred to future release. Tracked but not in current roadmap.

### Hints & Accessibility

- **HINT-01**: Progressive hint system -- subtle visual hints after 15+ seconds stuck
- **HINT-02**: Hint escalation -- glow -> arrow -> NPC demonstration
- **HINT-03**: High contrast mode option
- **HINT-04**: Reduced motion option

### Extended Content

- **EXT-01**: Additional levels (6-10)
- **EXT-02**: Higher number showcase moments (numbers up to 100 in story/celebration)
- **EXT-03**: Additional Numberblock shapes (step shapes, T-shapes from the show)
- **EXT-04**: Level select screen with world map

## Out of Scope

Explicitly excluded. Documented to prevent scope creep.

| Feature | Reason |
|---------|--------|
| Quiz / drill questions | Breaks physical-transformation core. The show demonstrates, never quizzes. |
| Timer / speed challenges | Creates anxiety in a 4.5-year-old. Contradicts no-failure design. |
| Score / leaderboard | A 4.5-year-old doesn't care about scores. Creates pressure. |
| Enemies / combat | Show has no antagonists. Violence inappropriate for tone and age. |
| Text-heavy dialogue | Player cannot read. NPCs express personality through animation. |
| Procedural level generation | Can't guarantee solvable, well-paced puzzles. Handcrafted is right. |
| Mobile / touch controls | Doubles input work. Desktop is where the child actually plays. |
| Difficulty settings | Triples level design work. Hint system adapts naturally. |
| Multiplayer / co-op | Massive engineering effort. Parent watches and helps verbally. |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| MOVE-01 | Phase 1 | Pending |
| MOVE-02 | Phase 1 | Pending |
| MOVE-03 | Phase 1 | Pending |
| MOVE-04 | Phase 1 | Pending |
| MOVE-05 | Phase 1 | Pending |
| MECH-01 | Phase 2 | Pending |
| MECH-02 | Phase 2 | Pending |
| MECH-03 | Phase 2 | Pending |
| MECH-04 | Phase 2 | Pending |
| MECH-05 | Phase 2 | Pending |
| MECH-06 | Phase 2 | Pending |
| MECH-07 | Phase 2 | Pending |
| PUZZ-01 | Phase 4 | Pending |
| PUZZ-02 | Phase 4 | Pending |
| PUZZ-03 | Phase 4 | Pending |
| PUZZ-04 | Phase 4 | Pending |
| PUZZ-05 | Phase 4 | Pending |
| PROG-01 | Phase 4 | Pending |
| PROG-02 | Phase 4 | Pending |
| PROG-03 | Phase 4 | Pending |
| AUDIO-01 | Phase 4 | Pending |
| AUDIO-02 | Phase 4 | Pending |
| AUDIO-03 | Phase 1 | Pending |
| VFX-01 | Phase 2 | Pending |
| VFX-02 | Phase 2 | Pending |
| VFX-03 | Phase 2 | Pending |
| VFX-04 | Phase 3 | Pending |
| CHAR-01 | Phase 3 | Pending |
| CHAR-02 | Phase 3 | Pending |
| CHAR-03 | Phase 3 | Pending |
| UI-01 | Phase 1 | Pending |
| UI-02 | Phase 4 | Pending |
| UI-03 | Phase 2 | Pending |
| UI-04 | Phase 2 | Pending |
| UI-05 | Phase 2 | Pending |

**Coverage:**
- v1 requirements: 35 total
- Mapped to phases: 35
- Unmapped: 0

---
*Requirements defined: 2026-02-10*
*Last updated: 2026-02-10 after roadmap revision (swapped Phase 3/4 ordering)*
