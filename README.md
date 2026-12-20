# Sunburst Studio

A mobile-first web studio that exposes **every Higgsfield image and video workflow** —
**109 documented workflows** (21 image, 88 video across 42 model families) — through one
schema-driven interface, designed to run entirely on the **Cloudflare free tier** (Workers + Static
Assets + D1 + R2 + Cron Trigger).

Everything runs server-side on Cloudflare; the Higgsfield API key never reaches the browser.

---

## What it does

- **Complete Higgsfield catalog**
  - 21 image workflows: SOUL, SOUL V2, SOUL Cinema, Soul ID character training, Marketing Studio
    Image (2.0 Alpha, 2.5 Flare, 2.5 Sunburst), Ads Studio, Grok Image 2.0, Recraft V4.1 (4 variants),
    Qwen Image 3 (text-to-image / edit), Ideogram 4.0, Z-Image Turbo, and **Kling Image 4.0**
    (text-to-image, text-to-image series, image edit, image edit series at 2K/4K/8K).
  - 88 video workflows: Genjutsu (motion transfer / object swap / restyle), Seedance 2.0 and 2.5
    (text / image / reference / edit / extend), **Kling 4.0** (text-to-video, image-to-video with
    middle/end frames, reference-to-video, video edit; 3–30s, 720p/1080p/4K, SDR/HDR),
    **Kling 4.0 Flash** (all four workflows, 3–20s at 720p), Kling 4.5 Preview, Kling 2.5 Turbo,
    Kling 2.6, Kling 3.0, Kling motion control, Kling O3, Kling Omni, Happy Horse 1.0 / 1.1, Happy
    Wan, Happy Wan Prime, Wan 3.0 / 3.0 Prime, Wan 2.6 / 2.7, Cinema Studio 4.0, LTX-2.5, MiniMax
    H3, Hailuo 2.3, PixVerse V6 and Grok Imagine Video 1.5.
  - Searchable, filterable model picker (All / Image / Video) with popular quick picks and 109
    workflow entries grouped by family.
- **Schema-driven forms**
  - Controls are generated from each workflow's documented *Complete JSON schema*: prompts, selects,
    numbers, toggles, media URL upload/paste fields, repeatable URL lists, RGB palette pickers, Kling
    multi-shot prompts, element lists, and Soul ID training image lists.
  - Required fields and documented defaults are applied automatically; const fields are filled
    silently; unknown fields are rejected; rare optional parameters live under **Show more settings**
    so the form stays compact on mobile.
  - Per-model usage notes and links to the official API docs.
- **Special workflow support**
  - **Marketing Studio presets** (2.0 Alpha / 2.5 Flare / 2.5 Sunburst): toggle preset enhancement,
    load the live visible Ads preset catalog (cursor pagination), require 1 product image + optional
    model reference image, and enforce `enhance_prompt` rules.
  - **Genjutsu Restyle**: loads the live Restyle style catalog with previews and submits the chosen
    `preset_id`.
  - **Soul ID training**: submits to `POST /v1/custom-references`, polls
    `GET /v1/custom-references/{id}` (mapping `not_ready` / `queued` / `in_progress` / `completed` /
    `failed`), surfaces the finished character reference ID, archives its thumbnail, and offers
    **Use in SOUL** to prefill `custom_reference_id` on the matching SOUL workflow.
- **Studio workflow**
  - Async submit with `Idempotency-Key` (safe retries), live status polling with backoff, queued
    cancellation, and clear handling of `failed`, `nsfw` and `canceled`.
  - Outputs are auto-archived into your own **R2** bucket before Higgsfield's 7-day retention
    expires, with temporary remote URL fallback if archiving fails.
  - Library and recent history persisted in **D1**, with image/video filters and one-click
    **Animate** for generated images (loads them into Seedance 2.5 image-to-video).
  - Optional **webhook** path with Standard Webhooks signature verification, plus a **Cron Trigger**
    reconciler as the always-on fallback when no webhook secret is configured.
  - **Account usage & per-generation price estimates**: a summary bar shows Higgsfield API spend over
    the last 30 days from `GET /models/usage`; the usage dialog adds completed-generation count,
    average cost, a daily spend chart and a spend-by-model breakdown. Higgsfield does not expose the
    remaining prepaid balance through its public API, so the UI clearly links to Higgsfield Console
    Billing for that. Each form also shows a live **Estimated cost** from
    `POST /estimate/{model}` (debounced, cached, with refresh); incomplete forms show what is missing,
    numeric quotes show the USD estimate, models whose estimate endpoint returns only a pricing
    description (e.g. Sunburst, Kling 4.0) show **Pricing only** with an expandable Higgsfield pricing
    note, and Soul ID training reports that estimates are unavailable.
  - **Access-key login + admin key manager**: the key dialog has an explicit **Save key** button
    with a **Remember on this device** toggle (localStorage vs sessionStorage) and a **Forget saved
    key** action. `ADMIN_ACCESS_KEY` is a bootstrap admin key that can generate content *and* create
    member or admin keys for others, set expiry and revoke them. Generated keys are shown once and
    stored only as SHA-256 hashes in D1. Members can generate content but cannot manage keys.
- **Mobile-first UI**
  - Two-row sticky header on phones: brand/status row plus a docked **Create / Library** switch.
    No floating bottom pill overlapping content (and no fixed-position descendants inside a
    `backdrop-filter` container).
  - Horizontal overflow guards: `overflow-x: clip` on the root (with a hidden fallback),
    `min-width: 0` / `max-width: 100%` on every grid/flex wrapper so nowrap scrollers (prompt ideas,
    hero chips, long model labels) stay inside their containers, and `minmax(0, 1fr)` mobile grid
    tracks.
  - Safe-area insets (`viewport-fit=cover`), 16px form controls (prevents iOS focus zoom), ≥ 42px
    touch targets, two-column settings grid, bottom-sheet model catalog on phones, horizontally
    swipeable prompt ideas, touch-visible **Animate** button, and keyboard dismissal before scrolling
    to results.

---

## Catalog generation

The catalog is generated from the official Higgsfield docs:

- `https://docs.higgsfield.ai/docs/models/image-generation.md`
- `https://docs.higgsfield.ai/docs/models/video-generation.md`
- `https://open.higgsfield.ai/models/...` for the newer **Kling 4.0**, **Kling 4.0 Flash** and
  **Kling Image 4.0** workflows (not yet listed in the docs index).
- Each linked family page → its workflow pages → each workflow's **Endpoint ID**, usage notes and
  **Complete JSON schema**.

Files:

- `scripts/hf-models-raw.json` — parsed source data for all 109 workflows.
- `scripts/build-catalog.mjs` — normalizes names/providers/features and writes the generated module.
- `src/model-catalog.generated.js` — generated catalog imported by the Worker.

Rebuild after refreshing the raw docs data:

```bash
npm run catalog:build
```

Validation and UI metadata are derived from each workflow's schema in `src/models.js`:
defaults filled, `const` fields inserted, `$ref`/nullable `anyOf` resolved, enums/numbers/strings/
arrays/objects validated, URL and UUID formats checked, and cross-field Marketing Studio preset
rules enforced.

---

## Architecture

```
Browser (static assets, served free)
   │  X-App-Key (optional)
   ▼
Cloudflare Worker ──────────────► Higgsfield API  (Authorization: Key KEY_ID:KEY_SECRET)
   │  POST /api/jobs                 POST /<model endpoint>?hf_webhook=…   (Idempotency-Key)
   │  GET  /api/jobs/:id             GET  status_url (or /v1/custom-references/{id})
   │  POST /api/jobs/:id/cancel      POST cancel_url
   │  GET  /api/presets              GET /marketing-studio/image/presets
   │  GET  /api/presets?catalog=…    GET /models/higgsfield/genjutsu/restyle/v1.0/presets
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
- Media bytes stream through R2. Video uploads (≤ 95 MB) stream directly into R2 with a required
  `Content-Length`; images (≤ 10 MB) and audio (≤ 25 MB) are buffered. Output downloads reuse
  `Content-Length` streams when available, staying inside the 128 MB isolate limit.
- Output URLs are archived to R2 while Higgsfield still keeps them; expired remote URLs are kept only
  as a labelled fallback.
- Idempotency keys are generated per intended generation, kept for ambiguous retry recovery, and
  enforced unique in D1 so a retried `POST /api/jobs` returns the original job.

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
│   ├── index.html               # app shell + catalog dialog + access-key dialog
│   ├── styles.css               # warm ink / sunburst visual system + mobile rules
│   ├── app.js                   # schema-driven vanilla ES module front-end
│   └── favicon.svg
├── src/
│   ├── worker.js                # fetch + scheduled handlers, D1/R2, webhooks, media proxy
│   ├── models.js                # 109-model registry, UI metadata, JSON-schema validation
│   ├── higgsfield.js            # API calls, presets, Soul ID lifecycle, webhook verification
│   └── model-catalog.generated.js  # auto-generated from scripts/hf-models-raw.json
├── scripts/
│   ├── hf-models-raw.json       # parsed workflow endpoints, schemas and usage notes
│   └── build-catalog.mjs        # catalog builder
├── migrations/
│   ├── 0001_init.sql             # D1 schema (jobs, media, webhook_events)
│   └── 0002_access_keys.sql      # D1 schema (hashed access keys)
├── test/
│   ├── helpers.js               # in-memory D1 / R2 / fetch fakes + webhook signer
│   ├── models.test.js           # all 109 workflows: schema, UI metadata, validation
│   ├── higgsfield.test.js
│   └── worker.test.js           # routes, presets, Soul ID, Restyle, uploads, webhooks, cron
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
> reach. For real generations that include uploaded media, deploy to a public
> `https://*.workers.dev` or custom domain first (or paste already-public media URLs).

---

## Deploy to Cloudflare

```bash
# One-time: apply schema to the remote D1 database
npx wrangler d1 migrations apply sunburst-studio --remote

# Secrets (server-side only — never put these in the browser or source control)
npx wrangler secret put HF_API_KEY          # KEY_ID:KEY_SECRET
npx wrangler secret put ADMIN_ACCESS_KEY    # bootstrap admin key (generate content + keys)

# Optional: legacy shared studio key, accepted with member permissions when ADMIN_ACCESS_KEY is set
npx wrangler secret put APP_ACCESS_KEY

# Optional: enables instant signed webhooks (see below)
npx wrangler secret put HF_WEBHOOK_SECRET   # whsec_... from Higgsfield Console → Settings

npm run deploy
```

`wrangler.jsonc` defines one Cron Trigger (`* * * * *`) and the `HF_API_BASE` var
(`https://api.higgsfield.ai`).

### Optional webhook acceleration

- When `HF_WEBHOOK_SECRET` is set **and** the request origin is HTTPS, standard generation
  submissions include `?hf_webhook=https://<your-origin>/api/webhooks/higgsfield`.
- The Worker verifies `webhook-id`, `webhook-timestamp` (5-minute tolerance) and `webhook-signature`
  (`v1,<base64>` HMAC-SHA256 over `{id}.{timestamp}.{raw body}`) before trusting any payload.
- Deliveries are deduplicated in `webhook_events` by `webhook-id`; unknown `request_id`s return `503`
  so Higgsfield retries until the local job insert is visible.
- Without the secret, webhooks are not requested; open browser tabs poll every few seconds and the
  Cron Trigger finishes jobs in the background. Soul ID training always uses status polling.

### Environment variables / secrets

| Name | Required | Purpose |
| --- | --- | --- |
| `HF_API_KEY` | yes | Higgsfield credential `KEY_ID:KEY_SECRET` (sent as `Authorization: Key …`). `HF_KEY` / `HF_CREDENTIALS` are accepted as fallbacks. |
| `ADMIN_ACCESS_KEY` | yes | Bootstrap admin key. It can generate content **and** create/revoke access keys via the **Keys** tab. Keep it private. |
| `APP_ACCESS_KEY` | optional | Legacy shared key. When `ADMIN_ACCESS_KEY` is set it is accepted as a **member** key (content only); if no admin secret exists it acts as the admin fallback. |
| `HF_WEBHOOK_SECRET` | optional | Standard Webhooks signing secret from Higgsfield Console → Settings (`whsec_…`). |
| `HF_API_BASE` | no | Defaults to `https://api.higgsfield.ai`. |
| `DB` | binding | D1 database binding (jobs, media, `access_keys`). |
| `MEDIA` | binding | R2 bucket binding. |
| `ASSETS` | binding | Static assets binding. |

---

## API reference (studio backend)

All `/api/*` routes except `/api/health` and `/api/webhooks/higgsfield` require `X-App-Key` (or
`Authorization: Bearer <key>`). Admin routes additionally require an admin-role key; member keys
receive `403 { code: "admin_required" }`. Generated keys use `sbm_…` (member) or `sba_…` (admin)
prefixes, expire optionally, and can be revoked instantly.

| Method & path | Description |
| --- | --- |
| `GET /api/health` | Public config status (`configured`, `storageReady`, `accessKeyRequired`, `adminKeyConfigured`, `webhookConfigured`). |
| `GET /api/auth/me` | Returns the caller's `{ role: "admin"\|"member", label, keyId, kind }`. |
| `GET /api/admin/keys` | **Admin only.** List generated keys (label, prefix, role, status, expiry, last used, creator) and bootstrap notes. Secrets/hashes are never returned. |
| `POST /api/admin/keys` | **Admin only.** Body `{ label, role?: "member"\|"admin", expiresInDays?: 1–3650\|null }` → `201 { key, secret }`; `secret` is shown only in this response. |
| `POST /api/admin/keys/:id/revoke` | **Admin only.** Revokes a generated key immediately (cannot revoke the key currently in use). |
| `GET /api/usage?days=30&refresh=1` | Account usage analytics from Higgsfield `GET /models/usage`: total spend USD, completed generations, average cost, daily series and per-model breakdown. 30 s in-memory cache; `refresh=1` bypasses it. Includes `balanceAvailable: false` plus a note pointing to Console Billing. |
| `POST /api/estimate` | Validates `{ model, input }` then proxies `POST /estimate/{model}`; returns `{ available: true, usd, credits, discount, type, currency }` or `{ available: false, reason }` (e.g. Soul ID training). Does not charge credits. |
| `GET /api/models` | Full UI catalog: 109 workflows with prompt metadata, normalized field descriptors, notes and features. |
| `GET /api/presets` | Proxied, paginated live Marketing Studio Ads preset catalog. |
| `GET /api/presets?catalog=genjutsu-restyle` | Proxied live Genjutsu Restyle style catalog. |
| `POST /api/uploads` | Raw media body (`image/jpeg|png|webp|gif` ≤ 10 MB, `video/mp4` ≤ 95 MB with Content-Length, `audio/wav|x-wav|mpeg|mp3` ≤ 25 MB; `X-Filename` URL-encoded) → `{ id, url, contentType, size, filename }`. |
| `POST /api/jobs` | Body `{ model: "<workflow key>", input: { … } }`, optional `Idempotency-Key` header → `202 { job }` (or `200 { job, reused: true }`). |
| `GET /api/jobs?limit=60&kind=image\|video` | Recent jobs, newest first. |
| `GET /api/jobs/:id` | Job detail; refreshes pending jobs from Higgsfield (throttled to 2 s). |
| `POST /api/jobs/:id/cancel` | Cancels a queued request at Higgsfield; returns `409` if already started or not cancelable (e.g. Soul ID training). |
| `POST /api/webhooks/higgsfield` | Optional signed webhook receiver. |
| `GET /media/:id` | Serves R2 uploads/outputs with `Range`, `ETag`, `HEAD` and `?download=1`. |

Job status values: `queued`, `in_progress`, `completed`, `failed`, `nsfw`, `canceled`.
Errors use `{ error, code?, field? }`; upstream `401` is mapped to `502` (so it isn't confused with
the studio gate), `403` insufficient balance to `402`, and `429` passes through `Retry-After`.

Model keys are the workflow endpoint IDs (e.g. `bytedance/seedance-2.5/text-to-video`,
`marketing-studio/image/sunburst`, `kling-video/v3.0/pro/text-to-video`), except Soul ID training
which uses `soul-id/create-character`. Legacy keys from the original 5-model version
(`image-sunburst`, `seedance-2-text`, …) still resolve.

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
- **Soul ID character training** returns a character reference (`id`, `status`, `thumbnail_url`, …)
  rather than generated images; poll `GET /v1/custom-references/{id}` until `completed`, then pass
  its `id` as `custom_reference_id` to SOUL, SOUL V2 or SOUL Cinema.
- **Price estimates** come from `POST /estimate/{model}` with the same JSON body as the generation
  request. They are estimates, not fixed charges: the initial charge is reconciled against actual
  usage on completion, and failed/NSFW/canceled requests are refunded.
- **Remaining account balance** is not exposed by the Higgsfield public API (as of the docs and live
  checks in Dec 2026). The app shows API spend analytics from `GET /models/usage` and links to
  Higgsfield Console Billing for the real prepaid balance; usage analytics is not a billing record
  and can lag behind the invoice.
- Rate limits: concurrency-based on the account; queue full returns `429` with `Retry-After`
  (`account_queue_full`). The UI surfaces the retry hint and the Worker passes `Retry-After` through.
- Other models have their own published pricing, credit costs and limits in the Higgsfield Console;
  check each model page before generating expensive video runs.

---

## Cleanup & retention

- **R2**: Objects live until you delete them. Consider an R2 lifecycle rule to expire `uploads/`
  and/or `outputs/` after your preferred window (e.g. 30 days).
- **D1**: Jobs are kept for history; periodically delete old `jobs` rows with their `media` rows and
  R2 objects. Deleting a job row alone leaves R2 objects orphaned.
- **Higgsfield**: With default 7-day retention, files expire automatically; `DELETE
  /requests/{request_id}` could be called after archiving if you want Higgsfield to drop data earlier.

---

## Security notes

- `HF_API_KEY` is only ever read from Worker secrets on the server; it is never returned by the API
  or embedded in the front end.
- Generated keys are stored only as SHA-256 hashes in `access_keys`; the plaintext is returned once
  at creation. Revoked or expired keys are rejected immediately.
- Set `ADMIN_ACCESS_KEY` before deploying. Generated member keys are intended for collaborators who
  should generate content but not manage keys. For stronger protection, also put **Cloudflare
  Access** in front of the Worker and/or remove the public `workers.dev` route in favour of a custom
  domain behind Access.
- Uploaded media and archived outputs are served publicly by unguessable IDs because Higgsfield must
  be able to fetch uploaded URLs at generation time. Do not upload sensitive material.
- With **Remember on this device** enabled the access key is saved in `localStorage`; unchecked it
  lives only in `sessionStorage` for the tab. Use **Forget saved key** to remove it.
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

66 tests cover:

- full 109-workflow catalog presence, UI field types, features and strict schema validation — including
  minimal valid input checks for every workflow;
- Marketing Studio preset rules across all three variants, Seedance, Soul ID nested `input_images`,
  Recraft RGB palettes, Kling multi-prompt/elements, const fields and UUID normalization;
- Kling 4.0 / 4.0 Flash / Kling Image 4.0: 4K and HDR rules, frame limits (8 middle frames), reference
  requirements (images, videos, elements), integer element-ID lists, Flash 720p/20s limits, series
  amounts and image edit reference limits;
- Higgsfield request/error mapping, preset pagination, Restyle presets and Soul ID lifecycle;
- price estimates (`/api/estimate` proxy, USD response, validation errors, unavailable models/Soul
  ID) and usage analytics (`/api/usage` aggregation, per-model breakdown, 30 s cache and refresh,
  upstream failures, explicit `balanceAvailable: false`);
- Standard Webhooks signing/verification (stale timestamps, tampered bodies, multiple signatures);
- admin access keys: bootstrap admin, legacy member key, member/admin key creation, one-time secret
  delivery, SHA-256 storage, role gates (`403 admin_required`), expiry, self-revoke protection,
  revocation, input validation, and content generation by both roles;
- Worker routes end-to-end against in-memory D1/R2/fetch fakes: image/video/audio uploads, media
  range requests, job creation, idempotency dedupe, polling throttle, output archiving + fallback,
  cancellation, upstream errors, webhook finalization/dedupe/rejection, Soul ID training, Restyle and
  Cron reconciliation.

A separate jsdom smoke test (run during development) exercised the real front-end controller:
boot, catalog dialog (109 entries, filters, search), model switching, form rendering for Seedance /
Soul ID / Restyle / Kling / Kling 4.0 / Kling Image 4.0, exact payload submission, repeatable
number-ID lists, preset loading, the Save-key/remember flow, admin key creation/copy/revoke,
member-role UI gating, account usage bar/dialog, and live price-estimate states (ready, incomplete,
Soul ID unavailable).

No live Higgsfield generations were executed during development (no `HF_API_KEY` available in that
environment). Deploying and generating against your account is the final verification step.

---

## Higgsfield docs used

- Model indexes:
  - `https://docs.higgsfield.ai/docs/models/image-generation.md`
  - `https://docs.higgsfield.ai/docs/models/video-generation.md`
  - `https://docs.higgsfield.ai/docs/models.md`
- Model & workflow pages: 39 family pages and 97 workflow pages under
  `https://docs.higgsfield.ai/docs/models/…` (each workflow's Endpoint ID, usage notes and Complete
  JSON schema were parsed into `scripts/hf-models-raw.json`), plus 12 newer workflows at
  `https://open.higgsfield.ai/models/`:
  `kling-video/v4.0/{text-to-video,image-to-video,reference-to-video,video-edit}`,
  `kling-video/v4.0-flash/{text-to-video,image-to-video,reference-to-video,video-edit}` and
  `kling-image/v4.0/{text-to-image,text-to-image/series,edit,edit/series}`.
- Shared docs: `https://docs.higgsfield.ai/docs/llms.txt` → `authentication`, `concepts/requests`,
  `concepts/polling`, `how-to/webhooks`, `concepts/file-uploads`, `concepts/idempotency`,
  `concepts/errors`, `concepts/rate-limits`, `concepts/billing-and-retention`,
  `enterprise/data-retention`, `api-reference/headers`, `api-reference/requests/*`.
- Soul ID character training (`/docs/models/soul-id/create-character.md`) and Genjutsu Restyle style
  catalogs (`/docs/models/genjutsu/restyle.md`) required custom non-standard lifecycle handling.
- Cloudflare: Workers limits, pricing, Static Assets binding, Wrangler configuration, R2 Workers API
  reference and usage (ranged reads / known-length streams).

## Adding or refreshing models

1. Refresh `scripts/hf-models-raw.json` from the docs index (family pages → workflow pages → Complete
   JSON schema, endpoint ID, usage notes).
2. Run `npm run catalog:build` to regenerate `src/model-catalog.generated.js`.
3. Validation, normalized UI fields and the model picker update automatically from the schema.
4. Add workflow-specific special handling only if a model has a non-standard lifecycle (as done for
   Marketing Studio presets, Genjutsu Restyle presets and Soul ID training).
