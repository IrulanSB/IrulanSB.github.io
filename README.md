# irulansb.github.io

Source for <https://irulansb.github.io/> — a small static portfolio landing page linking my live game tools:

- **Siralim Atlas** — <https://irulansb.github.io/siralim-atlas/> ([source](https://github.com/IrulanSB/siralim-atlas))
- **Fire Emblem Field Guide** — <https://irulansb.github.io/FE-Field-Guide/> ([source](https://github.com/IrulanSB/FE-Field-Guide))

## How it works

Plain HTML, CSS and a tiny inline script, served by GitHub Pages from `main` (`/`). No build step, no framework, no trackers.

`sw.js` is intentionally a self-unregistering kill switch. It replaces the retired RB Studio root service worker: returning visitors get it on the next update check, it clears the old root-only precache, unregisters itself and reloads open root tabs onto the fresh landing page. The project sites under `/siralim-atlas/` and `/FE-Field-Guide/` keep their own scoped service workers and caches and are never touched.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Landing page markup and legacy root worker cleanup |
| `styles.css` | Dark ink + gold responsive theme |
| `favicon.svg` | Hexagon monogram icon |
| `sw.js` | Self-unregistering kill switch for the old root worker |
| `.nojekyll` | Serve files as-is from GitHub Pages |
