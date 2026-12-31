# FindHardware launch checklist

## 1. Try a local exchange

[FindHardware](https://findhardware.xyz/) supports worldwide planning and local pickups. Start with a few builders and donors who can meet in the same area. Invite a club, class or repair group to try the planner even if the area has no listings yet.

- [ ] Pick a project, set a budget and confirm the cost falls when you mark a part you own.
- [ ] Check the detected country. Use the globe to try another country and verify the currency and shop links. Return to Automatic.
- [ ] Use a phone in dark mode to open an unpictured project and check its photo invitation.
- [ ] Test the local exchange and the Worldwide filter. Confirm that only the selected pickup area appears publicly.
- [ ] Check moderation and support daily while inviting more groups.

## 2. Owner Dry Runs on Production

Run every flow yourself on [https://findhardware.xyz/](https://findhardware.xyz/) before inviting anyone else.

- [ ] Open [https://findhardware.xyz/welcome](https://findhardware.xyz/welcome) in a fresh private window and confirm the onboarding flow loads cleanly.
- [ ] Open and read [https://findhardware.xyz/privacy](https://findhardware.xyz/privacy), [https://findhardware.xyz/terms](https://findhardware.xyz/terms), [https://findhardware.xyz/support](https://findhardware.xyz/support), and [https://findhardware.xyz/delete](https://findhardware.xyz/delete) to verify every route renders and matches current behavior.
- [ ] Publish one real test offer via **Give hardware** (`/give`) with a photo (JPG, PNG, or WebP under 15 MB) and verify the image renders after upload.
- [ ] Try submitting a listing or message containing a phone number, email address, unit number, or URL and confirm the server rejects it.
- [ ] Open a second browser or private window, message your test listing, and confirm the thread appears in **Inbox** (`/inbox`) on both sides.
- [ ] In **Inbox**, open **Guest access**, download the private key (`repart-private-key-*.txt`), restore it in a clean private window, and confirm your posts and messages reload.
- [ ] Test **Reserve** and **Close** on your test listing, then test **Report** and **Block** from the second window.
- [ ] Verify the report appears in your operator CLI, resolve it, and delete or close any throwaway test posts before onboarding visitors.

## 3. HTTPS, API, and Local Storage Limits

Confirm these technical boundaries before sharing the link.

- **HTTPS and CORS** — The production site is served over HTTPS on `https://findhardware.xyz/` and calls `https://repart-board.osmo-acks.workers.dev/v2`. The API allows the production domains, legacy GitHub Pages origin and native app origins. Local dev ports work only when `LOCAL_ONLY=true`.
- **Health check** — Confirm `https://repart-board.osmo-acks.workers.dev/v2/health` returns `{"version":2}` before onboarding.
- **Payload and photo limits** — The `/v2` endpoint caps JSON bodies at 360 KB. Client-side photo processing re-encodes uploads to baseline JPEG (max 1200 px, up to 340 KB base64) and strips EXIF, ICC profiles, thumbnails, and comments.
- **Production rate limits** — The Worker enforces 100 write requests per minute per network, 35 per minute per guest key, 25 new listings per hour per network, and 10 reports per hour per guest key. Shared school Wi-Fi networks share the per-network bucket, so avoid asking an entire classroom to post at the exact same minute.
- **Guest access** uses a private browser key. Guests can back up inbox access. Their saved projects and prices remain on the device. Signed-in account libraries sync.
- **Static indexed leads** — The Singapore Carousell snapshot in `src/listings.json` displays only until 20 Jan 2027. Plan to remove or refresh it before that date rather than leaving stale leads.

## 4. Data Handling

Keep data collection minimal and transparent.

- Accounts are optional. Guests can use the exchange without a password. The browser generates a 64-character hex guest key that the server hashes with SHA-256.
- Active listings expire after 30 days. Closed listings are purged after 7 days, reports after 30 days, and completed handoff records after 90 days.
- Network rate limiting uses a daily salted SHA-256 hash of the request IP rather than storing raw IP addresses.
- Server-side validation blocks phone numbers, email addresses, unit numbers, and URLs in listings and messages.
- Tell visitors upfront that their guest key is private and that clearing browser data without a backup cannot be undone by the operator.

## 5. Report, Block, and Support Queue

Verify your local operator credential (`%LOCALAPPDATA%\FindHardware\moderator.xml`) works before launch, and check the queue at least once a day during the pilot.

Run these commands from the repository root in Windows PowerShell.

```powershell
# List pending abuse or listing reports
powershell.exe -NoProfile -ExecutionPolicy Bypass -File tools/moderate.ps1 list

# Remove a reported listing or thread
powershell.exe -NoProfile -ExecutionPolicy Bypass -File tools/moderate.ps1 remove <id>

# Dismiss a report with no action
powershell.exe -NoProfile -ExecutionPolicy Bypass -File tools/moderate.ps1 dismiss <id>

# List open support requests
powershell.exe -NoProfile -ExecutionPolicy Bypass -File tools/moderate.ps1 support

# Mark a support request resolved
powershell.exe -NoProfile -ExecutionPolicy Bypass -File tools/moderate.ps1 resolve <id>
```

- User-side **Block** immediately hides the blocked peer's listings and threads for that user.
- Aim to review and act on any safety, harassment, or personal-info report within 24 hours during the pilot.

## 6. Empty-Market Plan with Real Opt-In Supply

An empty board stalls first-time visitors, while fake listings destroy trust.

- Seed the exchange with 5 to 8 real, genuinely available spare parts from your own bench and from 2 or 3 friends or club members who explicitly opt in.
- Spread the initial supply across common maker categories (boards, motors, sensors, cables, tools) and at least two or three nearby pickup areas.
- Label every item honestly (`Working`, `Partly working`, `Untested`, or `For parts`) and upload a real photo.
- Respond promptly to pilot messages and mark items **Reserved** or **Closed** as soon as they are claimed.

## 7. Student Safety

FindHardware is used by students and young makers, so keep physical and digital safety explicit.

- Arrange all pickups in public or supervised campus spaces such as a school robotics club, makerspace, library foyer, or transit station concourse.
- Keep all coordination inside FindHardware Inbox. Never ask for or share phone numbers, home addresses, unit numbers, or social handles.
- Remind builders that **Salvage guide** entries are advisory only. Students should never open mains-powered appliances, damaged lithium batteries, or high-voltage capacitors without trained adult supervision.
- Point new visitors to the **Report** and **Block** controls on every listing and thread.

## 8. No Personal Data Scraping

- Never scrape Carousell, Facebook Marketplace, Shopee, Amazon, Telegram groups, or school directories to populate listings or contact people.
- The **Planner** shows regional marketplace searches and links to selected price references. Confirm that manual quotes replace estimates and remain out of public wishlists.
- Every listing on the Exchange must be posted voluntarily by the person giving or requesting the hardware.

## 9. Repeatable Manual Measurement and Go/No-Go Criteria

Avoid invasive tracking and never fabricate or cite unverified user numbers. Keep a simple private weekly tally from your own observations and operator CLI checks.

| Metric | How to check manually | Pilot target |
| --- | --- | --- |
| Live opt-in offers | Count active non-owner offers on `/exchange` | At least 5 real offers |
| Successful conversations | Ask pilot participants if messages delivered and loaded cleanly | Zero lost threads |
| Completed handoffs | Confirm real part pickups with pilot participants | At least 2 completed handoffs |
| Moderation turnaround | Check `tools/moderate.ps1 list` and `support` daily | Under 24 hours |
| Critical bugs | Track failed uploads, CORS errors, or broken routes | Zero open blockers |

**Go criteria for broader launch**

- All owner dry runs pass on production with zero console or API errors.
- At least 2 real opt-in handoffs complete end-to-end without operator intervention.
- Moderation and support CLI commands work reliably and no safety report sits unresolved.
- Mobile and desktop browsers both handle photo upload, inbox polling, and guest key backup cleanly.

**No-go triggers (pause and fix before wider sharing)**

- Any failure in contact-info filtering or EXIF stripping.
- Any repeatable API 5xx error, CORS rejection, or lost message thread.
- Unresolved safety or student-handoff concern.

## 10. What the First Five People Should Do

Give each of your first 5 real testers a clear, lightweight job so every core path gets exercised.

1. **Donor 1 (campus or club maker)** — Post 2 real spare parts with photos, test editing one listing, and reply to an incoming message in Inbox.
2. **Donor 2 (hobbyist with a whole device)** — Post 1 untested or for-parts device, test reserving it, and close the listing after handoff.
3. **Builder 1 (student starting a project)** — Pick a starter project in **Planner**, check matching Exchange offers and shop search links, and message a donor.
4. **Builder 2 (custom project maker)** — Create a custom parts list, post 1 part request (wishlist) on Exchange, and test the **Salvage guide**.
5. **Mobile and key-backup tester** — Run the site on a phone browser, back up the guest key via **Inbox → Guest access**, restore it in a second browser, and test `/support` plus `/privacy`.

## 11. Pasteable Invitations

Replace the bracketed area or part details before sending.

### Builder Invitation

> Building something on a small budget? Try a project at https://findhardware.xyz/welcome. Mark the parts you have, check what you could reuse and share a wishlist for the rest. I’d love to hear which parts are hard to find locally.

### Donor Invitation

> Have a spare board, sensor or old device someone could use? Offer it for free at https://findhardware.xyz/give. Include a photo and a general pickup area. Arrange a public handoff through the FindHardware inbox.
