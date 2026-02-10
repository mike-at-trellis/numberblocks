---
phase: 02-core-mechanics
verified: 2026-02-10T13:00:00Z
status: gaps_found
score: 4/5 must-haves verified
re_verification: false
gaps:
  - truth: "Player can undo the last combine/split or reset the entire room, and these controls are always visible as icons"
    status: partial
    reason: "Reset button and handleReset() were intentionally removed during implementation. The undo button works, but the reset-entire-room capability specified in the success criteria is absent. ActionStack.getInitialState() exists but is never called -- dead code."
    artifacts:
      - path: "src/game/scenes/GameScene.ts"
        issue: "No handleReset() method exists. No EventBus listener for 'reset-requested'. The reset functionality was fully removed."
      - path: "src/game/ui/HUDScene.ts"
        issue: "No reset button rendered. No 'icon-reset' texture generated. HUD has 3 buttons (split, home, undo) but no reset."
      - path: "src/game/managers/ActionStack.ts"
        issue: "getInitialState() and setInitialState() exist but getInitialState() is never called from anywhere -- orphaned code."
    missing:
      - "handleReset() method in GameScene that destroys all NPCs, restores initial state from ActionStack, and clears the action stack"
      - "Reset icon button in HUDScene (always visible, next to undo)"
      - "'reset-requested' EventBus listener in GameScene"
      - "Procedural 'icon-reset' texture generation in HUDScene"
---

# Phase 2: Core Mechanics Verification Report

**Phase Goal:** Player can combine with and split from other Numberblocks, with undo/reset, visual feedback, and a HUD -- the complete core gameplay loop
**Verified:** 2026-02-10T13:00:00Z
**Status:** gaps_found
**Re-verification:** No -- initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Player walks into an NPC Numberblock and they combine -- the avatar physically transforms to the new number (blocks, color, face all update) | VERIFIED | `handleCombine()` in GameScene.ts calls `player.setNumber(newNumber)` which swaps texture, recalculates body width, updates numberling, and recalculates scale. NPC is destroyed. Jump-based combine trigger (landing within 70px) replaces walk-through overlap per user feedback. State machine guard `canTransition('COMBINING')` prevents double-triggers. |
| 2 | Player can split and choose from 2-3 visual decomposition options (block arrangements, not text) -- one piece stays as the player, the other becomes an NPC | VERIFIED | Two-step SplitChooser shows all decomposition pairs as mini Numberblock sprites (actual `numberblock-N` textures, not text). Step 1: pick HOW to split. Step 2: pick WHICH half to keep. Symmetric splits auto-skip step 2. Selected pair triggers `handleSplitChosen()` which calls `player.setNumber(keepNumber)` and spawns a new NPCBlock for the other piece. |
| 3 | Player can undo the last combine/split or reset the entire room, and these controls are always visible as icons | PARTIAL | Undo works: `handleUndo()` pops from ActionStack, restores player number, and recreates/destroys NPC correctly. Undo button is always visible in HUD bottom-right and dims when stack is empty. **However, reset is MISSING.** The reset button, `handleReset()`, `icon-reset` texture, and `reset-requested` listener were all intentionally removed during implementation. `ActionStack.getInitialState()` exists but is dead code. |
| 4 | Combine and split play satisfying animated transformations with particle effects | VERIFIED | `playCombineEffect()` bursts 20 star particles + scale-up/bounce chain (~350ms). `playSplitEffect()` bursts 25 circle particles + white flash rectangle that scales up and fades out + 300ms delay. Procedural textures (4-point star, white circle) generated at runtime. Both emitters at depth 100 (above everything). |
| 5 | HUD displays the player's current number at all times | VERIFIED | HUDScene is a parallel overlay scene launched via `scene.launch('HUDScene')`. Number display is 48px Arial Black text at top-left (20, 20). Updates via `EventBus.on('player-number-changed')` on combine, split, and undo events. HUDScene is registered in `main.ts` scene array. |

**Score:** 4/5 truths verified (1 partial)

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `src/game/systems/PlayerStateMachine.ts` | FSM with states and transition table | VERIFIED | 6 states (IDLE, WALKING, COMBINING, SPLITTING, CHOOSING_SPLIT, JUMPING_TO_COMBINE), explicit transition table, `canTransition()`, `isLocked` getter. Imported and used in GameScene and InputHandler. |
| `src/game/entities/NPCBlock.ts` | Physics-enabled NPC with immovable body | VERIFIED | Extends `Phaser.Physics.Arcade.Sprite`, `setImmovable(true)`, `setAllowGravity(false)`, dynamic body width via `getBlockAreaWidth()`, numberling, `setInteractive()` for click-to-combine, guarded `destroy()`. Used in GameScene for NPC creation and combine/split/undo. |
| `src/game/managers/NumberManager.ts` | Pure combine/split math logic | VERIFIED | `combine()`, `canCombine()` (<=20 check), `getDecompositions()` returning all pairs. Used in GameScene for combine guard, combine calculation, and split option generation. |
| `src/game/managers/ActionStack.ts` | Command pattern undo stack | VERIFIED | `GameAction` interface, `push/pop/clear/canUndo`, `setInitialState/getInitialState`. Used in GameScene for recording combine/split and undoing them. `getInitialState()` is orphaned (never called) since reset was removed. |
| `src/game/rendering/VFXSystem.ts` | Particle effects for combine/split | VERIFIED | Procedural star and circle textures, `combineEmitter` (yellow/orange, gravity, 600ms), `splitEmitter` (white/blue, 500ms), `playCombineEffect()` with scale tween chain, `playSplitEffect()` with flash rectangle. Used in GameScene for both combine and split. |
| `src/game/ui/SplitChooser.ts` | Visual decomposition picker with 80x80px+ targets | VERIFIED | Two-step chooser: Step 1 grid of decomposition pairs with mini Numberblock sprites (not text), Step 2 shows two large blocks to pick which to keep. Hit zones with `cellW=260, cellH=80` (Step 1) and `bgW=bgH=160` (Step 2). Cancel button, back button, backdrop that blocks clicks. |
| `src/game/ui/HUDScene.ts` | Overlay scene with number display and buttons | PARTIAL | Number display (48px, top-left), undo button (60x60, dims when empty), home button (60x60), split button (60x60, dims when player=1). **Missing reset button.** Procedural icon textures for undo, home, split. EventBus listeners with proper cleanup on shutdown. |
| `src/game/main.ts` | HUDScene registered in Phaser config | VERIFIED | `scene: [StartScene, GameScene, HUDScene]` -- HUDScene imported and registered. |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| GameScene.ts | PlayerStateMachine.ts | state machine guards overlap callback | WIRED | `stateMachine.canTransition('COMBINING')` at line 218, `canTransition('JUMPING_TO_COMBINE')` at line 288, `canTransition('CHOOSING_SPLIT')` at line 384. |
| GameScene.ts | NPCBlock.ts | NPC group creation and combine handler | WIRED | `new NPCBlock()` at lines 160, 434, 459. `npcGroup.add()` wires physics. `handleCombine(npc)` processes the overlap. |
| InputHandler.ts | PlayerStateMachine.ts | isLocked check blocks input | WIRED | `stateMachine?.isLocked` checked at line 32 (pointer handler) and line 79 (update guard). Velocity set to 0 and returns immediately. |
| GameScene.ts | HUDScene.ts | EventBus player-number-changed | WIRED | `EventBus.emit('player-number-changed')` at lines 185, 277, 445, 479. HUDScene listens via `EventBus.on('player-number-changed')` at line 130. |
| HUDScene.ts | SplitChooser.ts | SplitChooser instantiated, show-split-chooser event | WIRED | `SplitChooser` instantiated at line 101. `EventBus.on('show-split-chooser')` at line 132 calls `splitChooser.show()`. |
| GameScene.ts | ActionStack.ts | handleUndo pops and reverses state | WIRED | `actionStack.pop()` at line 453, followed by NPC recreation (combine undo) or NPC destruction (split undo) and player number restoration. |
| GameScene.ts | ActionStack.ts | handleReset uses getInitialState | NOT WIRED | `setInitialState()` is called at line 176 but `getInitialState()` is never called. `handleReset()` does not exist. Dead code path. |

### Requirements Coverage

| Requirement | Status | Blocking Issue |
|-------------|--------|----------------|
| MECH-01: Walk into NPC to combine | SATISFIED | Combine implemented via jump-landing proximity (user-requested change from walk-through) |
| MECH-02: Split with 2-3 visual options | SATISFIED | All decompositions shown in grid with visual sprites, two-step chooser |
| MECH-03: Combine transforms avatar | SATISFIED | `setNumber()` updates texture, body, scale, numberling |
| MECH-04: Split produces two Numberblocks | SATISFIED | Player keeps one, new NPCBlock spawned for the other |
| MECH-05: Undo last combine/split | SATISFIED | `handleUndo()` reverses both combine and split correctly |
| MECH-06: Reset entire room | BLOCKED | Reset functionality removed -- no reset button, no handleReset(), no reset-requested event |
| MECH-07: Numbers 1-20 supported | SATISFIED | `canCombine` enforces <=20, `getDecompositions` works for any n>=2 |
| VFX-01: Animated combine transformation | SATISFIED | Star particle burst + scale-up/bounce animation chain |
| VFX-02: Animated split transformation | SATISFIED | Circle particle burst + white flash rectangle animation |
| VFX-03: Particle effects on combine/split | SATISFIED | Both effects use procedural particle emitters |
| UI-03: HUD showing current number | PARTIAL | Current number displayed; collectible count is Phase 4 |
| UI-04: Retry/home buttons always visible | PARTIAL | Undo (retry) and home buttons present. Reset button missing. |
| UI-05: Split chooser with visual blocks | SATISFIED | Mini Numberblock sprites in grid layout, 80px+ targets |

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| ActionStack.ts | 28 | `getInitialState()` is dead code -- method exists but never called | Warning | Orphaned code from removed reset feature. Not a blocker but indicates incomplete cleanup. |
| HUDScene.ts | 7, 47 | Comments reference "undo/reset/home/split buttons" and "reset" in layout comment but no reset button exists | Info | Misleading comments. No functional impact. |

### Human Verification Required

### 1. Combine Visual Transformation

**Test:** Walk player near NPC Numberblock "1" (at x=400) and jump. Observe that the player visually transforms from 3 to 4 -- block count, color, shape all update.
**Expected:** Player becomes a 2x2 red square Numberblock with numberling "4". Star particles burst. Scale animation plays (brief enlarge then bounce back).
**Why human:** Visual appearance and animation satisfaction cannot be verified programmatically.

### 2. Split Chooser Visual Quality

**Test:** As player number 6, press S (or tap split button). Observe the two-step chooser overlay.
**Expected:** Step 1 shows decomposition pairs as mini Numberblock sprites in a grid (1+5, 2+4, 3+3). Click a non-symmetric pair. Step 2 shows two large Numberblock sprites to pick which to keep. Targets are large enough for a child to tap.
**Why human:** Visual layout, sprite rendering quality, and child-friendly sizing need human judgment.

### 3. Undo Visual Feedback

**Test:** Combine with an NPC, then click the undo button. Observe the NPC reappearing at its original position.
**Expected:** Player number reverts, NPC respawns at its original location with correct appearance. Undo button dims to 0.5 alpha when stack is empty.
**Why human:** Correct NPC placement and smooth visual restoration need human eyes.

### 4. Particle Effects Satisfaction

**Test:** Perform both a combine and a split. Observe particle effects.
**Expected:** Combine: yellow/orange star particles burst outward with gravity. Split: white/blue circle particles burst with white flash rectangle. Both are visually prominent and noticeable.
**Why human:** "Satisfying" is subjective and requires human judgment for a children's game.

### 5. HUD Readability

**Test:** Play through several combine/split/undo actions while observing the HUD.
**Expected:** Current number in top-left updates in real-time. Buttons in bottom-right are clear icons at 60x60px. Split button dims when player is 1.
**Why human:** Readability and icon clarity for a 4.5-year-old needs human assessment.

### Gaps Summary

There is one gap blocking full goal achievement: **the reset functionality was intentionally removed during implementation**, with the rationale that "undo is sufficient for a child, less UI complexity." While this may be a reasonable UX decision, it directly contradicts Success Criterion #3 from the ROADMAP which explicitly requires both "undo the last combine/split **or reset the entire room**" with "these controls always visible as icons." Requirement MECH-06 ("Player can reset the entire room/puzzle to its initial state") is unsatisfied.

The infrastructure for reset already exists (ActionStack stores initial state via `setInitialState()`, and `getInitialState()` is implemented), but the wiring is missing: no `handleReset()` in GameScene, no reset button in HUD, no `reset-requested` event listener, and no `icon-reset` texture.

All other success criteria are fully met. The combine mechanic, split mechanic with visual chooser, undo system, particle VFX, and HUD number display are all substantive and properly wired.

---

_Verified: 2026-02-10T13:00:00Z_
_Verifier: Claude (gsd-verifier)_
