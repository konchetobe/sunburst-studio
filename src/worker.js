/**
 * Sunburst Studio — Cloudflare Worker backend.
 *
 * Bindings (see wrangler.jsonc):
 *   DB              D1 database   (jobs + media metadata)
 *   MEDIA           R2 bucket     (uploaded references + archived outputs)
 *   ASSETS          static assets (public/)
 *   HF_API_KEY      secret        (Higgsfield KEY_ID:KEY_SECRET)
 *   HF_WEBHOOK_SECRET secret      (optional, Standard Webhooks signing secret)
 *   APP_ACCESS_KEY  secret        (optional access gate for the studio UI/API)
 *   HF_API_BASE     var           (optional, defaults to https://api.higgsfield.ai)
 */

import {
  ALL_STATUSES,
  getModel,
  PENDING_STATUSES,
  publicModels,
  TERMINAL_STATUSES,
  validateModelInput,
  ValidationError,
} from "./models.js";
import {
  cancelRequest,
  extractArtifacts,
  fetchAllPresets,
  fetchRestylePresets,
  getApiKey,
  getRequestStatus,
  hfRequest,
  HiggsfieldError,
  submitGeneration,
  verifyWebhookSignature,
} from "./higgsfield.js";

const MB = 1024 * 1024;
// MIME types accepted by /api/uploads. Images/audio are buffered; videos stream to R2.
const UPLOAD_TYPES = {
  "image/jpeg": { ext: "jpg", kind: "image", maxBytes: 10 * MB },
  "image/png": { ext: "png", kind: "image", maxBytes: 10 * MB },
  "image/webp": { ext: "webp", kind: "image", maxBytes: 10 * MB },
  "image/gif": { ext: "gif", kind: "image", maxBytes: 10 * MB },
  "video/mp4": { ext: "mp4", kind: "video", maxBytes: 95 * MB },
  "audio/wav": { ext: "wav", kind: "audio", maxBytes: 25 * MB },
  "audio/x-wav": { ext: "wav", kind: "audio", maxBytes: 25 * MB },
  "audio/mpeg": { ext: "mp3", kind: "audio", maxBytes: 25 * MB },
  "audio/mp3": { ext: "mp3", kind: "audio", maxBytes: 25 * MB },
};
const REFRESH_MIN_MS = 2000;
const CRON_BATCH_SIZE = 8;
const JSON_HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
};

// ----------------------------------------------------------------- helpers

function jsonResponse(payload, status = 200, headers = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...JSON_HEADERS, ...headers },
  });
}

function errorResponse(status, message, extra = {}, headers = {}) {
  const payload = { error: message, ...extra };
  for (const key of Object.keys(payload)) {
    if (payload[key] === undefined) delete payload[key];
  }
  return jsonResponse(payload, status, headers);
}

function parseJson(value, fallback) {
  if (!value) return fallback;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MEDIA_ID_RE = /^[A-Za-z0-9_-]{1,120}$/;
const IDEMPOTENCY_RE = /^[\x21-\x7E]{1,255}$/;

function isUuid(value) {
  return typeof value === "string" && UUID_RE.test(value);
}

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function bytesEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a[i] ^ b[i];
  return diff === 0;
}

async function timingSafeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const enc = new TextEncoder();
  const [da, db] = await Promise.all([
    crypto.subtle.digest("SHA-256", enc.encode(a)),
    crypto.subtle.digest("SHA-256", enc.encode(b)),
  ]);
  return bytesEqual(new Uint8Array(da), new Uint8Array(db)) && a.length === b.length;
}

function getProvidedKey(request) {
  let provided = request.headers.get("X-App-Key");
  if (!provided) {
    const auth = request.headers.get("Authorization") || "";
    if (auth.startsWith("Bearer ")) provided = auth.slice(7);
  }
  if (!provided) return "";
  return provided.trim();
}

async function sha256Hex(value) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function randomKey(role) {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  const token = btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  return `${role === "admin" ? "sba" : "sbm"}_${token}`;
}

/**
 * Resolve the caller's access key in this order:
 *  1. ADMIN_ACCESS_KEY secret → bootstrap admin (can generate content + keys)
 *  2. APP_ACCESS_KEY secret → legacy member when ADMIN_ACCESS_KEY exists, or admin fallback otherwise
 *  3. SHA-256 hashed generated key stored in D1 access_keys
 */
async function authenticate(request, env) {
  const provided = getProvidedKey(request);
  if (!provided) return null;
  const adminSecret = String(env.ADMIN_ACCESS_KEY || "").trim();
  const legacySecret = String(env.APP_ACCESS_KEY || "").trim();

  if (adminSecret && (await timingSafeEqual(provided, adminSecret))) {
    return { role: "admin", keyId: "bootstrap-admin", label: "Admin key", kind: "bootstrap" };
  }
  if (legacySecret) {
    if (adminSecret) {
      if (await timingSafeEqual(provided, legacySecret)) {
        return { role: "member", keyId: "legacy-studio", label: "Legacy studio key", kind: "legacy" };
      }
    } else if (await timingSafeEqual(provided, legacySecret)) {
      return { role: "admin", keyId: "bootstrap-admin", label: "Studio admin key", kind: "legacy-admin" };
    }
  }

  if (!env.DB) return null;
  const hash = await sha256Hex(provided);
  let row;
  try {
    row = await env.DB.prepare("SELECT * FROM access_keys WHERE key_hash = ?").bind(hash).first();
  } catch (err) {
    console.error("Access key lookup failed", err?.message ?? err);
    return null;
  }
  if (!row || row.revoked_at) return null;
  const now = Date.now();
  if (row.expires_at !== null && row.expires_at !== undefined && row.expires_at <= now) return null;
  if (!row.last_used_at || now - row.last_used_at > 60_000) {
    try {
      await env.DB.prepare("UPDATE access_keys SET last_used_at = ? WHERE id = ?")
        .bind(now, row.id)
        .run();
    } catch {
      /* non-fatal */
    }
  }
  return {
    role: row.role === "admin" ? "admin" : "member",
    keyId: row.id,
    label: row.label,
    kind: "generated",
  };
}

function serializeAccessKey(row, auth) {
  const now = Date.now();
  const status = row.revoked_at
    ? "revoked"
    : row.expires_at && row.expires_at <= now
      ? "expired"
      : "active";
  return {
    id: row.id,
    label: row.label,
    prefix: row.key_prefix,
    role: row.role === "admin" ? "admin" : "member",
    createdAt: row.created_at,
    createdBy: row.created_by ?? null,
    createdByLabel: row.created_by_label ?? null,
    expiresAt: row.expires_at ?? null,
    lastUsedAt: row.last_used_at ?? null,
    revokedAt: row.revoked_at ?? null,
    status,
    current: Boolean(auth?.keyId && row.id === auth.keyId),
  };
}

let usageCache = null;

function roundUsd(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.round(n * 1e6) / 1e6;
}

async function handleUsage(env, url) {
  if (!getApiKey(env)) {
    return errorResponse(503, "Higgsfield API credentials are not configured.", { code: "missing_credentials" });
  }
  const daysRaw = Number(url.searchParams.get("days") || "30");
  const days = Number.isInteger(daysRaw) && daysRaw >= 1 && daysRaw <= 31 ? daysRaw : 30;
  const force = url.searchParams.get("refresh") === "1";
  const now = Date.now();
  if (!force && usageCache && usageCache.days === days && now - usageCache.at < 30_000) {
    return jsonResponse(usageCache.data);
  }
  const startDate = new Date(now - days * 86_400_000);
  const endDate = new Date(now);
  const params = new URLSearchParams({
    start: startDate.toISOString(),
    end: endDate.toISOString(),
    timeframe: "day",
    limit: "100",
  });
  try {
    const data = await hfRequest(env, "GET", `/models/usage?${params.toString()}`);
    const series = Array.isArray(data?.time_series) ? data.time_series : [];
    const byModelMap = new Map();
    const points = [];
    let spent = 0;
    let generations = 0;
    for (const bucket of series) {
      let bucketCost = 0;
      for (const item of bucket?.results || []) {
        const cost = Number(item.cost) || 0;
        const quantity = Number(item.quantity) || 0;
        bucketCost += cost;
        spent += cost;
        generations += quantity;
        const key = String(item.model || "unknown");
        const entry =
          byModelMap.get(key) || {
            model: key,
            label: getModel(key)?.label || key,
            costUsd: 0,
            generations: 0,
            unit: item.unit || "generation",
            currency: item.currency || "USD",
          };
        entry.costUsd += cost;
        entry.generations += quantity;
        byModelMap.set(key, entry);
      }
      if (bucket && bucket.bucket) {
        points.push({ bucket: String(bucket.bucket), costUsd: roundUsd(bucketCost) });
      }
    }
    const byModel = Array.from(byModelMap.values())
      .map((entry) => ({
        ...entry,
        costUsd: roundUsd(entry.costUsd),
        generations: Math.round(entry.generations * 1000) / 1000,
      }))
      .sort((a, b) => b.costUsd - a.costUsd);
    points.sort((a, b) => a.bucket.localeCompare(b.bucket));
    const totalGenerations = Math.round(generations * 1000) / 1000;
    const payload = {
      available: true,
      days,
      start: startDate.toISOString(),
      end: endDate.toISOString(),
      currency: "USD",
      spentUsd: roundUsd(spent),
      generations: totalGenerations,
      averageUsd: totalGenerations > 0 ? roundUsd(spent / totalGenerations) : null,
      byModel,
      timeSeries: points,
      fetchedAt: now,
      source: "Higgsfield GET /models/usage",
      balanceAvailable: false,
      balanceNote:
        "Higgsfield's API does not expose the remaining prepaid balance. Check Billing in Higgsfield Console.",
    };
    usageCache = { days, at: now, data: payload };
    return jsonResponse(payload);
  } catch (err) {
    if (err instanceof HiggsfieldError) return hfErrorResponse(err);
    throw err;
  }
}

async function handleEstimate(request, env) {
  let body;
  try {
    body = await request.json();
  } catch {
    return errorResponse(400, "Request body must be valid JSON.", { code: "invalid_json" });
  }
  if (!isPlainObject(body)) {
    return errorResponse(400, "Request body must be a JSON object.", { code: "invalid_body" });
  }
  const model = getModel(body.model);
  if (!model) return errorResponse(400, `Unknown model: ${String(body.model)}`, { field: "model" });
  let input;
  try {
    input = validateModelInput(model.key, body.input ?? {});
  } catch (err) {
    if (err instanceof ValidationError) {
      return errorResponse(400, err.message, { field: err.field, code: "validation_error" });
    }
    throw err;
  }
  if (model.feature === "custom-reference") {
    return jsonResponse({
      available: false,
      reason: "Price estimates are not available for Soul ID character training.",
    });
  }
  if (!getApiKey(env)) {
    return errorResponse(503, "Higgsfield API credentials are not configured.", { code: "missing_credentials" });
  }
  try {
    const data = await hfRequest(env, "POST", `/estimate/${model.endpointId}`, { body: input });
    if (data && data.usd !== undefined && data.usd !== null && String(data.usd) !== "") {
      return jsonResponse({
        available: true,
        usd: String(data.usd),
        credits: data.credits ?? null,
        discount: data.discount ?? null,
        type: data.type ?? "estimate",
        currency: "USD",
      });
    }
    if (data && typeof data.pricing_description === "string" && data.pricing_description.trim()) {
      return jsonResponse({
        available: false,
        type: data.type || "description",
        reason: "Higgsfield returns pricing details instead of a single numeric quote for this model.",
        pricingDescription: data.pricing_description,
      });
    }
    return jsonResponse({
      available: false,
      reason: "Higgsfield did not return a USD estimate for this request.",
    });
  } catch (err) {
    if (err instanceof HiggsfieldError) {
      if ([404, 405, 423, 501].includes(err.status)) {
        return jsonResponse({ available: false, reason: err.message });
      }
      return hfErrorResponse(err);
    }
    throw err;
  }
}

async function handleAdminKeys(request, env, url, auth, path) {
  if (!env.DB) return errorResponse(503, "Storage bindings are not configured.", { code: "missing_storage" });
  const method = request.method;

  if (path === "/api/admin/keys") {
    if (method === "GET") {
      const result = await env.DB.prepare(
        "SELECT * FROM access_keys ORDER BY created_at DESC LIMIT 200",
      ).all();
      const rows = result.results || [];
      return jsonResponse({
        keys: rows.map((row) => serializeAccessKey(row, auth)),
        bootstrap: {
          adminSecretConfigured: Boolean(String(env.ADMIN_ACCESS_KEY || "").trim()),
          legacyMemberKeyConfigured: Boolean(
            String(env.ADMIN_ACCESS_KEY || "").trim() && String(env.APP_ACCESS_KEY || "").trim(),
          ),
        },
      });
    }
    if (method !== "POST") {
      return errorResponse(405, "Method not allowed.", { code: "method_not_allowed" }, { Allow: "GET, POST" });
    }
    let body;
    try {
      body = await request.json();
    } catch {
      return errorResponse(400, "Request body must be valid JSON.", { code: "invalid_json" });
    }
    if (!isPlainObject(body)) {
      return errorResponse(400, "Request body must be a JSON object.", { code: "invalid_body" });
    }
    const label = String(body.label ?? "").replace(/[\x00-\x1f\x7f]+/g, " ").trim();
    if (!label) return errorResponse(400, "Give this key a label so you can recognize it later.", { field: "label" });
    if (label.length > 60) return errorResponse(400, "Label must be 60 characters or fewer.", { field: "label" });
    const role = body.role === undefined || body.role === null || body.role === "" ? "member" : body.role;
    if (role !== "member" && role !== "admin") {
      return errorResponse(400, "Role must be member or admin.", { field: "role" });
    }
    let expiresAt = null;
    if (body.expiresInDays !== undefined && body.expiresInDays !== null && body.expiresInDays !== "") {
      const days = Number(body.expiresInDays);
      if (!Number.isInteger(days) || days < 1 || days > 3650) {
        return errorResponse(400, "Expiry must be between 1 and 3650 days, or never.", { field: "expiresInDays" });
      }
      expiresAt = Date.now() + days * 86_400_000;
    }

    const secret = randomKey(role);
    const hash = await sha256Hex(secret);
    const id = crypto.randomUUID();
    const now = Date.now();
    await env.DB.prepare(
      `INSERT INTO access_keys (
         id, label, key_hash, key_prefix, role, created_by, created_by_label,
         created_at, expires_at, last_used_at, revoked_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL)`,
    )
      .bind(
        id,
        label,
        hash,
        secret.slice(0, 10),
        role,
        auth.keyId,
        auth.label,
        now,
        expiresAt,
      )
      .run();
    const row = await env.DB.prepare("SELECT * FROM access_keys WHERE id = ?").bind(id).first();
    const key = row
      ? serializeAccessKey(row, auth)
      : {
          id,
          label,
          prefix: secret.slice(0, 10),
          role,
          createdAt: now,
          createdBy: auth.keyId,
          createdByLabel: auth.label,
          expiresAt,
          lastUsedAt: null,
          revokedAt: null,
          status: "active",
          current: false,
        };
    return jsonResponse({ key, secret }, 201);
  }

  const revokeMatch = path.match(/^\/api\/admin\/keys\/([^/]+)\/revoke$/);
  if (revokeMatch) {
    if (method !== "POST") {
      return errorResponse(405, "Method not allowed.", { code: "method_not_allowed" }, { Allow: "POST" });
    }
    const id = decodeURIComponent(revokeMatch[1]);
    if (!isUuid(id)) return errorResponse(404, "Access key not found.", { code: "not_found" });
    const row = await env.DB.prepare("SELECT * FROM access_keys WHERE id = ?").bind(id).first();
    if (!row) return errorResponse(404, "Access key not found.", { code: "not_found" });
    if (row.id === auth.keyId) {
      return errorResponse(400, "You cannot revoke the key you are currently using.", {
        code: "cannot_revoke_current",
      });
    }
    if (!row.revoked_at) {
      const now = Date.now();
      await env.DB.prepare("UPDATE access_keys SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL")
        .bind(now, id)
        .run();
    }
    const fresh = await env.DB.prepare("SELECT * FROM access_keys WHERE id = ?").bind(id).first();
    return jsonResponse({ key: serializeAccessKey(fresh || row, auth) });
  }

  return errorResponse(404, "Not found.", { code: "not_found" });
}

function hfErrorResponse(err) {
  if (!(err instanceof HiggsfieldError)) throw err;
  let status = 502;
  if (err.status === 400 || err.status === 422) status = 400;
  else if (err.status === 429) status = 429;
  else if (err.status === 403) status = 402; // insufficient balance
  else if (err.status === 404) status = 404;
  else if (err.status === 409) status = 409;
  else if (err.status === 423) status = 423;
  else if (err.status === 503) status = 503;
  const headers = {};
  if (err.retryAfter) headers["Retry-After"] = String(err.retryAfter);
  const extra = { upstreamStatus: err.status };
  if (err.code) extra.code = err.code;
  if (err.retryAfter) extra.retryAfter = err.retryAfter;
  if (err.correlationId) extra.correlationId = err.correlationId;
  return errorResponse(status, err.message, extra, headers);
}

function defaultContentType(kind) {
  if (kind === "video") return "video/mp4";
  if (kind === "audio") return "audio/mpeg";
  return "image/jpeg";
}

function extensionFor(contentType, kind) {
  const map = {
    "image/jpeg": "jpg",
    "image/jpg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/gif": "gif",
    "video/mp4": "mp4",
    "video/quicktime": "mov",
    "video/webm": "webm",
    "audio/mpeg": "mp3",
    "audio/wav": "wav",
    "audio/x-wav": "wav",
    "audio/mp4": "m4a",
  };
  if (map[contentType]) return map[contentType];
  if (kind === "video") return "mp4";
  if (kind === "audio") return "mp3";
  return "jpg";
}

// ------------------------------------------------------------- serialization

function readOutputs(row) {
  const raw = parseJson(row.output_json, []);
  return Array.isArray(raw) ? raw : [];
}

function serializeJob(row, origin) {
  const model = getModel(row.model_key);
  const outputs = readOutputs(row)
    .map((item) => {
      if (item.kind === "reference") {
        return {
          kind: "reference",
          reference: item.reference ?? null,
          expiresAt: item.expiresAt ?? null,
        };
      }
      const storedUrl = item.mediaId ? `${origin}/media/${item.mediaId}` : null;
      const url = storedUrl || item.remoteUrl || null;
      if (!url) return null;
      return {
        kind: item.kind,
        url,
        downloadUrl: storedUrl ? `${storedUrl}?download=1` : item.remoteUrl,
        fallbackUrl: storedUrl ? item.remoteUrl ?? null : null,
        contentType: item.contentType ?? null,
        size: item.size ?? null,
        mediaId: item.mediaId ?? null,
        expiresAt: item.expiresAt ?? null,
      };
    })
    .filter(Boolean);

  return {
    id: row.id,
    requestId: row.higgsfield_request_id,
    modelKey: row.model_key,
    modelId: row.model_id,
    modelLabel: model?.label ?? row.model_key,
    provider: model?.provider ?? null,
    kind: row.kind,
    mode: row.mode,
    workflow: model?.workflow ?? row.mode,
    prompt: row.prompt ?? null,
    input: parseJson(row.input_json, {}),
    status: row.status,
    error: row.error ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    submittedAt: row.submitted_at ?? null,
    completedAt: row.completed_at ?? null,
    lastCheckedAt: row.last_checked_at ?? null,
    expiresAt: row.expires_at ?? null,
    outputs,
    canCancel: row.status === "queued" && Boolean(row.cancel_url),
  };
}

// ------------------------------------------------------------- DB / R2 work

async function readJob(env, id) {
  return await env.DB.prepare("SELECT * FROM jobs WHERE id = ?").bind(id).first();
}

async function readJobByRequestId(env, requestId) {
  return await env.DB.prepare("SELECT * FROM jobs WHERE higgsfield_request_id = ?")
    .bind(requestId)
    .first();
}

async function storeOutputArtifact(env, job, artifact, index) {
  const mediaId = `${job.id}_${artifact.kind}${index}`;
  let response;
  try {
    const init = { redirect: "follow" };
    if (typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function") {
      init.signal = AbortSignal.timeout(120_000);
    }
    response = await fetch(artifact.remoteUrl, init);
  } catch (err) {
    throw new Error(`download failed: ${err?.message ?? err}`);
  }
  if (!response.ok) {
    throw new Error(`download failed: HTTP ${response.status}`);
  }
  const headerType = (response.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
  const contentType = headerType || artifact.contentType || defaultContentType(artifact.kind);
  const ext = extensionFor(contentType, artifact.kind);
  const r2Key = `outputs/${job.id}/${mediaId}.${ext}`;
  const lengthHeader = (response.headers.get("content-length") || "").trim();
  const hasLength = /^\d+$/.test(lengthHeader) && response.body;
  // R2 put() needs a known-length stream; otherwise buffer the response first.
  const body = hasLength ? response.body : await response.arrayBuffer();
  const stored = await env.MEDIA.put(r2Key, body, {
    httpMetadata: {
      contentType,
      cacheControl: "public, max-age=31536000, immutable",
    },
  });
  const size = stored?.size ?? (hasLength ? Number(lengthHeader) : null);
  const filename = `${job.model_key || "output"}-${index + 1}.${ext}`;
  await env.DB.prepare(
    `INSERT OR REPLACE INTO media (id, r2_key, content_type, size, filename, kind, job_id, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(mediaId, r2Key, contentType, size, filename, "output", job.id, Date.now())
    .run();
  return { mediaId, contentType, size, r2Key };
}

async function finalizeCompleted(env, job, { artifactsSource, expiresAt = null }) {
  const freshBefore = await readJob(env, job.id);
  if (freshBefore && freshBefore.status === "completed" && freshBefore.output_json) return freshBefore;

  const artifacts = extractArtifacts(artifactsSource);
  const outputs = [];
  for (let i = 0; i < artifacts.length; i += 1) {
    const artifact = artifacts[i];
    const base = {
      kind: artifact.kind,
      remoteUrl: artifact.remoteUrl,
      expiresAt,
      contentType: artifact.contentType ?? null,
      size: null,
      mediaId: null,
    };
    try {
      const stored = await storeOutputArtifact(env, job, artifact, i);
      outputs.push({ ...base, ...stored });
    } catch (err) {
      console.warn("Failed to archive output", job.id, artifact.remoteUrl, err?.message ?? err);
      // Keep the remote URL as a fallback; it stays valid until expires_at.
      outputs.push(base);
    }
  }
  if (artifactsSource?.custom_reference && typeof artifactsSource.custom_reference === "object") {
    const ref = artifactsSource.custom_reference;
    outputs.push({
      kind: "reference",
      mediaId: null,
      remoteUrl: null,
      contentType: null,
      size: null,
      expiresAt,
      reference: {
        id: ref.id ?? job.higgsfield_request_id,
        name: ref.name ?? null,
        model_version: ref.model_version ?? null,
        status: "completed",
      },
    });
  }
  const now = Date.now();
  const outputJson = JSON.stringify(outputs);
  await env.DB.prepare(
    `UPDATE jobs
     SET status = 'completed', error = NULL, output_json = ?, expires_at = ?,
         completed_at = ?, updated_at = ?, last_checked_at = ?
     WHERE id = ? AND status IN ('queued', 'in_progress')`,
  )
    .bind(outputJson, expiresAt, now, now, now, job.id)
    .run();
  const fresh = await readJob(env, job.id);
  return (
    fresh ?? {
      ...job,
      status: "completed",
      error: null,
      output_json: outputJson,
      expires_at: expiresAt,
      completed_at: now,
      updated_at: now,
    }
  );
}

async function finalizeFailure(env, job, { status, error = null, expiresAt = null, clearError = false }) {
  const now = Date.now();
  const message = clearError
    ? null
    : error ||
      (status === "nsfw"
        ? "Rejected by content moderation"
        : status === "canceled"
          ? "Request canceled"
          : "Generation failed");
  await env.DB.prepare(
    `UPDATE jobs
     SET status = ?, error = ?, expires_at = ?, completed_at = ?, updated_at = ?, last_checked_at = ?
     WHERE id = ? AND status IN ('queued', 'in_progress')`,
  )
    .bind(status, message, expiresAt, now, now, now, job.id)
    .run();
  const fresh = await readJob(env, job.id);
  return fresh ?? { ...job, status, error: message, expires_at: expiresAt, completed_at: now };
}

async function applyStatusPayload(env, job, payload) {
  if (!job || !PENDING_STATUSES.has(job.status)) return job;
  const status = payload.status;
  if (!ALL_STATUSES.has(status)) {
    throw new HiggsfieldError(502, `Unknown request status from Higgsfield: ${String(status)}`, {
      code: "unexpected_response",
    });
  }
  const now = Date.now();
  if (PENDING_STATUSES.has(status)) {
    await env.DB.prepare(
      `UPDATE jobs SET status = ?, last_checked_at = ?, updated_at = ?
       WHERE id = ? AND status IN ('queued', 'in_progress')`,
    )
      .bind(status, now, now, job.id)
      .run();
    const fresh = await readJob(env, job.id);
    return fresh ?? { ...job, status, last_checked_at: now, updated_at: now };
  }
  if (status === "completed") {
    return await finalizeCompleted(env, job, {
      artifactsSource: payload,
      expiresAt: payload.expires_at ?? null,
    });
  }
  return await finalizeFailure(env, job, {
    status,
    error: payload.error ?? null,
    expiresAt: payload.expires_at ?? null,
  });
}

async function markJobFailed(env, job, message) {
  return await finalizeFailure(env, job, { status: "failed", error: message });
}

async function refreshJob(env, job, { force = false } = {}) {
  if (!job || !PENDING_STATUSES.has(job.status) || !job.status_url) return job;
  const now = Date.now();
  if (!force && job.last_checked_at && now - job.last_checked_at < REFRESH_MIN_MS) return job;
  let statusPayload;
  try {
    statusPayload = await getRequestStatus(env, job.status_url);
  } catch (err) {
    if (err instanceof HiggsfieldError && err.status === 404) {
      return await markJobFailed(env, job, "Request is no longer available at Higgsfield");
    }
    console.warn("Status refresh failed", job.id, err?.message ?? err);
    await env.DB.prepare(
      `UPDATE jobs SET last_checked_at = ?, updated_at = ?
       WHERE id = ? AND status IN ('queued', 'in_progress')`,
    )
      .bind(now, now, job.id)
      .run();
    return { ...job, last_checked_at: now, updated_at: now };
  }
  return await applyStatusPayload(env, job, statusPayload);
}

/** Called by the Cron Trigger every minute to advance jobs with no open browser. */
export async function reconcilePending(env, { limit = CRON_BATCH_SIZE } = {}) {
  if (!env?.DB) return { checked: 0 };
  const { results } = await env.DB.prepare(
    `SELECT * FROM jobs
     WHERE status IN ('queued', 'in_progress')
     ORDER BY COALESCE(last_checked_at, 0) ASC, created_at ASC
     LIMIT ?`,
  )
    .bind(limit)
    .all();
  let checked = 0;
  for (const job of results || []) {
    try {
      await refreshJob(env, job, { force: true });
    } catch (err) {
      console.error("Reconcile error", job.id, err?.message ?? err);
    }
    checked += 1;
  }
  return { checked };
}

// ------------------------------------------------------------- API handlers

async function handlePresets(env, url) {
  if (!getApiKey(env)) {
    return errorResponse(503, "Higgsfield credentials are not configured on the server.", {
      code: "missing_credentials",
    });
  }
  const catalog = url?.searchParams.get("catalog") || "marketing";
  try {
    if (catalog === "genjutsu-restyle") {
      const result = await fetchRestylePresets(env);
      return jsonResponse({ items: result.items, total: result.items.length, truncated: false, catalog });
    }
    const result = await fetchAllPresets(env, { size: 50 });
    return jsonResponse({ items: result.items, total: result.total, truncated: result.truncated, catalog: "marketing" });
  } catch (err) {
    if (err instanceof HiggsfieldError) return hfErrorResponse(err);
    throw err;
  }
}

async function handleUpload(request, env, url) {
  if (!env.DB || !env.MEDIA) {
    return errorResponse(503, "Storage bindings are not configured.", { code: "missing_storage" });
  }
  const contentType = (request.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
  const typeInfo = UPLOAD_TYPES[contentType];
  if (!typeInfo) {
    return errorResponse(
      415,
      "Unsupported file type. Upload an image (JPEG, PNG, WebP, GIF), MP4 video or WAV/MP3 audio.",
      { code: "unsupported_type" },
    );
  }
  const maxBytes = typeInfo.maxBytes;
  const limitLabel = `${Math.round(maxBytes / MB)} MB`;
  const declaredLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
    return errorResponse(413, `File is larger than the ${limitLabel} limit for ${typeInfo.kind}.`, {
      code: "too_large",
    });
  }

  let filename = `upload.${typeInfo.ext}`;
  const rawFilename = request.headers.get("x-filename");
  if (rawFilename) {
    try {
      filename = decodeURIComponent(rawFilename);
    } catch {
      filename = rawFilename;
    }
  }
  filename = String(filename).split(/[\\/]/).pop().replace(/[\x00-\x1f\x7f"]/g, "_").slice(0, 120) || `upload.${typeInfo.ext}`;

  const id = crypto.randomUUID();
  const r2Key = `uploads/${id}.${typeInfo.ext}`;
  let size = 0;
  let bodyToStore;
  if (typeInfo.kind === "video") {
    // Stream videos straight to R2 so large files never sit in the isolate's 128 MB heap.
    if (!Number.isFinite(declaredLength) || declaredLength <= 0 || !request.body) {
      return errorResponse(411, "Video uploads require a Content-Length header.", {
        code: "length_required",
      });
    }
    size = declaredLength;
    bodyToStore = request.body;
  } else {
    const buffer = await request.arrayBuffer();
    if (buffer.byteLength === 0) return errorResponse(400, "Uploaded file is empty.", { code: "empty_file" });
    if (buffer.byteLength > maxBytes) {
      return errorResponse(413, `File is larger than the ${limitLabel} limit for ${typeInfo.kind}.`, {
        code: "too_large",
      });
    }
    size = buffer.byteLength;
    bodyToStore = buffer;
  }

  const stored = await env.MEDIA.put(r2Key, bodyToStore, {
    httpMetadata: { contentType, cacheControl: "public, max-age=3600" },
  });
  if (stored?.size) size = stored.size;
  const now = Date.now();
  await env.DB.prepare(
    `INSERT INTO media (id, r2_key, content_type, size, filename, kind, job_id, created_at)
     VALUES (?, ?, ?, ?, ?, 'upload', NULL, ?)`,
  )
    .bind(id, r2Key, contentType, size, filename, now)
    .run();
  return jsonResponse(
    {
      id,
      url: `${url.origin}/media/${id}`,
      contentType,
      size,
      filename,
    },
    201,
  );
}

async function handleCreateJob(request, env, url) {
  if (!env.DB || !env.MEDIA) {
    return errorResponse(503, "Storage bindings are not configured.", { code: "missing_storage" });
  }
  if (!getApiKey(env)) {
    return errorResponse(
      503,
      "Higgsfield API credentials are not configured. Set the HF_API_KEY Worker secret.",
      { code: "missing_credentials" },
    );
  }
  let body;
  try {
    body = await request.json();
  } catch {
    return errorResponse(400, "Request body must be valid JSON.", { code: "invalid_json" });
  }
  if (!isPlainObject(body)) {
    return errorResponse(400, "Request body must be a JSON object.", { code: "invalid_body" });
  }
  const model = getModel(body.model);
  if (!model) {
    return errorResponse(400, `Unknown model: ${String(body.model)}`, { field: "model" });
  }
  let input;
  try {
    input = validateModelInput(model.key, body.input ?? {});
  } catch (err) {
    if (err instanceof ValidationError) {
      return errorResponse(400, err.message, { field: err.field, code: "validation_error" });
    }
    throw err;
  }

  let idempotencyKey = request.headers.get("Idempotency-Key");
  if (!idempotencyKey) idempotencyKey = crypto.randomUUID();
  if (!IDEMPOTENCY_RE.test(idempotencyKey)) {
    return errorResponse(400, "Idempotency-Key must be 1–255 visible ASCII characters without spaces.", {
      field: "Idempotency-Key",
    });
  }

  const existing = await env.DB.prepare("SELECT * FROM jobs WHERE idempotency_key = ?")
    .bind(idempotencyKey)
    .first();
  if (existing) {
    return jsonResponse({ job: serializeJob(existing, url.origin), reused: true }, 200);
  }

  const webhookUrl =
    env.HF_WEBHOOK_SECRET && url.protocol === "https:"
      ? `${url.origin}/api/webhooks/higgsfield`
      : undefined;

  let submitted;
  try {
    submitted = await submitGeneration(env, {
      model,
      input,
      idempotencyKey,
      webhookUrl,
    });
  } catch (err) {
    if (err instanceof HiggsfieldError) return hfErrorResponse(err);
    throw err;
  }

  const jobId = crypto.randomUUID();
  const now = Date.now();
  const rawStatus = ALL_STATUSES.has(submitted.status) ? submitted.status : "queued";
  const initialStatus = rawStatus === "completed" ? "in_progress" : rawStatus;
  const initialError =
    rawStatus === "failed" ? submitted.error || "Generation failed" : rawStatus === "nsfw" ? "Rejected by content moderation" : null;
  const completedAt = TERMINAL_STATUSES.has(initialStatus) ? now : null;

  await env.DB.prepare(
    `INSERT INTO jobs (
       id, higgsfield_request_id, idempotency_key, model_key, model_id, kind, mode, prompt,
       input_json, status, status_url, cancel_url, error, output_json, expires_at,
       created_at, updated_at, submitted_at, last_checked_at, completed_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(idempotency_key) DO NOTHING`,
  )
    .bind(
      jobId,
      submitted.request_id,
      idempotencyKey,
      model.key,
      model.endpointId || model.key,
      model.kind,
      model.workflow,
      input.prompt ?? null,
      JSON.stringify(input),
      initialStatus,
      submitted.status_url ?? null,
      submitted.cancel_url ?? null,
      initialError,
      null,
      submitted.expires_at && typeof submitted.expires_at === "string" ? submitted.expires_at : null,
      now,
      now,
      now,
      null,
      completedAt,
    )
    .run();

  const stored = await env.DB.prepare("SELECT * FROM jobs WHERE idempotency_key = ?")
    .bind(idempotencyKey)
    .first();
  if (!stored) {
    throw new Error("Failed to persist job after Higgsfield accepted the request");
  }
  const reused = stored.id !== jobId;
  return jsonResponse({ job: serializeJob(stored, url.origin), reused }, reused ? 200 : 202);
}

async function handleListJobs(env, url) {
  const limitParam = Number(url.searchParams.get("limit") || "30");
  const limit = Number.isInteger(limitParam) ? Math.min(100, Math.max(1, limitParam)) : 30;
  const kind = url.searchParams.get("kind");
  let rows;
  if (kind === "image" || kind === "video") {
    const result = await env.DB.prepare(
      "SELECT * FROM jobs WHERE kind = ? ORDER BY created_at DESC LIMIT ?",
    )
      .bind(kind, limit)
      .all();
    rows = result.results || [];
  } else {
    const result = await env.DB.prepare("SELECT * FROM jobs ORDER BY created_at DESC LIMIT ?")
      .bind(limit)
      .all();
    rows = result.results || [];
  }
  return jsonResponse({ jobs: rows.map((row) => serializeJob(row, url.origin)) });
}

async function handleGetJob(env, id, url) {
  if (!isUuid(id)) return errorResponse(404, "Job not found.", { code: "not_found" });
  let job = await readJob(env, id);
  if (!job) return errorResponse(404, "Job not found.", { code: "not_found" });
  if (PENDING_STATUSES.has(job.status) && job.status_url) {
    job = await refreshJob(env, job);
  }
  return jsonResponse({ job: serializeJob(job, url.origin) });
}

async function handleCancelJob(env, id, url) {
  if (!isUuid(id)) return errorResponse(404, "Job not found.", { code: "not_found" });
  let job = await readJob(env, id);
  if (!job) return errorResponse(404, "Job not found.", { code: "not_found" });
  if (job.status === "canceled") return jsonResponse({ job: serializeJob(job, url.origin) });
  if (!PENDING_STATUSES.has(job.status)) {
    return errorResponse(409, `Request is already ${job.status} and cannot be canceled.`, {
      code: "not_cancelable",
      job: serializeJob(job, url.origin),
    });
  }
  if (job.status !== "queued") {
    return errorResponse(409, "Generation has already started and can no longer be canceled.", {
      code: "already_started",
      job: serializeJob(job, url.origin),
    });
  }
  if (!job.cancel_url) {
    return errorResponse(409, "This workflow does not support cancellation.", {
      code: "not_cancelable",
      job: serializeJob(job, url.origin),
    });
  }
  const cancelUrl = job.cancel_url;
  try {
    await cancelRequest(env, cancelUrl);
  } catch (err) {
    if (err instanceof HiggsfieldError) {
      if (err.status === 400 || err.status === 409) {
        const refreshed = await refreshJob(env, job, { force: true });
        return errorResponse(409, "Generation has already started and can no longer be canceled.", {
          code: "already_started",
          job: serializeJob(refreshed, url.origin),
        });
      }
      return hfErrorResponse(err);
    }
    throw err;
  }
  const now = Date.now();
  await env.DB.prepare(
    `UPDATE jobs SET status = 'canceled', error = NULL, completed_at = ?, updated_at = ?, last_checked_at = ?
     WHERE id = ? AND status = 'queued'`,
  )
    .bind(now, now, now, job.id)
    .run();
  const fresh = await readJob(env, job.id);
  return jsonResponse({ job: serializeJob(fresh ?? { ...job, status: "canceled" }, url.origin) });
}

async function handleWebhook(request, env) {
  if (request.method !== "POST") {
    return errorResponse(405, "Method not allowed.", { code: "method_not_allowed" }, { Allow: "POST" });
  }
  if (!env.HF_WEBHOOK_SECRET) {
    return errorResponse(503, "Webhook secret is not configured.", { code: "webhook_not_configured" });
  }
  const rawBody = await request.text();
  const valid = await verifyWebhookSignature(rawBody, request.headers, env.HF_WEBHOOK_SECRET);
  if (!valid) {
    return errorResponse(401, "Invalid webhook signature.", { code: "invalid_signature" });
  }
  let event;
  try {
    event = JSON.parse(rawBody);
  } catch {
    return errorResponse(400, "Webhook body must be valid JSON.", { code: "invalid_json" });
  }
  if (
    !isPlainObject(event) ||
    typeof event.request_id !== "string" ||
    typeof event.status !== "string"
  ) {
    return errorResponse(400, "Invalid webhook envelope.", { code: "invalid_envelope" });
  }
  if (!TERMINAL_STATUSES.has(event.status)) {
    return jsonResponse({ ok: true, ignored: true });
  }
  const webhookId = request.headers.get("webhook-id") || `${event.request_id}:${event.status}`;
  const seen = await env.DB.prepare("SELECT id FROM webhook_events WHERE id = ?").bind(webhookId).first();
  if (seen) return jsonResponse({ ok: true, duplicate: true });

  const job = await readJobByRequestId(env, event.request_id);
  if (!job) {
    // Unknown request id: ask Higgsfield to retry in case the local insert is still racing.
    return errorResponse(503, "Unknown request; retry later.", { code: "unknown_request" });
  }
  if (!PENDING_STATUSES.has(job.status)) {
    await env.DB.prepare("INSERT OR IGNORE INTO webhook_events (id, request_id, received_at) VALUES (?, ?, ?)")
      .bind(webhookId, event.request_id, Date.now())
      .run();
    return jsonResponse({ ok: true, duplicate: true });
  }

  if (event.status === "completed") {
    await finalizeCompleted(env, job, {
      artifactsSource: event.payload ?? {},
      expiresAt: event.expires_at ?? null,
    });
  } else {
    await finalizeFailure(env, job, {
      status: event.status,
      error: typeof event.error === "string" ? event.error : null,
      expiresAt: event.expires_at ?? null,
    });
  }
  await env.DB.prepare("INSERT OR IGNORE INTO webhook_events (id, request_id, received_at) VALUES (?, ?, ?)")
    .bind(webhookId, event.request_id, Date.now())
    .run();
  return jsonResponse({ ok: true });
}

// ------------------------------------------------------------------- media

function applyDisposition(headers, media, url) {
  const download = url.searchParams.get("download") === "1";
  const filename = String(media.filename || `${media.id}.bin`).replace(/["\r\n\\]/g, "_");
  headers.set("Content-Disposition", `${download ? "attachment" : "inline"}; filename="${filename}"`);
}

async function handleMedia(request, env, url) {
  if (!env.DB || !env.MEDIA) return new Response("Storage not configured", { status: 503 });
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response("Method Not Allowed", { status: 405, headers: { Allow: "GET, HEAD" } });
  }
  const id = url.pathname.slice("/media/".length);
  if (!MEDIA_ID_RE.test(id)) return new Response("Not Found", { status: 404 });
  const media = await env.DB.prepare("SELECT * FROM media WHERE id = ?").bind(id).first();
  if (!media) return new Response("Not Found", { status: 404 });

  const cacheControl =
    media.kind === "output" ? "public, max-age=31536000, immutable" : "public, max-age=3600";

  if (request.method === "HEAD") {
    const head = await env.MEDIA.head(media.r2_key);
    if (!head) return new Response("Not Found", { status: 404 });
    const headers = new Headers();
    if (typeof head.writeHttpMetadata === "function") head.writeHttpMetadata(headers);
    headers.set("Content-Type", media.content_type || headers.get("Content-Type") || "application/octet-stream");
    headers.set("Content-Length", String(head.size));
    if (head.httpEtag) headers.set("ETag", head.httpEtag);
    headers.set("Accept-Ranges", "bytes");
    headers.set("Cache-Control", cacheControl);
    applyDisposition(headers, media, url);
    return new Response(null, { status: 200, headers });
  }

  const rangeHeaders = request.headers.has("If-Range") ? undefined : request.headers;
  let object;
  try {
    object = await env.MEDIA.get(media.r2_key, { range: rangeHeaders });
  } catch (err) {
    if (err instanceof Error && err.message.endsWith("(10039)")) {
      const head = await env.MEDIA.head(media.r2_key);
      const size = head?.size ?? 0;
      return new Response("Range Not Satisfiable", {
        status: 416,
        headers: { "Content-Range": `bytes */${size}` },
      });
    }
    throw err;
  }
  if (!object) return new Response("Not Found", { status: 404 });

  const headers = new Headers();
  if (typeof object.writeHttpMetadata === "function") object.writeHttpMetadata(headers);
  headers.set("Content-Type", media.content_type || headers.get("Content-Type") || "application/octet-stream");
  if (object.httpEtag) headers.set("ETag", object.httpEtag);
  headers.set("Accept-Ranges", "bytes");
  headers.set("Cache-Control", cacheControl);
  applyDisposition(headers, media, url);

  const range = object.range;
  if (
    range &&
    typeof range.offset === "number" &&
    typeof range.length === "number" &&
    range.length > 0 &&
    range.length < object.size
  ) {
    const end = range.offset + range.length - 1;
    headers.set("Content-Range", `bytes ${range.offset}-${end}/${object.size}`);
    headers.set("Content-Length", String(range.length));
    return new Response(object.body, { status: 206, headers });
  }
  headers.set("Content-Length", String(object.size));
  return new Response(object.body, { status: 200, headers });
}

// ----------------------------------------------------------------- router

async function handleApi(request, env, ctx, url) {
  const path = url.pathname;
  const method = request.method;

  if (path === "/api/health" && method === "GET") {
    return jsonResponse({
      ok: true,
      name: "Sunburst Studio",
      configured: Boolean(getApiKey(env)),
      accessKeyRequired: Boolean(
        String(env.ADMIN_ACCESS_KEY || "").trim() ||
          String(env.APP_ACCESS_KEY || "").trim() ||
          env.DB,
      ),
      adminKeyConfigured: Boolean(
        String(env.ADMIN_ACCESS_KEY || "").trim() || String(env.APP_ACCESS_KEY || "").trim(),
      ),
      webhookConfigured: Boolean(env.HF_WEBHOOK_SECRET),
      storageReady: Boolean(env.DB && env.MEDIA),
    });
  }

  if (path === "/api/webhooks/higgsfield") {
    return await handleWebhook(request, env);
  }

  const auth = await authenticate(request, env);
  if (!auth) {
    return errorResponse(401, "Access key required.", { code: "app_unauthorized" });
  }

  if (path === "/api/auth/me" && method === "GET") {
    return jsonResponse({
      role: auth.role,
      label: auth.label,
      keyId: auth.keyId,
      kind: auth.kind,
    });
  }

  if (path === "/api/usage" && method === "GET") {
    return await handleUsage(env, url);
  }
  if (path === "/api/estimate") {
    if (method !== "POST") {
      return errorResponse(405, "Method not allowed.", { code: "method_not_allowed" }, { Allow: "POST" });
    }
    return await handleEstimate(request, env);
  }

  if (path === "/api/admin/keys" || path.startsWith("/api/admin/keys/")) {
    if (auth.role !== "admin") {
      return errorResponse(403, "Admin access key required.", { code: "admin_required" });
    }
    return await handleAdminKeys(request, env, url, auth, path);
  }

  if (path === "/api/models" && method === "GET") {
    return jsonResponse(publicModels());
  }
  if (path === "/api/presets" && method === "GET") {
    return await handlePresets(env, url);
  }
  if (path === "/api/uploads" && method === "POST") {
    return await handleUpload(request, env, url);
  }
  if (path === "/api/jobs") {
    if (method === "GET") return await handleListJobs(env, url);
    if (method === "POST") return await handleCreateJob(request, env, url);
    return errorResponse(405, "Method not allowed.", { code: "method_not_allowed" }, { Allow: "GET, POST" });
  }
  const jobMatch = path.match(/^\/api\/jobs\/([^/]+)(\/cancel)?$/);
  if (jobMatch) {
    const id = decodeURIComponent(jobMatch[1]);
    if (jobMatch[2]) {
      if (method !== "POST") {
        return errorResponse(405, "Method not allowed.", { code: "method_not_allowed" }, { Allow: "POST" });
      }
      return await handleCancelJob(env, id, url);
    }
    if (method !== "GET") {
      return errorResponse(405, "Method not allowed.", { code: "method_not_allowed" }, { Allow: "GET" });
    }
    return await handleGetJob(env, id, url);
  }
  return errorResponse(404, "Not found.", { code: "not_found" });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    try {
      if (url.pathname.startsWith("/api/")) {
        return await handleApi(request, env, ctx, url);
      }
      if (url.pathname.startsWith("/media/")) {
        return await handleMedia(request, env, url);
      }
      if (env.ASSETS) return await env.ASSETS.fetch(request);
      return new Response("Not Found", { status: 404 });
    } catch (err) {
      console.error("Unhandled worker error", err?.stack ?? err);
      if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/media/")) {
        return errorResponse(500, "Internal server error.", { code: "internal_error" });
      }
      return new Response("Internal server error", { status: 500 });
    }
  },

  async scheduled(event, env, ctx) {
    ctx.waitUntil(
      reconcilePending(env).catch((err) => {
        console.error("Scheduled reconcile failed", err?.stack ?? err);
      }),
    );
  },
};
