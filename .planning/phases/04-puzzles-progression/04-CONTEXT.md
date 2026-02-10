# Phase 4: Puzzles + Progression - Context

**Gathered:** 2026-02-10
**Status:** Ready for planning

<domain>
## Phase Boundary

3-5 complete levels designed around the story thread from Phase 3, with number-gated puzzles, collectibles, audio, save system, and level select. This phase assembles the final playable game from start to finish. No new mechanics -- this uses combine/split/undo from Phase 2 and characters/story from Phase 3.

</domain>

<decisions>
## Implementation Decisions

### Puzzle Design
- Two types of number gates: walk-through doorway barriers (with a number displayed) AND number-conditional platforms/bridges that appear only when the player is the right number
- Wrong number at a gate: player bounces back gently, gate flashes the needed number, AND a nearby NPC gives a hint ("You need to be a 4!")
- Difficulty: gentle ramp -- Level 1 puzzles require just 1 combine/split, later levels may need 2 steps
- At least one level contains a shape-aware puzzle where being a square number (4, 9) matters -- Claude decides the specific mechanic (square hole gate, square platform, etc.)

### Level Structure
- Linear left-to-right layout -- classic platformer progression through obstacles
- 5 levels total, matching the story data from Phase 3 (one per tower floor)
- Each level should take a 4.5-year-old roughly 2-4 minutes to complete
- Puzzle count per level: Claude decides based on story context and difficulty ramp

### Audio + Feedback
- Sound effects for: jump/land, combine/split, gate open/collect star, celebration
- Claude decides the audio approach (procedural Web Audio vs. free assets vs. mix)
- Simple procedural looping melody as background music during levels
- No mute button

### Save + Progression
- localStorage for save data -- persists across browser sessions
- Collectible stars appear as puzzle rewards (earned by solving each gate), not scattered along the path
- Completed levels are always replayable from the hub
- Completing all 5 levels triggers both: a big tower-complete celebration on the hub AND unlocks free play mode for replaying any level
- Level select on hub (already built in Phase 3) shows locked/unlocked/completed states

### Claude's Discretion
- Specific shape-puzzle mechanic for square numbers
- Puzzle count per level (within 2-4 minute target)
- Audio implementation approach (procedural, free assets, or hybrid)
- Exact level designs and NPC placement per level
- Star placement relative to gate puzzles
- Tower completion celebration choreography

</decisions>

<specifics>
## Specific Ideas

- Gates should be visually clear -- big number displayed on the gate so a pre-reader knows what's needed
- NPC hints at wrong-number gates reinforce the educational aspect ("You need to be a 4! Can you find a friend to combine with?")
- The gentle difficulty ramp means Level 1 should feel like a tutorial -- almost impossible to get stuck
- Tower-complete celebration should feel like a big payoff for finishing the whole game

</specifics>

<deferred>
## Deferred Ideas

None -- discussion stayed within phase scope

</deferred>

---

*Phase: 04-puzzles-progression*
*Context gathered: 2026-02-10*
