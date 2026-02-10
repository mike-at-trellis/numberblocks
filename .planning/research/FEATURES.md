# Feature Research

**Domain:** Kid-friendly puzzle platformer (math/number transformation, ages 4-6)
**Researched:** 2026-02-10
**Confidence:** MEDIUM — based on competitor analysis (official Numberblocks apps, Teach Your Monster, Thinkrolls, Fez), UX research for children, and puzzle platformer design patterns. No user testing data.

## Feature Landscape

### Table Stakes (Users Expect These)

Features the player (4.5-year-old) and the parent both assume exist. Missing any of these and the game feels broken or unfinished.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| **Player movement (walk, jump)** | It is a platformer. No movement = no game. | LOW | Arrow keys + click-to-move. Generous collision boxes, forgiving jump physics. Already specified in PROJECT.md. |
| **Combine mechanic (addition)** | The core value prop. Walk into a block, merge, become a bigger number. Show-faithful "hop on top." | HIGH | Must feel physical and satisfying. Requires animation system, number recalculation, sprite rebuilding on the fly. This is the entire game. |
| **Split mechanic (subtraction)** | The other half of the core mechanic. Player chooses decomposition (7 -> 4+3 or 5+2). | HIGH | Needs a simple visual chooser (not text menus). Show how the number breaks apart. Harder than combine because of UI for choosing the split. |
| **Number-gated puzzles** | Without gates that require specific numbers, there is nothing to solve. Doors/gaps/bridges that say "need to be 5 to cross." | MEDIUM | Visual gating (show the number or outline). The child sees "I need to become 5" and figures out how. This is where the math lives. |
| **Sound effects** | A silent game is dead to a 4.5-year-old. Every action needs audio feedback: jump, land, combine, split, collect, complete. | MEDIUM | Combine/split sounds are the most important — they signal success. Jump, land, and collect are standard platformer SFX. Free/CC-licensed sources available. |
| **Background music** | Silence feels broken. Even simple looping music per level is expected. | LOW | One track per level. Loop-friendly, not annoying on repeat. Can be simple synth/chiptune. |
| **Visual feedback on actions** | Children need immediate, obvious response to every input. Button press -> something happens on screen, with color/animation/particles. | MEDIUM | Combine needs a celebratory flash/particles. Split needs a satisfying "pop." Collecting items needs sparkle. Without this the game feels sluggish. |
| **No-failure / instant retry** | A 4.5-year-old who "dies" will cry and walk away. Official Numberblocks apps and Fez both remove failure states entirely. | LOW | No health bars, no lives, no game over. If the player falls off a platform, respawn instantly at the nearest safe spot. Already a project requirement. |
| **Undo / reset puzzle** | Getting stuck is worse than failing. If a child combines with the wrong block, they need to undo it. | MEDIUM | Two approaches: (a) undo last action, or (b) reset entire room to initial state. Room reset is simpler to implement and easier for a child to understand. Recommend room reset with a visible "try again" button + undo for last action. |
| **Level progression (linear unlock)** | Child expects "I finished this, now I get the next one." Parent expects persistence. | LOW | 3-5 levels, each unlocks the next. Simple file-based save (JSON). Already specified. |
| **Wordless / minimal-text UI** | A 4.5-year-old cannot read. Every UI element must communicate through icons, colors, and shapes. | LOW | Numbers are fine (she can read numbers). No text labels on buttons. Use visual icons: arrow for "go," house for "home," circular arrow for "retry." |
| **Large touch/click targets** | Even on desktop, a 4.5-year-old has developing motor skills. Buttons and interactive elements must be large. | LOW | Minimum 60x60px interactive areas. Generous spacing between clickable elements. Standard practice per child UX research. |
| **Collectibles** | Rewards maintain engagement across levels. Stars, gems, or Numberblobs (show-faithful). | LOW | Simple pickup items scattered in levels. Count displayed. No gating on collectibles (they are bonus, not required). |

### Differentiators (Competitive Advantage)

Features that make this game distinct from the official Numberblocks apps and generic math games. These are not expected but create the "wow" moments.

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| **Player IS the number (physical transformation)** | Official apps have you drag blocks around. Here, YOU are the Numberblock. Your shape changes as you combine/split. You experience addition as growing taller. This is kinesthetic math. | HIGH | Already the core mechanic, but the execution is the differentiator. The child's avatar physically transforms — she sees herself become a bigger/smaller number. No other Numberblocks game does this as a platformer. |
| **Split decomposition choice** | When splitting, the player chooses HOW to decompose (7 -> 3+4 vs 2+5 vs 1+6). Teaches number bonds through agency, not drill. | HIGH | Needs a visual selector. Show the possible decompositions as block arrangements the child can pick from. Limit options to 2-3 choices per split to avoid overwhelming. |
| **Shape-aware puzzles (square numbers, etc.)** | Four becomes a 2x2 square, Nine becomes a 3x3. Puzzles where the shape matters — "only a square can fit through this gap." Faithful to show concepts. | MEDIUM | Leverages existing getLayout() logic which already handles special shapes for 4 and 9. Extend to 16, 25 if going past 10. Teaches properties of numbers through geometry. |
| **NPC Numberblocks with personality** | Meet characters from the show. Each has a personality tied to their number. Four loves being square. Ten is a celebrity. Three juggles. | MEDIUM | Static NPCs that say/do one thing when you interact. Voice lines would be ideal but text-free animations work. Makes the world feel like the show. |
| **Animated combine/split transformations** | Not just "blocks disappear and reappear" — animated morphing where blocks physically stack/unstack with satisfying motion and effects. | HIGH | This is what makes combine/split feel magical vs mechanical. Tween animations, particle effects, maybe a brief slow-mo moment. The "number magic" from the show. |
| **Story thread across levels** | Not just "level 1, level 2" — a light narrative: "The Numberblocks are scattered, help them find each other." Gives purpose to progression. | LOW | One sentence of context per level (spoken or shown visually). No cutscenes. The story is the level structure itself (level 1: find Two, level 2: find Three, etc.). |
| **Celebration moments** | Over-the-top positive feedback when solving a puzzle — confetti, character dance, musical sting. Makes the child feel like a genius. | MEDIUM | Particle systems, screen effects, sound stings. Khan Academy Kids and official Numberblocks apps both do this well. Budget 1-2 seconds of celebration per puzzle solve, bigger for level complete. |
| **Progressive hint system** | If the child is stuck for 15+ seconds, subtle visual hints appear (glowing path, arrow, NPC gesture). No explicit "here is the answer" — just nudges. | MEDIUM | Timer-based hint triggers. Increase hint strength over time: subtle glow -> directional arrow -> NPC demonstration. Prevents frustration without removing challenge. Depends on: puzzle system, NPC system. |

### Anti-Features (Deliberately NOT Building)

Features that seem appealing but would harm the game for this audience and scope.

| Feature | Why Requested | Why Problematic | Alternative |
|---------|---------------|-----------------|-------------|
| **Quiz / drill questions** | "It's a math game, add quiz mode." | Breaks the physical-transformation core. Turns play into homework. The show never quizzes — it demonstrates. Already explicitly out of scope. | Puzzles ARE the math. The child adds by combining, not by answering "2+3=?" |
| **Timer / speed challenges** | "Add time pressure for difficulty." | Creates anxiety in a 4.5-year-old. Contradicts no-failure design. Rewards speed over understanding. | Difficulty comes from puzzle complexity, not time pressure. |
| **Score / leaderboard** | "Track performance, compare scores." | A 4.5-year-old does not care about scores. Creates pressure. Implies some attempts are "worse" than others. | Collectibles provide optional mastery. Level completion is binary (done/not done). |
| **Enemies / combat** | "Platformers need enemies." | The show has no antagonists (mostly). Violence is inappropriate for the tone and age. Combat mechanics steal dev time from puzzle mechanics. | Environmental obstacles (gaps, locked doors, too-small passages) provide challenge without conflict. |
| **Text-heavy dialogue** | "NPCs should have dialogue trees." | The player cannot read. Text requires a parent present. Dialogue trees are complex to build and test. | NPCs express personality through animation, one sound effect, and visual interaction (e.g., Three juggles when you approach). |
| **Procedural level generation** | "Infinite replayability!" | Procedural generation cannot guarantee solvable, well-paced puzzles. Massively increases complexity. 3-5 handcrafted levels is the right scope. | Handcrafted levels with optional replay for collectibles. |
| **Mobile / touch controls** | "Kids use tablets." | Doubles the input handling work. Touch platformer controls are notoriously bad. Desktop is where the child actually plays. Already out of scope. | Desktop keyboard + mouse only for v1. |
| **Achievement system** | "Badges motivate kids." | Adds UI complexity, persistence complexity, and design surface area. Collectibles + level unlock already provide reward. | Collectible count per level + meeting new characters are the rewards. |
| **Difficulty settings** | "Easy/Medium/Hard modes." | Triples level design work. A 4.5-year-old will not navigate a difficulty menu. The hint system handles variable skill levels more naturally. | Progressive hints adapt to the child's pace. Puzzle difficulty increases across levels naturally. |
| **Multiplayer / co-op** | "Parent plays too." | Network or local co-op is a massive engineering effort. Controller support needed. Already out of scope. | Parent watches and helps verbally, which is the natural mode for this age. |
| **Numbers beyond 20 in puzzles** | "Support up to 100." | Puzzles with large numbers are visually unreadable (imagine a Numberblock 47 on screen). Motor skill demands increase. Conceptually beyond most 4.5-year-olds for puzzle-solving. | Range 1-20 for puzzles. Show higher numbers in story/celebration moments only ("wow, you made 100!"). |

## Feature Dependencies

```
[Player Movement]
    └──requires──> [Physics System (Arcade)]
                       └──requires──> [Collision Detection]

[Combine Mechanic]
    └──requires──> [Player Movement]
    └──requires──> [Collision Detection]
    └──requires──> [NumberBlock Sprite Rebuilding]
    └──requires──> [Combine Animation]

[Split Mechanic]
    └──requires──> [Combine Mechanic] (uses same sprite rebuild)
    └──requires──> [Split UI Chooser]
    └──requires──> [Split Animation]

[Number-Gated Puzzles]
    └──requires──> [Combine Mechanic]
    └──requires──> [Split Mechanic]
    └──requires──> [Level Design System]

[NPC Numberblocks]
    └──requires──> [NumberBlock Sprite Rebuilding]
    └──requires──> [Collision Detection] (proximity trigger)

[Progressive Hints]
    └──requires──> [Number-Gated Puzzles] (needs to know what's unsolved)
    └──requires──> [NPC Numberblocks] (optional: NPC can deliver hints)

[Celebration Moments]
    └──requires──> [Sound Effects]
    └──requires──> [Particle System]

[Level Progression]
    └──requires──> [Number-Gated Puzzles] (completion trigger)
    └──requires──> [Save System]

[Story Thread]
    └──requires──> [Level Progression]
    └──requires──> [NPC Numberblocks]

[Undo / Reset]
    └──requires──> [Level State Snapshot] (to know what to restore)

[Shape-Aware Puzzles]
    └──requires──> [Number-Gated Puzzles]
    └──requires──> [NumberBlock Layout Logic] (already exists: getLayout())
```

### Dependency Notes

- **Combine Mechanic requires Physics + Collision:** The player must physically walk into another block. This means Arcade Physics must be set up first with working collision detection.
- **Split Mechanic requires Combine:** Split reuses the same sprite-rebuilding pipeline. Build combine first, then add split as the inverse operation.
- **Number-Gated Puzzles require both Combine and Split:** Without both operations, puzzles are trivial (only go up or only go down).
- **Progressive Hints require Puzzle System:** Hints need to know what the child is trying to solve. Build the puzzle system first, hints layer on top.
- **Celebration requires Sound + Particles:** These are the raw ingredients. Build SFX system and basic particle emitter before celebration sequences.
- **Story Thread requires NPCs + Level Progression:** Story is told through NPC encounters across levels. Both must exist first.
- **Undo/Reset conflicts with nothing** but requires level state tracking, which should be designed into the level system from the start (not bolted on).

## MVP Definition

### Launch With (v1)

Minimum viable product — what validates the concept with the target 4.5-year-old.

- [ ] **Player movement** — walk and jump with arrow keys, responsive and forgiving
- [ ] **Combine mechanic** — walk into a Numberblock, merge, physically become the new number
- [ ] **Split mechanic** — press a key, choose decomposition from 2-3 visual options, split apart
- [ ] **3 levels with number-gated puzzles** — doors/gaps requiring specific numbers to pass
- [ ] **Sound effects** — jump, land, combine, split, collect, level complete
- [ ] **Background music** — one looping track per level
- [ ] **Visual feedback** — particles/flash on combine, split, and puzzle solve
- [ ] **No-failure respawn** — fall off? Respawn instantly. Wrong number? Reset room.
- [ ] **Collectibles** — stars or Numberblobs, 3-5 per level
- [ ] **Level progression with save** — complete level, unlock next, persist to file
- [ ] **Wordless UI** — icon-based buttons for retry, home, next level

### Add After Validation (v1.x)

Features to add once the core loop is proven fun with the target player.

- [ ] **NPC Numberblocks with personality** — when core movement and puzzle are working
- [ ] **Story thread** — once levels and NPCs exist to carry a narrative
- [ ] **Animated combine/split transformations** — upgrade from basic to "magical" animations
- [ ] **Shape-aware puzzles** — puzzles where being a square (4, 9, 16) matters
- [ ] **Celebration moments** — over-the-top confetti/dance on puzzle solve
- [ ] **Progressive hint system** — once we observe whether the child gets stuck

### Future Consideration (v2+)

Features to defer until the game is complete and playtested.

- [ ] **More levels (6-10)** — only if the first 3-5 are proven fun
- [ ] **Higher number range (up to 100)** — special showcase moments, not puzzle mechanics
- [ ] **Additional Numberblock shapes** — step shapes, T-shapes from the show
- [ ] **Level select screen** — once there are enough levels to warrant one
- [ ] **Accessibility options** — high contrast mode, reduced motion, larger UI scale

## Feature Prioritization Matrix

| Feature | User Value | Implementation Cost | Priority |
|---------|------------|---------------------|----------|
| Player movement + physics | HIGH | MEDIUM | P1 |
| Combine mechanic | HIGH | HIGH | P1 |
| Split mechanic | HIGH | HIGH | P1 |
| Number-gated puzzles (3 levels) | HIGH | MEDIUM | P1 |
| Sound effects | HIGH | LOW | P1 |
| Background music | MEDIUM | LOW | P1 |
| Visual feedback (particles/flash) | HIGH | MEDIUM | P1 |
| No-failure respawn | HIGH | LOW | P1 |
| Undo / room reset | HIGH | MEDIUM | P1 |
| Collectibles | MEDIUM | LOW | P1 |
| Level progression + save | MEDIUM | LOW | P1 |
| Wordless UI | HIGH | LOW | P1 |
| NPC Numberblocks | MEDIUM | MEDIUM | P2 |
| Story thread | MEDIUM | LOW | P2 |
| Animated transformations (polished) | MEDIUM | HIGH | P2 |
| Shape-aware puzzles | MEDIUM | MEDIUM | P2 |
| Celebration moments | MEDIUM | MEDIUM | P2 |
| Progressive hints | MEDIUM | MEDIUM | P2 |
| More levels (6-10) | LOW | HIGH | P3 |
| Higher number range showcase | LOW | MEDIUM | P3 |
| Additional block shapes | LOW | MEDIUM | P3 |

**Priority key:**
- P1: Must have for launch — game is not testable without these
- P2: Should have, add when core loop is validated
- P3: Nice to have, future consideration

## Competitor Feature Analysis

| Feature | Numberblocks: Hide and Seek | Numberblocks World | Meet the Numberblocks | Our Approach |
|---------|---------------------------|--------------------|-----------------------|--------------|
| Combine/add | Drag one block onto another | Episode-based, not interactive | Tap to see shapes | Player physically walks into blocks, becomes the new number |
| Split/subtract | Not present | Not interactive | Not present | Player chooses decomposition from visual options |
| Player avatar | None (tap-based) | None (video app) | None (gallery app) | Player IS a Numberblock that transforms |
| Puzzle mechanics | Find hidden blocks, predict sums | Watch and answer quizzes | Explore characters | Number-gated platformer puzzles (physical, not quiz) |
| Failure handling | Forgiving, retry freely | No failure (video) | No failure (gallery) | Instant respawn, room reset, no punishment |
| Sound/music | Music + SFX | Show audio | Show audio | Level-specific music + action SFX |
| Collectibles | Rewards for completion | Episode completion | Character unlock | Stars/Numberblobs per level |
| NPC interaction | Numberblocks to find | Watch episodes | Tap characters | Walk up to NPCs, trigger animations |
| Numbers covered | 1-10 | 1-100+ (show) | 1-20 | 1-20 in puzzles, showcase up to 100 |
| Platform | iOS/Android | iOS/Android | iOS/Android | Desktop browser (keyboard + mouse) |

**Key differentiation:** No existing Numberblocks game is a platformer where the player embodies a number and physically transforms through addition/subtraction. The official apps are tap-to-interact, watch-and-answer, or character galleries. This game makes the child the math.

## Sources

- [Numberblocks: Hide and Seek (App Store)](https://apps.apple.com/us/app/numberblocks-hide-and-seek/id1328950963) — official app competitor analysis
- [Numberblocks World (App Store)](https://apps.apple.com/us/app/numberblocks-world/id1520827387) — flagship subscription app
- [Meet the Numberblocks (App Store)](https://apps.apple.com/us/app/meet-the-numberblocks/id1445555400) — introductory free app
- [Numberblocks | How it works](https://www.blocksuniverse.tv/numberblocks/how-it-works) — show mechanics (combine/split)
- [7 Notable Puzzle-Platformers Every Dev Should Study (Gamedeveloper.com)](https://www.gamedeveloper.com/design/7-notable-puzzle-platformers-every-dev-should-study) — Fez no-failure design pattern
- [UX Design for Kids (Ramotion)](https://www.ramotion.com/blog/ux-design-for-kids/) — child UX: large targets, wordless UI, immediate feedback
- [Designing for Children (Smashing Magazine)](https://www.smashingmagazine.com/2016/01/designing-apps-for-kids-is-not-childs-play/) — age-appropriate design
- [Teach Your Monster Number Skills](https://www.teachyourmonster.org/monster-news/the-best-math-apps-for-4-5-year-olds) — competitor with narrative math progression
- [Phaser Arcade Physics Docs](https://docs.phaser.io/phaser/concepts/physics/arcade) — physics system for platformer movement
- [Platformer Game Design Fundamentals (GameDesignSkills)](https://gamedesignskills.com/game-design/platformer/) — checkpoint and accessibility patterns

---
*Feature research for: Numberblocks kid puzzle platformer*
*Researched: 2026-02-10*
