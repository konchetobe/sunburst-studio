# Sunburst Studio

A polished, single-studio web app for generating campaign **images** with Higgsfield's
`marketing-studio/image/sunburst` (GPT Image 2.5 Sunburst) and turning them into **videos** with
Seedance 2.0 / 2.5 — designed to run entirely on the **Cloudflare free tier** (Workers + Static
Assets + D1 + R2 + Cron Trigger).

Everything runs server-side on Cloudflare; the Higgsfield API key never reaches the browser.

---

## What it does

- **Image workflow (GPT Image 2.5 Sunburst)**
  - Text-to-image with quality (`low`–`max`), resolution (`1k`/`2k`/`4k`), aspect ratio and moderation controls.
  - Direct editing with up to 16 uploaded reference images.
  - **Preset enhancement** (`enhance_prompt: true`): loads the live, visible Ads preset catalog
    (following the `cursor` across pages), requires 1 product image and accepts an optional second
    model-reference image, and disables direct references while enabled.
- **Video workflows**
  - Seedance 2.0 and Seedance 2.5 **text-to-video**.
  - Seedance 2.0 and Seedance 2.5 **image-to-video** (upload or paste a start image, optional end
    frame, optional motion prompt). Any generated image has a **"Animate this"** button that loads
    it as the start frame.
- **Studio workflow**
  - Async submit with `Idempotency-Key` (safe retries), live status polling with backoff, queued-request
    cancellation, and clear handling of `failed`, `nsfw` and `canceled`.
  - Auto-archives Higgsfield outputs into your own **R2** bucket before Higgsfield's 7-day retention
    expires, with signed/URL fallback if archiving fails.
  - Library and recent history persisted in **D1**, with image/video filters.
  - Mobile-first responsive UI: bottom navigation with safe-area insets, 16px form controls (no iOS focus
    zoom), ≥ 42px touch targets, a 3-column workflow switcher, two-column settings and library grids,
    and scroll-aware result handling.
  - Optional **webhook** path with Standard Webhooks signature verification, plus a **Cron Trigger**
    reconciler as the always-on fallback when no webhook secret is configured.
  - Optional access-key gate (`APP_ACCESS_KEY`) so a deployed studio URL isn't open to the world.

---

## Models wired in

| Studio mode | Model key | Higgsfield endpoint |
| --- | --- | --- |
| Image | `image-sunburst` | `POST /marketing-studio/image/sunburst` |
| Text → Video | `seedance-2-text` | `POST /bytedance/seedance-2.0/text-to-video` |
| Image → Video | `seedance-2-image` | `POST /bytedance/seedance-2.0/image-to-video` |
| Text → Video | `seedance-25-text` | `POST /bytedance/seedance-2.5/text-to-video` |
| Image → Video | `seedance-25-image` | `POST /bytedance/seedance-2.5/image-to-video` |

Preset catalog: `GET /marketing-studio/image/presets?size=50` (with `cursor` pagination).

Each request body is validated strictly against the model's documented Input JSON Schema in
[`src/models.js`](src/models.js): defaults are filled in, unknown fields are rejected, and the exact
documented schema is forwarded.

---

## Architecture

```
Browser (static assets, served free)
   │  X-App-Key (optional)
   ▼
Cloudflare Worker ──────────────► Higgsfield API  (Authorization: Key KEY_ID:KEY_SECRET)
   │  POST /api/jobs                 POST /<model endpoint>?hf_webhook=…   (Idempotency-Key)
   │  GET  /api/jobs/:id             GET  status_url
   │  POST /api/jobs/:id/cancel      POST cancel_url
   │  GET  /api/presets              GET  /marketing-studio/image/presets
   │
   ├── D1 (jobs, media metadata, webhook dedupe)
   ├── R2 (uploads/<id> and outputs/<job>/<mediaId>, served via /media/:id with Range support)
   ├── Cron Trigger (* * * * *)  → polls stale pending jobs, archives outputs (fallback)
   └── POST /api/webhooks/higgsfield (optional, Standard Webhooks HMAC verification)
```

Why this shape fits the Workers free tier:

- Static files in `public/` are served by Workers Static Assets **without invoking the Worker**;
  `run_worker_first` only covers `/api/*` and `/media/*`.
- The Worker never blocks on a long generation: it submits, stores the job in D1 and returns. The
  browser polls `GET /api/jobs/:id`; the Worker refreshes Higgsfield's `status_url` at most once every
  2 seconds per job, and the Cron Trigger (every minute, batches of 8 jobs) advances anything left
  behind.
- All heavy media bytes stream through R2. Output downloads reuse `Content-Length` streams for R2
  `put()` (buffering only when length is unknown), staying well inside the 128 MB isolate limit.
- Output URLs are archived to R2 while Higgsfield still keeps them; failed/expired remote URLs are
  kept only as a clearly-labelled fallback.
- Idempotency keys are generated per intended generation, stored in the browser for ambiguous
  retry recovery, and enforced unique in D1 so a retried `POST /api/jobs` returns the original job.

### Free tier budget (Cloudflare)

| Resource | Free allowance | How this app stays inside it |
| --- | --- | --- |
| Workers requests | 100,000/day | Static assets don't invoke the Worker; browser polls with backoff (up to 5 s). |
| Worker CPU | 10 ms/invocation | JSON validation, small SQL queries and HMAC only; network waits don't count as CPU. |
| Subrequests | 50/invocation | A job refresh uses 1 status fetch + 1 output download; cron processes at most 8 jobs per minute. |
| Cron Triggers | 5/account | One `* * * * *` trigger (`CRON_BATCH_SIZE = 8`). |
| D1 | 5 GB, 5M reads/day, 100k writes/day | Small job rows, indexed lookups, polling throttled to 2 s per job. |
| R2 | 10 GB, 1M Class A + 10M Class B ops/month | One object per upload/output; immutable cache headers on outputs. |
| Static Assets | 20,000 files | Four small front-end files. |

**Higgsfield usage is billed to your Higgsfield account**, not Cloudflare. See
[Pricing & retention notes](#pricing--retention-notes).

---

## Project layout

```
sunburst-studio/
├── public/
│   ├── index.html        # app shell
│   ├── styles.css        # warm ink / sunburst visual system
│   ├── app.js            # vanilla ES module front-end controller
│   └── favicon.svg
├── src/
│   ├── worker.js         # fetch + scheduled handlers, D1/R2 logic, webhook endpoint, media proxy
│   ├── models.js         # model registry + strict Input JSON Schema validation
│   └── higgsfield.js     # API calls, presets pagination, webhook signature verification
├── migrations/
│   └── 0001_init.sql     # D1 schema (jobs, media, webhook_events)
├── test/
│   ├── helpers.js        # in-memory D1 / R2 / fetch fakes + webhook signer
│   ├── models.test.js
│   ├── higgsfield.test.js
│   └── worker.test.js
├── wrangler.jsonc
├── package.json
├── .dev.vars.example
└── .gitignore
```

---

## Quick start (local)

Prerequisites: Node.js 20+ (Node 22 also works), a Cloudflare account, and a Higgsfield API
credential (`KEY_ID:KEY_SECRET`) from <https://console.higgsfield.ai>. `wrangler` is pinned to
`4.50.0` in `package.json` so it runs on Node 20 (newer Wrangler releases require Node 22+; bump it
if you're on Node 22+).

```bash
cd /tmp/opencode/sunburst-studio
npm install

# 1. Create the D1 database and copy the printed database_id into wrangler.jsonc
npx wrangler d1 create sunburst-studio

# 2. Create the R2 bucket (name already configured in wrangler.jsonc)
npx wrangler r2 bucket create sunburst-studio-media

# 3. Local secrets
cp .dev.vars.example .dev.vars
# edit .dev.vars with your HF_API_KEY and a chosen APP_ACCESS_KEY

# 4. Apply the migration to the local D1 database
npm run db:migrate:local

# 5. Run locally (Workers runtime + local D1/R2)
npm run dev
```

Open the printed `http://localhost:8787`. Enter your `APP_ACCESS_KEY` when prompted.

> Local uploads are served from `http://localhost:8787/media/...`, which Higgsfield's servers cannot
> reach. For real generations that include uploaded reference/product/start images, deploy to a
> public `https://*.workers.dev` or custom domain first (or paste already-public image URLs).

---

## Deploy to Cloudflare

```bash
# One-time: apply schema to the remote D1 database
npx wrangler d1 migrations apply sunburst-studio --remote

# Secrets (server-side only — never put these in the browser or source control)
npx wrangler secret put HF_API_KEY          # KEY_ID:KEY_SECRET
npx wrangler secret put APP_ACCESS_KEY      # passphrase for the studio UI

# Optional: enables instant signed webhooks (see below)
npx wrangler secret put HF_WEBHOOK_SECRET   # whsec_... from Higgsfield Console → Settings

npm run deploy
```

`wrangler.jsonc` also defines one Cron Trigger (`* * * * *`) and the `HF_API_BASE` var
(`https://api.higgsfield.ai`).

### Optional webhook acceleration

- When `HF_WEBHOOK_SECRET` is set **and** the request origin is HTTPS, submissions include
  `?hf_webhook=https://<your-origin>/api/webhooks/higgsfield`.
- The Worker verifies `webhook-id`, `webhook-timestamp` (5-minute tolerance) and `webhook-signature`
  (`v1,<base64>` HMAC-SHA256 over `{id}.{timestamp}.{raw body}`) before trusting any payload, per the
  Standard Webhooks spec.
- Deliveries are deduplicated in `webhook_events` by `webhook-id`; unknown `request_id`s return `503`
  so Higgsfield retries until the local job insert is visible.
- Without the secret, webhooks are not requested at all; open browser tabs poll every few seconds and
  the Cron Trigger finishes jobs in the background within about a minute.

### Environment variables / secrets

| Name | Required | Purpose |
| --- | --- | --- |
| `HF_API_KEY` | yes | Higgsfield credential `KEY_ID:KEY_SECRET` (sent as `Authorization: Key …`). `HF_KEY` / `HF_CREDENTIALS` are accepted as fallbacks. |
| `APP_ACCESS_KEY` | recommended | Passphrase required in `X-App-Key` for studio API routes. If unset, the studio is open to anyone with the URL. |
| `HF_WEBHOOK_SECRET` | optional | Standard Webhooks signing secret from Higgsfield Console → Settings (`whsec_…`). |
| `HF_API_BASE` | no | Defaults to `https://api.higgsfield.ai`. |
| `DB` | binding | D1 database binding. |
| `MEDIA` | binding | R2 bucket binding. |
| `ASSETS` | binding | Static assets binding. |

---

## API reference (studio backend)

All `/api/*` routes except `/api/health` and `/api/webhooks/higgsfield` require `X-App-Key` (or
`Authorization: Bearer <APP_ACCESS_KEY>`) when `APP_ACCESS_KEY` is configured.

| Method & path | Description |
| --- | --- |
| `GET /api/health` | Public config status (`configured`, `storageReady`, `accessKeyRequired`, `webhookConfigured`). |
| `GET /api/models` | UI model catalog and limits. |
| `GET /api/presets` | Proxied, paginated live Ads preset catalog. |
| `POST /api/uploads` | Raw image body (`Content-Type: image/jpeg\|png\|webp\|gif`, `X-Filename` URL-encoded, ≤ 10 MB) → `{ id, url, contentType, size, filename }`. |
| `POST /api/jobs` | Body `{ model: "<model key>", input: { … } }`, optional `Idempotency-Key` header → `202 { job }` (or `200 { job, reused: true }`). |
| `GET /api/jobs?limit=60&kind=image\|video` | Recent jobs, newest first. |
| `GET /api/jobs/:id` | Job detail; refreshes pending jobs from Higgsfield (throttled to 2 s). |
| `POST /api/jobs/:id/cancel` | Cancels a queued request at Higgsfield; returns `409` if already started. |
| `POST /api/webhooks/higgsfield` | Optional signed webhook receiver. |
| `GET /media/:id` | Serves R2 uploads/outputs with `Range`, `ETag`, `HEAD` and `?download=1`. |
| `DELETE /api/jobs/:id` | Not implemented — see [Cleanup](#cleanup--retention). |

Job status values: `queued`, `in_progress`, `completed`, `failed`, `nsfw`, `canceled`.
Errors use `{ error, code?, field? }`; upstream `401` is mapped to `502` (so it isn't confused with
the studio gate), `403` insufficient balance to `402`, and `429` passes through `Retry-After`.

---

## Pricing & retention notes

From the Higgsfield docs read for this build:

- **Marketing Studio Image 2.5 Sunburst** — per 1M tokens: text input $5, cached text input $1.25,
  text output $10; image input $8, cached image input $2, image output $30. Final cost uses actual
  token usage and standard credit rounding; the initial charge is an estimate reconciled on
  completion. Public examples (low quality, no references, no enhancement): ~$0.0126 (1K, 21:9),
  ~$0.0162 (1K, auto or 1:1), ~$0.0222 (2K, auto or 1:1). Prompt length, references, resolution and
  quality change the final cost.
- **Preset enhancement** uses the same token rates — no separate enhancement surcharge.
- **Failed and NSFW requests are not charged** (reserved amounts are refunded). **Canceled queued
  requests are refunded.**
- **Higgsfield output retention is 7 days by default**; responses include `expires_at`. This app
  copies outputs into your R2 bucket on completion so they outlive that window.
- `Authorization: Key KEY_ID:KEY_SECRET`; legacy `hf-api-key` / `hf-secret` headers exist but are not
  used here.
- Rate limits: concurrency-based on the account; queue full returns `429` with `Retry-After`
  (`account_queue_full`). The UI surfaces the retry hint and the Worker passes `Retry-After` through.

---

## Cleanup & retention

- **R2**: Objects live until you delete them. Consider adding an R2 lifecycle rule to expire
  `uploads/` and/or `outputs/` after your preferred window (e.g. 30 days). Media URLs are served by
  the Worker from the `media` table.
- **D1**: Jobs are kept for history; you can periodically delete old `jobs` rows and their `media`
  rows/R2 objects. Deleting a job row alone leaves R2 objects orphaned.
- **Higgsfield**: With default 7-day retention, files expire automatically; `DELETE
  /requests/{request_id}` could be called after archiving if you want Higgsfield to drop data earlier.

---

## Security notes

- `HF_API_KEY` is only ever read from Worker secrets on the server; it is never returned by the API
  or embedded in the front end.
- Set `APP_ACCESS_KEY` before deploying publicly. For stronger protection, also put **Cloudflare
  Access** in front of the Worker (Zero Trust free tier for up to 50 users) and/or remove the public
  `workers.dev` route in favour of a custom domain behind Access.
- Uploaded media and archived outputs are served publicly by unguessable IDs because Higgsfield must
  be able to fetch uploaded `image_urls` at generation time. Do not upload sensitive material.
- The access key is stored in `sessionStorage` for the browser tab. Clear it by closing the tab or
  using the **Access key** button to change it.
- Webhook deliveries are signature-verified; requests without a valid `v1` signature are rejected.
- This is a single-studio app (no multi-user accounts or per-user quotas). Add auth/quota checks
  before sharing a deployment with untrusted users — every generation spends your Higgsfield credits.

---

## Tests

```bash
npm test
# or
node --test test/*.test.js
```

45 tests cover:

- strict validation for all 5 model workflows and enhanced-image constraints,
- Higgsfield request/error mapping, preset pagination and cursor-cycle guard,
- Standard Webhooks signing/verification (including stale timestamps and tampered bodies),
- Worker routes end-to-end against in-memory D1/R2/fetch fakes: uploads, media range requests, job
  creation, idempotency dedupe, polling throttle, output archiving + fallback, cancellation, upstream
  errors, webhook finalization/dedupe/rejection, and Cron reconciliation.

No live Higgsfield calls or Cloudflare deploys were made here (no `HF_API_KEY` / Cloudflare
credentials were provided in this environment). Deploying and generating against your account is the
final verification step.

---

## Higgsfield docs used

- Marketing Studio Image (GPT Image 2.5 Sunburst) model doc:
  `https://dash.higgsfield.ai/models/marketing-studio/image/sunburst/llms.txt`
- Shared docs: `https://docs.higgsfield.ai/docs/llms.txt` →
  `authentication`, `concepts/requests`, `concepts/polling`, `how-to/webhooks`, `concepts/file-uploads`,
  `concepts/idempotency`, `concepts/errors`, `concepts/rate-limits`, `concepts/billing-and-retention`,
  `enterprise/data-retention`, `api-reference/headers`, `api-reference/requests/*`.
- Video models:
  - `https://docs.higgsfield.ai/docs/models/seedance-2/text-to-video.md`
  - `https://docs.higgsfield.ai/docs/models/seedance-2/image-to-video.md`
  - `https://docs.higgsfield.ai/docs/models/seedance-2-5/text-to-video.md`
  - `https://docs.higgsfield.ai/docs/models/seedance-2-5/image-to-video.md`
- Cloudflare: Workers limits (`/workers/platform/limits/`), pricing, Static Assets binding,
  Wrangler configuration, R2 Workers API reference and usage (ranged reads / known-length streams).

## Adding another model

1. Add an entry to `MODELS` in `src/models.js` with `endpointId`, `kind`, `mode`, `prompt`, `controls`
   and any `special` / `imageInput` blocks.
2. Add it to a mode's `models` array in `MODES` (or add a new mode).
3. Validation and UI controls are schema-driven; images vs. videos are inferred from `kind`.
4. Add a test case in `test/models.test.js` and submit through `/api/jobs`.
