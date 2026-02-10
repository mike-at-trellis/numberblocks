# Coding Conventions

**Analysis Date:** 2026-02-10

## Naming Patterns

**Files:**
- PascalCase for module files: `NumberBlock.js`, `GameScene.js`
- camelCase for configuration/entry: `main.js`, `index.html`
- Scene files in `scenes/` subdirectory with PascalCase suffix: `GameScene.js`

**Variables:**
- camelCase for local variables and parameters: `startX`, `groundY`, `numberOfBlocks`, `blocksDrawn`
- camelCase for object properties and methods: `getLayout()`, `drawFace()`, `COLORS`, `BLOCK_SIZE`
- ALL_CAPS for constants: `COLORS`, `BLOCK_SIZE`, `BLOCK_GAP`
- Short single-letter loop variables acceptable: `x`, `y`, `n`, `row`, `col`

**Object/Namespace Patterns:**
- Global objects as modules with methods: `NumberBlock = { ... }` (see `NumberBlock.js`)
- Phaser Scene classes extend and use `initialize()` method (see `GameScene.js`)

## Code Style

**Formatting:**
- No enforced formatter detected (no `.prettierrc`, `eslint.config.js`, or `biome.json`)
- Indentation: 4 spaces consistently throughout
- Line breaks: Double newlines between top-level functions/methods
- String quotes: Single quotes for Phaser config values, mixed in comments

**Linting:**
- No linting configuration detected
- Code style is manually maintained

## Import Organization

**Script Loading:**
- Browser-based script tags in `index.html` (line 21-24)
- Order matters: dependencies loaded first (Phaser library), then modules, then entry point
- Pattern: `<script src="..."></script>` tags in logical dependency order
  1. Phaser library from CDN
  2. Module dependencies (`NumberBlock.js`)
  3. Scene definitions (`GameScene.js`)
  4. Application entry point (`main.js`)

**Module Dependencies:**
- No explicit import/require statements (vanilla JavaScript)
- Global namespace reliance: `GameScene` accesses `Phaser` global and `NumberBlock` global

## Error Handling

**Patterns:**
- No try/catch blocks detected
- No explicit error handling implemented
- Reliance on Phaser framework exception handling
- Validation through conditional checks (e.g., `if (n === 4)` in `getLayout()`)

## Logging

**Framework:** console (not used)

**Patterns:**
- No logging detected in codebase
- Relies on browser DevTools for debugging
- No application-level logging implemented

## Comments

**When to Comment:**
- Comments used for functionality explanation: `// Returns { cols, rows } for a given number` (line 19)
- Inline comments for non-obvious calculations: `// negative = up` (line 48)
- Comments for visual layout details: `// Find its center` (line 65)
- Comments mark major sections: `// Face on the top block`, `// Feet — two small rectangles`

**JSDoc/TSDoc:**
- Not used (vanilla JavaScript without type annotations)
- Inline parameter/return documentation in comments

## Function Design

**Size:**
- Small focused functions: `getLayout()` (5 lines), `getTextColor()` (8 lines)
- Larger procedural functions acceptable: `create()` (89 lines), `drawFace()` (27 lines)

**Parameters:**
- Positional parameters for scene-level functions: `create(scene, x, y, number)`
- Configuration objects for Phaser: `fontSize: fontSize + 'px'`, `fontFamily: 'Arial Black, Arial, sans-serif'`

**Return Values:**
- Return Phaser objects directly: `return container;` (line 117)
- Functions modify scene state and return graphics objects

## Module Design

**Exports:**
- Global module objects: `var NumberBlock = { ... }` and `var GameScene = new Phaser.Class({ ... })`
- No export keyword (browser environment, global namespace)
- Phaser scene registration through config: `scene: [GameScene]` in `main.js`

**Module Organization:**
- `NumberBlock.js`: Utility module with constants (`COLORS`, `BLOCK_SIZE`) and functions for rendering number blocks
- `GameScene.js`: Phaser Scene extending class that orchestrates the game
- `main.js`: Entry point that initializes Phaser game with scene configuration
- `index.html`: HTML entry point that loads all scripts in dependency order

## Code Patterns

**Color Encoding:**
- Hex color codes as integers: `0xff0000` for red (line 4)
- Color values in object literals with comments: `// red`, `// orange` (lines 4-13)

**Geometry Calculations:**
- Positional calculations for centering: `bx = col * cell - totalW / 2` (line 47)
- Coordinate system: origin at center with negative Y pointing upward in Phaser

**Graphics Rendering:**
- Phaser graphics API used consistently: `scene.add.graphics()`, `fillStyle()`, `fillRoundedRect()`
- Container pattern for grouping related graphics: `scene.add.container(x, y)`

---

*Convention analysis: 2026-02-10*
