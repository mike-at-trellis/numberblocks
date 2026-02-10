# Stack Research

**Domain:** Browser-based kid puzzle platformer (Phaser 3)
**Researched:** 2026-02-10
**Confidence:** HIGH

## Recommended Stack

### Core Technologies

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| Phaser 3 | 3.90.0 | Game engine | Already in use at 3.80.1. Upgrade to 3.90.0 -- the final Phaser 3 release (May 2025). Includes scale-mode fixes, physics bug fixes, and Chrome 134 text rendering fix. No breaking changes from 3.80.1. **Confidence: HIGH** (official release notes) |
| Vite | 6.x (latest 6.x) | Build tool, dev server | Phaser's own official template (`phaserjs/template-vite`) uses Vite 6.3.1 with Phaser 3.90.0. HMR gives sub-second reload during development. Vite 7 is current stable, but the official Phaser template pins 6.x -- stick with what Phaser tests against to avoid surprises. **Confidence: HIGH** (official Phaser template) |
| JavaScript (ES2020+) | -- | Game logic | The existing codebase is JS. TypeScript adds value on larger projects, but this is a 3-5 level game for one developer who already knows the Phaser JS API. Converting to TS adds migration cost with marginal benefit at this scale. Use JSDoc type annotations for editor autocomplete without a compile step. **Confidence: HIGH** (pragmatic for project size) |
| Arcade Physics | (bundled in Phaser) | Platformer physics | Built into Phaser. Handles rectangles and circles with gravity, velocity, and collision. Matter.js is overkill -- Arcade is specifically designed for platformers and runs faster. All Phaser platformer tutorials and examples use Arcade. **Confidence: HIGH** (official Phaser docs) |
| Tiled | 1.11.2 | Level editor | De facto standard for 2D tile-based level design. Phaser has first-class tilemap support (`this.load.tilemapTiledJSON()`). Export as JSON, load directly. Supports collision properties on tiles, object layers for spawn points and triggers, and multiple layers for parallax. Free, cross-platform, macOS native build. **Confidence: HIGH** (official Phaser docs, universal community standard) |

### Audio (No External Library Needed)

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| Phaser Sound Manager | (bundled) | Sound effects and music | Phaser 3 has a complete built-in audio system. Automatically uses Web Audio API where available, falls back to HTML5 Audio. Supports looping, volume, spatial audio, audio sprites. No external library needed. **Confidence: HIGH** (official Phaser docs, updated July 2025) |
| MP3 format | -- | Audio file format | Universal browser support (Chrome, Firefox, Safari, Edge). Phaser docs explicitly recommend MP3 for published games. OGG is unnecessary for desktop-only -- MP3 covers all modern browsers. **Confidence: HIGH** (official Phaser docs, MDN compat data) |

### Save System

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| localStorage + JSON | (browser built-in) | Persist game progress | Standard browser API. Stores JSON-serialized game state (unlocked levels, stars collected, current level). Synchronous, simple, 5-10MB capacity -- vastly more than needed. Survives browser restarts. No server required. **Confidence: HIGH** (universal pattern for browser games) |
| Blob download/upload | (browser built-in) | Hand-editable save file | For the "parent can hand-edit" requirement: export save state as a downloadable `.json` file via `Blob` + `URL.createObjectURL()` + anchor click. Import by reading a file via `<input type="file">`. This gives localStorage as the primary save mechanism with file export/import as a secondary feature. **Confidence: HIGH** (standard Web API) |

### Development Tools

| Tool | Purpose | Notes |
|------|---------|-------|
| Vite dev server | Local development | `npm run dev` -- serves on localhost:8080 with HMR. Changes to scenes reflect immediately without full reload. |
| ESLint 9.x (flat config) | Code quality | Use `eslint.config.js` (flat config is now the only supported format). Catches undefined variables, unused imports, common Phaser mistakes. Minimal config -- just `@eslint/js` recommended rules. |
| Prettier | Code formatting | Consistent formatting. Integrates with ESLint via `eslint-config-prettier` to avoid rule conflicts. |
| Tiled 1.11.2 | Level design | Design levels visually. Export JSON. Commit the `.tmx` source files and the exported `.json` to the repo. |

## Installation

```bash
# Initialize project (from existing codebase)
npm init -y

# Core
npm install phaser@3.90.0

# Dev dependencies
npm install -D vite@6 eslint@9 @eslint/js prettier eslint-config-prettier
```

### Vite Migration Steps

The current project loads Phaser via CDN with raw `<script>` tags. Migration to Vite:

1. `npm install phaser@3.90.0` -- Phaser becomes a local dependency
2. Move `js/` to `src/` per Vite convention
3. Convert `var` global patterns to ES module `import`/`export`
4. `index.html` stays at project root (Vite uses it as entry point)
5. Remove CDN `<script>` tag -- Vite bundles Phaser from `node_modules`
6. Add `vite.config.js` with base path config

```javascript
// vite.config.js
import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    port: 8080
  },
  build: {
    target: 'es2020',
    outDir: 'dist'
  }
});
```

### Project Structure After Migration

```
number-blocks/
  index.html              # Entry point (Vite serves this)
  vite.config.js
  eslint.config.js
  package.json
  public/
    assets/
      audio/              # MP3 sound effects and music
      tilesets/            # Tileset images for Tiled maps
      sprites/            # Character sprites if needed
    levels/               # Tiled JSON exports
  src/
    main.js               # Bootstrap: import Phaser, create Game
    NumberBlock.js         # Numberblock rendering logic
    scenes/
      BootScene.js        # Preloader (load assets, show progress)
      MenuScene.js        # Title screen
      GameScene.js        # Main gameplay
      LevelCompleteScene.js
    save/
      SaveManager.js      # localStorage + file export/import
    levels/
      LevelLoader.js      # Load Tiled JSON, create tilemap
```

## Alternatives Considered

| Recommended | Alternative | When to Use Alternative |
|-------------|-------------|-------------------------|
| Vite 6.x | Vite 7.x | If you want the absolute latest Vite. The official Phaser template hasn't updated to 7 yet, so 6.x is the safer choice. Vite 7 would likely work fine but is untested with the Phaser template. |
| Vite | esbuild (standalone) | If you want zero config and the fastest possible builds. Phaser also has an official esbuild template. Downside: no HMR dev server out of the box -- you'd need to add your own. |
| JavaScript | TypeScript | If the project grows beyond 3-5 levels, or if multiple developers join. TS catches type errors at compile time and Phaser has excellent TS definitions. For a solo dev on a small project, JS + JSDoc is sufficient. |
| Arcade Physics | Matter.js | If you need complex physics like rotation, joints, or polygon collision shapes. This game uses rectangular Numberblocks walking on flat platforms -- Arcade is the right fit. |
| localStorage | IndexedDB | If you need to store large binary assets (sprites, audio) offline. For a small JSON save state, localStorage is simpler and synchronous. IndexedDB adds async complexity for no benefit here. |
| Tiled | Hand-coded JSON levels | For 3-5 simple levels, you could hand-write the level data. But Tiled gives you visual editing, a proper workflow, and collision property management. Worth the small learning investment. |
| Tiled | Phaser Editor 2D | Commercial level editor with deeper Phaser integration. Costs money, adds dependency. Tiled is free, universal, and Phaser's tilemap support is built around its JSON format. |

## What NOT to Use

| Avoid | Why | Use Instead |
|-------|-----|-------------|
| Webpack | Slower dev server, more complex configuration, falling out of favor for new projects. Phaser's Webpack template exists but Vite is the modern choice. | Vite |
| Phaser 4 | Still in development, not production-ready, no stable release. Phaser 3.90.0 is mature and battle-tested. | Phaser 3.90.0 |
| Howler.js | External audio library. Phaser 3 already has a full Sound Manager built in -- adding Howler creates two competing audio systems. | Phaser built-in Sound Manager |
| Matter.js physics | Heavier, more complex, handles realistic physics simulations. Overkill for a simple platformer with rectangular characters. Arcade Physics bodies can't collide with Matter bodies -- you must pick one. | Arcade Physics |
| Cookie-based saves | 4KB size limit, sent with every HTTP request, complex API. localStorage is purpose-built for this use case. | localStorage |
| Server-side save system | Requires backend infrastructure, hosting costs, network latency, auth system. This is a local desktop game for one player. | localStorage + file export |
| Parcel / Rollup (standalone) | Both work but neither has the DX of Vite's dev server. Vite uses Rollup internally for production builds anyway. | Vite |
| React / Vue wrapper | Framework overhead with no benefit. Phaser manages its own DOM canvas. Wrapping it in React adds complexity and potential lifecycle conflicts. | Vanilla JS + Phaser |

## Version Compatibility

| Package A | Compatible With | Notes |
|-----------|-----------------|-------|
| phaser@3.90.0 | vite@6.x | Verified: official `phaserjs/template-vite` uses this exact combination |
| phaser@3.90.0 | Node 18+ | Phaser npm package works with Node 18 LTS and later |
| Tiled 1.11.2 JSON export | phaser@3.90.0 `Tilemaps` | Phaser's `this.load.tilemapTiledJSON()` reads Tiled JSON format natively. Export from Tiled as JSON (not TMX). |
| eslint@9.x | eslint.config.js (flat config) | ESLint 9 requires flat config. The legacy `.eslintrc` format is no longer supported. |
| vite@6.x | eslint@9.x | No conflicts -- ESLint runs separately from the Vite build pipeline |

## Audio Strategy Notes

Phaser's Sound Manager handles everything needed for this project:

- **Sound effects** (jump, combine, split, collect star): Short MP3 files, played via `this.sound.play('jump')`
- **Background music**: Looped MP3, managed per scene. Stop on scene change, resume on return.
- **Browser autoplay policy**: Phaser auto-resumes audio context on first user interaction. Add a "Click to Start" splash screen (standard pattern for kid games anyway).
- **Focus handling**: Phaser suspends audio when tab loses focus, resumes on regain. Consider adding a pause screen on blur for the young player.

No external audio library is needed.

## Save System Architecture Notes

Two-tier approach satisfying both requirements (persistent saves AND hand-editable files):

**Primary: localStorage**
- Auto-save on level completion and star collection
- Load on game boot
- Key: `numberblocks-save`
- Value: JSON string of save state object

**Secondary: File export/import**
- "Export Save" button in menu: serializes state to JSON, triggers browser download of `numberblocks-save.json`
- "Import Save" button: opens file picker, reads JSON, validates schema, writes to localStorage
- Parent can open the `.json` file in any text editor, modify values, re-import

**Save state shape (example):**
```json
{
  "version": 1,
  "levelsUnlocked": 2,
  "stars": {
    "level-1": 3,
    "level-2": 1
  },
  "settings": {
    "musicVolume": 0.7,
    "sfxVolume": 1.0
  }
}
```

## Sources

- [Phaser 3.90.0 release](https://phaser.io/news/2025/05/phaser-v390-released) -- final Phaser 3 release, version verification (HIGH confidence)
- [Phaser official Vite template](https://github.com/phaserjs/template-vite) -- Phaser 3.90.0 + Vite 6.3.1 verified combination (HIGH confidence)
- [Phaser Audio docs](https://docs.phaser.io/phaser/concepts/audio) -- built-in Sound Manager, Web Audio API support, updated July 2025 (HIGH confidence)
- [Phaser Physics docs](https://docs.phaser.io/phaser/concepts/physics) -- Arcade vs Matter.js comparison (HIGH confidence)
- [Phaser Project Templates](https://docs.phaser.io/phaser/getting-started/project-templates) -- official template listing (HIGH confidence)
- [Tiled 1.11.2 release](https://github.com/mapeditor/tiled/releases) -- latest stable version, January 2025 (HIGH confidence)
- [Vite releases](https://vite.dev/releases) -- Vite 7.3.1 current, 6.x still supported (HIGH confidence)
- [Phaser + Tiled platformer tutorial](https://stackabuse.com/phaser-3-and-tiled-building-a-platformer/) -- integration patterns (MEDIUM confidence, older tutorial but patterns unchanged)
- [ESLint flat config](https://eslint.org/blog/2025/03/flat-config-extends-define-config-global-ignores/) -- flat config is now required in ESLint 9 (HIGH confidence)
- [Phaser forum: Arcade vs Matter performance](https://phaser.discourse.group/t/arcade-vs-matterjs-performance/7218) -- community consensus on physics choice (MEDIUM confidence)

---
*Stack research for: Numberblocks puzzle platformer (Phaser 3)*
*Researched: 2026-02-10*
