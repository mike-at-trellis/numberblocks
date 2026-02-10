# Codebase Concerns

**Analysis Date:** 2026-02-10

## Tech Debt

**No Error Handling:**
- Issue: The codebase lacks any try-catch blocks or error handling mechanisms
- Files: `js/main.js`, `js/NumberBlock.js`, `js/scenes/GameScene.js`, `index.html`
- Impact: Any runtime errors (invalid input, rendering failures, missing dependencies) will crash the application silently without user feedback or debugging information
- Fix approach: Add try-catch blocks around scene creation, container operations, and graphics rendering. Implement a global error handler that logs to console or displays user-friendly messages

**No Input Validation:**
- Issue: The `NumberBlock.create()` function accepts any number without validation
- Files: `js/NumberBlock.js` (lines 29-31)
- Impact: Passing invalid numbers (negative, zero, non-integer, very large) could cause unexpected rendering behavior or infinite loops in the block layout logic
- Fix approach: Add validation in `NumberBlock.create()` to check that `number` is a positive integer between 1-10

**Global Variable Pollution:**
- Issue: `NumberBlock`, `GameScene`, `game`, and `config` are defined as global variables
- Files: `js/main.js`, `js/NumberBlock.js`, `js/scenes/GameScene.js`
- Impact: Risk of naming conflicts, namespace pollution, and difficulty testing individual components in isolation
- Fix approach: Wrap modules in closures or use ES6 modules with explicit exports; move game config into a dedicated module

**Hardcoded Magic Numbers:**
- Issue: Layout dimensions, spacing, and positioning use hardcoded pixel values throughout
- Files: `js/scenes/GameScene.js` (lines 27-28: `95` spacing, `70` startX, `648` groundY), `js/NumberBlock.js` (BLOCK_SIZE, BLOCK_GAP)
- Impact: Difficult to maintain and adjust; makes responsive design impossible; changes require editing multiple files
- Fix approach: Centralize all layout constants in a config object; use calculations relative to screen dimensions rather than absolute pixels

## Security Considerations

**External CDN Dependency Without Integrity Checks:**
- Risk: Phaser library loaded from CDN without Subresource Integrity (SRI) hash
- Files: `index.html` (line 21)
- Current mitigation: None
- Recommendations: Add integrity attribute and cross-origin policy; consider self-hosting for production; implement fallback mechanism if CDN is unavailable

**No Content Security Policy:**
- Risk: No CSP headers means the application is vulnerable to inline script injection and could load malicious resources
- Files: `index.html`
- Current mitigation: None (relies on browser defaults)
- Recommendations: Implement a strict CSP header; avoid inline styles and scripts where possible

## Performance Bottlenecks

**Inefficient Graphics Rendering:**
- Problem: Each unit block creates a separate graphics object; for a 10-block numberblock this means 10+ graphics objects plus text and face graphics
- Files: `js/NumberBlock.js` (lines 50-61)
- Cause: Creating individual graphics objects per block instead of batch rendering or using sprite sheets
- Improvement path: Use a single graphics canvas per numberblock or pre-render to textures; consider using sprite sheets for faces and cached graphics

**No Rendering Optimization:**
- Problem: All 10 numberblocks render every frame with full graphics re-draws
- Files: `js/scenes/GameScene.js` (lines 31-42)
- Cause: Phaser renders all objects every frame regardless of visibility or changes
- Improvement path: Implement culling or batch processing; cache static content as textures; use static groups for unchanging elements

**Unoptimized Face Drawing:**
- Problem: Face elements (eyes, smile) are drawn with multiple graphics calls per numberblock
- Files: `js/NumberBlock.js` (lines 120-147)
- Cause: Multiple fill/stroke operations instead of combined drawing
- Improvement path: Combine eye and smile drawing into single graphics object or pre-render to texture cache

## Fragile Areas

**Layout Calculation Logic:**
- Files: `js/NumberBlock.js` (lines 19-25, 41-90)
- Why fragile: The positioning logic for face and number placement has complex conditional branches; special-case handling for 4 and 9; implicit assumptions about row/column calculations
- Safe modification: Add comprehensive unit tests for all layout types before changing; validate with visual inspection for each number 1-10; add comments explaining the coordinate system
- Test coverage: No test suite exists; layout logic untested

**Face Position Centering:**
- Files: `js/NumberBlock.js` (lines 65-77)
- Why fragile: The centering calculation for face position on top block uses complex algebra involving layout type and block count; prone to off-by-one errors
- Safe modification: Create a dedicated function with clear documentation of coordinate system; add test data for each layout type (1, 2, 3-8, 4, 10, 9)
- Test coverage: No visual regression testing

**Color and Text Contrast:**
- Files: `js/NumberBlock.js` (lines 149-156)
- Why fragile: Only 3 light-number colors explicitly specified; other colors use white text which may not have sufficient contrast with some background colors
- Safe modification: Use WCAG contrast ratio calculation; add comprehensive color contrast tests before adding new colors
- Test coverage: No accessibility testing

## Scaling Limits

**Fixed Screen Dimensions:**
- Current capacity: Designed for 1024x768 fixed resolution
- Limit: Does not scale to mobile devices or modern aspect ratios; breaks on smaller screens due to hardcoded positioning
- Scaling path: Implement responsive design using percentage-based or viewport-relative positioning; use Phaser's scale mode more effectively; adjust layout based on screen size

**Limited to 10 Numberblocks:**
- Current capacity: Hardcoded loop in GameScene to render 1-10
- Limit: Cannot display custom ranges or animate dynamically added blocks
- Scaling path: Make the block range configurable; separate rendering logic from the fixed loop; consider pagination or scrolling for larger ranges

## Missing Critical Features

**No Input Interaction:**
- Problem: Numberblocks are purely visual with no click/touch interaction capability
- Blocks: Interactive features, game mechanics, user engagement

**No State Management:**
- Problem: No way to persist or modify the displayed numberblocks at runtime
- Blocks: Animations, dynamic content, interactive features

**No Animation System:**
- Problem: All numberblocks are static; no way to animate entrance, exit, or transitions
- Blocks: Visual Polish, user experience

**No Keyboard/Touch Events:**
- Problem: Scene has no input handling; completely static display
- Blocks: Mobile support, interactive gameplay

## Test Coverage Gaps

**No Unit Tests:**
- What's not tested: `NumberBlock.getLayout()`, `NumberBlock.getTextColor()`, positioning calculations
- Files: `js/NumberBlock.js`
- Risk: Changes to layout logic, color logic, or positioning could break rendering silently; regressions undetected
- Priority: High - Core functionality for rendering numberblocks

**No Visual Regression Tests:**
- What's not tested: Rendered output accuracy, layout correctness for each number 1-10, face positioning, color appearance
- Files: `js/NumberBlock.js`, `js/scenes/GameScene.js`
- Risk: Visual bugs (misaligned blocks, incorrect colors, broken faces) undetected during development
- Priority: High - Visual correctness is the core requirement

**No Integration Tests:**
- What's not tested: Scene initialization, complete scene rendering, Phaser integration
- Files: `js/scenes/GameScene.js`, `js/main.js`
- Risk: Phaser version changes or scene lifecycle issues go undetected
- Priority: Medium - Would catch runtime integration issues

**No Cross-Browser Tests:**
- What's not tested: Compatibility across different browsers and devices
- Impact: Unknown platform-specific rendering issues (especially critical for graphics/canvas)
- Priority: Medium - Critical for web deployment

## Dependencies at Risk

**Phaser CDN Dependency:**
- Risk: Relies on external CDN (cdn.jsdelivr.net); version locked to 3.80.1 but no SRI hash; build process unclear
- Impact: If CDN becomes unavailable or compromised, application fails; no automatic updates for security patches
- Migration plan: Consider self-hosting Phaser; evaluate bundling with module system (webpack, Vite); add SRI hashes for security

**No Package Management:**
- Risk: No package.json or dependency manifest; no way to track or update dependencies
- Impact: Difficult to upgrade Phaser; cannot leverage npm tooling; hard to reproduce environment
- Migration plan: Implement package.json with npm; move from CDN to bundled dependency; add build tooling

**No Build Process:**
- Risk: HTML references raw JavaScript files with no minification, bundling, or optimization
- Impact: Larger file sizes; no tree-shaking; no dead code elimination; assets not optimized
- Migration plan: Add webpack or Vite build tooling; implement minification and bundling; add asset optimization

---

*Concerns audit: 2026-02-10*
