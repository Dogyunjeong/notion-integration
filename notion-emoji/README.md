# notion-emoji

Type a command inside any Notion page to generate an AI image and attach it:

- `/page-icon-gen <description>` → generates an icon and sets it as the **page icon**
- `/icon-gen <description>` → generates an icon and appends it as an **image block** in the page body
- `/image-gen <description>` → generates an illustration and appends it as an **image block** in the page body
- `/thumbnail-gen <description>` → generates a wide banner and sets it as the **page cover**

Images are generated with OpenAI **gpt-image-2** and hosted with Notion's **File Upload API** (no external storage). The command line you typed is deleted afterwards, so it feels like a slash command ran.

> **Note:** Notion has no real custom slash commands. These are detected as *magic text* via the `page.content_updated` webhook. That webhook is **aggregated and delayed (~30s–2min)** — the image will not appear instantly. Type the command as plain text and press Enter; don't pick anything from Notion's slash menu.

## How it works

```
You type "/icon-gen a rocket"   ──▶  Notion fires page.content_updated (delayed, page id only)
        in a Notion page                     │
                                             ▼
                              POST /notion/webhook  (HMAC-SHA256 verified)
                                             │
                                             ▼
                          fetch page blocks → find command line → parse
                                             │
                                             ▼
           gpt-image-2 → upload to Notion → set icon / append image block / set cover
                                             │
                                             ▼
                              delete the command line (idempotent re-scan)
```

## Prerequisites

- **Node.js 20+** (uses `process.loadEnvFile`)
- An **OpenAI API key** with access to `gpt-image-2`
- A **Notion internal integration** (token + webhook)
- A tunnel to expose your local server publicly (`cloudflared` or `ngrok`)

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Create a Notion internal integration

1. Go to <https://www.notion.so/profile/integrations> → **New integration** (internal).
2. Copy the **Internal Integration Secret** (starts with `ntn_`) → this is your `NOTION_TOKEN`.
3. **Connect a page to the integration:** open the test page in Notion → top-right **•••** → **Connections** → add your integration. The token has *no* access to a page until it is connected (the API returns 404 otherwise).

### 3. Configure environment

```bash
cp .env.example .env
```

Fill in `.env`:

```
NOTION_TOKEN=ntn_xxx          # from step 2
NOTION_WEBHOOK_TOKEN=         # leave empty for now — you get this in step 6
OPENAI_API_KEY=sk-xxx
PORT=4100
```

`NOTION_WEBHOOK_TOKEN` is optional at boot. The server starts without it (the handshake needs the server running first), but real webhook events are **rejected** until it is set.

### 4. Run the server

```bash
npm run dev      # tsx watch — auto-reloads on source changes
```

The server listens on `http://localhost:<PORT>`.

### 5. Expose it with a tunnel

In a second terminal, point the tunnel at the **same port** as `PORT`:

```bash
cloudflared tunnel --url http://localhost:4100
# or: ngrok http 4100
```

Copy the public URL (e.g. `https://xxxx.trycloudflare.com`).

### 6. Register the webhook + complete the handshake

1. In your integration's settings → **Webhooks** tab → set the subscription URL to:
   ```
   https://<your-tunnel>/notion/webhook
   ```
2. Notion immediately POSTs a `verification_token`. Your server **logs it** to the console:
   ```
   --- Notion webhook verification ---
   verification_token: <the token>
   ```
3. Paste that token into Notion's **Verify** form.
4. Put the **same token** into `.env` as `NOTION_WEBHOOK_TOKEN`, then **restart** the server
   (the token is read at boot and used as the HMAC signing key).
5. In the Webhooks tab, **subscribe to the `page.content_updated` event**.

## Usage

In a page that is connected to the integration, type a line and press Enter:

```
/page-icon-gen a friendly rocket launching
/icon-gen      a friendly rocket launching
/image-gen     a serene mountain lake at sunset
/thumbnail-gen a serene mountain lake at sunset
```

Within ~30s–2min the image is attached and the command line disappears.

## Scripts

| Script | Description |
|---|---|
| `npm run dev` | Start with `tsx watch` (auto-reload) |
| `npm start` | Start once (`node --import tsx`) |
| `npm run typecheck` | Type-check with `tsc --noEmit` |

## Environment variables

| Variable | Required | Description |
|---|---|---|
| `NOTION_TOKEN` | yes | Internal integration secret (`ntn_…`) |
| `NOTION_WEBHOOK_TOKEN` | at runtime | `verification_token` from the handshake; HMAC signing key |
| `OPENAI_API_KEY` | yes | OpenAI key for `gpt-image-2` |
| `PORT` | no | Server port (default `3000`) |

## Troubleshooting

- **No logs when I type the command.** The `page.content_updated` webhook is aggregated and delayed (~30s–2min) — wait. Confirm the tunnel is on the same port as `PORT`, the subscription is verified, the `page.content_updated` event is subscribed, and the page is connected to the integration.
- **401 invalid signature.** `NOTION_WEBHOOK_TOKEN` is unset or doesn't match the handshake token. Set it and **restart** (it's read at boot).
- **404 from Notion.** The page isn't connected to the integration (page **•••** → Connections).
- **Image generation errors.** Confirm your OpenAI key has `gpt-image-2` access.

## Project structure

```
src/
├── server.ts                     # Fastify bootstrap; preserves raw body for HMAC
├── config.ts                     # loads + validates env at boot
├── webhook/
│   ├── webhookRoute.ts           # POST /notion/webhook
│   ├── verifyWebhookSignature.ts # HMAC-SHA256 check of X-Notion-Signature
│   └── handleVerificationToken.ts# one-time verification_token handshake
├── command/
│   ├── commandTypes.ts           # CommandType + prefixes
│   ├── parseCommand.ts           # detect /icon-gen | /image-gen, extract prompt
│   └── processPageCommands.ts    # orchestrator: scan → generate → attach → cleanup
├── notion/
│   ├── notionClient.ts           # raw fetch wrapper (Notion-Version 2026-03-11)
│   ├── fetchPageBlocks.ts        # paginated block fetch
│   ├── uploadImageToNotion.ts    # 3-step File Upload API
│   ├── setPageIcon.ts            # PATCH page icon = file_upload
│   ├── setPageCover.ts           # PATCH page cover = file_upload
│   ├── appendImageBlock.ts       # append image block
│   └── deleteCommandBlock.ts     # delete the command line
├── image/
│   ├── promptTemplates.ts        # icon + illustration prompt templates
│   └── generateImage.ts          # OpenAI gpt-image-2 → PNG Buffer
└── dedup/
    └── commandGuard.ts           # TTL claim guard (single-replica idempotency)
```

## Limitations

- **Single replica only.** Deduplication is an in-memory TTL claim — multiple instances would each process the same event.
- **Not instant.** Inherent to the magic-text design (webhook aggregation delay).
- Top-level page blocks are scanned (not nested children).
