# Volmean Studio — Product & Download Website

Static, zero-server commercial landing & download website for **Volmean Studio (`v3.10.24`)**.

## Structure

- `index.html` — Semantic landing page, interactive VFX pass wipe inspector, 15-pass AOV directory, commercial-safe model specs, download & licensing section, specs, FAQ, and EULA modal.
- `styles.css` — Midnight Rose styling layer (Vanilla CSS, responsive 360px–1440px+).
- `app.js` — Interactive split-compare wiper, mode switcher, live `manifestUrl` hydration, clipboard copy, and modal controllers.
- `site-config.js` — **Single configuration file** for version, price, Gumroad/Polar link, `Setup.exe` download URL, SHA-256 checksum, and optional `latest_commercial.json` feed.
- `EULA.txt` — Commercial End-User License Agreement synced from the main studio repository.
- `assets/` — Optimized `1280x720` VFX pass comparison frames.

## Going Live

1. Open `site-config.js` and fill in:
   - `links.buyUrl` (your Gumroad / Polar checkout URL)
   - `links.downloadInstallerUrl` (your hosted `Volmean_Studio_vX.Y.Z_Setup.exe` URL)
   - `installer.sha256` (from your CI `latest_commercial.json` `installer_sha256` field)
   - Optionally `links.manifestUrl` (`"./latest_commercial.json"`) if you upload the finalized manifest alongside this site — the page will automatically update the displayed version, installer SHA-256, and download link whenever you ship a new build.
2. Deploy this folder to **GitHub Pages**, **Cloudflare Pages**, Netlify, or Vercel — no build step or backend server required.
3. For Volmean Studio's built-in tokenless commercial updater (Stage 2), you can host `latest_commercial.json`, `Volmean_Studio_vX.Y.Z_Commercial.zip`, and `Setup.exe` on the same CDN/Pages origin and set `VFX_UPDATE_MANIFEST_URL` in the private app repository to point there.
