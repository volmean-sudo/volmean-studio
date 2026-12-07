# Volmean Studio — Product & Download Website

Static, zero-server commercial landing & download website for **Volmean Studio (`v3.10.26`)**.

## Structure

- `index.html` — Hierarchical 5-view portal (`Overview`, `Passes`, `Plugins & Guide`, `Specs`, `Pricing & FAQ`) with breadcrumb/sub-nav bar, 4-step pipeline hub & Canvas 2D interactive 3D relight shader demo, 15-pass AOV directory, commercial-safe model specs, download & licensing section, FAQ, EULA modal, and Changelog / Privacy / Refund modals.
- `styles.css` — Midnight Rose styling layer (Vanilla CSS, responsive 360px–1440px+).
- `app.js` — Hash/sub-view router, breadcrumb/sub-nav controller, interactive 3D relight & OpenGL Normal/Z-Depth/AO shader canvas, mode switcher, live `manifestUrl` hydration, clipboard copy, and modal controllers.
- `site-config.js` — **Single configuration file** for version, price, Gumroad/Polar link, `Setup.exe` download URL, SHA-256 checksum, and optional `latest_commercial.json` feed.
- `EULA.txt` — Commercial End-User License Agreement synced from the main studio repository.
- `assets/` & `favicon.ico` — Official Midnight Rose desktop app icon assets and `1200×630` Open Graph / Twitter social sharing card (`assets/og-card.png`).
- `robots.txt` & `sitemap.xml` — Search engine crawl and canonical indexing metadata.

## Going Live

1. Open `site-config.js` and fill in:
   - `links.buyUrl` (your Gumroad / Polar checkout URL)
   - `links.downloadInstallerUrl` (your hosted `Volmean_Studio_vX.Y.Z_Setup.exe` URL)
   - `installer.sha256` (from your CI `latest_commercial.json` `installer_sha256` field)
   - Optionally `links.manifestUrl` (`"./latest_commercial.json"`) if you upload the finalized manifest alongside this site — the page will automatically update the displayed version, installer SHA-256, and download link whenever you ship a new build.
2. Deploy this folder to **GitHub Pages**, **Cloudflare Pages**, Netlify, or Vercel — no build step or backend server required.
3. For Volmean Studio's built-in tokenless commercial updater (Stage 2), you can host `latest_commercial.json`, `Volmean_Studio_vX.Y.Z_Commercial.zip`, and `Setup.exe` on the same CDN/Pages origin and set `VFX_UPDATE_MANIFEST_URL` in the private app repository to point there.
