# Pohx RF Chieftain – Campaign Checklist (Single Page, 3.27 League Start)

A fast, DRY, open-source single-page checklist for Pohx's Righteous Fire Chieftain campaign (Acts 1–10), distilled from transcripts and notes in this repo.

- No frameworks, just vanilla HTML/CSS/JS
- Data-driven (`web/checklist.json`) so content is easy to edit/extend
- LocalStorage progress, search, filters, expandable sections
- MIT licensed

## Usage

Open `index.html` in your browser. The app works offline once loaded.

## Structure

- `index.html` – app shell
- `web/styles.css` – minimal, accessible styling
- `web/app.js` – rendering, search, filters, persistence
- `web/checklist.json` – acts and tasks (edit to customize)
 - Modular data (preferred): `web/data/manifest.json` + per-act JSON files like `web/data/act-1.json`
- `LICENSE` – MIT

## Editing content

You can use either format:
1) Modular (recommended): edit `web/data/*.json` and list files in `web/data/manifest.json`.
2) Legacy single file: edit `web/checklist.json`.

Each task needs a stable `id` so user progress isn’t lost between edits.

## Deploying

### GitHub Pages (no build step)
1. Commit and push this repo.
2. Add a Pages deployment (Settings → Pages → Deploy from branch → select branch and `/` root).
3. Ensure `.nojekyll` exists at the repo root (included) so Pages serves files under `web/`.
4. Deep links: `404.html` is included to provide a friendly fallback; use the navbar to return to `index.html`.

All asset paths are relative (`./web/...`) so it works from subpaths like `/rfChecklist/`.

### Netlify (recommended for SPA redirects)
1. Drag-and-drop the folder or connect the repo.
2. No build command needed. Publish directory: `.`
3. `netlify.toml` includes a catch-all redirect to `index.html` for SPA routing.

## Credits

- Guide by Pohx (pohx.net)
- This checklist composed from local transcripts/notes included in this repo.

## License

MIT – see `LICENSE`.

