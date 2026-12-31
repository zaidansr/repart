# FindHardware

[Open FindHardware](https://findhardware.xyz/) to plan an electronics project on a student budget, reuse old hardware or find a local maker who needs spare parts. Guests can plan, share a wishlist and offer hardware without creating an account.

## Explore the site

- [60 electronics project build guides](https://findhardware.xyz/) with parts lists, cost estimates and steps, such as the [robot arm](https://findhardware.xyz/plan/arm) and [weather station](https://findhardware.xyz/plan/weather)
- [Salvage guides](https://findhardware.xyz/guides) for recovering parts from old laptops, printers, routers and more
- [Tutorials](https://findhardware.xyz/tutorials) on electronics basics, Arduino and ESP32, motors, CAD, soldering and PCB design
- [Live maker chat](https://findhardware.xyz/chat) to ask other builders for help
- [Hardware exchange](https://findhardware.xyz/exchange) for free local offers and wishlists
- [Help and FAQ](https://findhardware.xyz/help)

## Try it

1. Choose **Plan a project** and enter the parts you have, or browse the catalogue using **Lowest cost** and **Filters & budget**.
2. Open a build. Check off parts or enter the exact quantity you already have. **Find** shows possible donor devices, matching free offers and regional shop searches.
3. Choose **Compare a listing** to enter a price per unit. The link is optional. Select a price to use it in the total.
4. Share a wishlist to publish only the missing quantities, or choose **Give hardware** to offer an item for local pickup. Coordinate in **Inbox**.
5. The globe changes your shopping region and currency. The sun or moon switches the theme. Both choices stay on this device.

## How estimates work

- Each project uses the parts in its editable checklist. `shared/budget.mjs` contains entry-level USD unit allowances, exceptions for specific builds, and source links for selected local prices. The reference prices were checked in December 2026. These are planning estimates. Tools, shipping, additional taxes and materials outside the checklist are excluded.
- For each line we multiply the missing quantity by the selected unit quote, regional reference or converted allowance, in that order. A zero quote is valid. Custom parts without prices show an incomplete subtotal and are excluded from maximum-budget results until priced. Earlier quotes without a currency are SGD.
- The site asks the Worker for a country code from Cloudflare’s request metadata. The fallback uses the browser time zone, then language region, then worldwide USD. A manual choice overrides detection. The app never asks for GPS. A general pickup country and area appear publicly only when a user publishes a listing.
- `GET /v2/rates` provides [Frankfurter exchange rates](https://frankfurter.dev/). The Worker fetches a common table without passing visitor data to the provider. It caches valid responses for six hours. The client can also use the dated snapshot in `src/rates.json`.
- Run `node tools/refresh-regions.mjs` to refresh the offline table, [Unicode CLDR](https://github.com/unicode-org/cldr-json) currency assignments, [IANA](https://www.iana.org/time-zones) time zones and the [Unicode licence](public/Unicode-LICENSE.txt). Review changes and run the tests before publishing.
- `shared/shops.mjs` maps each country to marketplace search URLs. Search results, delivery and stock are controlled by the seller. Singapore also has dated Carousell examples until 20 January 2027. Marketplace prices are never scraped when visitors open the planner.

## Reuse and photos

Keep working hardware intact if possible. Device guides describe what you might recover. Check the actual model, ratings, connectors, size and condition before counting a part. The app cannot verify that a recovered component is suitable.

Each [salvage guide](https://findhardware.xyz/guides) lets you offer a device whole. You choose its condition and pickup area before posting. For items beyond repair, the recycling link opens a local collection programme where available, or searches for electronics recycling on Google Maps. Check accepted items with the collection site.

[Project photos](https://findhardware.xyz/photos) are credited examples. Their components may differ from the suggested build. If no suitable photo is available, the project invites its builder to submit a photo link for review. Only use a photo you took or have permission to share. The [licence notices](public/photo-licenses.txt) travel with the app. Donors provide their own exchange photos.

## Accounts and privacy

Guests can back up the private access key in **Inbox**. Anyone with that key can manage the guest’s posts and read their messages. The key does not copy a guest’s local project library. Signed-in users can sync their account library across devices. Public offers and wishlists expire after 30 days. Share a broad pickup area, coordinate in the app and use a public meeting place.

See the [launch checklist](LAUNCH.md), [privacy notice](https://findhardware.xyz/privacy) and [help page](https://findhardware.xyz/help).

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
node tests/phone.webkit.mjs

# Type-check and production build (outputs to dist/)
npm.cmd run build
```

## Publishing to GitHub Pages

GitHub Pages serves the site from `docs/` on `main`. The publish script copies built assets, the theme bootstrap, the site shell and licence notices. It excludes the image provenance JSON.

```powershell
npm.cmd run build
npm.cmd run publish:pages
```

Review the diff, commit the source and generated site, and push to `main`. Run `node tests/live.mjs` once the Pages release is available.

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
