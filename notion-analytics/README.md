# Notion Analytics — GA4 → Notion product-metrics sync

Pulls **Google Analytics 4** product metrics (DAU / WAU / MAU, new users, sessions)
into a **Notion database** on a schedule, so a team can chart product health
natively in Notion — right next to the roadmap and standup notes, instead of in a
GA tab nobody opens.

> **Business value:** an early-stage startup runs on Notion as its "company OS."
> This makes Notion the single surface for *"how is the product doing?"* — the
> numbers live where the team already plans, writes investor updates, and works.

---

## How it works

```
                 hourly cron (node-cron)  ─┐
                                           ├──►  syncAnalyticsToNotion()
   Notion "Run sync now" checkbox          │       1. fetch GA4 report (runReport)
     → page.properties_updated  ───────────┘       2. map rows → Notion properties
        → POST /webhooks/notion (HMAC verify)       3. upsert (skip unchanged days)
                                                    4. write status to Control Panel

   GA4 ──(@google-analytics/data, service account)──► [service] ──► Notion DB ──► Chart view
```

One long-running Node process hosts **both** an Express webhook server and the cron
schedule. Three things can trigger a sync — startup, the hourly cron, and the Notion
"Run sync now" checkbox — and all three call the **same** orchestrator.

Three design facts worth knowing (and worth saying out loud in the interview):

1. **GA4 has no outbound webhooks** — freshness comes from a scheduled **cron poll**,
   not a webhook. (The *Notion* side uses a real HMAC-signed webhook for the button.)
2. **Notion charts can't be created via the API** — they're a UI-only view type. The
   service fills the database; you add the chart **once** in the UI and it auto-updates.
3. **GA4 auth uses a service account, not user OAuth** — the correct choice for a
   backend service, and it removes the only live-demo risk (no consent screen).

The hourly poll re-pulls the last N days but **only writes rows whose numbers actually
changed**, so a typical run writes 0–1 rows, not 30.

---

## Prerequisites

- **Node.js 20+**
- A **GA4 property with data** (its numeric Property ID)
- A **Google Cloud project** with a service-account key
- A **Notion workspace** where you can create an internal integration
- A tunnel for local webhooks: [`cloudflared`](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/) or [`ngrok`](https://ngrok.com/)

---

## Setup

### 1. Install

```bash
npm install
cp .env.example .env
```

### 2. Google Analytics (service account)

1. Go to the [Google Cloud Console](https://console.cloud.google.com/) → create or pick a project.
2. **Enable the API**: APIs & Services → Library → search **"Google Analytics Data API"** → **Enable**.
3. **Create a service account**: IAM & Admin → Service Accounts → Create. Then on that
   account → **Keys** → Add key → **JSON** → download it. Save it in the project, e.g.
   `secrets/ga4-service-account.json` (this folder is git-ignored).
4. **Grant it access to your GA4 property**: in [Google Analytics](https://analytics.google.com/)
   → Admin → **Property Access Management** → add the service account's email
   (`...@...iam.gserviceaccount.com`) with the **Viewer** role.
5. **Find your numeric Property ID**: Admin → **Property details** → Property ID (e.g.
   `123456789`). ⚠️ This is **not** the `G-XXXXXXX` measurement ID.

Fill into `.env`:

```bash
GA4_PROPERTY_ID=123456789
GOOGLE_APPLICATION_CREDENTIALS=./secrets/ga4-service-account.json
```

### 3. Notion integration + databases

1. Create an **internal integration** at [notion.so/my-integrations](https://www.notion.so/my-integrations).
   Give it **Read**, **Update**, and **Insert** content capabilities. Copy the token
   (`ntn_...` or `secret_...`).
2. Create (or pick) a Notion **page** to hold the databases. Open it → `•••` →
   **Connections** → add your integration so it can write there.
3. Copy that page's **ID** from its URL — the 32-character hex string at the end:
   `notion.so/My-Page-`**`20f1a2b3c4d5e6f7a8b9c0d1e2f3a4b5`**.

Fill into `.env`:

```bash
NOTION_TOKEN=ntn_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
NOTION_SETUP_PARENT_PAGE_ID=20f1a2b3c4d5e6f7a8b9c0d1e2f3a4b5
```

4. **Create the databases** (one time):

```bash
npm run setup
```

It creates **"Product Metrics"** and **"Analytics Control Panel"** under your page and
prints two IDs. Paste them into `.env`:

```bash
NOTION_METRICS_DATA_SOURCE_ID=...
NOTION_CONTROL_DATA_SOURCE_ID=...
```

### 4. Add the chart (one time, in the Notion UI)

Open **Product Metrics** → add a view → **Chart**:

- **Type:** Line
- **X-axis:** `Date`, grouped by **Day**
- **Y-axis:** Sum of **DAU**

That's your DAU-over-time chart; it updates automatically as the service writes rows.
Add more chart views the same way for **WAU** / **MAU** / **Sessions** if you want them.

### 5. Run

Optionally tweak the service settings in `.env` (both have sensible defaults):

```bash
PORT=3000               # HTTP port the server + webhook endpoint listen on
SYNC_LOOKBACK_DAYS=30   # how many trailing days each sync pulls from GA4
```

```bash
npm run dev
```

On boot it runs one sync immediately, so the database (and chart) fill right away. You
should see `[startup] sync complete: N day(s) — ...`.

---

## Enable the "Run sync now" button (Notion webhook)

This is optional but makes the best demo moment. It needs a public URL.

1. **Expose your local server** (match `PORT` if you changed it from `3000`):
   ```bash
   cloudflared tunnel --url http://localhost:3000
   ```
   Copy the `https://...trycloudflare.com` URL it prints.

2. **Create the subscription:** in your integration's settings →
   **Webhooks** tab → add a subscription with URL
   `https://<your-tunnel>/webhooks/notion` and subscribe to the
   **`page.properties_updated`** event.

3. **Complete the handshake:** Notion POSTs a one-time token to your endpoint. Your
   server prints it:
   ```
   🔑 Notion webhook verification token — paste into Notion Webhooks tab AND .env NOTION_WEBHOOK_SECRET:
      <the-token>
   ```
   Paste it into the Notion UI to **verify**, and add it to `.env`:
   ```bash
   NOTION_WEBHOOK_SECRET=<the-token>
   ```

4. **Restart** the server so it loads the secret (`Ctrl-C`, then `npm run dev`).

5. **Try it:** open the **Analytics Control Panel** → in the *Analytics Sync* row, tick
   **Run sync now**. The server verifies the signature, runs a sync, updates
   **Last synced at** / **Status**, and resets the checkbox.

---

## Demo runbook (≈25 min)

1. **Problem** (1 min): metrics live in GA, away from where the team works.
2. **Architecture** (1 min): the diagram above — GA4 → cron sync → Notion DB → chart; Notion webhook for on-demand.
3. **Live** (2 min): show the chart, tick **Run sync now**, watch *Last synced at* update and the chart refresh.
4. **Scale** (1 min): public-integration OAuth for multi-workspace, more metric dimensions, cohort retention via an embedded chart.

---

## Environment variables

| Variable | Required | Purpose |
|---|---|---|
| `GA4_PROPERTY_ID` | ✅ | Numeric GA4 property ID |
| `GOOGLE_APPLICATION_CREDENTIALS` | ✅ | Path to the service-account JSON (must exist at boot) |
| `NOTION_TOKEN` | ✅ | Internal integration token |
| `NOTION_METRICS_DATA_SOURCE_ID` | ✅ | From `npm run setup` |
| `NOTION_CONTROL_DATA_SOURCE_ID` | ✅ | From `npm run setup` |
| `NOTION_WEBHOOK_SECRET` | ⬜ | Verification token; needed only for the webhook button |
| `NOTION_SETUP_PARENT_PAGE_ID` | setup only | Page the setup script creates the DBs under |
| `PORT` | ⬜ | HTTP port (default `3000`) |
| `SYNC_LOOKBACK_DAYS` | ⬜ | Days of history pulled each sync (default `30`) |
| `DEBUG` | ⬜ | `true` for verbose per-step logs (GA request/response, upsert counts) |

---

## Scripts

| Command | Does |
|---|---|
| `npm run dev` | Start with auto-reload (server + cron + startup sync) |
| `npm start` | Start once (no reload) |
| `npm run setup` | Create the two Notion databases and print their IDs |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Run the unit tests (Vitest) |

---

## Project structure

```
src/
├── config/env.ts                      # env loading + validation (fail fast)
├── domain/metrics-row.ts              # shared "one day of metrics" type
├── google-analytics/                  # GA4 client + report fetch
├── notion/                            # client, schemas, mapper, upsert, control panel, webhook verify
├── sync/sync-analytics-to-notion.ts   # orchestrator (all triggers call this)
├── server/                            # Express app + webhook route
├── scheduler/start-hourly-sync-cron.ts
└── main.ts                            # entrypoint
scripts/setup-notion-databases.ts      # one-time DB creation
test/                                  # unit tests (mapper + webhook signature)
```

---

## Troubleshooting

| Symptom | Likely cause / fix |
|---|---|
| `Missing required environment variable: ...` | A required `.env` value is unset. |
| `... points to a file that does not exist` | `GOOGLE_APPLICATION_CREDENTIALS` path is wrong. |
| GA `PERMISSION_DENIED` / `403` | Service account not added as **Viewer** on the property, wrong Property ID, or the **Analytics Data API** isn't enabled. The boot log prints the `GA4 service account` email and `GA4 property` to grant/verify; set `DEBUG=true` to log the exact `runReport` request. |
| Notion `API token is invalid` | Check `NOTION_TOKEN`. |
| Notion `Could not find data source` | The setup IDs are wrong, or the page/DB isn't shared with the integration. |
| Webhook returns `401 invalid signature` | `NOTION_WEBHOOK_SECRET` doesn't match the verification token, or you didn't restart after setting it. |
| Chart looks empty | Confirm rows exist in *Product Metrics*; the chart only reflects DB data. |
| "Today" looks off by a day | GA4's `date` is in the **property's reporting timezone**, not your server's. |
