# Pitfalls Research

**Domain:** Phaser 3 kid puzzle platformer with combine/split number block mechanics
**Researched:** 2026-02-10
**Confidence:** MEDIUM-HIGH (Phaser 3 pitfalls verified via official docs and community; kid UX pitfalls verified via NN/g research; combine/split mechanic pitfalls derived from domain analysis)

## Critical Pitfalls

### Pitfall 1: Graphics Objects as Runtime Visuals Instead of Cached Textures

**What goes wrong:**
The current codebase creates individual `scene.add.graphics()` objects for every unit block in every Numberblock (plus separate graphics for eyes, smile, feet). A Numberblock "10" generates 10+ graphics objects. When the game has a player Numberblock, NPCs, and animations all on screen, each Graphics object triggers expensive per-frame rendering -- under WebGL it decomposes paths into polygons, under Canvas it runs context drawing operations. Combine/split animations that create and destroy Numberblocks dynamically will multiply this cost. Frame drops will be visible during combine/split transitions, which are the core mechanic.

**Why it happens:**
Graphics objects are the easiest way to prototype visuals in Phaser 3. The current static renderer works fine because nothing moves or changes. Developers naturally continue the pattern when adding gameplay without realizing the performance cliff.

**How to avoid:**
Use `graphics.generateTexture()` to bake each Numberblock's visual into a cached texture once, then render as sprites. Maintain a texture cache keyed by number (and optionally by state -- e.g., happy, combining). Only regenerate textures when the Numberblock's number changes. For unit blocks specifically, generate a single unit-block texture per color and reuse it with sprite tiling or repeated sprite instances from the same atlas.

**Warning signs:**
- FPS drops when multiple Numberblocks are on screen simultaneously
- FPS drops during combine/split animations
- Chrome DevTools shows high GPU process time or many draw calls
- Profiling shows `Graphics.renderWebGL` or `Graphics.renderCanvas` as hot spots

**Phase to address:**
Phase 1 (Core Engine/Rendering) -- must be resolved before building combine/split animations on top of the current rendering approach.

---

### Pitfall 2: Physics Body Size Mismatch After Combine/Split

**What goes wrong:**
When the player combines from Numberblock 3 to Numberblock 7, the character's physical height roughly doubles (from 3 blocks tall to 7 blocks tall). If the physics collision body is not resized to match, the player will clip through platforms, float above ground, or get stuck in level geometry. Arcade Physics has a known issue where `setSize()` called at the wrong time (e.g., during `create`) may not take effect because the physics body is not ready yet. Additionally, Arcade Physics bodies on containers have known scaling bugs where bounding boxes do not match visual size.

**Why it happens:**
Developers build combine/split visual animations first, then discover the collision body is still the old size. Resizing the body mid-gameplay introduces edge cases: what if the new larger Numberblock overlaps a wall? What if the player splits while standing under a low ceiling? Arcade Physics lacks stability when "multiple objects are in close proximity or resting upon each other" (per Phaser docs), and a freshly resized body in a tight space triggers exactly that instability.

**How to avoid:**
- Design combine/split as a multi-step operation: (1) validate that the new size fits in available space, (2) play animation, (3) swap game object with correctly-sized physics body, (4) re-ground the new body. Do not try to resize an existing body mid-animation.
- Use `body.setSize(w, h)` followed by `body.setOffset(x, y)` after the visual swap, not during.
- Add a spatial check before allowing combine: cast a rectangle of the resulting Numberblock's size at the target position to ensure no overlap with static geometry.
- Test every combine/split scenario near walls, ceilings, and platform edges.

**Warning signs:**
- Player character floats above ground after combining
- Player clips through floor after splitting
- Player gets permanently stuck in walls after a number change
- Collision box visually misaligned (enable `debug: true` in Arcade Physics config)

**Phase to address:**
Phase 2 (Combine/Split Mechanics) -- this is the core risk of the entire game's central mechanic. Must be designed into the combine/split system from day one, not patched later.

---

### Pitfall 3: Combine/Split Animation State Machine Chaos

**What goes wrong:**
The combine/split mechanic requires orchestrating: player input lockout, movement to target, visual merge animation, number change, physics body swap, camera adjustment, and input restore. Without a proper state machine, these steps get implemented as nested tween callbacks and event listeners that create unmaintainable spaghetti. Race conditions emerge: player presses split while a combine animation is in progress; player walks off a ledge during a combine; an NPC triggers a second combine before the first finishes. Phaser's `TweenChain` helps with sequencing but does not solve state management.

**Why it happens:**
Each animation step is simple individually. Developers chain them with `onComplete` callbacks. When edge cases emerge, they add flags (`isCombining`, `isSplitting`, `isAnimating`). Flag-based state tracking grows into contradictory states and missed transitions.

**How to avoid:**
Implement an explicit state machine for the player character with states like: `IDLE`, `WALKING`, `COMBINING`, `SPLITTING`, `COMBINED` (post-animation settling). Only allow combine/split transitions from `IDLE` or `WALKING`. Lock all input during `COMBINING`/`SPLITTING` states. Use Phaser's `TweenChain` for animation sequencing within a state, but the state machine -- not tween callbacks -- drives transitions between states. Keep the state machine in a single file with a transition table.

**Warning signs:**
- Boolean flags like `isCombining` and `isAnimating` appearing in the player class
- Combine/split animations can be interrupted or doubled
- Player can move during combine animation
- Bugs that only reproduce "sometimes" (race conditions)
- Tween `onComplete` callbacks that trigger other tweens more than one level deep

**Phase to address:**
Phase 2 (Combine/Split Mechanics) -- design the state machine before writing any tween code. The state machine is the architecture; tweens are the implementation detail.

---

### Pitfall 4: No Undo/Reset Means "No-Failure" Is Actually "Stuck Forever"

**What goes wrong:**
The project requires no-failure design, but without an explicit undo system, the player can reach states where they cannot progress: they combined into the wrong number for the puzzle, or split in a way that leaves fragments in inaccessible positions. Without undo, "no failure" becomes "no explicit failure message but also no way forward," which is worse -- a 4.5-year-old does not understand they need to restart the level and will just get upset.

**Why it happens:**
"No failure" is interpreted as "remove death/game-over" rather than as a positive design principle requiring active support systems. Developers assume puzzles are simple enough that wrong states will not happen, or that the player will figure out what to do. A 4.5-year-old will not.

**How to avoid:**
Implement a command-pattern undo stack that records every combine/split action and can reverse them step by step. Provide a big, obvious, always-visible "undo" button (arrow icon, no text needed). Additionally, provide a "reset puzzle" button that restores the puzzle to its initial state. For the undo implementation: each combine/split command stores the before-state (which Numberblocks existed, their positions, their numbers). Undo replays the reverse. Keep the stack shallow (last 10-20 actions) to bound memory. Consider auto-hint after 3+ failed attempts at the same puzzle step.

**Warning signs:**
- Playtesting reveals the child asking for help ("I'm stuck")
- Puzzles have states where the only option is level restart
- No undo button visible in the UI at all times
- Save system does not preserve undo stack

**Phase to address:**
Phase 2 (Combine/Split Mechanics) -- undo is not a polish feature, it is part of the core mechanic for this audience. Design it alongside combine/split, not after.

---

### Pitfall 5: Audio Fails Silently Due to Browser Autoplay Policy

**What goes wrong:**
The game starts with no sound. No error is shown. The parent or child does not realize sound is missing because the game appears to work fine. Sound effects and music are critical for a 4.5-year-old's engagement -- without them, the game feels lifeless. Browser autoplay policies require a user gesture before Web Audio can play. Phaser handles this by waiting for the first click/tap to unlock the AudioContext, but if the game's first scene has important audio cues (like a title screen jingle or tutorial voice), those will be silently skipped.

**Why it happens:**
Chrome and other browsers block autoplay of audio without user interaction. Phaser's sound manager enters a "locked" state on startup. Developers test with DevTools open (which sometimes bypasses the policy) or after clicking around, never experiencing the first-visit silence. The console shows "The AudioContext was not allowed to start" but this is easy to miss.

**How to avoid:**
Add a "Click to Start" splash screen before any audio-dependent scene. Check `this.sound.locked` in the first scene and gate progression on it being `false`. Do not put critical audio cues in the first 100ms after game load. Use Phaser's `sound.once('unlocked', callback)` event to trigger any deferred audio setup. Test with a fresh browser profile (no prior interactions with the page).

**Warning signs:**
- Console warning: "The AudioContext was not allowed to start"
- Sound works in development but not on first visit in a fresh browser
- Background music does not play until the user clicks something
- Sound effects work after first click but opening audio cue is missed

**Phase to address:**
Phase 3 (Audio/Polish) -- but the "Click to Start" screen should be added in Phase 1 as part of the scene flow, even before audio is implemented.

---

### Pitfall 6: Feedback Too Subtle for a 4.5-Year-Old

**What goes wrong:**
Visual and audio feedback for combine/split actions, puzzle completion, and collectibles is designed with adult sensibilities -- a brief particle effect, a quiet sound, a subtle color change. A 4.5-year-old does not notice these cues and does not understand what happened or what to do next. NN/g research specifically documents this: "Panda Restaurant 3 used quiet sounds and mild facial expressions for customer preferences. Children under 6 couldn't interpret these cues." If the child does not understand that combining worked, the entire mechanic fails to teach.

**Why it happens:**
Adult developers design feedback at adult perception thresholds. What feels "obvious" to an adult is invisible to a preschooler. Additionally, the developer may not want to add "annoying" celebrations, not realizing that what feels excessive to an adult feels appropriate to a 4-year-old.

**How to avoid:**
Apply the "3x rule" -- make every feedback effect three times more prominent than adult instincts suggest. Combine three channels for every important action: visual (big animation), audio (distinct sound), and state change (the Numberblock visibly transforms). For puzzle completion: full-screen celebration with sound, not just a checkmark. For combine/split: the Numberblock should visibly bounce, flash, grow with an exaggerated animation, play a distinct sound, and show the new number prominently. Test with the actual 4.5-year-old early and often -- if she does not react to feedback, it is too subtle.

**Warning signs:**
- During playtesting, the child does not notice that a combine happened
- The child does not understand what changed after a split
- The child asks "what do I do?" after completing a puzzle (did not notice the reward)
- Feedback animations are shorter than 500ms
- Feedback has only one sensory channel (visual only, or audio only)

**Phase to address:**
Phase 2 (Combine/Split Mechanics) for core feedback; Phase 4 (Polish) for celebrations and level transitions. But calibrate from Phase 2 -- do not design subtle feedback planning to "juice it up later."

---

## Technical Debt Patterns

Shortcuts that seem reasonable but create long-term problems.

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|----------|-------------------|----------------|-----------------|
| Individual Graphics objects per block instead of cached textures | Fast prototyping, easy to tweak colors/sizes | O(n) draw calls per Numberblock, frame drops during animation | Only in Phase 1 prototype; must convert before Phase 2 animations |
| Hardcoded level layouts in JS objects | No build tooling or level editor needed | Tedious to create/modify levels, no visual preview, easy spatial bugs | Acceptable for 3-5 levels; would not scale to 20+ |
| Global variables (`NumberBlock`, `GameScene`) instead of modules | Zero build setup, works with script tags | Naming conflicts, untestable, hard to refactor | Convert to ES modules when adding build tooling (Phase 1) |
| Arcade Physics instead of Matter.js | Simpler API, faster, good enough for platforming | No compound bodies, limited collision shapes, instability with stacked objects | Acceptable -- Arcade is the right choice for this game's scope |
| Storing all game state in scene-local variables | No state management overhead | Undo is hard, save/load is manual, scene transitions lose state | Never acceptable beyond Phase 1 -- extract state early |

## Integration Gotchas

Common mistakes when connecting to external services or systems.

| Integration | Common Mistake | Correct Approach |
|-------------|----------------|------------------|
| Phaser CDN (jsdelivr) | Loading from CDN with no SRI hash, no fallback; CDN outage = broken game | Self-host Phaser via npm + bundler; add SRI hash if keeping CDN; add offline fallback |
| Tiled map editor | Forgetting to embed tileset in map file; using compressed tile layer format; tile bleeding at seams | Always "Embed in map"; use CSV tile format; use tile-extruder for atlas padding |
| Browser localStorage | Assuming it is always available (private browsing disables it); not handling quota exceeded; not wrapping JSON.parse in try-catch | Wrap all localStorage access in try-catch; provide in-memory fallback; validate parsed JSON shape |
| Web Audio API | Assuming audio plays on load; not handling the locked AudioContext state | Gate game start on user gesture; use `sound.once('unlocked')` for deferred setup |

## Performance Traps

Patterns that work at small scale but fail as the game grows.

| Trap | Symptoms | Prevention | When It Breaks |
|------|----------|------------|----------------|
| Creating/destroying Numberblock containers on every combine/split | GC stutters during animations, frame drops | Object pooling: pre-create Numberblock containers for numbers 1-20, activate/deactivate as needed | Noticeable with 3+ combine/split actions in quick succession |
| Running collision checks against all Numberblocks every frame | Frame drops with 10+ Numberblocks on screen | Use Phaser Groups with physics enabled; let Arcade Physics spatial hashing handle broad-phase | Noticeable at 15+ active physics bodies |
| Graphics objects that redraw every frame (e.g., animated faces) | Canvas/WebGL re-tessellates paths every frame | Use sprite sheet animations for faces instead of procedural graphics; generateTexture for static parts | Noticeable with 5+ animated Numberblocks |
| Loading all level assets at game boot instead of per-level | Long initial load time, memory bloat | Implement per-scene asset loading with a loading screen between levels | Noticeable when total assets exceed 10-15MB |

## Security Mistakes

Domain-specific security issues for a browser-based kid's game.

| Mistake | Risk | Prevention |
|---------|------|------------|
| localStorage save data is trivially editable | Child or parent accidentally corrupts save; not a security risk per se, but causes data loss | Validate save data schema on load; use a version field; provide graceful fallback to default state |
| CDN-loaded Phaser without SRI integrity hash | Supply-chain attack could inject code into the game | Self-host Phaser or add `integrity` + `crossorigin` attributes to script tag |
| No Content Security Policy | Inline script injection possible if game is hosted on a shared domain | Add CSP headers; avoid inline scripts/styles; use nonce-based CSP if needed |

## UX Pitfalls

Common user experience mistakes in kid's puzzle platformers.

| Pitfall | User Impact | Better Approach |
|---------|-------------|-----------------|
| Text-based instructions ("Press arrow keys to move") | 4.5-year-old cannot read; instructions are invisible | Animated tutorial ghost showing the action; hand icon pointing to controls; voice-over if possible |
| Small click targets for split decomposition choice | Child's motor control cannot reliably hit small buttons; frustration | Make split choice targets at least 80x80px; use the full Numberblock as the click target, not a small button |
| Hidden or text-labeled undo button | Child does not know undo exists or cannot read the label | Large, always-visible undo arrow icon in a fixed screen position; animate it pulsing when the child appears stuck |
| Level progression requires reading a menu | Child cannot navigate text menus | Auto-advance to next level after completion; use visual world map with large iconic level markers |
| Complex split decomposition UI (dropdown, number entry) | Cognitive overload for a preschooler; preoperational-stage children cannot handle abstract number selection | Show the Numberblock physically cracking with visual preview of the two resulting blocks; let child tap the crack line to choose where to split |

## "Looks Done But Isn't" Checklist

Things that appear complete but are missing critical pieces.

- [ ] **Combine mechanic:** Often missing post-combine settling (body resizes but feet are not on ground) -- verify the combined Numberblock is properly grounded after every combine
- [ ] **Split mechanic:** Often missing "what if both halves land in the same spot" handling -- verify split fragments move apart and land in valid positions
- [ ] **Level completion:** Often missing blocked-state detection (player combined wrong and cannot progress) -- verify every puzzle has a reset/undo path from every reachable state
- [ ] **Audio system:** Often missing first-visit silence handling -- verify sound plays correctly in a fresh browser with no prior clicks
- [ ] **Save system:** Often missing corruption recovery -- verify game loads gracefully when localStorage contains invalid JSON, wrong schema version, or is empty
- [ ] **No-failure design:** Often missing from edge cases (player falls off level, Numberblocks go off-screen) -- verify every possible state has a recovery path without punishment
- [ ] **Physics bodies:** Often missing resize after number change -- verify collision box matches visual size for every number 1-20 (enable physics debug overlay)
- [ ] **Numberblock rendering for n>10:** Often missing layout rules for larger numbers -- verify Numberblocks 11-20 render with correct shape (not just a single tall column)
- [ ] **Keyboard controls:** Often missing key repeat handling -- verify a held arrow key does not cause acceleration or input flooding

## Recovery Strategies

When pitfalls occur despite prevention, how to recover.

| Pitfall | Recovery Cost | Recovery Steps |
|---------|---------------|----------------|
| Graphics performance (no texture caching) | MEDIUM | Add `generateTexture()` calls to NumberBlock.create; change container children from Graphics to Sprites; can be done incrementally per-number |
| Physics body mismatch after combine/split | HIGH | Requires redesigning the combine/split flow to include body swapping; may need to change from resizing existing bodies to destroying and recreating; affects all level designs |
| Animation state machine chaos | HIGH | Retrofit a state machine requires touching every animation trigger point; extract all boolean flags into states; rewrite input handling to check state; test every transition |
| No undo system | MEDIUM | Command pattern can be added on top of existing combine/split if those operations are cleanly separated; harder if combine/split has side effects scattered across multiple systems |
| Audio autoplay failure | LOW | Add a click-to-start screen; wrap audio initialization in unlock handler; 1-2 hour fix |
| Feedback too subtle | LOW-MEDIUM | Amplify existing animations (scale, duration, add particles); add sound effects; iterative with playtesting |

## Pitfall-to-Phase Mapping

How roadmap phases should address these pitfalls.

| Pitfall | Prevention Phase | Verification |
|---------|------------------|--------------|
| Graphics objects instead of textures | Phase 1 (Core Engine) | Profile with 10 Numberblocks on screen; verify < 20 draw calls; maintain 60 FPS |
| Physics body size mismatch | Phase 2 (Combine/Split) | Enable Arcade Physics debug overlay; visually verify collision box matches sprite for every number 1-20 |
| Animation state machine chaos | Phase 2 (Combine/Split) | Write the state transition table before any tween code; verify no state can be interrupted without explicit transition |
| No undo system | Phase 2 (Combine/Split) | Verify every puzzle is solvable after any sequence of wrong moves via undo/reset |
| Audio autoplay | Phase 1 (Scene Setup) + Phase 3 (Audio) | Test with fresh browser profile; verify "click to start" gates audio initialization |
| Feedback too subtle | Phase 2 (Combine/Split) + Phase 4 (Polish) | Playtest with the 4.5-year-old; if she does not react to feedback, it is too subtle |
| Text-based instructions | Phase 2 (Controls/Tutorial) | Playtest with the child without any verbal instructions from the parent; she should understand controls within 30 seconds |
| Small click targets | Phase 2 (Split UI) | All interactive targets are minimum 80x80px; verify child can hit them reliably |
| Save data corruption | Phase 3 (Save System) | Manually corrupt localStorage; verify game loads to a valid default state |
| Level dead-end states | Phase 3 (Level Design) | For each puzzle, enumerate all reachable states; verify undo/reset exits every one |
| Numberblock layouts for n>10 | Phase 1 (Core Engine) | Render Numberblocks 1-20 in a test scene; verify layouts match show conventions |
| Scene transition memory leaks | Phase 3 (Level Progression) | Monitor memory across 5 consecutive level loads; verify memory returns to baseline |

## Sources

- [Phaser 3 Arcade Physics documentation -- body limitations and instability](https://docs.phaser.io/phaser/concepts/physics/arcade)
- [Phaser discourse -- collision box after resize body](https://phaser.discourse.group/t/collision-box-after-resize-body/12609)
- [Phaser discourse -- best practice for composite game objects](https://phaser.discourse.group/t/best-practice-for-composite-game-objects/10617)
- [Phaser issue #5456 -- memory leak on scene transitions](https://github.com/photonstorm/phaser/issues/5456)
- [Ourcade -- object pooling in Phaser 3](https://blog.ourcade.co/posts/2020/phaser-3-optimization-object-pool-basic/)
- [Ourcade -- command pattern for undo in Phaser 3](https://blog.ourcade.co/posts/2020/command-pattern-undo-player-actions/)
- [Phaser docs -- Audio concepts and autoplay policy](https://docs.phaser.io/phaser/concepts/audio)
- [Phaser -- graphics generateTexture for performance](https://phaser.io/examples/v3/view/game-objects/graphics/generate-texture-to-sprite)
- [Pandaqi -- Phaser 3 engine review (camera update timing, API coupling)](https://pandaqi.com/blog/reviews-and-thoughts/my-thoughts-on-phaser-3-engine/)
- [NN/g -- Designing for Kids: Cognitive Considerations (ages 3-5)](https://www.nngroup.com/articles/kids-cognition/)
- [NN/g -- Design for Kids Based on Physical Development (motor skills)](https://www.nngroup.com/articles/children-ux-physical-development/)
- [Filament Games -- Do's and Don'ts of Educational Game Development](https://www.filamentgames.com/blog/the-dos-and-donts-of-educational-game-development/)
- [Gamedeveloper.com -- Designing Video Game Puzzles (mechanic introduction patterns)](https://www.gamedeveloper.com/design/designing-video-game-puzzles)
- [Phaser 3 and Tiled -- tileset embedding requirement](https://stackabuse.com/phaser-3-and-tiled-building-a-platformer/)

---
*Pitfalls research for: Numberblocks puzzle platformer (Phaser 3, kid audience, combine/split mechanics)*
*Researched: 2026-02-10*
