# Codebase Structure

**Analysis Date:** 2026-02-10

## Directory Layout

```
number-blocks/
├── index.html              # HTML entry point, script loading
├── js/                     # JavaScript source code
│   ├── main.js            # Phaser game initialization
│   ├── NumberBlock.js     # Number block rendering module
│   └── scenes/            # Phaser scene implementations
│       └── GameScene.js   # Main game scene
└── .planning/             # Planning and documentation (not source)
```

## Directory Purposes

**Root:**
- Purpose: Project entry point and HTML document
- Contains: HTML markup, inline styles
- Key files: `index.html`

**js/**
- Purpose: All JavaScript source code
- Contains: Game initialization, game objects, scene definitions
- Key files: `main.js`, `NumberBlock.js`, `scenes/GameScene.js`

**js/scenes/**
- Purpose: Phaser scene implementations
- Contains: Scene class definitions (GameScene)
- Key files: `GameScene.js`

**.planning/**
- Purpose: Documentation and planning artifacts
- Contains: Architecture, structure, and analysis documents
- Generated: Yes (created by analysis tools)
- Committed: Yes

## Key File Locations

**Entry Points:**
- `index.html`: HTML document that loads all scripts via CDN and local references
- `js/main.js`: Phaser game instantiation with configuration

**Configuration:**
- `js/main.js`: Game configuration object (dimensions, scale mode, scene list)
- `index.html`: Inline CSS for body styling (dark background, centering)

**Core Logic:**
- `js/NumberBlock.js`: All rendering logic for individual number blocks
- `js/scenes/GameScene.js`: Game scene orchestration and block placement

**Game Objects:**
- `js/NumberBlock.js`: Encapsulates visual representation of numbers 1-10

## Naming Conventions

**Files:**
- PascalCase for class-based modules: `NumberBlock.js`, `GameScene.js`
- camelCase for functional/configuration modules: `main.js`
- `.js` extension for all JavaScript files

**Directories:**
- lowercase plural for collections: `scenes/`
- Matches common Phaser conventions

**Functions/Methods:**
- camelCase: `getLayout()`, `drawFace()`, `getTextColor()`, `create()`
- Phaser lifecycle methods: `initialize()`, `create()`

**Variables:**
- camelCase: `blocksDrawn`, `eyeSpacing`, `groundY`, `startX`
- Single letters for loop counters: `n`, `row`, `col`

**Constants:**
- UPPER_SNAKE_CASE: `COLORS`, `BLOCK_SIZE`, `BLOCK_GAP`
- Stored in module object (NumberBlock.COLORS, etc.)

## Where to Add New Code

**New Feature (e.g., animations):**
- Primary code: `js/scenes/GameScene.js` (add update() method or event handlers)
- Supporting logic: `js/NumberBlock.js` (add animation methods if needed)

**New Scene (e.g., menu, level select):**
- Implementation: `js/scenes/NewScene.js`
- Registration: Add to scene array in `js/main.js` config
- Integration: Add navigation logic in existing scenes

**New Game Object Type:**
- Implementation: Create new file `js/ObjectType.js` following NumberBlock pattern
- API: Export static create() method, properties as module constants
- Usage: Call from scenes like NumberBlock.create()

**Utilities (e.g., math helpers, color utils):**
- Shared helpers: `js/utils/` (create if needed for non-game-specific code)
- Game-specific helpers: Extend existing object modules or add to scenes

**Styling:**
- Global styles: `index.html` (inline style tag)
- Phaser-specific styling: Inline in scene (camera colors, text config objects)

## Special Directories

**.git/**
- Purpose: Git version control metadata
- Generated: Yes
- Committed: No (metadata only)

**.planning/**
- Purpose: Analysis documents and planning artifacts
- Generated: Yes (by analysis tools)
- Committed: Yes (documentation is tracked)
- Contains: ARCHITECTURE.md, STRUCTURE.md, and other analysis files

## Script Loading Order

Critical: Scripts must load in this specific sequence for globals to be available:

1. Phaser library (from CDN): `https://cdn.jsdelivr.net/npm/phaser@3.80.1/dist/phaser.min.js`
2. `js/NumberBlock.js` (defines global NumberBlock object)
3. `js/scenes/GameScene.js` (defines global GameScene, depends on Phaser and NumberBlock)
4. `js/main.js` (creates game, depends on GameScene)

This order is hardcoded in `index.html` and must be preserved.

---

*Structure analysis: 2026-02-10*
