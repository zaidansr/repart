# RePart Singapore

**Live site:** https://zaidansr.github.io/repart/

RePart is a free local hardware exchange and project parts planner for makers and students in Singapore. Browse or post spare hardware offers and part requests, plan project bills of materials, check advisory salvage guides, and coordinate pickups without creating an account.

## Quick Start

1. Open https://zaidansr.github.io/repart/.
2. Browse **Exchange** for free local hardware offers and part requests, or open **Planner** to pick a starter project and track missing parts.
3. Publish an offer or request directly—no sign-in is required.
4. Open **Inbox → Guest access** to download a private backup of your guest key if you want to keep access to your posts and messages across browsers or after clearing site data.

## How It Works

### Guest Key & Local Data

- **Guest access key:** Your browser automatically generates a 64-character hex access key stored in `localStorage` (`repart-guest-v2`). The backend hashes this bearer token to identify your posts and private message threads without requiring accounts or passwords.
- **Backup & restore:** Download your key from **Inbox → Guest access** (`repart-private-key-*.txt`) and keep it private—anyone with the key can manage your posts and read your inbox. Clearing site data without a backup permanently loses access to your posts and threads.
- **Browser-local data:** Drafts, saved project plans, and price comparisons are stored locally in your browser (`repart-library-*`) and are not synced by the guest key.

### Direct Indexed Leads vs. 4 Shop Searches

In the **Planner**, each missing part can be sourced in three ways:

1. **Free on RePart:** Matches against active community offers by title, description, or possible salvage device.
2. **4 Singapore shop searches:** Generates live search links for **Carousell**, **Facebook Marketplace**, **Shopee SG**, and **Amazon.sg** using your search term. You can also paste validated HTTPS product links from any of those four marketplaces into the planner to compare unit prices.
3. **Direct indexed leads:** A small curated snapshot of Carousell listings (`src/listings.json`, gathered via web search on 30 Dec 2026) is shown directly as a convenience until 20 Jan 2027. These are static leads—always verify fit, price, and availability directly with the seller.

### Advisory Salvage Guides

The **Guides** section lists common household or campus devices and the parts they *may* contain, alongside safety and inspection notes. Salvage guides are strictly advisory: internal components vary by model and revision, and RePart cannot verify what is inside a specific device or whether it is safe to open.

### Photos and illustrations

- **Project templates** show real builds. See the [photo credits](https://zaidansr.github.io/repart/#/photos) and [licence notices](public/photo-licenses.txt). Parts lists are suggested configurations. The search banner and device guides use AI-generated illustrations.
- **Exchange offers** display real photos uploaded by the person posting the item (when provided).

### Retention & TTL

- **Listings:** Exchange listings have a 30-day TTL (`lifetime = 30 days` in `shared/rules.mjs`).
- **Indexed Carousell leads:** Displayed only until `2027-01-20T00:00:00+08:00`.

### Real Limitations

- Search and matching rely on a small keyword/alias dictionary (`shared/match.mjs`). RePart cannot verify part availability inside a donor device, electrical compatibility, or working condition.
- Marketplace links do not scrape live inventory or prices; unit prices in the planner are entered manually by the user.
- Guest access is bound to the browser unless you back up and restore your key.

## Security & Safety

- **No personal contact info in posts:** Server-side validation rejects phone numbers, email addresses, unit numbers, and URLs in listings and messages so handoffs stay inside RePart.
- **Photo sanitization:** Uploaded images (JPG, PNG, WebP up to 15 MB) are re-encoded client-side to baseline JPEG (max 1280 px, ≤ 340 KB base64) and validated server-side with EXIF, ICC profiles, thumbnails, and comments stripped.
- **Origin & transport controls:** The API enforces strict CORS (allowing `https://zaidansr.github.io`, plus local dev ports only when `LOCAL_ONLY=true`), `Content-Security-Policy`, and `no-store` caching.
- **Safe handoffs:** Arrange pickups in public or supervised campus locations (such as a robotics club, makerspace, or MRT station) and keep personal details private.

## Local Development

Use `npm.cmd` on Windows PowerShell (or `npm` on macOS/Linux/Git Bash).

```powershell
# Install dependencies
npm.cmd install

# Terminal 1: start the local Cloudflare Worker API on http://127.0.0.1:8791
npm.cmd run api

# Terminal 2: start the Vite frontend on http://127.0.0.1:5190
npm.cmd run dev
```

`npm.cmd run api` runs Wrangler with `--var LOCAL_ONLY:true` and persists local Durable Object SQLite state to `.wrangler/repart-dev`. In dev mode, the frontend (`src/api.ts`) automatically targets `http://127.0.0.1:8791/v2`.

### Tests & Build

```powershell
# Unit tests (matching, shops, prices, photo sanitization)
npm.cmd test

# Backend integration test
npm.cmd run test:api

# End-to-end UI tests (Playwright)
npm.cmd run test:ui

# Type-check and production build (outputs to dist/)
npm.cmd run build
```

## Publishing to GitHub Pages

GitHub Pages serves the static site from `docs/` on `main`. Always build first, then run the publish script so only built assets, images, `index.html`, `.nojekyll`, and font licenses are copied into `docs/`:

```powershell
npm.cmd run build
npm.cmd run publish:pages
```

Review `git status` / `git diff`, then commit and push `docs/` to `main`.

## Backend (Cloudflare Workers & Wrangler)

The backend (`worker.mjs`, configured in `wrangler.jsonc`) runs as a Cloudflare Worker (`repart-board`) backed by a SQLite-enabled Durable Object (`Board`).

```powershell
# Deploy the Worker
npm.cmd run deploy:api
```

### Private Reporting & Moderation

Users can report listings or message threads privately from the app. Reports are reviewed by an operator using `tools/moderate.mjs` and the `REPART_MODERATOR` bearer secret (configured as a Wrangler secret on the Worker; the CLI reads it from the environment and never prints it).

```powershell
# Set environment variables (Windows PowerShell)
$env:REPART_MODERATOR = "<your-moderator-secret>"
$env:REPART_API = "https://repart-board.osmo-acks.workers.dev/v2"  # optional; defaults to http://127.0.0.1:8791/v2

# List pending reports
node tools/moderate.mjs list

# Remove a reported listing/thread or dismiss a report
node tools/moderate.mjs remove <report-id>
node tools/moderate.mjs dismiss <report-id>
```
