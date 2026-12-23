# irulansb.github.io

Source for <https://irulansb.github.io/> — Iru's compact static portfolio landing page. A single-screen bento grid puts **Siralim Atlas** first, with the **Fire Emblem Field Guide** and a short About tile below:

- **Siralim Atlas** — <https://irulansb.github.io/siralim-atlas/> ([tutorial](https://irulansb.github.io/siralim-atlas/#/tutorial) · [source](https://github.com/IrulanSB/siralim-atlas) · [changelog](https://github.com/IrulanSB/siralim-atlas/blob/main/CHANGELOG.md))
- **Fire Emblem Field Guide** — <https://irulansb.github.io/FE-Field-Guide/> ([source](https://github.com/IrulanSB/FE-Field-Guide))

The visual language is **Siralim Industrial**: near-black olive surfaces, brass accents, 2–3px corners, flat fills (no gradients, glows or shadows), uppercase mono micro-labels and a clean sans body. The page hardcodes **no version numbers and no release links**; live rows show `LIVE · Updated <date>` only.

## Layout

- **Atlas hero tile** — headline, one-line pitch, real Workbench screenshot, primary *Open Siralim Atlas* and secondary *Watch the 1:35 tutorial* CTAs, feature nouns (1,362 creatures · 1,003 scenarios · Optimize · Compare · Playbook · offline PWA), live row with updated date and links to Changelog/Source.
- **Three stat tiles** — `1,362` creatures, `1,003` scenarios, and the live `Updated` date from `iru-api` (`/v1/site/summary`).
- **Field Guide tile** — real Field Guide screenshot, short description, FE7/FE8/FE9/Checklists chips, live row, *Open Field Guide* and *Source* links.
- **About tile** — short intro, stack chips, and the current focus line (maintaining Siralim Atlas + iru-api; building Route Battler).
- **Footer** — `© 2026 Iru · No trackers · anonymous daily visits` plus the visit counter when available, GitHub and Site source.

Semantic headings, a skip link, visible keyboard focus, alt text on screenshots, and 44px touch targets on phones. No horizontal overflow from 320px up.

## How it works

Plain HTML, CSS and vanilla JavaScript served by GitHub Pages from `main` (`/`). No build step, no framework, no trackers, no Actions workflows.

`site.js` is progressive enhancement. It fetches `api-config.json` with `cache: "no-store"`. If `apiBaseUrl` is empty or missing, both live features are disabled and the page keeps its static fallback content (accurate counts and static updated dates; the counter stays hidden). Failed or malformed API responses are ignored silently, the static fallback stays visible, and nothing logs to the console.

- **Summary hydration:** `GET {apiBaseUrl}/v1/site/summary?` (3 second timeout, `credentials: "omit"`). For each `[data-project-id]` card, the project's `updatedAt` updates every matching `time[data-live-updated]` element (the card's live row and the Atlas stat tile). Atlas's `topVotedBuild`, when present, is appended as a "Top voted: …" line linking to the shared build. `latestRelease` may be `null` — its tag/name/URL are never rendered, and there is no version chip or release link anywhere in the markup or script. A cached summary containing `latestRelease` changes nothing on the page.
- **Visit counter:** at most one anonymous hit per browser per local day. The key `iru.site.hit.<YYYY-MM-DD>` in `localStorage` claims the day's single attempt before `POST {apiBaseUrl}/v1/site/hit` with `{ "path": "/" }`, `credentials: "omit"` and no cookies. The returned `today`/`total` numbers are saved in that key and shown in the footer. On later loads the saved count renders immediately and is refreshed read-only with `GET {apiBaseUrl}/v1/site/stats` (never increments). If the hit request fails, the counter stays hidden and that browser does not retry until the next day. If storage is unavailable, the hit is skipped.

`sw.js` is intentionally a self-unregistering kill switch. It replaces the retired RB Studio root service worker: returning visitors get it on the next update check, it clears the old root-only precache, unregisters itself and reloads open root tabs onto the fresh landing page. The project sites under `/siralim-atlas/` and `/FE-Field-Guide/` keep their own scoped service workers and caches and are never touched. `index.html` also keeps the inline cleanup snippet that unregisters a leftover root worker and deletes its root-only cache.

## Live API config

`api-config.json` sits at the site root and is configured to the live `iru-api` Worker:

```json
{
  "apiBaseUrl": "https://iru-api.iru-api.workers.dev"
}
```

With a configured base URL, the landing page hydrates live rows from `GET {apiBaseUrl}/v1/site/summary?`, refreshes saved visit counts with `GET {apiBaseUrl}/v1/site/stats`, and sends at most one anonymous daily visit per browser to `POST {apiBaseUrl}/v1/site/hit`. The Worker is `IrulanSB/iru-api`; the site only needs its public base URL.

To turn the hub off and return to the pure static fallback, set `apiBaseUrl` back to `""` and push `main`. The static cards (with fallback dates and counts) and link buttons stay visible and the counter is hidden. To reconfigure, set `apiBaseUrl` to a Worker base URL (no trailing slash); its endpoints must implement `GET /v1/site/summary?`, `GET /v1/site/stats` and `POST /v1/site/hit`, and allow CORS for `https://irulansb.github.io` (including the `OPTIONS` preflight for the JSON `POST`).

Do not put API keys, tokens, or other secrets in this repo or in `api-config.json`; the site only needs the public Worker base URL. No secrets are required for the summary/stats/hit endpoints.

## Screenshots in `assets/`

All images are real product captures, resized/optimized to keep the page light (total ≈ 600 kB, each file well under 300 kB):

| File | Source | Shown on page | Use |
| --- | --- | --- | --- |
| `assets/atlas-workbench.png` | `siralim-atlas` `docs/screenshots/workbench.png` (1200×750) | Yes — Atlas hero | Party sheet, inspector and gear |
| `assets/fe-field-guide.png` | Live Field Guide home (1100×760) | Yes — Field Guide tile | FE7 start-a-run screen |
| `assets/atlas-setup.png` | `docs/screenshots/setup-perks.png` (1200×750) | No — spare | Setup workspace: specs & perks |
| `assets/atlas-codex.png` | `docs/screenshots/codex.png` (1200×750) | No — spare | Codex creatures table |
| `assets/atlas-numbers.png` | `docs/screenshots/numbers.png` (1200×750) | No — spare | Numbers combat sim |
| `assets/atlas-playbook.png` | `docs/screenshots/playbook.png` (1200×750) | No — spare | Playbook print/PDF view |

The four spare Atlas screenshots are kept under stable filenames so a later media pass can overwrite every file in `assets/` with refreshed captures of the same names without touching the markup. Keep the filename/role mapping above; `atlas-workbench.png` and `fe-field-guide.png` are the two rendered on the page. For the hero, keep the Workbench screenshot roughly 1200px wide and under 300 kB.

## Local preview

```sh
python -m http.server 8000
# open http://localhost:8000/
```

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Landing page markup, meta tags and legacy root worker cleanup |
| `styles.css` | Siralim Industrial bento layout and responsive styles |
| `site.js` | Live summary hydration, read-only stats refresh and anonymous daily visit counter |
| `api-config.json` | Public API base URL config (empty = static fallback) |
| `favicon.svg` | Flat hexagon monogram icon |
| `assets/` | Optimized real screenshots (see above) |
| `sw.js` | Self-unregistering kill switch for the old root worker |
| `.nojekyll` | Serve files as-is from GitHub Pages |
