/**
 * Thin Higgsfield API client helpers for Cloudflare Workers.
 * Uses the async request lifecycle: submit -> poll status_url (or receive webhook) -> download output.
 */

export const DEFAULT_API_BASE = "https://api.higgsfield.ai";
export const PRESETS_PATH = "/marketing-studio/image/presets";

export class HiggsfieldError extends Error {
  constructor(status, message, { code = null, retryAfter = null, correlationId = null, body = null, url = null } = {}) {
    super(message);
    this.name = "HiggsfieldError";
    this.status = status;
    this.code = code;
    this.retryAfter = retryAfter;
    this.correlationId = correlationId;
    this.body = body;
    this.url = url;
  }
}

export function getApiKey(env) {
  let key = env?.HF_API_KEY || env?.HF_KEY || env?.HF_CREDENTIALS || "";
  key = String(key).trim();
  if (key.toLowerCase().startsWith("key ")) key = key.slice(4).trim();
  return key;
}

export function getApiBase(env) {
  return String(env?.HF_API_BASE || DEFAULT_API_BASE).replace(/\/+$/, "");
}

function buildUrl(env, pathOrUrl) {
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const base = getApiBase(env);
  return `${base}/${String(pathOrUrl).replace(/^\/+/, "")}`;
}

function describeError(payload, fallback) {
  if (payload && typeof payload === "object") {
    const detail = payload.detail ?? payload.error ?? payload.message;
    if (typeof detail === "string") return { message: detail, code: null };
    if (detail && typeof detail === "object" && !Array.isArray(detail)) {
      const message =
        typeof detail.message === "string"
          ? detail.message
          : JSON.stringify(detail);
      return { message, code: detail.code ?? null };
    }
    if (Array.isArray(detail)) {
      const parts = detail.map((item) => {
        if (typeof item === "string") return item;
        if (item && typeof item === "object") {
          const loc = Array.isArray(item.loc) ? item.loc.join(".") : "";
          return [loc, item.msg || item.message || JSON.stringify(item)].filter(Boolean).join(": ");
        }
        return String(item);
      });
      return { message: parts.join("; ") || fallback, code: null };
    }
  }
  if (typeof payload === "string" && payload.trim()) return { message: payload.trim(), code: null };
  return { message: fallback, code: null };
}

/**
 * Perform an authenticated request against the Higgsfield API.
 * Throws HiggsfieldError for HTTP, validation, and network failures.
 */
export async function hfRequest(env, method, pathOrUrl, { body, headers = {} } = {}) {
  const key = getApiKey(env);
  if (!key) {
    throw new HiggsfieldError(503, "Higgsfield API key is not configured on the server", {
      code: "missing_credentials",
    });
  }
  const url = buildUrl(env, pathOrUrl);
  const requestHeaders = {
    Authorization: `Key ${key}`,
    Accept: "application/json",
    ...headers,
  };
  const init = { method, headers: requestHeaders };
  if (typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function") {
    init.signal = AbortSignal.timeout(45_000);
  }
  if (body !== undefined) {
    requestHeaders["Content-Type"] = "application/json";
    init.body = JSON.stringify(body);
  }
  let response;
  try {
    response = await fetch(url, init);
  } catch (err) {
    throw new HiggsfieldError(502, `Could not reach the Higgsfield API: ${err?.message ?? err}`, {
      code: "network_error",
      url,
    });
  }
  const raw = await response.text();
  let payload = null;
  if (raw.trim()) {
    try {
      payload = JSON.parse(raw);
    } catch {
      payload = raw;
    }
  }
  if (!response.ok) {
    const fallback = raw.trim().slice(0, 500) || response.statusText || "Request failed";
    const { message, code } = describeError(payload, fallback);
    const headerRetry = response.headers.get("Retry-After");
    let retryAfter = headerRetry;
    if (!retryAfter && payload && typeof payload === "object") {
      const detail = payload.detail;
      if (detail && typeof detail === "object" && detail.retry_after_seconds != null) {
        retryAfter = String(detail.retry_after_seconds);
      }
    }
    throw new HiggsfieldError(response.status, message, {
      code,
      retryAfter,
      correlationId: response.headers.get("X-Correlation-ID"),
      body: payload,
      url,
    });
  }
  return payload;
}

function mapCustomReferenceStatus(status) {
  switch (status) {
    case "not_ready":
    case "queued":
      return "queued";
    case "in_progress":
      return "in_progress";
    case "completed":
      return "completed";
    case "failed":
      return "failed";
    default:
      return "queued";
  }
}

export async function submitGeneration(env, { model, input, idempotencyKey, webhookUrl }) {
  const headers = {};
  if (idempotencyKey) headers["Idempotency-Key"] = idempotencyKey;

  // Soul ID character training uses its own asynchronous custom-reference lifecycle.
  if (model.feature === "custom-reference") {
    const result = await hfRequest(env, "POST", model.submitPath || "/v1/custom-references", {
      body: input,
      headers,
    });
    if (!result || typeof result !== "object" || !result.id) {
      throw new HiggsfieldError(502, "Unexpected Soul ID response from the Higgsfield API", {
        code: "unexpected_response",
      });
    }
    return {
      request_id: String(result.id),
      status: mapCustomReferenceStatus(result.status),
      status_url: `${getApiBase(env)}/v1/custom-references/${encodeURIComponent(result.id)}`,
      cancel_url: null,
      custom_reference: result,
    };
  }

  let path = model.submitPath || `/${model.endpointId}`;
  if (webhookUrl) path += `?hf_webhook=${encodeURIComponent(webhookUrl)}`;
  const result = await hfRequest(env, "POST", path, { body: input, headers });
  if (!result || typeof result !== "object" || !result.request_id || !result.status) {
    throw new HiggsfieldError(502, "Unexpected submit response from the Higgsfield API", {
      code: "unexpected_response",
    });
  }
  return result;
}

export async function getRequestStatus(env, statusUrl) {
  const result = await hfRequest(env, "GET", statusUrl);
  if (statusUrl.includes("/v1/custom-references/")) {
    if (!result || typeof result !== "object") {
      throw new HiggsfieldError(502, "Unexpected Soul ID response from the Higgsfield API", {
        code: "unexpected_response",
      });
    }
    const status = mapCustomReferenceStatus(result.status);
    const normalized = { request_id: String(result.id ?? ""), status };
    if (status === "failed") normalized.error = result.fail_reason || "Character training failed";
    if (status === "completed") {
      normalized.custom_reference = result;
      normalized.images = result.thumbnail_url ? [{ url: result.thumbnail_url }] : [];
      normalized.expires_at = result.expires_at ?? null;
    }
    return normalized;
  }
  if (!result || typeof result !== "object" || !result.status) {
    throw new HiggsfieldError(502, "Unexpected status response from the Higgsfield API", {
      code: "unexpected_response",
    });
  }
  return result;
}

export async function cancelRequest(env, cancelUrl) {
  // Returns 202 Accepted with an empty body on success.
  await hfRequest(env, "POST", cancelUrl);
  return true;
}

export async function fetchPresetsPage(env, { size = 50, cursor = null } = {}) {
  const params = new URLSearchParams({ size: String(size) });
  if (cursor !== null && cursor !== undefined) params.set("cursor", String(cursor));
  const page = await hfRequest(env, "GET", `${PRESETS_PATH}?${params.toString()}`);
  if (!page || typeof page !== "object" || !Array.isArray(page.items)) {
    throw new HiggsfieldError(502, "Unexpected preset catalog response from the Higgsfield API", {
      code: "unexpected_response",
    });
  }
  return page;
}

/** Fetch the current Genjutsu Restyle style presets. */
export async function fetchRestylePresets(env) {
  const result = await hfRequest(env, "GET", "/models/higgsfield/genjutsu/restyle/v1.0/presets");
  if (!result || typeof result !== "object" || !Array.isArray(result.items)) {
    throw new HiggsfieldError(502, "Unexpected Restyle preset response from the Higgsfield API", {
      code: "unexpected_response",
    });
  }
  return {
    items: result.items
      .filter((item) => item && typeof item === "object" && item.id)
      .map((item) => ({
        id: String(item.id),
        name: String(item.name ?? item.id),
        type: "style",
        preview_url: typeof item.preview_url === "string" ? item.preview_url : null,
      })),
  };
}

/** Fetch the live, visible Ads presets, following the server cursor across pages. */
export async function fetchAllPresets(env, { size = 50, maxPages = 10 } = {}) {
  const items = [];
  const seenCursors = new Set();
  let cursor = null;
  let total = 0;
  for (let pageIndex = 0; pageIndex < maxPages; pageIndex += 1) {
    const page = await fetchPresetsPage(env, { size, cursor });
    total = Number.isFinite(page.total) ? page.total : total;
    for (const item of page.items) {
      if (!item || typeof item !== "object" || !item.id) continue;
      items.push({
        id: String(item.id),
        type: item.type ?? "ads",
        name: String(item.name ?? item.id),
      });
    }
    const next = page.cursor ?? null;
    if (next === null) return { items, total: total || items.length, truncated: false };
    if (seenCursors.has(String(next))) break;
    seenCursors.add(String(next));
    cursor = next;
  }
  return { items, total: total || items.length, truncated: cursor !== null };
}

/**
 * Normalize completed output payloads (a completed status response or a webhook payload)
 * into a flat list of artifacts to archive.
 */
export function extractArtifacts(source) {
  const found = [];
  const seen = new Set();
  const add = (item, kind) => {
    const url = typeof item === "string" ? item : item?.url;
    if (typeof url !== "string" || !/^https?:\/\//i.test(url)) return;
    const key = `${kind}:${url}`;
    if (seen.has(key)) return;
    seen.add(key);
    const contentType =
      (item && typeof item === "object" && (item.content_type || item.contentType)) || null;
    found.push({ kind, remoteUrl: url, contentType: typeof contentType === "string" ? contentType : null });
  };
  if (Array.isArray(source?.images)) for (const item of source.images) add(item, "image");
  if (source?.video) add(source.video, "video");
  if (source?.audio) add(source.audio, "audio");
  if (Array.isArray(source?.audios)) for (const item of source.audios) add(item, "audio");
  return found;
}

// ---------------------------------------------------------------- webhooks

function decodeBase64(value) {
  const normalized = String(value).replace(/-/g, "+").replace(/_/g, "/").trim();
  const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

/**
 * Verify a Standard Webhooks signature (as used by Higgsfield webhooks).
 * The raw request body must be passed unparsed.
 */
export async function verifyWebhookSignature(rawBody, headers, secret, { toleranceSeconds = 300, nowSeconds } = {}) {
  if (!secret || typeof rawBody !== "string") return false;
  const get = (name) => (typeof headers?.get === "function" ? headers.get(name) : headers?.[name]);
  const webhookId = get("webhook-id");
  const timestamp = get("webhook-timestamp");
  const signatureHeader = get("webhook-signature");
  if (!webhookId || !timestamp || !signatureHeader) return false;

  const timestampNumber = Number(timestamp);
  if (!Number.isFinite(timestampNumber) || !Number.isInteger(timestampNumber)) return false;
  const now = nowSeconds ?? Math.floor(Date.now() / 1000);
  if (Math.abs(now - timestampNumber) > toleranceSeconds) return false;

  let secretText = String(secret).trim();
  if (secretText.startsWith("whsec_")) secretText = secretText.slice(6);
  if (!secretText) return false;

  let keyBytes;
  try {
    keyBytes = decodeBase64(secretText);
  } catch {
    return false;
  }
  if (keyBytes.length === 0) return false;

  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    keyBytes,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"],
  );
  const signedContent = new TextEncoder().encode(`${webhookId}.${timestamp}.${rawBody}`);
  const signatures = String(signatureHeader).split(" ").filter(Boolean);
  for (const entry of signatures) {
    const comma = entry.indexOf(",");
    if (comma === -1) continue;
    const version = entry.slice(0, comma).trim();
    const signature = entry.slice(comma + 1).trim();
    if (version !== "v1" || !signature) continue;
    let signatureBytes;
    try {
      signatureBytes = decodeBase64(signature);
    } catch {
      continue;
    }
    const ok = await crypto.subtle.verify("HMAC", cryptoKey, signatureBytes, signedContent);
    if (ok) return true;
  }
  return false;
}
