# Project Research Summary

**Project:** Numberblocks Kid Puzzle Platformer
**Domain:** Browser-based educational game (Phaser 3, ages 4-6)
**Researched:** 2026-02-10
**Confidence:** HIGH

## Executive Summary

This is a browser-based puzzle platformer where a 4.5-year-old player embodies a Numberblock character that physically transforms through addition (combine) and subtraction (split). The core differentiator is that the player IS the number — walking into another Numberblock makes you physically grow taller and become a larger number, teaching math through kinesthetic transformation rather than quizzes.

The recommended approach is to build on the existing Phaser 3 codebase (currently using CDN-loaded Phaser 3.80.1) by migrating to Vite 6.x with Phaser 3.90.0 (the final Phaser 3 release), modernizing the codebase to ES modules, and implementing combine/split mechanics on top of Arcade Physics. The existing NumberBlock.js rendering logic is reusable but must be optimized from runtime Graphics objects to cached textures before adding animations. Level design uses hand-authored JSON for 3-5 levels (Tiled becomes valuable at 10+ levels). The architecture follows standard Phaser 3 patterns: single reusable LevelScene, parallel UIScene for HUD, pure NumberManager for testable math logic, and a command-pattern undo stack for no-failure design.

Key risks are performance (Graphics-based rendering won't scale to animated gameplay), physics stability (Arcade Physics is notoriously unstable when resizing bodies mid-gameplay for combine/split), and child UX (feedback must be 3x more prominent than adult instincts suggest). Mitigation: convert to texture-based rendering in Phase 1, design combine/split as a body-swap operation (not resize) in Phase 2, and playtest feedback intensity with the target 4.5-year-old early and often.

## Key Findings

### Recommended Stack

The existing Phaser 3 setup (CDN-loaded 3.80.1 with global script tags) works as a prototype but needs modernization for maintainability. Upgrading to **Phaser 3.90.0** (May 2025 final release) via npm brings bug fixes and Chrome 134 compatibility with no breaking changes. **Vite 6.x** (official Phaser template uses 6.3.1) provides sub-second HMR dev server. **JavaScript + JSDoc** is appropriate for a solo dev on a 3-5 level game — TypeScript adds conversion cost without meaningful benefit at this scale. **Arcade Physics** is the correct choice for rectangular platformer collision (Matter.js would be overkill). **Tiled 1.11.2** is the standard level editor for Phaser tilemaps but is unnecessary for v1's 3-5 hand-coded levels — adopt when level count justifies visual editing. **Phaser's built-in Sound Manager** handles all audio needs (no Howler.js needed). **localStorage + JSON** is the standard save system, with Blob export/import for parent-editable save files.

**Core technologies:**
- Phaser 3.90.0: Game engine — final Phaser 3 release with Chrome 134 fixes, no breaking changes from existing 3.80.1
- Vite 6.x: Build tool + dev server — official Phaser template compatibility, HMR for fast iteration
- Arcade Physics: Platformer collision — built-in, fast, specifically designed for rectangular platformers
- localStorage + Blob: Save system — universal browser API with file export/import for parent editing
- Tiled (future): Level editor — defer until level count justifies visual authoring

### Expected Features

The feature landscape divides cleanly into table stakes (must have or game feels broken), differentiators (competitive advantage over official Numberblocks apps), and anti-features (deliberately NOT building despite seeming appealing).

**Must have (table stakes):**
- Player movement (walk, jump) — forgiving physics for 4.5-year-old motor skills
- Combine mechanic — walk into NPC block, merge, physically become the sum with satisfying animation
- Split mechanic — choose decomposition from 2-3 visual options, spawn the split-off number as an NPC
- Number-gated puzzles — doors/gaps requiring specific numbers to pass, teaching number relationships
- Sound effects + background music — critical for engagement, silence feels broken
- Visual feedback (particles, flash) — every action needs immediate obvious response
- No-failure respawn — fall off? Respawn instantly. Wrong number? Reset room.
- Undo/reset — getting stuck is worse than failing, undo is part of the core mechanic for this audience
- Level progression with save — unlock next level on completion, persist to localStorage
- Wordless UI — icon-based buttons (arrow, home, retry) since the child cannot read text
- Collectibles — stars or Numberblobs, 3-5 per level for optional mastery

**Should have (competitive):**
- Player IS the number with physical transformation — the core differentiator, no other Numberblocks game does this as a platformer
- Split decomposition choice — player decides HOW to split (7→3+4 vs 2+5), teaching number bonds through agency
- Animated combine/split transformations — "magical" stacking/unstacking with particle effects, not just disappear/reappear
- NPC Numberblocks with personality — meet characters from the show, each has personality tied to their number
- Shape-aware puzzles — where being a square (4, 9, 16) matters, teaching properties through geometry
- Celebration moments — over-the-top confetti/dance on puzzle solve (what feels excessive to adults is appropriate for 4-year-olds)
- Progressive hint system — if stuck 15+ seconds, subtle hints escalate (glow → arrow → NPC demonstration)

**Defer (v2+):**
- More levels (6-10) — only after proving first 3-5 are fun
- Higher number range (up to 100) — special showcase moments, not puzzle mechanics (visual clarity breaks down)
- Additional block shapes — step shapes, T-shapes from the show
- Mobile/touch controls — doubles input handling work, desktop is where the child plays
- Multiplayer — massive engineering effort for marginal benefit

**Anti-features (deliberately NOT building):**
- Quiz/drill questions — breaks physical-transformation core, turns play into homework
- Timer/speed challenges — creates anxiety, contradicts no-failure design
- Score/leaderboard — 4.5-year-old doesn't care about scores, creates pressure
- Enemies/combat — show has no antagonists, violence inappropriate for tone and age
- Text-heavy dialogue — player cannot read, dialogue trees add complexity without value

### Architecture Approach

Standard Phaser 3 scene-based architecture with clean separation of concerns. One **LevelScene** class handles all levels (receives level ID via `init(data)` and loads corresponding JSON). **UIScene** runs in parallel on top of LevelScene via `scene.launch()` for HUD overlay (current number, undo button, collectible count). A shared **EventBus** (dedicated `Phaser.Events.EventEmitter` instance, NOT `this.game.events`) handles cross-scene communication and prevents collisions with Phaser's internal events. **NumberManager** is deliberately pure JavaScript with zero Phaser imports so combine/split math logic is unit-testable. **PlayerBlock** and **NPCBlock** extend `Phaser.GameObjects.Container` with Arcade Physics bodies. The existing **NumberBlock.js** rendering logic evolves from runtime Graphics objects to texture-cached sprites (critical for animation performance). An **undo stack** uses command pattern to record every combine/split action and reverse them step-by-step. Save state lives in the **Game Registry** at runtime and persists via **SaveSystem** to localStorage with JSON serialization.

**Major components:**
1. LevelScene — single reusable gameplay scene, receives level ID, orchestrates physics + entities + puzzles
2. UIScene — parallel HUD overlay, listens to EventBus for player number changes and game events
3. NumberManager — pure JS math logic (combine, split, decomposition options), no Phaser dependency for testability
4. PlayerBlock/NPCBlock entities — Container with physics body + NumberBlock rendering + state machine
5. PuzzleManager — per-level gate condition tracking, completion checks, puzzle state
6. AudioManager — wrapper around Phaser Sound Manager, handles music crossfade and volume persistence
7. SaveSystem — localStorage persistence with Blob export/import for parent-editable save files
8. EventBus — shared EventEmitter for cross-scene communication, cleanly separated from Phaser internals

### Critical Pitfalls

Research identified six critical pitfalls that will derail development if not addressed proactively in the correct phases.

1. **Graphics objects as runtime visuals** — The current codebase creates individual `scene.add.graphics()` per unit block. A Numberblock 10 generates 10+ graphics objects. Under WebGL this triggers expensive per-frame tessellation. Combine/split animations will cause frame drops. **Solution:** Use `graphics.generateTexture()` to bake each Numberblock into a cached texture, render as sprites. Must be fixed in Phase 1 before building animations.

2. **Physics body size mismatch after combine/split** — When the player combines from 3 to 7, visual height doubles. If the physics body isn't resized correctly, the player clips through platforms or floats. Arcade Physics has known instability when bodies are resized mid-gameplay while in contact with other bodies. **Solution:** Design combine/split as a body-swap operation (destroy old, spawn new correctly-sized body) not a resize. Validate spatial fit before allowing combine. Must be designed into Phase 2 from day one.

3. **Combine/split animation state machine chaos** — The mechanic requires orchestrating: input lockout, movement to target, visual merge, number change, body swap, camera adjustment, input restore. Without a proper state machine, this becomes nested tween callbacks with race conditions. **Solution:** Implement explicit state machine (IDLE, WALKING, COMBINING, SPLITTING, COMBINED) before writing any tween code. Lock input during transition states. Use TweenChain for animation sequencing within states. Phase 2 architectural requirement.

4. **No undo means "no-failure" is actually "stuck forever"** — Without undo, the player can combine into the wrong number and have no way forward. A 4.5-year-old won't understand they need to restart. **Solution:** Command-pattern undo stack recording every combine/split. Big obvious undo button always visible. Room reset button. Undo is not polish — it's part of the core mechanic for this audience. Phase 2 requirement.

5. **Audio fails silently due to browser autoplay policy** — Game starts with no sound, no error shown. Browsers block Web Audio without user gesture. Phaser enters "locked" AudioContext state. **Solution:** Add "Click to Start" splash screen. Check `this.sound.locked` and gate progression. Use `sound.once('unlocked')` event. Test with fresh browser profile. Phase 1 scene setup + Phase 3 audio.

6. **Feedback too subtle for a 4.5-year-old** — Adult-designed feedback (brief particle, quiet sound, subtle color change) is invisible to preschoolers. NN/g research documents this: children under 6 cannot interpret mild cues. **Solution:** Apply "3x rule" — make every feedback effect 3x more prominent than adult instincts. Combine three channels (visual + audio + state change). Test with the actual 4.5-year-old — if she doesn't react, it's too subtle. Phase 2 feedback design + Phase 4 polish.

## Implications for Roadmap

Based on combined research, the dependency chain suggests a clear 4-phase structure:

### Phase 1: Foundation + Modernization
**Rationale:** The existing prototype has the right architecture bones but needs modernization before building on it. Converting from CDN + global scripts to Vite + ES modules gives HMR for faster iteration. Upgrading Phaser 3.80.1 → 3.90.0 brings bug fixes. Most critically, converting Graphics-based rendering to texture-cached sprites must happen BEFORE building combine/split animations or performance will collapse.

**Delivers:**
- Vite dev environment with Phaser 3.90.0 as npm dependency
- ES module conversion (src/ folder, import/export)
- Texture-cached NumberBlock rendering (generateTexture)
- Basic scene flow (Boot → Menu → Level → UI)
- Player movement with Arcade Physics (walk, jump)
- Input handling (keyboard + click-to-move)
- "Click to Start" splash for audio unlock

**Addresses:**
- Pitfall 1: Graphics performance (convert to textures NOW, before animations)
- Pitfall 5: Audio autoplay (add splash screen structure)
- Stack: Vite 6.x + Phaser 3.90.0 modernization

**Tech Stack Focus:** Vite migration, Phaser upgrade, Arcade Physics setup

**Research Flag:** No additional research needed — standard Phaser 3 migration, official template exists

---

### Phase 2: Core Mechanic (Combine/Split)
**Rationale:** The combine and split mechanics ARE the game. Everything else exists to support these. This phase has the highest technical risk (physics body stability, animation state machine, undo system) and must be architected correctly from the start. The build order from ARCHITECTURE.md is explicit: NumberManager (pure logic) → PlayerBlock → NPCBlock → Combine → Split → State Machine → Undo. Each piece depends on the previous.

**Delivers:**
- NumberManager (pure JS, testable combine/split logic)
- NPCBlock entity (combine/split targets)
- Combine mechanic with body-swap approach
- Split mechanic with visual decomposition chooser
- Player state machine (IDLE/WALKING/COMBINING/SPLITTING)
- Undo stack (command pattern)
- EventBus communication (player-number-changed, etc.)
- Visual feedback system (particles, flash, animation)
- UIScene with number display and undo button
- First playable level with combine/split puzzle

**Addresses:**
- Pitfall 2: Physics body mismatch (body-swap design, spatial validation)
- Pitfall 3: Animation state machine (explicit states, TweenChain)
- Pitfall 4: No undo (command pattern, always-visible button)
- Pitfall 6: Feedback too subtle (3x rule, playtest with child)
- Features: All table-stakes mechanics (combine, split, undo, wordless UI)
- Architecture: NumberManager, PlayerBlock, NPCBlock, PuzzleManager foundations

**Tech Stack Focus:** Arcade Physics collision, Phaser TweenChain, EventBus

**Research Flag:** Potentially needs `/gsd:research-phase` for:
- Arcade Physics body-swap patterns (sparse documentation for this specific use case)
- Child UX feedback calibration (may need additional child HCI sources)
Standard patterns for: State machines, undo systems, Phaser collision handling

---

### Phase 3: Puzzle System + Progression
**Rationale:** With combine/split working, this phase turns mechanics into puzzles. Number-gated obstacles (doors, gaps, bridges) give the child problems to solve. Level progression with save system provides structure. Collectibles add optional mastery. Audio brings the game to life. This phase integrates all the foundation pieces into a complete gameplay loop.

**Delivers:**
- GateObject entity (number-gated obstacles)
- PuzzleManager (gate condition tracking, completion checks)
- Collectible entity (stars, pickup logic)
- 3 complete levels with escalating puzzle difficulty
- LevelManager (unlock progression, level registry)
- SaveSystem (localStorage + Blob export/import)
- MenuScene (level select, settings)
- AudioManager (music per level, sound effects for all actions)
- Level complete/transition flow

**Addresses:**
- Features: Level progression, collectibles, save system, audio (table stakes)
- Features: Number-gated puzzles (core mechanic application)
- Pitfall 5: Audio autoplay (implement Sound Manager with unlock handling)
- Architecture: Complete manager layer (LevelManager, PuzzleManager, AudioManager, SaveSystem)

**Tech Stack Focus:** Phaser Sound Manager, localStorage, JSON level data format

**Research Flag:** No additional research needed — standard Phaser patterns for audio, save, and level management

---

### Phase 4: Polish + Differentiators
**Rationale:** Core loop is complete and tested. This phase adds the features that make the game special: NPC personality, story thread, shape-aware puzzles, celebration moments, progressive hints. These are the differentiators from FEATURES.md that elevate the game beyond a functional prototype. Can be prioritized/cut based on time and child playtest feedback.

**Delivers:**
- NPC Numberblocks with personality (animations, interactions)
- Story thread across levels (light narrative context)
- Shape-aware puzzles (where being square 4/9/16 matters)
- Celebration sequences (confetti, character dance, musical stings)
- Progressive hint system (timer-based, escalating subtlety)
- Animated combine/split transformations (upgrade from functional to magical)
- 2 additional levels (total 5)
- Final feedback calibration based on playtesting

**Addresses:**
- Features: All "should have" differentiators (NPC personality, story, shape puzzles, celebrations, hints)
- Pitfall 6: Feedback intensity (final calibration with 4.5-year-old playtesting)
- Features: Distinguish from official Numberblocks apps

**Tech Stack Focus:** Phaser animation system, particle effects, timer-based systems

**Research Flag:** No additional research needed — creative iteration on established patterns

---

### Phase Ordering Rationale

This order follows the dependency chain discovered in ARCHITECTURE.md:
- **Phase 1 before 2:** Can't build animations on Graphics-based rendering (performance). Need modern dev environment for iteration speed. Need physics foundation for movement.
- **Phase 2 before 3:** Can't build puzzles without working combine/split. Undo must be designed into mechanics from the start, not bolted on. State machine must exist before adding complexity.
- **Phase 3 before 4:** Can't add NPC personality without NPCs from Phase 2. Can't add story thread without level progression. Can't test celebration timing without working puzzle completion.

Risk mitigation:
- Phase 1 addresses Pitfall 1 (performance) BEFORE animations expose the problem
- Phase 2 addresses Pitfalls 2, 3, 4 (physics, state machine, undo) as architectural requirements
- Phase 3 integrates everything into a complete MVP before polish
- Phase 4 is purely additive — if time runs short, Phase 3 completes a functional game

### Research Flags

**Needs potential phase research:**
- **Phase 2:** Arcade Physics body-swap patterns are niche (sparse documentation). Child UX feedback calibration may need supplemental sources. Recommend `/gsd:research-phase` if uncertainty emerges during planning.

**Standard patterns (skip research):**
- **Phase 1:** Vite migration, Phaser upgrade — official templates exist
- **Phase 3:** Audio, save system, level management — standard Phaser patterns well-documented
- **Phase 4:** Polish and animation — creative iteration, not technical unknowns

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | Phaser 3.90.0 + Vite 6.x verified via official template. Arcade Physics, localStorage, Sound Manager all documented in official Phaser docs. Version compatibility confirmed. |
| Features | MEDIUM | Table stakes validated via competitor analysis (official Numberblocks apps) and child UX research (NN/g). Differentiators are novel (no competitor does this as a platformer) so untested. MVP definition is sound. |
| Architecture | HIGH | Standard Phaser 3 patterns verified in official docs. Scene structure, EventBus, pure NumberManager, entity composition all have established implementations. Build order dependency chain is explicit. |
| Pitfalls | MEDIUM-HIGH | Phaser 3 pitfalls verified via official docs and community discourse. Child UX pitfalls verified via NN/g research. Combine/split-specific pitfalls (physics body, state machine) derived from domain analysis but well-reasoned. |

**Overall confidence:** HIGH

Research converges on a clear technical approach with well-documented patterns. The main unknowns are creative (will the 4.5-year-old find it engaging?) and mechanical (will combine/split physics be stable?), not technical (how do you build this with Phaser?). Both unknowns are addressed through Phase 2 playtesting and architectural decisions (body-swap, state machine, undo).

### Gaps to Address

Areas where research was inconclusive or needs validation during implementation:

- **Child feedback calibration:** The "3x rule" is derived from NN/g research and competitor observation, but the exact thresholds (animation duration, particle density, sound volume) must be tuned with the actual 4.5-year-old during Phase 2. Plan for iteration based on her reactions.

- **Arcade Physics stability with body-swap:** The body-swap approach (destroy old body, spawn new correctly-sized body) is theoretically sound but the exact implementation (timing, spatial validation, grounding logic) is not documented. Expect to iterate on this in Phase 2. Consider enabling Arcade Physics debug overlay early to visualize body states.

- **Numberblock rendering for n>10:** Research covers basic layout rules but actual visual clarity for numbers 11-20 (especially rendering Numberblock 15, 18, 20) needs testing. Current `getLayout()` handles 1-10; extending the algorithm is straightforward but the results need visual validation in Phase 1.

- **Split decomposition UI for age 4.5:** The visual chooser design (show Numberblock cracking with tap targets for each decomposition) is informed by child UX research but the exact UI (how many options? how large? how to communicate the choice visually?) needs prototyping in Phase 2. This is a novel interaction pattern.

- **Level difficulty curve:** Puzzle complexity progression for ages 4-6 is more art than science. The 3-level MVP in Phase 3 should start trivial (combine 2+3 to reach 5) and escalate gradually, but exact pacing requires playtesting.

## Sources

### Primary (HIGH confidence)
- [Phaser 3.90.0 release notes](https://phaser.io/news/2025/05/phaser-v390-released) — version verification, bug fixes, Chrome 134 compatibility
- [Phaser official Vite template](https://github.com/phaserjs/template-vite) — Phaser 3.90.0 + Vite 6.3.1 verified combination
- [Phaser 3 official documentation](https://docs.phaser.io/phaser) — Scenes, Data Manager, Events, Arcade Physics, Audio, all concepts verified
- [Tiled 1.11.2 release](https://github.com/mapeditor/tiled/releases) — latest stable version verification
- [ESLint 9 flat config](https://eslint.org/blog/2025/03/flat-config-extends-define-config-global-ignores/) — config format requirement
- [NN/g: Designing for Kids (ages 3-5)](https://www.nngroup.com/articles/kids-cognition/) — cognitive development, feedback requirements
- [NN/g: Physical Development](https://www.nngroup.com/articles/children-ux-physical-development/) — motor skills, click target sizes

### Secondary (MEDIUM confidence)
- [Numberblocks official apps](https://apps.apple.com/us/app/numberblocks-world/id1520827387) — competitor feature analysis
- [Phaser + Tiled platformer tutorial](https://stackabuse.com/phaser-3-and-tiled-building-a-platformer/) — integration patterns
- [Phaser discourse: Arcade vs Matter performance](https://phaser.discourse.group/t/arcade-vs-matterjs-performance/7218) — physics choice validation
- [Cross-scene communication patterns](https://blog.ourcade.co/posts/2020/phaser3-how-to-communicate-between-scenes/) — EventBus pattern
- [Ourcade: object pooling](https://blog.ourcade.co/posts/2020/phaser-3-optimization-object-pool-basic/) — performance optimization patterns
- [Ourcade: command pattern for undo](https://blog.ourcade.co/posts/2020/command-pattern-undo-player-actions/) — undo system implementation
- [Phaser discourse: collision box after resize](https://phaser.discourse.group/t/collision-box-after-resize-body/12609) — physics body pitfall confirmation
- [Gamedeveloper.com: puzzle platformer design](https://www.gamedeveloper.com/design/7-notable-puzzle-platformers-every-dev-should-study) — Fez no-failure design pattern

### Tertiary (LOW confidence)
- [Numberblocks show mechanics](https://www.blocksuniverse.tv/numberblocks/how-it-works) — show fidelity reference
- [Smashing Magazine: designing for kids](https://www.smashingmagazine.com/2016/01/designing-apps-for-kids-is-not-childs-play/) — age-appropriate design principles
- [Filament Games: educational game development](https://www.filamentgames.com/blog/the-dos-and-donts-of-educational-game-development/) — general educational game patterns

---
*Research completed: 2026-02-10*
*Ready for roadmap: yes*
