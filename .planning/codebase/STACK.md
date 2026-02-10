# Technology Stack

**Analysis Date:** 2026-02-10

## Languages

**Primary:**
- JavaScript (ES5) - Browser-based game logic in `js/main.js`, `js/NumberBlock.js`, `js/scenes/GameScene.js`
- HTML5 - Application entry point in `index.html`

**Secondary:**
- CSS - Inline styles in `index.html`

## Runtime

**Environment:**
- Browser (modern web browsers with WebGL support)
- No server-side runtime

**Package Manager:**
- None - all dependencies loaded via CDN

## Frameworks

**Core:**
- Phaser 3.80.1 - 2D game framework for rendering game scenes, graphics, and animations
  - Loaded via CDN: `https://cdn.jsdelivr.net/npm/phaser@3.80.1/dist/phaser.min.js`
  - Used for: Game scenes, graphics rendering, event handling, camera management

## Key Dependencies

**Critical:**
- Phaser 3.80.1 - Core game engine providing Scene management, Graphics API, containers, and text rendering

**Rendering:**
- WebGL (via Phaser's AUTO type detection) - Hardware-accelerated graphics rendering

## Configuration

**Environment:**
- Single configuration object in `js/main.js`
- Game canvas: 1024x768 pixels
- Scale mode: FIT with CENTER_BOTH
- Background color: #87CEEB (sky blue)
- Auto-detection of rendering backend (WebGL or Canvas fallback)

**Build:**
- No build process
- Direct script inclusion in HTML

## Platform Requirements

**Development:**
- Text editor
- Web browser with ES5 JavaScript support and WebGL or Canvas 2D context
- No build tools required

**Production:**
- Modern web browser (Chrome, Firefox, Safari, Edge)
- ES5 JavaScript support
- WebGL or Canvas 2D rendering support
- CDN access to jsdelivr.net for Phaser library

## Deployment

**Hosting:**
- Static file hosting (any HTTP server)
- No server-side processing required
- All code runs client-side in browser

---

*Stack analysis: 2026-02-10*
