# liebe

An interactive portrait written with "I love you" in 100+ languages.

## Controls
- **Desktop**: hover to illuminate in colour, scroll wheel to zoom, drag to pan, double-click to reset/zoom.
- **Mobile**: touch to illuminate, pinch to zoom/pan, double-tap to zoom/reset.
- **Top-right picker**: switch between all photos found in `assets/`.

## Change photos
- Drop any image (`.jpg`, `.png`, `.webp`, `.gif`, `.avif`, `.bmp`) into `assets/` or any subfolder like `assets/photos/` — the picker discovers them automatically (via the GitHub API on GitHub Pages, directory listing on local/static servers, or an optional `assets/manifest.json`).
- By default (`CFG.photo: null` in `app.js`), the first discovered photo loads automatically. Set `CFG.photo` to a specific path (e.g. `'assets/photos/1.jpg'`) if you want to pin a default.

## Deploy on GitHub Pages
1. Create a new repository on GitHub (e.g. `liebe`).
2. Upload all files inside this zip directly to the repository root (`index.html` at the top level).
3. Go to **Settings → Pages → Build and deployment**.
4. Select **Deploy from a branch** → branch `main` / folder `/ (root)` → **Save**.
5. Wait ~1 minute and open `https://YOURNAME.github.io/REPO/`.

`.nojekyll` is included so GitHub Pages serves static assets and `.woff2` fonts directly.