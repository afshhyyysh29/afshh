# liebe

An interactive portrait written with "I love you" in 100+ languages.

## Controls
- **Desktop**: hover to illuminate in colour, scroll wheel to zoom, drag to pan, double-click to reset/zoom.
- **Mobile**: touch to illuminate, pinch to zoom/pan, double-tap to zoom/reset.
- **Top-right picker** (`25 ▾`): switch between all photos included in `assets/`.

## Change photos
- Default photo is set via `CFG.photo` in `app.js` (currently `assets/photos/25.jpg`).
- Add or replace images in `assets/photos/` (or `assets/`) and update `ASSETS` in `app.js`.

## Deploy on GitHub Pages
1. Create a new repository on GitHub (e.g. `liebe`).
2. Upload all files inside this zip directly to the repository root (`index.html` at the top level).
3. Go to **Settings → Pages → Build and deployment**.
4. Select **Deploy from a branch** → branch `main` / folder `/ (root)` → **Save**.
5. Wait ~1 minute and open `https://YOURNAME.github.io/REPO/`.

`.nojekyll` is included so GitHub Pages serves static assets and `.woff2` fonts directly.