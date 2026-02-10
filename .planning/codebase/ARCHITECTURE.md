# Architecture

**Analysis Date:** 2026-02-10

## Pattern Overview

**Overall:** Browser-based 2D game using Phaser 3 game engine with a scene-based architecture pattern.

**Key Characteristics:**
- Single-scene game application using Phaser's Scene system
- Monolithic module pattern for game object definitions
- Direct DOM integration via HTML entry point
- Immediate-mode graphics rendering (no persistent state objects for visual entities)

## Layers

**Presentation/Rendering Layer:**
- Purpose: Render game visuals using Phaser graphics primitives
- Location: `js/scenes/GameScene.js`, `js/NumberBlock.js`
- Contains: Scene management, graphics drawing, text rendering
- Depends on: Phaser game engine (CDN), NumberBlock module
- Used by: Phaser game loop

**Game Logic Layer:**
- Purpose: Define visual structure and layout of number blocks
- Location: `js/NumberBlock.js`
- Contains: Color definitions, block layout rules, face drawing, text color logic
- Depends on: Phaser scene instance for graphics creation
- Used by: GameScene.create()

**Application Bootstrap:**
- Purpose: Initialize game instance and load scene
- Location: `js/main.js`
- Contains: Phaser game configuration
- Depends on: Phaser library, GameScene
- Used by: HTML entry point

## Data Flow

**Game Initialization:**

1. Browser loads `index.html`
2. `index.html` includes Phaser library via CDN
3. `index.html` sequences script loads: `NumberBlock.js` → `GameScene.js` → `main.js`
4. `main.js` creates Phaser.Game instance with GameScene
5. Phaser engine triggers GameScene.create()

**Scene Creation:**

1. GameScene.create() runs when scene initialized
2. Sets background color via camera
3. Draws title text
4. Draws ground rectangle
5. Loops through numbers 1-10 calling NumberBlock.create() for each
6. Adds numeric labels below each block
7. Phaser render loop displays result continuously

**Block Rendering:**

1. NumberBlock.create() receives scene, position (x, y), and number
2. Looks up block layout (cols/rows) based on number
3. Creates Phaser container at position
4. Iterates through layout, drawing individual unit blocks as rounded rectangles
5. Calculates face position on top block, calls drawFace()
6. Draws number text on bottom block (if applicable)
7. Draws feet elements
8. Returns container for parent to manage

**Face Drawing:**

1. drawFace() receives scene, container, center coords, size, number
2. Draws two white circles with black pupils for eyes
3. Draws arc for smile
4. Adds graphics to parent container

## Key Abstractions

**NumberBlock Object:**
- Purpose: Encapsulate all logic for rendering a single numbered block character
- Examples: `js/NumberBlock.js`
- Pattern: Module object with static methods and configuration tables (COLORS, BLOCK_SIZE, BLOCK_GAP)
- Key methods: create(), getLayout(), drawFace(), getTextColor()

**GameScene:**
- Purpose: Phaser Scene subclass that orchestrates the display of all blocks
- Examples: `js/scenes/GameScene.js`
- Pattern: Phaser.Class extension with initialize() and create() lifecycle methods
- Manages: Phaser graphics objects, text elements, spatial layout

**Phaser Container:**
- Purpose: Group visual elements (blocks, face, text, feet) as single transformable unit
- Pattern: Used as composite graphics container returned from NumberBlock.create()
- Contains: Multiple graphics objects and text elements

## Entry Points

**HTML Entry Point:**
- Location: `index.html`
- Triggers: Page load
- Responsibilities: Load scripts in correct sequence, provide game canvas container via body

**Game Initialization:**
- Location: `js/main.js`
- Triggers: After all scripts loaded
- Responsibilities: Configure Phaser game settings (dimensions, scale mode, scene list), instantiate game

**Scene Creation:**
- Location: `js/scenes/GameScene.js` - create() method
- Triggers: When Phaser initializes the GameScene
- Responsibilities: Draw background, ground, title, instantiate all 10 number blocks with proper spacing and labels

## Error Handling

**Strategy:** Minimal error handling - relies on browser console for debugging

**Patterns:**
- No explicit error catching or logging
- Phaser handles missing resources
- Graphics operations fail silently if invalid parameters provided
- Division by zero potential in layout calculations (not protected)

## Cross-Cutting Concerns

**Rendering:** All visual output via Phaser graphics API (fillStyle, fillRoundedRect, add.text, add.graphics, add.container)

**Positioning:** Absolute pixel coordinates used throughout. y-axis inverted for block stacking (negative values = up). Centerpoint math applied to groups (totalW/2, totalH/2)

**Color Management:** Hardcoded hex color values in NumberBlock.COLORS. Text color selection based on background luminosity lookup table.

**Scene Management:** Single scene (GameScene) - no multi-scene transitions or state persistence between scenes.

---

*Architecture analysis: 2026-02-10*
