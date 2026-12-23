# irulansb.github.io

Source for <https://irulansb.github.io/> — a small static portfolio landing page linking my live game tools:

- **Siralim Atlas** (v4.0.0) — <https://irulansb.github.io/siralim-atlas/> ([source](https://github.com/IrulanSB/siralim-atlas) · [v4.0.0 release](https://github.com/IrulanSB/siralim-atlas/releases/tag/v4.0.0))
- **Fire Emblem Field Guide** — <https://irulansb.github.io/FE-Field-Guide/> ([source](https://github.com/IrulanSB/FE-Field-Guide))

## How it works

Plain HTML, CSS and vanilla JavaScript served by GitHub Pages from `main` (`/`). No build step, no framework, no trackers, no Actions workflows.

- `site.js` is progressive enhancement. It fetches `api-config.json` with `cache: "no-store"`. If `apiBaseUrl` is empty or missing, both features are disabled and the page stays on its static fallback. If API requests fail, the cards keep their static fallback content and the counter stays hidden unless today's counts are already saved locally.
- When configured, it calls `GET {apiBaseUrl}/v1/site/summary?` (3 second timeout) to hydrate the project cards: latest release tag link, updated date, and Atlas's top-voted shared build. Failed or malformed responses are ignored silently.
- The visit counter sends at most one anonymous hit per browser per local day. The key `iru.site.hit.<YYYY-MM-DD>` in `localStorage` claims the day's single attempt before `POST {apiBaseUrl}/v1/site/hit` with `{ "path": "/" }`, `credentials: "omit"` and no cookies. The returned `today`/`total` numbers are saved in that key and shown as a small footer line. If the request fails, the counter stays hidden and that browser does not retry until the next day. If storage is unavailable, the hit is skipped.

`sw.js` is intentionally a self-unregistering kill switch. It replaces the retired RB Studio root service worker: returning visitors get it on the next update check, it clears the old root-only precache, unregisters itself and reloads open root tabs onto the fresh landing page. The project sites under `/siralim-atlas/` and `/FE-Field-Guide/` keep their own scoped service workers and caches and are never touched.

## Live API config

`api-config.json` sits at the site root and is configured to the live `iru-api` Worker:

```json
{
  "apiBaseUrl": "https://iru-api.iru-api.workers.dev"
}
```

With a configured base URL, the landing page hydrates the project cards from `GET {apiBaseUrl}/v1/site/summary?` (latest release tag link, updated date and Atlas's top-voted shared build) and sends at most one anonymous daily visit per browser to `POST {apiBaseUrl}/v1/site/hit`. The Worker is `IrulanSB/iru-api`; the site only needs its public base URL.

To turn the hub off and return to the pure static fallback, set `apiBaseUrl` back to `""` and push `main`. The static cards and v4.0.0 release link stay visible and the counter is hidden. To reconfigure, set `apiBaseUrl` to a Worker base URL (no trailing slash); its endpoints must implement `GET /v1/site/summary?` and `POST /v1/site/hit` and allow CORS for `https://irulansb.github.io` (including the `OPTIONS` preflight for the JSON `POST`).

Do not put API keys, tokens, or other secrets in this repo or in `api-config.json`; the site only needs the public Worker base URL. No secrets are required for the summary/counter endpoints.

## Local preview

```sh
python -m http.server 8000
# open http://localhost:8000/
```

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Landing page markup and legacy root worker cleanup |
| `styles.css` | Dark ink + gold responsive theme |
| `site.js` | Optional API hydration and anonymous daily visit counter |
| `api-config.json` | Public API base URL config (empty = static fallback) |
| `favicon.svg` | Hexagon monogram icon |
| `sw.js` | Self-unregistering kill switch for the old root worker |
| `.nojekyll` | Serve files as-is from GitHub Pages |
