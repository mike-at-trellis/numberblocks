# Phase 1: Foundation + Movement - Context

**Gathered:** 2026-02-10
**Status:** Ready for planning

<domain>
## Phase Boundary

Modernize the codebase from ES5/CDN to TypeScript/Vite/Phaser 3.90.0, convert Graphics-based rendering to texture-cached sprites, and build player movement — walking, jumping, click-to-move with auto-jump, respawn, and basic scene flow (start screen + game scene). Numbers 1-20 must render correctly.

</domain>

<decisions>
## Implementation Decisions

### World feel
- Mostly flat terrain with occasional raised platforms — platforms exist but jumping is EASY, never a barrier
- Scrolling world — camera follows the player, levels extend beyond the screen
- Show-faithful visual tone — bright solid colors, simple shapes, sky blue background, looks like an episode of Numberblocks
- Decorated backgrounds — trees, clouds, hills, flowers. Numberland should feel like a place, not a puzzle board

### Movement feel
- Bouncy, springy jumps — blocks hop playfully, higher than strictly needed, with a little squish on landing
- Click-to-move with auto-jump — block walks toward click position and automatically jumps over small gaps or onto low platforms in the way
- Block size does NOT affect movement — whether you're One or Twenty, walk speed and jump height stay the same. Simpler for a 4.5-year-old, avoids frustration
- No-failure respawn — instant respawn at nearest safe spot if player falls, no death animation or delay

### Claude's Discretion
- Walk speed tuning (somewhere between leisurely and brisk — easy to adjust later)
- Exact jump arc parameters (height, duration, gravity)
- Start screen layout and icon choices for wordless UI
- Scene transition style (fade, slide, etc.)
- Exact platform heights and gap widths
- Background decoration density and variety per level

</decisions>

<specifics>
## Specific Ideas

- The show's blocks bounce/hop when they move — the bouncy jump should feel like that
- Numberland is bright and cheerful — not dark, gritty, or overly detailed
- Jumping should be so easy a 4.5-year-old never gets stuck on a platform section

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 01-foundation-movement*
*Context gathered: 2026-02-10*
