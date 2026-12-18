/** In-memory fakes for D1, R2, and outbound fetch so the Worker can be tested in plain Node. */

import { createHmac } from "node:crypto";

function norm(sql) {
  return String(sql).replace(/\s+/g, " ").trim();
}

function clone(row) {
  return row ? { ...row } : row;
}

export class FakeD1 {
  constructor() {
    this.jobs = new Map();
    this.media = new Map();
    this.webhookEvents = new Map();
    this.accessKeys = new Map();
  }

  prepare(sql) {
    return new FakeStatement(this, norm(sql));
  }

  _run(sql, params) {
    if (sql.startsWith("INSERT INTO jobs (")) {
      const row = {
        id: params[0],
        higgsfield_request_id: params[1],
        idempotency_key: params[2],
        model_key: params[3],
        model_id: params[4],
        kind: params[5],
        mode: params[6],
        prompt: params[7],
        input_json: params[8],
        status: params[9],
        status_url: params[10],
        cancel_url: params[11],
        error: params[12],
        output_json: params[13],
        expires_at: params[14],
        created_at: params[15],
        updated_at: params[16],
        submitted_at: params[17],
        last_checked_at: params[18],
        completed_at: params[19],
      };
      for (const existing of this.jobs.values()) {
        if (existing.idempotency_key === row.idempotency_key) {
          return { success: true, meta: { changes: 0 } };
        }
      }
      this.jobs.set(row.id, row);
      return { success: true, meta: { changes: 1 } };
    }
    if (sql.startsWith("UPDATE jobs SET status = 'canceled', error = NULL")) {
      const [completedAt, updatedAt, lastCheckedAt, id] = params;
      const row = this.jobs.get(id);
      if (!row || row.status !== "queued") return { success: true, meta: { changes: 0 } };
      Object.assign(row, {
        status: "canceled",
        error: null,
        completed_at: completedAt,
        updated_at: updatedAt,
        last_checked_at: lastCheckedAt,
      });
      return { success: true, meta: { changes: 1 } };
    }
    if (sql.startsWith("UPDATE jobs SET status = 'completed', error = NULL")) {
      const [outputJson, expiresAt, completedAt, updatedAt, lastCheckedAt, id] = params;
      const row = this.jobs.get(id);
      if (!row || !["queued", "in_progress"].includes(row.status)) {
        return { success: true, meta: { changes: 0 } };
      }
      Object.assign(row, {
        status: "completed",
        error: null,
        output_json: outputJson,
        expires_at: expiresAt,
        completed_at: completedAt,
        updated_at: updatedAt,
        last_checked_at: lastCheckedAt,
      });
      return { success: true, meta: { changes: 1 } };
    }
    if (sql.startsWith("UPDATE jobs SET status = ?, error = ?, expires_at = ?")) {
      const [status, error, expiresAt, completedAt, updatedAt, lastCheckedAt, id] = params;
      const row = this.jobs.get(id);
      if (!row || !["queued", "in_progress"].includes(row.status)) {
        return { success: true, meta: { changes: 0 } };
      }
      Object.assign(row, {
        status,
        error,
        expires_at: expiresAt,
        completed_at: completedAt,
        updated_at: updatedAt,
        last_checked_at: lastCheckedAt,
      });
      return { success: true, meta: { changes: 1 } };
    }
    if (sql.startsWith("UPDATE jobs SET status = ?, last_checked_at = ?, updated_at = ?")) {
      const [status, lastCheckedAt, updatedAt, id] = params;
      const row = this.jobs.get(id);
      if (!row || !["queued", "in_progress"].includes(row.status)) {
        return { success: true, meta: { changes: 0 } };
      }
      Object.assign(row, { status, last_checked_at: lastCheckedAt, updated_at: updatedAt });
      return { success: true, meta: { changes: 1 } };
    }
    if (sql.startsWith("INSERT OR REPLACE INTO media")) {
      const [id, r2Key, contentType, size, filename, kind, jobId, createdAt] = params;
      this.media.set(id, {
        id,
        r2_key: r2Key,
        content_type: contentType,
        size,
        filename,
        kind,
        job_id: jobId,
        created_at: createdAt,
      });
      return { success: true, meta: { changes: 1 } };
    }
    if (sql.startsWith("INSERT INTO media")) {
      const [id, r2Key, contentType, size, filename, createdAt] = params;
      this.media.set(id, {
        id,
        r2_key: r2Key,
        content_type: contentType,
        size,
        filename,
        kind: "upload",
        job_id: null,
        created_at: createdAt,
      });
      return { success: true, meta: { changes: 1 } };
    }
    if (sql.startsWith("INSERT OR IGNORE INTO webhook_events")) {
      const [id, requestId, receivedAt] = params;
      if (this.webhookEvents.has(id)) return { success: true, meta: { changes: 0 } };
      this.webhookEvents.set(id, { id, request_id: requestId, received_at: receivedAt });
      return { success: true, meta: { changes: 1 } };
    }
    if (sql.startsWith("INSERT INTO access_keys (")) {
      const [id, label, keyHash, keyPrefix, role, createdBy, createdByLabel, createdAt, expiresAt] = params;
      for (const existing of this.accessKeys.values()) {
        if (existing.key_hash === keyHash) throw new Error("UNIQUE constraint failed: access_keys.key_hash");
      }
      this.accessKeys.set(id, {
        id,
        label,
        key_hash: keyHash,
        key_prefix: keyPrefix,
        role,
        created_by: createdBy,
        created_by_label: createdByLabel,
        created_at: createdAt,
        expires_at: expiresAt,
        last_used_at: null,
        revoked_at: null,
      });
      return { success: true, meta: { changes: 1 } };
    }
    if (sql === "UPDATE access_keys SET last_used_at = ? WHERE id = ?") {
      const [now, id] = params;
      const row = this.accessKeys.get(id);
      if (!row) return { success: true, meta: { changes: 0 } };
      row.last_used_at = now;
      return { success: true, meta: { changes: 1 } };
    }
    if (sql === "UPDATE access_keys SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL") {
      const [now, id] = params;
      const row = this.accessKeys.get(id);
      if (!row || row.revoked_at) return { success: true, meta: { changes: 0 } };
      row.revoked_at = now;
      return { success: true, meta: { changes: 1 } };
    }
    throw new Error(`FakeD1 unhandled run SQL: ${sql}`);
  }

  _first(sql, params) {
    if (sql === "SELECT * FROM jobs WHERE idempotency_key = ?") {
      for (const row of this.jobs.values()) {
        if (row.idempotency_key === params[0]) return clone(row);
      }
      return null;
    }
    if (sql === "SELECT * FROM jobs WHERE id = ?") return clone(this.jobs.get(params[0])) ?? null;
    if (sql === "SELECT * FROM jobs WHERE higgsfield_request_id = ?") {
      for (const row of this.jobs.values()) {
        if (row.higgsfield_request_id === params[0]) return clone(row);
      }
      return null;
    }
    if (sql === "SELECT * FROM media WHERE id = ?") return clone(this.media.get(params[0])) ?? null;
    if (sql === "SELECT id FROM webhook_events WHERE id = ?") {
      const row = this.webhookEvents.get(params[0]);
      return row ? { id: row.id } : null;
    }
    if (sql === "SELECT * FROM access_keys WHERE key_hash = ?") {
      for (const row of this.accessKeys.values()) {
        if (row.key_hash === params[0]) return clone(row);
      }
      return null;
    }
    if (sql === "SELECT * FROM access_keys WHERE id = ?") {
      return clone(this.accessKeys.get(params[0])) ?? null;
    }
    throw new Error(`FakeD1 unhandled first SQL: ${sql}`);
  }

  _all(sql, params) {
    if (sql === "SELECT * FROM jobs WHERE kind = ? ORDER BY created_at DESC LIMIT ?") {
      return [...this.jobs.values()]
        .filter((row) => row.kind === params[0])
        .sort((a, b) => b.created_at - a.created_at)
        .slice(0, params[1])
        .map(clone);
    }
    if (sql === "SELECT * FROM jobs ORDER BY created_at DESC LIMIT ?") {
      return [...this.jobs.values()]
        .sort((a, b) => b.created_at - a.created_at)
        .slice(0, params[0])
        .map(clone);
    }
    if (
      sql ===
      "SELECT * FROM jobs WHERE status IN ('queued', 'in_progress') ORDER BY COALESCE(last_checked_at, 0) ASC, created_at ASC LIMIT ?"
    ) {
      return [...this.jobs.values()]
        .filter((row) => ["queued", "in_progress"].includes(row.status))
        .sort(
          (a, b) =>
            (a.last_checked_at ?? 0) - (b.last_checked_at ?? 0) || a.created_at - b.created_at,
        )
        .slice(0, params[0])
        .map(clone);
    }
    if (sql === "SELECT * FROM access_keys ORDER BY created_at DESC LIMIT 200") {
      return [...this.accessKeys.values()]
        .sort((a, b) => b.created_at - a.created_at)
        .slice(0, 200)
        .map(clone);
    }
    throw new Error(`FakeD1 unhandled all SQL: ${sql}`);
  }
}

class FakeStatement {
  constructor(db, sql, params = []) {
    this.db = db;
    this.sql = sql;
    this.params = params;
  }

  bind(...params) {
    return new FakeStatement(this.db, this.sql, params);
  }

  async first() {
    return this.db._first(this.sql, this.params);
  }

  async all() {
    return { success: true, results: this.db._all(this.sql, this.params), meta: {} };
  }

  async run() {
    return this.db._run(this.sql, this.params);
  }
}

async function readToBytes(value) {
  if (value === null || value === undefined) return new Uint8Array();
  if (typeof value === "string") return new TextEncoder().encode(value);
  if (value instanceof ArrayBuffer) return new Uint8Array(value.slice(0));
  if (ArrayBuffer.isView(value)) {
    return new Uint8Array(value.buffer.slice(value.byteOffset, value.byteOffset + value.byteLength));
  }
  if (typeof value.getReader === "function") {
    const reader = value.getReader();
    const chunks = [];
    let total = 0;
    for (;;) {
      const { done, value: chunk } = await reader.read();
      if (done) break;
      const bytes = chunk instanceof Uint8Array ? chunk : new Uint8Array(chunk);
      chunks.push(bytes);
      total += bytes.length;
    }
    const out = new Uint8Array(total);
    let offset = 0;
    for (const bytes of chunks) {
      out.set(bytes, offset);
      offset += bytes.length;
    }
    return out;
  }
  if (typeof value.arrayBuffer === "function") return new Uint8Array(await value.arrayBuffer());
  throw new Error("FakeR2 cannot read body type");
}

export class FakeR2 {
  constructor() {
    this.objects = new Map();
    this.puts = [];
    this.gets = 0;
  }

  async put(key, value, options = {}) {
    const bytes = await readToBytes(value);
    const httpMetadata = options.httpMetadata ? { ...options.httpMetadata } : {};
    const stored = {
      key,
      bytes,
      size: bytes.length,
      httpMetadata,
      httpEtag: `"etag-${this.puts.length + 1}"`,
    };
    this.objects.set(key, stored);
    this.puts.push({ key, size: bytes.length, httpMetadata });
    return this._meta(stored);
  }

  _meta(stored) {
    return {
      key: stored.key,
      size: stored.size,
      httpEtag: stored.httpEtag,
      httpMetadata: stored.httpMetadata,
      writeHttpMetadata(headers) {
        if (stored.httpMetadata.contentType) headers.set("Content-Type", stored.httpMetadata.contentType);
        if (stored.httpMetadata.cacheControl) headers.set("Cache-Control", stored.httpMetadata.cacheControl);
      },
    };
  }

  async head(key) {
    const stored = this.objects.get(key);
    return stored ? this._meta(stored) : null;
  }

  async get(key, options = {}) {
    this.gets += 1;
    const stored = this.objects.get(key);
    if (!stored) return null;
    let offset = 0;
    let length = stored.size;
    let range = null;
    const rangeHeader =
      options.range && typeof options.range.get === "function" ? options.range.get("range") : null;
    if (rangeHeader) {
      const match = /^bytes=(\d*)-(\d*)$/i.exec(rangeHeader.trim());
      if (match) {
        const [, startRaw, endRaw] = match;
        if (startRaw === "" && endRaw !== "") {
          const suffix = Number(endRaw);
          offset = Math.max(0, stored.size - suffix);
          length = stored.size - offset;
        } else {
          offset = Number(startRaw);
          const end = endRaw === "" ? stored.size - 1 : Math.min(Number(endRaw), stored.size - 1);
          if (offset >= stored.size || end < offset) {
            throw new Error("The requested range is not satisfiable (10039)");
          }
          length = end - offset + 1;
        }
        range = { offset, length };
      }
    }
    const slice = stored.bytes.slice(offset, offset + length);
    return {
      ...this._meta(stored),
      body: slice,
      range,
    };
  }
}

export function installFetch(handler) {
  const original = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (input, init = {}) => {
    const url = typeof input === "string" ? input : input.url;
    const method = (init.method || "GET").toUpperCase();
    const headers = new Headers(init.headers || {});
    let body;
    if (init.body !== undefined) {
      if (typeof init.body === "string") {
        try {
          body = JSON.parse(init.body);
        } catch {
          body = init.body;
        }
      } else {
        body = init.body;
      }
    }
    const call = { url, method, headers, body };
    calls.push(call);
    return await handler(call, calls);
  };
  return {
    calls,
    restore() {
      globalThis.fetch = original;
    },
  };
}

export function jsonResponse(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });
}

export function signWebhook({ secret, id, timestamp, body }) {
  const keyText = secret.startsWith("whsec_") ? secret.slice(6) : secret;
  const key = Buffer.from(keyText, "base64");
  const digest = createHmac("sha256", key).update(`${id}.${timestamp}.${body}`).digest("base64");
  return `v1,${digest}`;
}

export function makeEnv(overrides = {}) {
  return {
    DB: new FakeD1(),
    MEDIA: new FakeR2(),
    HF_API_KEY: "key-id:key-secret",
    HF_API_BASE: "https://hf.test",
    ADMIN_ACCESS_KEY: "studio-key",
    ...overrides,
  };
}

export const ORIGIN = "https://studio.test";

export async function callWorker(worker, env, path, { method = "GET", headers = {}, body, auth = true } = {}) {
  const requestHeaders = new Headers(headers);
  const autoKey = env.ADMIN_ACCESS_KEY || env.APP_ACCESS_KEY;
  if (auth && autoKey && !requestHeaders.has("X-App-Key") && !requestHeaders.has("Authorization")) {
    requestHeaders.set("X-App-Key", autoKey);
  }
  let requestBody = body;
  if (body !== undefined && typeof body === "object" && !(body instanceof Blob) && !(body instanceof ArrayBuffer) && !ArrayBuffer.isView(body)) {
    requestHeaders.set("Content-Type", "application/json");
    requestBody = JSON.stringify(body);
  }
  const request = new Request(`${ORIGIN}${path}`, { method, headers: requestHeaders, body: requestBody });
  const ctx = { waitUntil() {}, passThroughOnException() {} };
  const response = await worker.fetch(request, env, ctx);
  const text = await response.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }
  return { response, status: response.status, json, text, headers: response.headers };
}
