# Task: Add a "mokumoku" page to TrackTo Inventory, migrating the Mokumoku app UI

## Context
- TrackTo Inventory (this repo, apps/web, React Router Shopify app) is the production app.
- Mokumoku was a separate Shopify app, deleted 2026-12-16. Its code lives in the archived repo, cloned locally at `~/workspace/repos/mokumoku`. The real UI is in `~/workspace/repos/mokumoku/poc/workers-runtime/src/shopify-workers-poc.ts` (13,650 lines, Hono + server-rendered HTML on Cloudflare Workers).
- Screenshots of the final Mokumoku UI: `~/workspace/repos/mokumoku/docs/screenshots/` (incoming-inventory.png, settings-notion.png, settings-slack.png, settings-data-sources.png). Read them to match the look.

## Goal (stage 1)
Add a new page/route `app.mokumoku.tsx` in `apps/web/app/routes/` that recreates the Mokumoku "Incoming Inventory" screen inside TrackTo:
- Shipment cards: SI number, product lines, B/L number
- Progress bar with stages Supplier → Transit → Customs → Warehouse, ship icon at current stage
- Right side: Warehouse ETA (large), Past due / status, Current Stage
- Pending state card ("Arrival date pending", "Product details pending", "Transport mode pending")
- Settings modal: Notion connection status (Events DB / Shipments DB), Slack connection status — display only for now, wired to real config if trivial, otherwise static "Not connected" placeholders clearly marked
- Japanese/English toggle if the existing i18n makes it easy; otherwise English labels as in screenshots

## Data
- First look at how TrackTo already stores shipments (api.shipments.ts, api.createShipment.ts, prisma schema). If existing shipment data can feed the cards, use it via a loader.
- If mapping is nontrivial, use the sample data from the screenshots (SI-2026-001 Matcha Powder 100kg / Green Tea 300kg / B/L OOLU987654321, Transit, ETA Aug 18 Past due; SI-2026 pending) behind a clearly-named mock constant, and note in the result what mapping remains.
- Do NOT invent new DB tables or migrations in this stage.

## Constraints
- Work on a new branch `feat/mokumoku-page`. Do not push to main. Do not deploy.
- Follow existing code conventions in apps/web (Polaris usage, route patterns, i18n). Check app.jsx for nav and add a nav link "Mokumoku" if nav is defined there.
- Keep the change contained: new route file + nav entry + any small component files under app/components if needed.
- Verify: `npm run build` (or the web workspace build) passes. Run typecheck if configured.
- Commit with author/committer `MakikoOhashi <143975783+MakikoOhashi@users.noreply.github.com>`.

## Deliverable
Write `CODEX_TASK_mokumoku_page_RESULT.md` in repo root: what was built, data source used (real or mock), build result, what remains for full migration (Notion OAuth, Slack, settings persistence), and how to view the page locally.
