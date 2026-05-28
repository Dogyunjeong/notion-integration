# Notion Integration

One Next.js (App Router, TypeScript) app that hosts two independent Notion products behind a single sign-in. Each product is connected separately from its own UI; per-user connections and tokens are stored in MongoDB (secrets encrypted at rest).

- **Notion Emoji** — type a slash-command in any Notion page (`/icon-gen a red fox`) and get an AI-generated icon, image, or cover via OpenAI `gpt-image-2`. Connected from the UI by pasting a Notion internal-integration token.
- **Notion Analytics** — pull Google Analytics 4 active-user metrics and upsert one row per day into a Notion database for native charting. Hourly sync + manual "Sync now".

Notion connections use a **pasted access token** (internal integration) entered in the UI — no Notion env vars, no OAuth. The GA4 connection is a **service-account key JSON** submitted in the UI.

---

## Prerequisites

- **Node.js 20+** (tested on 22)
- **Docker** (to run MongoDB locally via the included `docker-compose.yml`), or any MongoDB 7 instance
- A **public HTTPS URL** for local development of webhooks — Notion must reach your webhook routes to deliver events. Use a tunnel such as [cloudflared](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/) or [ngrok](https://ngrok.com/).

---

## Quick start

```bash
# 1. Install dependencies
npm install

# 2. Start MongoDB
docker compose up -d

# 3. Create your env file
cp .env.example .env.local

# 4. Generate the required secrets and paste them into .env.local
node -e "console.log('SESSION_SECRET='+require('crypto').randomBytes(32).toString('hex'))"
node -e "console.log('FIELD_ENCRYPTION_KEY='+require('crypto').randomBytes(32).toString('base64'))"
node -e "console.log('ANALYTICS_CRON_SECRET='+require('crypto').randomBytes(24).toString('hex'))"

# 5. Run the app
npm run dev
```

Open http://localhost:3000, sign up with an email + password, then open a product to connect it.

> For Notion webhooks, also start a tunnel (`cloudflared tunnel --url http://localhost:3000`) and set `APP_BASE_URL` in `.env.local` to the tunnel URL so the shown webhook URLs are reachable.

---

## Configuration

### Core (always required) — `.env.local`

| Variable | Purpose |
| --- | --- |
| `MONGODB_URI` | MongoDB connection string (default `mongodb://localhost:37017`; the bundled compose maps host port 37017) |
| `MONGODB_DB` | Database name (default `notion_integration`) |
| `APP_BASE_URL` | Public base URL used for the Google OAuth redirect and the webhook URLs shown in the UI (default `http://localhost:3000`) |
| `SESSION_SECRET` | Signing key for the session cookie |
| `FIELD_ENCRYPTION_KEY` | 32-byte base64 key used to encrypt stored tokens (AES-256-GCM) |

### Notion (no env vars)

Both products' Notion connections are configured in the UI: paste an internal-integration **access token**, then save the **webhook secret** (the verification token Notion sends to the webhook URL). Everything is stored encrypted in MongoDB.

### Other

| Variable | Purpose |
| --- | --- |
| `OPENAI_API_KEY` | Optional fallback for emoji image generation; prefer setting it at `/emoji/settings` (DB value wins) |
| `ANALYTICS_CRON_SECRET` | Bearer secret guarding `POST /api/analytics/cron` |

---

## Setting up the Notion integrations

Create **two** Notion **internal** integrations at https://www.notion.so/my-integrations (one for emoji, one for analytics). For each:

1. **Type:** Internal integration. Copy its **Internal Integration Token** (starts with `ntn_`).
2. **Capabilities:** emoji needs read/update content + insert content (file upload, icons/covers); analytics needs read/update content (databases). Share the relevant pages/databases with the integration.
3. **Connect it in the app:** open the product page (`/emoji` or `/analytics`), paste the token into **Access token** → **Connect**. The app validates it via `GET /users/me` and stores it encrypted (capturing the workspace for webhook routing). Use **Verify connection** anytime to re-check it.
4. **Webhook:** in the integration's webhook settings, add the URL shown in the app:
   - Emoji: `{APP_BASE_URL}/api/emoji/webhook` (subscribe to `page.content_updated`)
   - Analytics: `{APP_BASE_URL}/api/analytics/webhook`
   Notion sends a one-time **verification token** to that URL; the app surfaces it in the connection panel. Copy it into Notion's "Verify" form, then click **Use → Save webhook secret** in the app to store it on the connection. The panel then shows "Secret saved" and the time of the last received event.

## Setting up Google Analytics access (service account)

1. In Google Cloud Console, create a **service account** and add a **JSON key** (IAM & Admin → Service Accounts → Keys → Add key → JSON).
2. Enable the **Google Analytics Data API** for that project.
3. In Google Analytics, grant the service account's email **Viewer** on your GA4 property (Admin → Property access management).
4. In the app (`/analytics`, step 2), paste the **service-account JSON** — it shows the detected `client_email` — then set the numeric **GA4 property id** in step 3.

---

## Using Notion Emoji

1. Go to **`/emoji/settings`** → enter your **OpenAI API Key** → Save. (Write-only; status shows "set".)
2. On **`/emoji`**, paste your Notion integration **access token** → **Connect** (then **Verify connection** to confirm).
3. Add the webhook URL `{APP_BASE_URL}/api/emoji/webhook` in your Notion integration, copy the verification token shown in the panel into Notion's Verify form, then **Use → Save webhook secret**.
4. In a page in that workspace, type one of these on its own line:

   | Command | Effect |
   | --- | --- |
   | `/page-icon-gen a smiling sun` | Generates and sets the **page icon** |
   | `/icon-gen a red fox` | Generates an icon and appends it as an **image block** |
   | `/image-gen a cozy reading nook` | Generates a detailed **illustration** block |
   | `/thumbnail-gen mountain sunrise` | Generates and sets the **page cover** banner |

   Notion fires a webhook, the image is generated and attached, and the command line is removed.
5. **Test without waiting for Notion:** on `/emoji`, paste a page ID into "Test a page" to run the commands immediately.

## Using Notion Analytics

1. Go to **`/analytics`** → step 1: paste your analytics Notion **access token** → **Connect** (and set the webhook secret as above).
2. Step 2: paste your **service-account JSON** and grant the shown `client_email` Viewer on your GA4 property. Step 3: enter the numeric **GA4 property id**.
3. Click **Set up databases** with a parent page ID — this creates the metrics + control-panel databases in your workspace.
4. Click **Sync now** to pull GA4 metrics and upsert daily rows; the page shows created/updated/unchanged counts and last-sync status.
5. **Automatic sync** runs hourly (on the long-running server). You can also trigger a fan-out for all users from an external scheduler:
   ```bash
   curl -X POST {APP_BASE_URL}/api/analytics/cron -H "Authorization: Bearer $ANALYTICS_CRON_SECRET"
   ```
   The Notion control-panel "Run sync now" checkbox also triggers a sync via the webhook.

---

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the dev server (http://localhost:3000) |
| `npm run build` | Production build |
| `npm start` | Run the production build |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Run the vitest suite |

MongoDB lifecycle: `docker compose up -d` (start), `docker compose down` (stop), `docker compose down -v` (stop and wipe data).

---

## How it works

- **Auth:** email + password (bcrypt) with a signed JWT session cookie (`lib/auth`). Intentionally simple and isolated so it can be swapped for a managed auth service later. `middleware.ts` guards `/emoji` and `/analytics`.
- **Notion connection:** a pasted internal-integration token, validated via `GET /users/me` (which yields the `workspace_id` used for webhook routing) and stored per user in `notionConnections`. Shared logic lives in `lib/notion/connection.ts`; the `NotionConnectionPanel` component drives both products.
- **Storage:** native MongoDB driver. Per-user `notionConnections` / `googleConnections` / `analyticsConfig`, a global `emojiConfig` singleton (OpenAI key), a `webhookHandshakes` store for the latest verification token per product, plus a Mongo-backed emoji dedup guard and analytics sync lock (safe across restarts/instances). Token fields are encrypted with `lib/crypto/secretBox`.
- **Webhooks:** raw-body HMAC verification using each connection's own secret; events route to the right user by Notion `workspace_id`. The handler acks `200` fast and processes in the background (suited to a long-running Node host).
- **Cron:** `instrumentation.ts` starts an hourly `node-cron` that calls the secret-guarded `/api/analytics/cron` route (keeps the GA SDK out of the instrumentation bundle).

### Project layout

```
src/
  app/                 # pages (/, /login, /signup, /emoji, /emoji/settings, /analytics) + api routes
  components/          # client components (forms, dashboards)
  lib/
    auth/              # password, session, jwt
    crypto/            # field-level encryption
    db/                # mongo client + typed collections + ensureIndexes
    notion/            # raw client (emoji) + SDK client (analytics) + connection + webhook helpers
    emoji/             # commands, image gen, dedup guard, OpenAI-key config
    analytics/         # GA fetch, upsert, sync, cron, setup, service-account creds
  models/types.ts      # MongoDB document types
  instrumentation.ts   # boot hook: ensure indexes + start cron
```

---

## Deployment

Built for a **long-running Node host** (`npm run build && npm start`) so background webhook processing and the in-process cron work. On serverless platforms you would need a durable job/queue for image generation and an external scheduler for the cron route. Always set a strong `SESSION_SECRET` and `FIELD_ENCRYPTION_KEY`, and serve over HTTPS so the session cookie is sent securely.

---

## Troubleshooting

- **"Access token is invalid":** the pasted token is wrong or the integration lacks page access — recheck the token and share the pages/databases with the integration.
- **Webhook events ignored:** make sure you saved the **webhook secret** on the connection (panel shows "Secret saved") and that the integration's webhook URL points at this app. The panel's "last event received" confirms delivery.
- **No image generated:** ensure the OpenAI key is set in `/emoji/settings` and has `gpt-image-2` access.
- **GA sync `PERMISSION_DENIED`:** grant the service account's `client_email` (shown in step 2) Viewer on the GA4 property, and confirm the GA4 property id is the numeric id (not `G-XXXX`).
- **DB connection errors:** confirm `docker compose ps` shows MongoDB healthy and `MONGODB_URI` matches.
```
