# Numberblocks: Numberland Adventure

## What This Is

A browser-based 2D platformer/puzzle game where a 4.5-year-old plays as a Numberblock character in Numberland. She walks around, meets other Numberblocks, and solves puzzles by physically combining with or splitting from other blocks — the show's "hop on top" mechanic IS the gameplay. A light story thread ties the levels together and keeps her engaged. Built with Phaser 3, targeting desktop browsers.

## Core Value

Solving math puzzles by physically transforming — combining blocks to add, splitting to subtract — so the player *does* math rather than answering questions about it.

## Requirements

### Validated

- ✓ Numberblocks 1-10 rendered with show-accurate colors and faces — existing
- ✓ Phaser 3 game engine initialized with scene system — existing
- ✓ Basic block layout and stacking logic — existing

### Active

- [ ] Player controls a Numberblock that walks around Numberland
- [ ] Arrow keys and click-to-move controls
- [ ] Combining: walk into another block to merge (add) and become a larger number
- [ ] Splitting: player chooses how to split (e.g. 7 → 4+3 or 5+2 or 6+1)
- [ ] Animated combine/split transformations
- [ ] Number-gated puzzles (doors/obstacles requiring a specific number to pass)
- [ ] NPC Numberblocks that can be interacted with
- [ ] 3-5 linear levels with increasing difficulty
- [ ] Numbers 1-100 range (most puzzles 1-20, higher numbers available)
- [ ] Level progression — completing a level unlocks the next
- [ ] Meet new Numberblock characters as rewards
- [ ] Collectible items (stars or similar)
- [ ] No-failure design: always undo/retry, no punishment, pure experimentation
- [ ] Numberland visual theme faithful to the show aesthetic
- [ ] Sound effects and music
- [ ] Save system — persist level unlock state in a simple hand-editable file
- [ ] Light story thread connecting levels (not cutscenes, but narrative purpose to each level)

### Out of Scope

- Quiz-style math questions — puzzles are physical/transformation only
- Mobile/tablet touch controls — desktop browser only for v1
- Multiplayer — single player only
- Heavy cutscenes or dialogue trees — story is light and gameplay-driven

## Context

- Based on the BBC CBeebies show "Numberblocks" where number characters are made of unit blocks
- Each character's appearance matches their number (One is a single block, Four is a 2x2 square, etc.)
- Characters have personalities tied to their number properties (Four loves squares, Seven is rainbow-colored)
- Target player: 4.5 years old, can count past 100, understands subtraction and multiplication concepts (still learning), knows zero, negatives, and infinity
- Existing codebase: Phaser 3 setup with static rendering of Numberblocks 1-10 (colors, faces, block layouts)
- Developer is a principal engineer (20+ years) — proper build tooling and engineering practices are welcome

## Constraints

- **Tech stack**: Phaser 3 (already in use) — no framework changes
- **Platform**: Desktop browser with keyboard + mouse
- **Age-appropriate**: All interactions must be intuitive for a 4.5-year-old — no text-heavy UI, no complex menus

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Physical puzzles only (no quiz mode) | Show-faithful — combining/splitting IS math | — Pending |
| Player number changes constantly | Core mechanic — she IS the math happening | — Pending |
| Player chooses split decomposition | Teaches number bonds through agency | — Pending |
| No-failure design | Age-appropriate — experimentation over punishment | — Pending |
| Linear levels (not open world) | Clear progression for v1, simpler to build | — Pending |
| Desktop browser only | Where she'll actually play it, simplifies controls | — Pending |
| Build tooling OK | Developer is experienced — proper toolchain welcome | — Pending |
| Sound/music in v1 | Essential for engagement with a 4.5-year-old | — Pending |
| Simple file-based save | Parent can hand-edit if needed | — Pending |
| TypeScript | Developer preference — better tooling, type safety | — Pending |

---
*Last updated: 2026-02-10 after requirements definition*
