import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  extractArtifacts,
  fetchAllPresets,
  HiggsfieldError,
  hfRequest,
  submitGeneration,
  verifyWebhookSignature,
} from "../src/higgsfield.js";
import { installFetch, jsonResponse, signWebhook } from "./helpers.js";

const ENV = { HF_API_KEY: "key-id:key-secret", HF_API_BASE: "https://hf.test" };

describe("hfRequest", () => {
  it("sends Key authorization and parses JSON", async () => {
    const mock = installFetch(async (call) => {
      assert.equal(call.method, "POST");
      assert.equal(call.url, "https://hf.test/some/path?x=1");
      assert.equal(call.headers.get("authorization"), "Key key-id:key-secret");
      assert.equal(call.headers.get("content-type"), "application/json");
      assert.equal(call.headers.get("idempotency-key"), "idem-1");
      assert.deepEqual(call.body, { prompt: "hi" });
      return jsonResponse({ ok: true });
    });
    try {
      const result = await hfRequest(ENV, "POST", "/some/path?x=1", {
        body: { prompt: "hi" },
        headers: { "Idempotency-Key": "idem-1" },
      });
      assert.deepEqual(result, { ok: true });
    } finally {
      mock.restore();
    }
  });

  it("throws structured HiggsfieldError with detail/retry-after/correlation id", async () => {
    const mock = installFetch(async () =>
      jsonResponse(
        { detail: { code: "account_queue_full", message: "Too many queued generations", retry_after_seconds: 30 } },
        429,
        { "Retry-After": "30", "X-Correlation-ID": "corr-1" },
      ),
    );
    try {
      await assert.rejects(
        () => hfRequest(ENV, "POST", "/x", { body: {} }),
        (err) => {
          assert.ok(err instanceof HiggsfieldError);
          assert.equal(err.status, 429);
          assert.equal(err.code, "account_queue_full");
          assert.equal(err.retryAfter, "30");
          assert.equal(err.correlationId, "corr-1");
          assert.match(err.message, /Too many queued/);
          return true;
        },
      );
    } finally {
      mock.restore();
    }
  });

  it("handles FastAPI validation detail arrays and missing credentials", async () => {
    const mock = installFetch(async () =>
      jsonResponse({ detail: [{ loc: ["body", "prompt"], msg: "Field required" }] }, 422),
    );
    try {
      await assert.rejects(() => hfRequest(ENV, "POST", "/x", { body: {} }), /body.prompt: Field required/);
      await assert.rejects(
        () => hfRequest({ HF_API_BASE: "https://hf.test" }, "GET", "/x"),
        (err) => err instanceof HiggsfieldError && err.code === "missing_credentials" && err.status === 503,
      );
    } finally {
      mock.restore();
    }
  });

  it("handles network errors", async () => {
    const original = globalThis.fetch;
    globalThis.fetch = async () => {
      throw new Error("boom");
    };
    try {
      await assert.rejects(
        () => hfRequest(ENV, "GET", "/x"),
        (err) => err instanceof HiggsfieldError && err.code === "network_error" && err.status === 502,
      );
    } finally {
      globalThis.fetch = original;
    }
  });
});

describe("submitGeneration", () => {
  it("encodes the webhook query param and sends idempotency key", async () => {
    const model = { endpointId: "bytedance/seedance-2.0/text-to-video" };
    const mock = installFetch(async (call) => {
      assert.equal(
        call.url,
        "https://hf.test/bytedance/seedance-2.0/text-to-video?hf_webhook=https%3A%2F%2Fstudio.test%2Fapi%2Fwebhooks%2Fhiggsfield",
      );
      assert.equal(call.headers.get("idempotency-key"), "job-key-1");
      return jsonResponse({
        status: "queued",
        request_id: "r1",
        status_url: "https://hf.test/requests/r1/status",
        cancel_url: "https://hf.test/requests/r1/cancel",
      });
    });
    try {
      const result = await submitGeneration(ENV, {
        model,
        input: { prompt: "hi" },
        idempotencyKey: "job-key-1",
        webhookUrl: "https://studio.test/api/webhooks/higgsfield",
      });
      assert.equal(result.request_id, "r1");
    } finally {
      mock.restore();
    }
  });
});

describe("presets", () => {
  it("follows cursor pagination and normalizes items", async () => {
    const mock = installFetch(async (call) => {
      const url = new URL(call.url);
      assert.equal(url.pathname, "/marketing-studio/image/presets");
      assert.equal(url.searchParams.get("size"), "50");
      const cursor = url.searchParams.get("cursor");
      if (!cursor) {
        return jsonResponse({
          total: 3,
          cursor: "page-2",
          items: [
            { id: "p1", type: "ads", name: "Premium Product Ad" },
            { id: "p2", type: "ads", name: "Lifestyle" },
          ],
        });
      }
      return jsonResponse({ total: 3, cursor: null, items: [{ id: "p3", type: "ads", name: "Studio" }] });
    });
    try {
      const result = await fetchAllPresets(ENV);
      assert.equal(result.truncated, false);
      assert.equal(result.total, 3);
      assert.deepEqual(result.items.map((p) => p.id), ["p1", "p2", "p3"]);
      assert.equal(mock.calls.length, 2);
      assert.match(mock.calls[1].url, /cursor=page-2/);
    } finally {
      mock.restore();
    }
  });

  it("guards against repeated cursors", async () => {
    const mock = installFetch(async () =>
      jsonResponse({ total: 1, cursor: "same", items: [{ id: "p1", name: "One" }] }),
    );
    try {
      const result = await fetchAllPresets(ENV, { maxPages: 5 });
      assert.equal(result.items.length, 2);
      assert.equal(result.truncated, true);
      assert.equal(mock.calls.length, 2);
    } finally {
      mock.restore();
    }
  });
});

describe("extractArtifacts", () => {
  it("extracts images, video and audio from completed payloads", () => {
    assert.deepEqual(
      extractArtifacts({
        images: [{ url: "https://cdn.test/a.png", content_type: "image/png" }],
        video: { url: "https://cdn.test/v.mp4" },
        audio: { url: "https://cdn.test/a.mp3" },
      }),
      [
        { kind: "image", remoteUrl: "https://cdn.test/a.png", contentType: "image/png" },
        { kind: "video", remoteUrl: "https://cdn.test/v.mp4", contentType: null },
        { kind: "audio", remoteUrl: "https://cdn.test/a.mp3", contentType: null },
      ],
    );
    assert.deepEqual(extractArtifacts({ images: [{ url: "javascript:alert(1)" }] }), []);
    assert.deepEqual(extractArtifacts(null), []);
  });
});

describe("verifyWebhookSignature", () => {
  const secret = `whsec_${Buffer.from("super-secret-webhook-key-32bytes").toString("base64")}`;
  const rawBody = JSON.stringify({ request_id: "r1", status: "completed", payload: { images: [] } });
  const now = 1_800_000_000;

  function makeHeaders(overrides = {}) {
    const id = overrides.id ?? "evt_1";
    const timestamp = overrides.timestamp ?? String(now);
    const signature = overrides.signature ?? signWebhook({ secret, id, timestamp, body: rawBody });
    const headers = new Headers({
      "webhook-id": id,
      "webhook-timestamp": timestamp,
      "webhook-signature": signature,
    });
    if (overrides.extraSignature) {
      headers.set("webhook-signature", `${signature} ${overrides.extraSignature}`);
    }
    return headers;
  }

  it("accepts a valid Standard Webhooks signature", async () => {
    assert.equal(await verifyWebhookSignature(rawBody, makeHeaders(), secret, { nowSeconds: now }), true);
  });

  it("accepts when one of multiple signatures matches", async () => {
    const headers = makeHeaders({ extraSignature: `v1,${Buffer.from("bad").toString("base64")}` });
    assert.equal(await verifyWebhookSignature(rawBody, headers, secret, { nowSeconds: now }), true);
  });

  it("rejects tampered body, wrong secret, stale timestamp and bad headers", async () => {
    assert.equal(await verifyWebhookSignature(rawBody + " ", makeHeaders(), secret, { nowSeconds: now }), false);
    const otherSecret = `whsec_${Buffer.from("another-secret-value-here-32byte").toString("base64")}`;
    assert.equal(await verifyWebhookSignature(rawBody, makeHeaders(), otherSecret, { nowSeconds: now }), false);
    assert.equal(
      await verifyWebhookSignature(rawBody, makeHeaders({ timestamp: String(now - 301) }), secret, { nowSeconds: now }),
      false,
    );
    assert.equal(await verifyWebhookSignature(rawBody, new Headers(), secret, { nowSeconds: now }), false);
    assert.equal(await verifyWebhookSignature(rawBody, makeHeaders(), "", { nowSeconds: now }), false);
    assert.equal(
      await verifyWebhookSignature(rawBody, makeHeaders({ signature: "v2,abc" }), secret, { nowSeconds: now }),
      false,
    );
  });
});
