# Mokumoku stage 1

Both embedded and local navigation link to `/app/mokumoku`. The responsive cards show SI, product lines, four stages, transport, warehouse ETA or arrival, and pending states. The language switch uses TrackTo’s English and Japanese i18n instance. Settings shows labeled, read-only placeholders for Notion, Events DB, Shipments DB and Slack.

## Data and remaining work

The loader authenticates the Shopify admin and reads non-archived D1 shipments for that shop. It maps SI issuance and scheduled shipments to Supplier, shipping to Transit, import clearance to Customs, and warehouse arrival and product sync to Warehouse. Unknown statuses stay pending. It uses the general ETA as the warehouse estimate and compares dates in UTC. Confirm the ETA semantics before rollout. TrackTo has no dedicated B/L field or guaranteed quantity units. Only the explicitly labeled demo supplies the sample B/L and kg values. No schema changes were made.

Full migration still needs a B/L source, Notion OAuth and database selection, Slack authorization and channel selection, and per-shop settings persistence.

## Local preview

From the repository root, run the following with the web app’s Shopify environment configured. For an isolated local demo, these placeholder values suffice for server rendering.

```sh
cd apps/web
npm run build
CLOUDFLARE_INCLUDE_PROCESS_ENV=true SHOPIFY_API_KEY=preview SHOPIFY_API_SECRET=preview SCOPES=read_products SHOPIFY_APP_URL=http://localhost:4174 npm run vite -- preview --host 127.0.0.1 --port 4174
```

Open [the sample page](http://127.0.0.1:4174/app/mokumoku?demo=1). For live data, open Mokumoku from the authenticated Shopify app with TTI_DB configured and omit the demo parameter.

## Verification

The web build, typecheck after Prisma client generation, and route ESLint check passed. Vite preview returned HTTP 200 and rendered both sample states, including the B/L, current step, ship and overdue label. The Cloudflare dev server failed during startup with a missing moduleType field. Browser interactions and live shop data were not tested.
