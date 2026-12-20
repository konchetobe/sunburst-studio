import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import worker, { reconcilePending } from "../src/worker.js";
import {
  callWorker,
  FakeR2,
  installFetch,
  jsonResponse,
  makeEnv,
  ORIGIN,
  signWebhook,
} from "./helpers.js";

const PRESET_ID = "7e68c81e-5f97-4f48-bcab-f0d4dd75a99d";
const PNG_BYTES = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3, 4]);

let activeMock = null;
afterEach(() => {
  if (activeMock) {
    activeMock.restore();
    activeMock = null;
  }
});

function queued(requestId, base = "https://hf.test") {
  return jsonResponse({
    status: "queued",
    request_id: requestId,
    status_url: `${base}/requests/${requestId}/status`,
    cancel_url: `${base}/requests/${requestId}/cancel`,
  });
}

function expireRefresh(env, id) {
  const row = env.DB.jobs.get(id);
  row.last_checked_at = Date.now() - 10_000;
}

function binaryResponse(bytes, contentType, extraHeaders = {}) {
  return new Response(bytes, {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Content-Length": String(bytes.length),
      ...extraHeaders,
    },
  });
}

async function fetchMedia(env, path, headers = {}) {
  const response = await worker.fetch(new Request(`${ORIGIN}${path}`, { headers }), env, {
    waitUntil() {},
  });
  const bytes = new Uint8Array(await response.arrayBuffer());
  return { response, bytes };
}

describe("health, auth and catalog", () => {
  it("serves public health without exposing secrets", async () => {
    const env = makeEnv();
    const res = await callWorker(worker, env, "/api/health", { auth: false });
    assert.equal(res.status, 200);
    assert.deepEqual(res.json, {
      ok: true,
      name: "Sunburst Studio",
      configured: true,
      accessKeyRequired: true,
      adminKeyConfigured: true,
      webhookConfigured: false,
      storageReady: true,
    });
    assert.ok(!res.text.includes("key-secret"));
  });

  it("guards the studio API with access keys", async () => {
    const env = makeEnv();
    const noKey = await callWorker(worker, env, "/api/models", { auth: false });
    assert.equal(noKey.status, 401);
    assert.equal(noKey.json.code, "app_unauthorized");
    const wrong = await callWorker(worker, env, "/api/models", {
      auth: false,
      headers: { "X-App-Key": "wrong" },
    });
    assert.equal(wrong.status, 401);
    const good = await callWorker(worker, env, "/api/models");
    assert.equal(good.status, 200);
    assert.equal(good.json.models.length, 109);
    assert.deepEqual(good.json.categories.map((c) => [c.id, c.count]), [["image", 21], ["video", 88]]);
    assert.ok(good.json.models.some((m) => m.key === "kling-video/v4.0/text-to-video"));
    assert.ok(good.json.models.some((m) => m.key === "kling-image/v4.0/edit/series"));
    assert.equal(good.json.featured.includes("marketing-studio/image/sunburst"), true);
    assert.equal(good.json.meta.total, 109);
  });

  it("requires an access key whenever auth is configured", async () => {
    const env = makeEnv({ ADMIN_ACCESS_KEY: undefined, APP_ACCESS_KEY: undefined });
    const res = await callWorker(worker, env, "/api/models", { auth: false });
    assert.equal(res.status, 401);
    assert.equal(res.json.code, "app_unauthorized");
  });

  it("treats APP_ACCESS_KEY as legacy member when ADMIN_ACCESS_KEY is present", async () => {
    const env = makeEnv({ ADMIN_ACCESS_KEY: "admin-secret", APP_ACCESS_KEY: "studio-key" });
    const admin = await callWorker(worker, env, "/api/auth/me", { headers: { "X-App-Key": "admin-secret" } });
    assert.equal(admin.status, 200);
    assert.equal(admin.json.role, "admin");
    assert.equal(admin.json.keyId, "bootstrap-admin");
    const legacy = await callWorker(worker, env, "/api/auth/me", { headers: { "X-App-Key": "studio-key" } });
    assert.equal(legacy.status, 200);
    assert.equal(legacy.json.role, "member");
    assert.equal(legacy.json.keyId, "legacy-studio");
    // Legacy member can still generate content.
    const models = await callWorker(worker, env, "/api/models", { headers: { "X-App-Key": "studio-key" } });
    assert.equal(models.status, 200);
    // But cannot manage keys.
    const keys = await callWorker(worker, env, "/api/admin/keys", { headers: { "X-App-Key": "studio-key" } });
    assert.equal(keys.status, 403);
    assert.equal(keys.json.code, "admin_required");
  });

  it("returns 404 for unknown API routes and 405 for wrong methods", async () => {
    const env = makeEnv();
    assert.equal((await callWorker(worker, env, "/api/nope")).status, 404);
    const wrong = await callWorker(worker, env, "/api/jobs", { method: "DELETE" });
    assert.equal(wrong.status, 405);
    assert.equal(wrong.headers.get("allow"), "GET, POST");
  });
});

describe("admin access keys", () => {
  it("lets admins create member/admin keys, generates content with both, and revokes access", async () => {
    const env = makeEnv();
    let submitCount = 0;
    activeMock = installFetch(async (call) => {
      const url = new URL(call.url);
      if (call.method === "POST" && url.pathname === "/marketing-studio/image/sunburst") {
        submitCount += 1;
        return queued(`req-key-job-${submitCount}`);
      }
      throw new Error(`Unexpected fetch ${call.method} ${call.url}`);
    });

    const me = await callWorker(worker, env, "/api/auth/me");
    assert.equal(me.status, 200);
    assert.equal(me.json.role, "admin");
    assert.equal(me.json.keyId, "bootstrap-admin");

    const created = await callWorker(worker, env, "/api/admin/keys", {
      method: "POST",
      body: { label: "Designer Ana", role: "member", expiresInDays: 30 },
    });
    assert.equal(created.status, 201);
    const memberSecret = created.json.secret;
    const memberKey = created.json.key;
    assert.match(memberSecret, /^sbm_[A-Za-z0-9_-]{32}$/);
    assert.equal(memberKey.prefix, memberSecret.slice(0, 10));
    assert.equal(memberKey.role, "member");
    assert.equal(memberKey.status, "active");
    assert.equal(memberKey.label, "Designer Ana");
    assert.ok(memberKey.expiresAt > Date.now());

    const storedRow = env.DB.accessKeys.get(memberKey.id);
    assert.equal(storedRow.key_hash.length, 64);
    assert.notEqual(storedRow.key_hash, memberSecret);
    assert.ok(!JSON.stringify(storedRow).includes(memberSecret));

    const list = await callWorker(worker, env, "/api/admin/keys");
    assert.equal(list.status, 200);
    assert.equal(list.json.keys.length, 1);
    assert.ok(!list.text.includes(memberSecret));
    assert.ok(!list.text.includes(storedRow.key_hash));
    assert.equal(list.json.bootstrap.adminSecretConfigured, true);

    const memberMe = await callWorker(worker, env, "/api/auth/me", {
      auth: false,
      headers: { "X-App-Key": memberSecret },
    });
    assert.equal(memberMe.status, 200);
    assert.deepEqual(
      { role: memberMe.json.role, label: memberMe.json.label, keyId: memberMe.json.keyId, kind: memberMe.json.kind },
      { role: "member", label: "Designer Ana", keyId: memberKey.id, kind: "generated" },
    );

    // Member can generate content.
    const memberJob = await callWorker(worker, env, "/api/jobs", {
      method: "POST",
      auth: false,
      headers: { "X-App-Key": memberSecret, "Idempotency-Key": "member-job-1" },
      body: { model: "marketing-studio/image/sunburst", input: { prompt: "member job" } },
    });
    assert.equal(memberJob.status, 202);
    assert.equal(memberJob.json.job.status, "queued");

    // Member cannot manage keys.
    const memberList = await callWorker(worker, env, "/api/admin/keys", {
      auth: false,
      headers: { "X-App-Key": memberSecret },
    });
    assert.equal(memberList.status, 403);
    assert.equal(memberList.json.code, "admin_required");
    const memberCreate = await callWorker(worker, env, "/api/admin/keys", {
      method: "POST",
      auth: false,
      headers: { "X-App-Key": memberSecret },
      body: { label: "Nope" },
    });
    assert.equal(memberCreate.status, 403);

    // Admin can also generate content.
    const adminJob = await callWorker(worker, env, "/api/jobs", {
      method: "POST",
      auth: false,
      headers: { "X-App-Key": "studio-key", "Idempotency-Key": "admin-job-1" },
      body: { model: "marketing-studio/image/sunburst", input: { prompt: "admin job" } },
    });
    assert.equal(adminJob.status, 202);
    assert.equal(submitCount, 2);

    // Generated admin-role key can manage keys too.
    const adminCreated = await callWorker(worker, env, "/api/admin/keys", {
      method: "POST",
      body: { label: "Ops Admin", role: "admin" },
    });
    assert.equal(adminCreated.status, 201);
    const adminSecret = adminCreated.json.secret;
    assert.match(adminSecret, /^sba_[A-Za-z0-9_-]{32}$/);
    assert.equal(adminCreated.json.key.role, "admin");
    assert.equal(adminCreated.json.key.expiresAt, null);
    const adminAuth = await callWorker(worker, env, "/api/auth/me", {
      auth: false,
      headers: { "X-App-Key": adminSecret },
    });
    assert.equal(adminAuth.json.role, "admin");

    const adminList = await callWorker(worker, env, "/api/admin/keys", {
      auth: false,
      headers: { "X-App-Key": adminSecret },
    });
    assert.equal(adminList.status, 200);
    const selfRow = adminList.json.keys.find((key) => key.id === adminCreated.json.key.id);
    assert.equal(selfRow.current, true);
    assert.equal(adminList.json.keys.find((key) => key.id === memberKey.id).current, false);

    // Current key cannot revoke itself.
    const selfRevoke = await callWorker(worker, env, `/api/admin/keys/${selfRow.id}/revoke`, {
      method: "POST",
      auth: false,
      headers: { "X-App-Key": adminSecret },
    });
    assert.equal(selfRevoke.status, 400);
    assert.equal(selfRevoke.json.code, "cannot_revoke_current");

    // Bootstrap admin revokes the member key; access stops immediately.
    const revoke = await callWorker(worker, env, `/api/admin/keys/${memberKey.id}/revoke`, {
      method: "POST",
    });
    assert.equal(revoke.status, 200);
    assert.equal(revoke.json.key.status, "revoked");
    assert.ok(revoke.json.key.revokedAt);
    const revokedUse = await callWorker(worker, env, "/api/models", {
      auth: false,
      headers: { "X-App-Key": memberSecret },
    });
    assert.equal(revokedUse.status, 401);
    assert.equal(revokedUse.json.code, "app_unauthorized");
    const revokeAgain = await callWorker(worker, env, `/api/admin/keys/${memberKey.id}/revoke`, {
      method: "POST",
    });
    assert.equal(revokeAgain.status, 200);
    assert.equal(revokeAgain.json.key.status, "revoked");

    // Expired keys are rejected and shown as expired in admin list.
    const expiring = await callWorker(worker, env, "/api/admin/keys", {
      method: "POST",
      body: { label: "Short lived", expiresInDays: 1 },
    });
    assert.equal(expiring.status, 201);
    env.DB.accessKeys.get(expiring.json.key.id).expires_at = Date.now() - 1000;
    const expiredUse = await callWorker(worker, env, "/api/models", {
      auth: false,
      headers: { "X-App-Key": expiring.json.secret },
    });
    assert.equal(expiredUse.status, 401);
    const expiredList = await callWorker(worker, env, "/api/admin/keys");
    assert.equal(expiredList.json.keys.find((key) => key.id === expiring.json.key.id).status, "expired");
  });

  it("validates key creation input and handles missing keys", async () => {
    const env = makeEnv();
    for (const [body, field] of [
      [{ label: "   " }, "label"],
      [{ label: "x".repeat(61) }, "label"],
      [{ label: "Ok", role: "owner" }, "role"],
      [{ label: "Ok", expiresInDays: 0 }, "expiresInDays"],
      [{ label: "Ok", expiresInDays: 4000 }, "expiresInDays"],
      [{ label: "Ok", expiresInDays: 1.5 }, "expiresInDays"],
    ]) {
      const res = await callWorker(worker, env, "/api/admin/keys", { method: "POST", body });
      assert.equal(res.status, 400, JSON.stringify(body));
      assert.equal(res.json.field, field);
    }
    const missing = await callWorker(worker, env, "/api/admin/keys/00000000-0000-4000-8000-000000000000/revoke", {
      method: "POST",
    });
    assert.equal(missing.status, 404);
    const malformed = await callWorker(worker, env, "/api/admin/keys/not-a-uuid/revoke", { method: "POST" });
    assert.equal(malformed.status, 404);
    const wrongMethod = await callWorker(worker, env, "/api/admin/keys/00000000-0000-4000-8000-000000000000/revoke", {
      method: "GET",
    });
    assert.equal(wrongMethod.status, 405);
  });
});

describe("uploads and media", () => {
  it("uploads an image to R2, records it in D1 and serves it with range support", async () => {
    const env = makeEnv();
    const upload = await callWorker(worker, env, "/api/uploads", {
      method: "POST",
      headers: {
        "Content-Type": "image/png",
        "X-Filename": encodeURIComponent("My Product.png"),
      },
      body: PNG_BYTES,
    });
    assert.equal(upload.status, 201);
    assert.equal(upload.json.contentType, "image/png");
    assert.equal(upload.json.size, PNG_BYTES.length);
    assert.equal(upload.json.filename, "My Product.png");
    assert.equal(upload.json.url, `${ORIGIN}/media/${upload.json.id}`);
    assert.ok(env.MEDIA.objects.has(`uploads/${upload.json.id}.png`));
    assert.equal(env.DB.media.get(upload.json.id).kind, "upload");

    const media = await fetchMedia(env, `/media/${upload.json.id}`);
    assert.equal(media.response.status, 200);
    assert.equal(media.response.headers.get("content-type"), "image/png");
    assert.equal(media.response.headers.get("accept-ranges"), "bytes");
    assert.deepEqual(media.bytes, PNG_BYTES);

    const attachment = await fetchMedia(env, `/media/${upload.json.id}?download=1`);
    assert.match(attachment.response.headers.get("content-disposition"), /^attachment;/);

    const head = await worker.fetch(new Request(`${ORIGIN}/media/${upload.json.id}`, { method: "HEAD" }), env, { waitUntil() {} });
    assert.equal(head.status, 200);
    assert.equal(head.headers.get("content-length"), String(PNG_BYTES.length));

    const ranged = await fetchMedia(env, `/media/${upload.json.id}`, { Range: "bytes=1-3" });
    assert.equal(ranged.response.status, 206);
    assert.equal(ranged.response.headers.get("content-range"), `bytes 1-3/${PNG_BYTES.length}`);
    assert.deepEqual(ranged.bytes, PNG_BYTES.slice(1, 4));

    const badRange = await fetchMedia(env, `/media/${upload.json.id}`, { Range: "bytes=99-120" });
    assert.equal(badRange.response.status, 416);
    assert.equal(badRange.response.headers.get("content-range"), `bytes */${PNG_BYTES.length}`);
  });

  it("rejects unsupported upload types, empty files and oversized files", async () => {
    const env = makeEnv();
    const badType = await callWorker(worker, env, "/api/uploads", {
      method: "POST",
      headers: { "Content-Type": "application/pdf" },
      body: PNG_BYTES,
    });
    assert.equal(badType.status, 415);
    assert.equal(badType.json.code, "unsupported_type");

    const empty = await callWorker(worker, env, "/api/uploads", {
      method: "POST",
      headers: { "Content-Type": "image/png" },
      body: new Uint8Array(),
    });
    assert.equal(empty.status, 400);

    const tooBig = await callWorker(worker, env, "/api/uploads", {
      method: "POST",
      headers: { "Content-Type": "image/png", "Content-Length": String(11 * 1024 * 1024) },
      body: PNG_BYTES,
    });
    assert.equal(tooBig.status, 413);
    assert.equal(tooBig.json.code, "too_large");
  });

  it("returns 404 for unknown or malformed media ids", async () => {
    const env = makeEnv();
    const missing = await fetchMedia(env, "/media/does-not-exist");
    assert.equal(missing.response.status, 404);
    const malformed = await fetchMedia(env, "/media/bad%20id");
    assert.equal(malformed.response.status, 404);
  });

  it("accepts streaming MP4 video and WAV audio uploads", async () => {
    const env = makeEnv();
    const videoBytes = new Uint8Array([0, 0, 0, 24, 102, 116, 121, 112, 109, 112, 52, 50]);
    const video = await callWorker(worker, env, "/api/uploads", {
      method: "POST",
      headers: {
        "Content-Type": "video/mp4",
        "Content-Length": String(videoBytes.length),
        "X-Filename": "clip.mp4",
      },
      body: videoBytes,
    });
    assert.equal(video.status, 201);
    assert.equal(video.json.contentType, "video/mp4");
    assert.equal(video.json.size, videoBytes.length);
    assert.match(video.json.url, /\/media\//);
    assert.ok(env.MEDIA.objects.has(`uploads/${video.json.id}.mp4`));
    const videoMedia = await fetchMedia(env, `/media/${video.json.id}`);
    assert.equal(videoMedia.response.headers.get("content-type"), "video/mp4");
    assert.deepEqual(videoMedia.bytes, videoBytes);

    const audioBytes = new Uint8Array([82, 73, 70, 70, 1, 2, 3, 4]);
    const audio = await callWorker(worker, env, "/api/uploads", {
      method: "POST",
      headers: { "Content-Type": "audio/wav", "X-Filename": "voice.wav" },
      body: audioBytes,
    });
    assert.equal(audio.status, 201);
    assert.equal(audio.json.contentType, "audio/wav");
    assert.equal(env.MEDIA.objects.get(`uploads/${audio.json.id}.wav`).bytes.length, audioBytes.length);

    const unsupported = await callWorker(worker, env, "/api/uploads", {
      method: "POST",
      headers: { "Content-Type": "application/x-unknown" },
      body: audioBytes,
    });
    assert.equal(unsupported.status, 415);
  });
});

describe("image jobs", () => {
  it("submits, deduplicates by idempotency key, polls, archives output to R2 and serves it", async () => {
    const env = makeEnv();
    let statusCalls = 0;
    let downloadCalls = 0;
    activeMock = installFetch(async (call) => {
      const url = new URL(call.url);
      if (call.method === "POST" && url.pathname === "/marketing-studio/image/sunburst") {
        return queued("r1");
      }
      if (call.method === "GET" && url.pathname === "/requests/r1/status") {
        statusCalls += 1;
        if (statusCalls === 1) {
          return jsonResponse({ request_id: "r1", status: "in_progress", status_url: "https://hf.test/requests/r1/status" });
        }
        return jsonResponse({
          request_id: "r1",
          status: "completed",
          images: [{ url: "https://cdn.test/out.png" }],
          expires_at: "2027-01-01T00:00:00.000Z",
        });
      }
      if (call.method === "GET" && url.origin === "https://cdn.test") {
        downloadCalls += 1;
        assert.equal(call.headers.get("authorization"), null);
        return binaryResponse(PNG_BYTES, "image/png");
      }
      throw new Error(`Unexpected fetch ${call.method} ${call.url}`);
    });

    const payload = {
      model: "image-sunburst",
      input: {
        prompt: "A cinematic scene at sunset",
        quality: "high",
        resolution: "2k",
        aspect_ratio: "16:9",
        enhance_prompt: false,
      },
    };
    const create = await callWorker(worker, env, "/api/jobs", {
      method: "POST",
      headers: { "Idempotency-Key": "idem-image-1" },
      body: payload,
    });
    assert.equal(create.status, 202);
    assert.equal(create.json.reused, false);
    const job = create.json.job;
    assert.equal(job.status, "queued");
    assert.equal(job.kind, "image");
    assert.equal(job.modelId, "marketing-studio/image/sunburst");
    assert.equal(job.canCancel, true);
    assert.deepEqual(job.outputs, []);
    assert.match(job.id, /^[0-9a-f-]{36}$/);

    const submitCall = activeMock.calls.find((c) => c.method === "POST" && c.url.includes("hf.test"));
    assert.equal(submitCall.headers.get("authorization"), "Key key-id:key-secret");
    assert.equal(submitCall.headers.get("idempotency-key"), "idem-image-1");
    assert.equal(new URL(submitCall.url).search, "");
    assert.deepEqual(submitCall.body, {
      prompt: "A cinematic scene at sunset",
      quality: "high",
      resolution: "2k",
      aspect_ratio: "16:9",
      moderation: "auto",
      enhance_prompt: false,
    });

    // Replaying the same idempotency key returns the existing job without another submit.
    const replay = await callWorker(worker, env, "/api/jobs", {
      method: "POST",
      headers: { "Idempotency-Key": "idem-image-1" },
      body: payload,
    });
    assert.equal(replay.status, 200);
    assert.equal(replay.json.reused, true);
    assert.equal(replay.json.job.id, job.id);
    assert.equal(activeMock.calls.filter((c) => c.method === "POST" && c.url.includes("hf.test")).length, 1);

    // First poll moves the job to in_progress.
    const poll1 = await callWorker(worker, env, `/api/jobs/${job.id}`);
    assert.equal(poll1.status, 200);
    assert.equal(poll1.json.job.status, "in_progress");
    assert.equal(poll1.json.job.canCancel, false);
    assert.equal(statusCalls, 1);

    // Immediate second read is throttled to protect subrequests.
    const poll2 = await callWorker(worker, env, `/api/jobs/${job.id}`);
    assert.equal(poll2.json.job.status, "in_progress");
    assert.equal(statusCalls, 1);

    // After the refresh window, the next poll completes and archives the image.
    expireRefresh(env, job.id);
    const poll3 = await callWorker(worker, env, `/api/jobs/${job.id}`);
    assert.equal(poll3.json.job.status, "completed");
    assert.equal(statusCalls, 2);
    assert.equal(downloadCalls, 1);
    const output = poll3.json.job.outputs[0];
    assert.equal(output.kind, "image");
    assert.equal(output.mediaId, `${job.id}_image0`);
    assert.equal(output.url, `${ORIGIN}/media/${job.id}_image0`);
    assert.equal(output.downloadUrl, `${ORIGIN}/media/${job.id}_image0?download=1`);
    assert.equal(output.fallbackUrl, "https://cdn.test/out.png");
    assert.equal(output.contentType, "image/png");
    assert.equal(output.size, PNG_BYTES.length);
    assert.equal(poll3.json.job.expiresAt, "2027-01-01T00:00:00.000Z");
    assert.equal(poll3.json.job.error, null);

    assert.ok(env.MEDIA.objects.has(`outputs/${job.id}/${job.id}_image0.png`));
    const media = await fetchMedia(env, `/media/${job.id}_image0`);
    assert.equal(media.response.status, 200);
    assert.deepEqual(media.bytes, PNG_BYTES);
    assert.equal(media.response.headers.get("cache-control"), "public, max-age=31536000, immutable");

    const stored = env.DB.jobs.get(job.id);
    assert.equal(stored.status, "completed");
    assert.ok(stored.completed_at);
    assert.equal(stored.output_json.includes(`"mediaId":"${job.id}_image0"`), true);

    const list = await callWorker(worker, env, "/api/jobs?kind=image&limit=10");
    assert.equal(list.status, 200);
    assert.equal(list.json.jobs.length, 1);
    assert.equal(list.json.jobs[0].outputs[0].url, `${ORIGIN}/media/${job.id}_image0`);
    const videoList = await callWorker(worker, env, "/api/jobs?kind=video");
    assert.equal(videoList.json.jobs.length, 0);
  });

  it("falls back to the remote output URL when archiving fails", async () => {
    const env = makeEnv();
    activeMock = installFetch(async (call) => {
      const url = new URL(call.url);
      if (call.method === "POST" && url.pathname === "/marketing-studio/image/sunburst") return queued("r-fallback");
      if (url.pathname === "/requests/r-fallback/status") {
        return jsonResponse({
          request_id: "r-fallback",
          status: "completed",
          images: [{ url: "https://cdn.test/expiring.png" }],
        });
      }
      if (url.origin === "https://cdn.test") return new Response("nope", { status: 500 });
      throw new Error(`Unexpected fetch ${call.method} ${call.url}`);
    });
    const create = await callWorker(worker, env, "/api/jobs", {
      method: "POST",
      headers: { "Idempotency-Key": "idem-fallback" },
      body: { model: "image-sunburst", input: { prompt: "hi" } },
    });
    const id = create.json.job.id;
    expireRefresh(env, id);
    const poll = await callWorker(worker, env, `/api/jobs/${id}`);
    assert.equal(poll.json.job.status, "completed");
    const output = poll.json.job.outputs[0];
    assert.equal(output.mediaId, null);
    assert.equal(output.url, "https://cdn.test/expiring.png");
    assert.equal(output.downloadUrl, "https://cdn.test/expiring.png");
  });

  it("validates inputs and rejects unknown models without calling Higgsfield", async () => {
    const env = makeEnv();
    activeMock = installFetch(async () => {
      throw new Error("Should not call upstream");
    });
    const unknown = await callWorker(worker, env, "/api/jobs", {
      method: "POST",
      body: { model: "nope", input: { prompt: "hi" } },
    });
    assert.equal(unknown.status, 400);
    assert.equal(unknown.json.field, "model");

    const missingPrompt = await callWorker(worker, env, "/api/jobs", {
      method: "POST",
      body: { model: "image-sunburst", input: {} },
    });
    assert.equal(missingPrompt.status, 400);
    assert.equal(missingPrompt.json.code, "validation_error");
    assert.equal(missingPrompt.json.field, "prompt");

    const badEnhance = await callWorker(worker, env, "/api/jobs", {
      method: "POST",
      body: {
        model: "image-sunburst",
        input: { prompt: "hi", enhance_prompt: true, image_urls: ["https://example.com/a.png"] },
      },
    });
    assert.equal(badEnhance.status, 400);
    assert.equal(badEnhance.json.field, "preset_id");

    const badIdem = await callWorker(worker, env, "/api/jobs", {
      method: "POST",
      headers: { "Idempotency-Key": "has space" },
      body: { model: "image-sunburst", input: { prompt: "hi" } },
    });
    assert.equal(badIdem.status, 400);
    assert.equal(badIdem.json.field, "Idempotency-Key");
    assert.equal(activeMock.calls.length, 0);
  });

  it("supports direct reference images and enhanced preset payloads", async () => {
    const env = makeEnv();
    const submittedBodies = [];
    activeMock = installFetch(async (call) => {
      const url = new URL(call.url);
      if (call.method === "GET" && url.pathname === "/marketing-studio/image/presets") {
        return jsonResponse({
          total: 1,
          cursor: null,
          items: [{ id: PRESET_ID, type: "ads", name: "Premium Product Ad" }],
        });
      }
      if (call.method === "POST" && url.pathname === "/marketing-studio/image/sunburst") {
        submittedBodies.push(call.body);
        return queued(`r-${submittedBodies.length}`);
      }
      throw new Error(`Unexpected fetch ${call.method} ${call.url}`);
    });

    const presets = await callWorker(worker, env, "/api/presets");
    assert.equal(presets.status, 200);
    assert.deepEqual(presets.json.items, [{ id: PRESET_ID, type: "ads", name: "Premium Product Ad" }]);

    const direct = await callWorker(worker, env, "/api/jobs", {
      method: "POST",
      body: {
        model: "image-sunburst",
        input: {
          prompt: "Put it on marble",
          enhance_prompt: false,
          image_urls: ["https://studio.test/media/a", "https://studio.test/media/b"],
        },
      },
    });
    assert.equal(direct.status, 202);
    assert.deepEqual(submittedBodies[0].image_urls, [
      "https://studio.test/media/a",
      "https://studio.test/media/b",
    ]);
    assert.equal(submittedBodies[0].enhance_prompt, false);

    const enhanced = await callWorker(worker, env, "/api/jobs", {
      method: "POST",
      body: {
        model: "image-sunburst",
        input: {
          prompt: "Minimal, bright and premium",
          enhance_prompt: true,
          preset_id: PRESET_ID,
          image_urls: ["https://studio.test/media/product", "https://studio.test/media/model"],
          aspect_ratio: "auto",
        },
      },
    });
    assert.equal(enhanced.status, 202);
    assert.equal(submittedBodies[1].enhance_prompt, true);
    assert.equal(submittedBodies[1].preset_id, PRESET_ID);
    assert.deepEqual(submittedBodies[1].image_urls, [
      "https://studio.test/media/product",
      "https://studio.test/media/model",
    ]);
    assert.equal(submittedBodies[1].quality, "high");
  });
});

describe("video jobs and cancellation", () => {
  it("creates a Seedance 2.5 text-to-video job with the exact schema and handles failure", async () => {
    const env = makeEnv();
    activeMock = installFetch(async (call) => {
      const url = new URL(call.url);
      if (call.method === "POST" && url.pathname === "/bytedance/seedance-2.5/text-to-video") return queued("r-video");
      if (url.pathname === "/requests/r-video/status") {
        return jsonResponse({
          request_id: "r-video",
          status: "failed",
          error: "Generation failed upstream",
          expires_at: "2027-01-02T00:00:00.000Z",
        });
      }
      throw new Error(`Unexpected fetch ${call.method} ${call.url}`);
    });

    const create = await callWorker(worker, env, "/api/jobs", {
      method: "POST",
      body: {
        model: "seedance-25-text",
        input: {
          prompt: "A cinematic tracking shot along a sunlit coastal road",
          duration: 8,
          resolution: "1080p",
          aspect_ratio: "16:9",
          bitrate_mode: "high",
          output_format: "mp4",
          generate_audio: false,
        },
      },
    });
    assert.equal(create.status, 202);
    const job = create.json.job;
    assert.equal(job.kind, "video");
    assert.equal(job.mode, "Text to video");
    assert.equal(job.workflow, "Text to video");
    assert.equal(job.modelLabel, "Seedance 2.5 · Text to video");
    const submit = activeMock.calls.find((c) => c.method === "POST");
    assert.deepEqual(submit.body, {
      prompt: "A cinematic tracking shot along a sunlit coastal road",
      duration: 8,
      resolution: "1080p",
      aspect_ratio: "16:9",
      bitrate_mode: "high",
      output_format: "mp4",
      generate_audio: false,
    });

    expireRefresh(env, job.id);
    const poll = await callWorker(worker, env, `/api/jobs/${job.id}`);
    assert.equal(poll.json.job.status, "failed");
    assert.equal(poll.json.job.error, "Generation failed upstream");
    assert.equal(poll.json.job.outputs.length, 0);
    assert.equal(poll.json.job.expiresAt, "2027-01-02T00:00:00.000Z");
  });

  it("creates an image-to-video job with optional prompt omitted and cancels a queued request", async () => {
    const env = makeEnv();
    let cancelCalls = 0;
    activeMock = installFetch(async (call) => {
      const url = new URL(call.url);
      if (call.method === "POST" && url.pathname === "/bytedance/seedance-2.0/image-to-video") return queued("r-i2v");
      if (call.method === "POST" && url.pathname === "/requests/r-i2v/cancel") {
        cancelCalls += 1;
        return new Response(null, { status: 202 });
      }
      throw new Error(`Unexpected fetch ${call.method} ${call.url}`);
    });

    const missingImage = await callWorker(worker, env, "/api/jobs", {
      method: "POST",
      body: { model: "seedance-2-image", input: { duration: 5 } },
    });
    assert.equal(missingImage.status, 400);
    assert.equal(missingImage.json.field, "image_url");

    const create = await callWorker(worker, env, "/api/jobs", {
      method: "POST",
      body: {
        model: "seedance-2-image",
        input: { image_url: "https://studio.test/media/start", duration: 5 },
      },
    });
    assert.equal(create.status, 202);
    const job = create.json.job;
    const submit = activeMock.calls.find((c) => c.method === "POST" && c.url.includes("hf.test"));
    assert.deepEqual(submit.body, {
      duration: 5,
      resolution: "720p",
      generate_audio: true,
      image_url: "https://studio.test/media/start",
    });
    assert.equal("prompt" in submit.body, false);

    const cancel = await callWorker(worker, env, `/api/jobs/${job.id}/cancel`, { method: "POST" });
    assert.equal(cancel.status, 200);
    assert.equal(cancel.json.job.status, "canceled");
    assert.equal(cancel.json.job.canCancel, false);
    assert.equal(cancel.json.job.error, null);
    assert.equal(cancelCalls, 1);
    assert.equal(env.DB.jobs.get(job.id).status, "canceled");

    const cancelAgain = await callWorker(worker, env, `/api/jobs/${job.id}/cancel`, { method: "POST" });
    assert.equal(cancelAgain.status, 200);
    assert.equal(cancelAgain.json.job.status, "canceled");
    assert.equal(cancelCalls, 1);
  });

  it("refuses to cancel in-progress jobs and refreshes when Higgsfield says cancellation is too late", async () => {
    const env = makeEnv();
    let statusCalls = 0;
    activeMock = installFetch(async (call) => {
      const url = new URL(call.url);
      if (call.method === "POST" && url.pathname === "/bytedance/seedance-2.0/text-to-video") return queued("r-late");
      if (call.method === "POST" && url.pathname === "/requests/r-late/cancel") {
        return jsonResponse({ detail: "Request already started" }, 400);
      }
      if (call.method === "GET" && url.pathname === "/requests/r-late/status") {
        statusCalls += 1;
        return jsonResponse({ request_id: "r-late", status: "in_progress" });
      }
      throw new Error(`Unexpected fetch ${call.method} ${call.url}`);
    });
    const create = await callWorker(worker, env, "/api/jobs", {
      method: "POST",
      body: { model: "seedance-2-text", input: { prompt: "waves" } },
    });
    const job = create.json.job;
    expireRefresh(env, job.id);
    const poll = await callWorker(worker, env, `/api/jobs/${job.id}`);
    assert.equal(poll.json.job.status, "in_progress");
    assert.equal(poll.json.job.canCancel, false);
    const directCancel = await callWorker(worker, env, `/api/jobs/${job.id}/cancel`, { method: "POST" });
    assert.equal(directCancel.status, 409);
    assert.equal(directCancel.json.code, "already_started");
    assert.equal(env.DB.jobs.get(job.id).status, "in_progress");

    // Fresh queued job whose upstream cancel returns 400: handler refreshes status.
    env.DB.jobs.get(job.id).status = "queued";
    const lateCancel = await callWorker(worker, env, `/api/jobs/${job.id}/cancel`, { method: "POST" });
    assert.equal(lateCancel.status, 409);
    assert.equal(lateCancel.json.code, "already_started");
    assert.equal(lateCancel.json.job.status, "in_progress");
    assert.equal(statusCalls, 2);

    const missing = await callWorker(worker, env, "/api/jobs/00000000-0000-0000-0000-000000000000");
    assert.equal(missing.status, 404);
  });
});

describe("usage analytics and price estimates", () => {
  it("proxies /estimate, returns USD estimates, and handles special workflows", async () => {
    const env = makeEnv();
    let estimateCall = null;
    activeMock = installFetch(async (call) => {
      const url = new URL(call.url);
      if (call.method === "POST" && url.pathname === "/estimate/higgsfield-ai/soul/v2/standard") {
        estimateCall = call;
        return jsonResponse({ type: "estimate", credits: "0.050", usd: "0.004", discount: null });
      }
      if (call.method === "POST" && url.pathname === "/estimate/marketing-studio/image/sunburst") {
        return jsonResponse({ detail: "Model is not available for this account" }, 404);
      }
      if (call.method === "POST" && url.pathname === "/estimate/higgsfield-ai/soul/cinema") {
        return jsonResponse({ detail: [{ loc: ["body", "prompt"], msg: "Field required" }] }, 422);
      }
      if (call.method === "POST" && url.pathname === "/estimate/kling-video/v4.0/text-to-video") {
        return jsonResponse({ type: "description", pricing_description: "Standard self-serve rates: 720p $0.1257/s; 1080p $0.1879/s; 4K $0.549/s." });
      }
      throw new Error(`Unexpected fetch ${call.method} ${call.url}`);
    });
    const res = await callWorker(worker, env, "/api/estimate", {
      method: "POST",
      body: { model: "higgsfield-ai/soul/v2/standard", input: { prompt: "Editorial portrait in soft daylight" } },
    });
    assert.equal(res.status, 200);
    assert.deepEqual(res.json, {
      available: true,
      usd: "0.004",
      credits: "0.050",
      discount: null,
      type: "estimate",
      currency: "USD",
    });
    assert.equal(estimateCall.headers.get("authorization"), "Key key-id:key-secret");
    assert.equal(estimateCall.body.prompt, "Editorial portrait in soft daylight");
    assert.equal("prompt" in estimateCall.body, true);

    const soulId = await callWorker(worker, env, "/api/estimate", {
      method: "POST",
      body: {
        model: "soul-id/create-character",
        input: { name: "x", input_images: [{ type: "image_url", image_url: "https://example.com/a.jpg" }] },
      },
    });
    assert.equal(soulId.status, 200);
    assert.equal(soulId.json.available, false);
    assert.match(soulId.json.reason, /not available for Soul ID/);

    const pricingOnly = await callWorker(worker, env, "/api/estimate", {
      method: "POST",
      body: { model: "kling-video/v4.0/text-to-video", input: { prompt: "A red tram in rain" } },
    });
    assert.equal(pricingOnly.status, 200);
    assert.equal(pricingOnly.json.available, false);
    assert.equal(pricingOnly.json.type, "description");
    assert.match(pricingOnly.json.pricingDescription, /720p \$0\.1257/);
    assert.match(pricingOnly.json.reason, /pricing details/);

    const unavailable = await callWorker(worker, env, "/api/estimate", {
      method: "POST",
      body: { model: "marketing-studio/image/sunburst", input: { prompt: "hi" } },
    });
    assert.equal(unavailable.status, 200);
    assert.equal(unavailable.json.available, false);
    assert.match(unavailable.json.reason, /not available/);

    const rejected = await callWorker(worker, env, "/api/estimate", {
      method: "POST",
      body: { model: "higgsfield-ai/soul/cinema", input: { prompt: "hi" } },
    });
    assert.equal(rejected.status, 400);
    assert.match(rejected.json.error, /Field required/);

    const invalid = await callWorker(worker, env, "/api/estimate", {
      method: "POST",
      body: { model: "higgsfield-ai/soul/v2/standard", input: {} },
    });
    assert.equal(invalid.status, 400);
    assert.equal(invalid.json.field, "prompt");

    const unknown = await callWorker(worker, env, "/api/estimate", {
      method: "POST",
      body: { model: "nope", input: { prompt: "hi" } },
    });
    assert.equal(unknown.status, 400);
    assert.equal(unknown.json.field, "model");

    const wrongMethod = await callWorker(worker, env, "/api/estimate");
    assert.equal(wrongMethod.status, 405);
  });

  it("aggregates /models/usage analytics, caches briefly, and states balance is unavailable", async () => {
    const env = makeEnv();
    let usageCalls = 0;
    activeMock = installFetch(async (call) => {
      const url = new URL(call.url);
      assert.equal(call.method, "GET");
      assert.equal(url.pathname, "/models/usage");
      assert.equal(url.searchParams.get("timeframe"), "day");
      assert.equal(url.searchParams.get("limit"), "100");
      assert.ok(url.searchParams.get("start"));
      assert.ok(url.searchParams.get("end"));
      assert.equal(call.headers.get("authorization"), "Key key-id:key-secret");
      usageCalls += 1;
      return jsonResponse({
        time_series: [
          {
            bucket: "2026-12-19T00:00:00Z",
            results: [
              { model: "higgsfield-ai/soul/v2/standard", unit: "generation", quantity: "2", unit_price: "0.0940", cost: "0.1880", currency: "USD" },
              { model: "marketing-studio/image/sunburst", unit: "generation", quantity: "1", unit_price: "0.0162", cost: "0.0162", currency: "USD" },
            ],
          },
          {
            bucket: "2026-12-20T00:00:00Z",
            results: [
              { model: "higgsfield-ai/soul/v2/standard", unit: "generation", quantity: "1", unit_price: "0.0940", cost: "0.0940", currency: "USD" },
            ],
          },
        ],
        total: 2,
        page: 1,
        limit: 50,
      });
    });

    const res = await callWorker(worker, env, "/api/usage?days=30&refresh=1");
    assert.equal(res.status, 200);
    assert.equal(res.json.available, true);
    assert.equal(res.json.days, 30);
    assert.equal(res.json.spentUsd, 0.2982);
    assert.equal(res.json.generations, 4);
    assert.equal(res.json.averageUsd, 0.07455);
    assert.equal(res.json.byModel.length, 2);
    assert.equal(res.json.byModel[0].model, "higgsfield-ai/soul/v2/standard");
    assert.equal(res.json.byModel[0].label, "SOUL V2 · Text to image");
    assert.equal(res.json.byModel[0].costUsd, 0.282);
    assert.equal(res.json.byModel[0].generations, 3);
    assert.equal(res.json.byModel[1].costUsd, 0.0162);
    assert.equal(res.json.timeSeries.length, 2);
    assert.equal(res.json.timeSeries[0].costUsd, 0.2042);
    assert.equal(res.json.timeSeries[1].costUsd, 0.094);
    assert.equal(res.json.balanceAvailable, false);
    assert.match(res.json.balanceNote, /does not expose/);
    assert.equal(usageCalls, 1);

    // Second call uses the 30 s cache; refresh=1 forces an upstream call.
    const cached = await callWorker(worker, env, "/api/usage?days=30");
    assert.equal(cached.status, 200);
    assert.equal(cached.json.spentUsd, 0.2982);
    assert.equal(usageCalls, 1);
    const forced = await callWorker(worker, env, "/api/usage?days=30&refresh=1");
    assert.equal(forced.status, 200);
    assert.equal(usageCalls, 2);
  });

  it("maps upstream usage failures and missing credentials", async () => {
    const env = makeEnv();
    activeMock = installFetch(async () => jsonResponse({ detail: "Internal error" }, 500));
    const res = await callWorker(worker, env, "/api/usage?days=30&refresh=1");
    assert.equal(res.status, 502);
    activeMock.restore();
    activeMock = null;
    const missing = makeEnv({ HF_API_KEY: undefined });
    const noKey = await callWorker(worker, missing, "/api/usage?days=30&refresh=1");
    assert.equal(noKey.status, 503);
    assert.equal(noKey.json.code, "missing_credentials");
  });
});

describe("Soul ID and Restyle special workflows", () => {
  it("proxies the Genjutsu Restyle style catalog", async () => {
    const env = makeEnv();
    activeMock = installFetch(async (call) => {
      assert.equal(call.method, "GET");
      assert.equal(call.url, "https://hf.test/models/higgsfield/genjutsu/restyle/v1.0/presets");
      assert.equal(call.headers.get("authorization"), "Key key-id:key-secret");
      return jsonResponse({
        model: "higgsfield/genjutsu/restyle/v1.0",
        items: [
          { id: "c2143317-f28d-4c3c-a0b8-39bd547e08a7", name: "Cel-Shaded CG Anime", preview_url: "https://cdn.test/p.webp" },
        ],
      });
    });
    const res = await callWorker(worker, env, "/api/presets?catalog=genjutsu-restyle");
    assert.equal(res.status, 200);
    assert.equal(res.json.catalog, "genjutsu-restyle");
    assert.equal(res.json.total, 1);
    assert.deepEqual(res.json.items, [
      {
        id: "c2143317-f28d-4c3c-a0b8-39bd547e08a7",
        name: "Cel-Shaded CG Anime",
        type: "style",
        preview_url: "https://cdn.test/p.webp",
      },
    ]);
  });

  it("submits and polls Soul ID character training via /v1/custom-references", async () => {
    const env = makeEnv();
    let getCalls = 0;
    let submitBody = null;
    activeMock = installFetch(async (call) => {
      const url = new URL(call.url);
      if (call.method === "POST" && url.pathname === "/v1/custom-references") {
        submitBody = call.body;
        assert.equal(call.headers.get("authorization"), "Key key-id:key-secret");
        return jsonResponse({
          id: "cr-1",
          name: "My character",
          model_version: "v1",
          status: "not_ready",
          thumbnail_url: null,
          created_at: "2026-12-18T00:00:00Z",
        }, 201);
      }
      if (call.method === "GET" && url.pathname === "/v1/custom-references/cr-1") {
        getCalls += 1;
        if (getCalls === 1) {
          return jsonResponse({ id: "cr-1", name: "My character", model_version: "v1", status: "in_progress" });
        }
        return jsonResponse({
          id: "cr-1",
          name: "My character",
          model_version: "v1",
          status: "completed",
          thumbnail_url: "https://cdn.test/thumb.png",
        });
      }
      if (call.method === "GET" && url.origin === "https://cdn.test") {
        return binaryResponse(PNG_BYTES, "image/png");
      }
      throw new Error(`Unexpected fetch ${call.method} ${call.url}`);
    });

    const create = await callWorker(worker, env, "/api/jobs", {
      method: "POST",
      body: {
        model: "soul-id/create-character",
        input: {
          name: "My character",
          input_images: [
            { type: "image_url", image_url: "https://studio.test/media/a" },
            { type: "image_url", image_url: "https://studio.test/media/b" },
          ],
        },
      },
    });
    assert.equal(create.status, 202);
    assert.deepEqual(submitBody, {
      name: "My character",
      model_version: "v1",
      input_images: [
        { type: "image_url", image_url: "https://studio.test/media/a" },
        { type: "image_url", image_url: "https://studio.test/media/b" },
      ],
    });
    const job = create.json.job;
    assert.equal(job.status, "queued");
    assert.equal(job.canCancel, false, "Soul ID training has no cancel endpoint");
    assert.equal(job.requestId, "cr-1");

    const cancel = await callWorker(worker, env, `/api/jobs/${job.id}/cancel`, { method: "POST" });
    assert.equal(cancel.status, 409);
    assert.equal(cancel.json.code, "not_cancelable");

    const poll1 = await callWorker(worker, env, `/api/jobs/${job.id}`);
    assert.equal(poll1.json.job.status, "in_progress");

    expireRefresh(env, job.id);
    const poll2 = await callWorker(worker, env, `/api/jobs/${job.id}`);
    assert.equal(poll2.json.job.status, "completed");
    const outputs = poll2.json.job.outputs;
    const ref = outputs.find((o) => o.kind === "reference");
    assert.ok(ref, "reference output present");
    assert.deepEqual(ref.reference, {
      id: "cr-1",
      name: "My character",
      model_version: "v1",
      status: "completed",
    });
    const image = outputs.find((o) => o.kind === "image");
    assert.ok(image, "thumbnail archived");
    assert.equal(image.url, `${ORIGIN}/media/${job.id}_image0`);
    assert.equal(getCalls, 2);
  });

  it("creates a Restyle job through the generic path", async () => {
    const env = makeEnv();
    activeMock = installFetch(async (call) => {
      const url = new URL(call.url);
      if (call.method === "POST" && url.pathname === "/higgsfield/genjutsu/restyle/v1.0") {
        assert.deepEqual(call.body, {
          prompt: "Keep the original motion",
          video_url: "https://studio.test/media/clip",
          preset_id: PRESET_ID,
          resolution: "1080p",
        });
        return queued("r-restyle");
      }
      throw new Error(`Unexpected fetch ${call.method} ${call.url}`);
    });
    const create = await callWorker(worker, env, "/api/jobs", {
      method: "POST",
      body: {
        model: "higgsfield/genjutsu/restyle/v1.0",
        input: {
          prompt: "Keep the original motion",
          video_url: "https://studio.test/media/clip",
          preset_id: PRESET_ID,
          resolution: "1080p",
        },
      },
    });
    assert.equal(create.status, 202);
    assert.equal(create.json.job.modelId, "higgsfield/genjutsu/restyle/v1.0");
    assert.equal(create.json.job.canCancel, true);
  });
});

describe("upstream error handling", () => {
  async function setupError(response) {
    const env = makeEnv();
    activeMock = installFetch(async () => response());
    return env;
  }

  it("maps upstream 401 to 502 (not app auth) with upstreamStatus", async () => {
    const env = await setupError(() => jsonResponse({ detail: "Invalid credentials" }, 401));
    const res = await callWorker(worker, env, "/api/jobs", {
      method: "POST",
      body: { model: "image-sunburst", input: { prompt: "hi" } },
    });
    assert.equal(res.status, 502);
    assert.equal(res.json.upstreamStatus, 401);
    assert.equal(res.json.code, undefined);
    assert.match(res.json.error, /Invalid credentials/);
    assert.equal(env.DB.jobs.size, 0);
  });

  it("passes through 429 with Retry-After", async () => {
    const env = await setupError(() =>
      jsonResponse(
        {
          detail: {
            code: "account_queue_full",
            message: "Too many queued generations for this account",
            retryable: true,
            limit: 40,
            retry_after_seconds: 30,
          },
        },
        429,
        { "Retry-After": "30", "X-Correlation-ID": "corr-9" },
      ),
    );
    const res = await callWorker(worker, env, "/api/jobs", {
      method: "POST",
      body: { model: "image-sunburst", input: { prompt: "hi" } },
    });
    assert.equal(res.status, 429);
    assert.equal(res.headers.get("retry-after"), "30");
    assert.equal(res.json.retryAfter, "30");
    assert.equal(res.json.code, "account_queue_full");
    assert.equal(res.json.correlationId, "corr-9");
  });

  it("maps insufficient balance (403) to 402 and validation (422) to 400", async () => {
    const env403 = await setupError(() => jsonResponse({ detail: "Insufficient balance" }, 403));
    const r403 = await callWorker(worker, env403, "/api/jobs", {
      method: "POST",
      body: { model: "image-sunburst", input: { prompt: "hi" } },
    });
    assert.equal(r403.status, 402);
    activeMock.restore();
    const env422 = await setupError(() => jsonResponse({ detail: [{ loc: ["body", "prompt"], msg: "bad" }] }, 422));
    const r422 = await callWorker(worker, env422, "/api/jobs", {
      method: "POST",
      body: { model: "image-sunburst", input: { prompt: "hi" } },
    });
    assert.equal(r422.status, 400);
    assert.match(r422.json.error, /bad/);
  });

  it("reports missing server credentials as 503", async () => {
    const env = makeEnv({ HF_API_KEY: undefined });
    const res = await callWorker(worker, env, "/api/jobs", {
      method: "POST",
      body: { model: "image-sunburst", input: { prompt: "hi" } },
    });
    assert.equal(res.status, 503);
    assert.equal(res.json.code, "missing_credentials");
    const presets = await callWorker(worker, env, "/api/presets");
    assert.equal(presets.status, 503);
  });
});

describe("webhooks", () => {
  const WEBHOOK_SECRET = `whsec_${Buffer.from("webhook-signing-secret-32bytes!").toString("base64")}`;

  it("verifies signatures, archives webhook output, deduplicates deliveries and rejects bad signatures", async () => {
    const env = makeEnv({ HF_WEBHOOK_SECRET: WEBHOOK_SECRET });
    let downloads = 0;
    activeMock = installFetch(async (call) => {
      const url = new URL(call.url);
      if (call.method === "POST" && url.pathname === "/marketing-studio/image/sunburst") {
        assert.equal(url.searchParams.get("hf_webhook"), `${ORIGIN}/api/webhooks/higgsfield`);
        return queued("r-hook");
      }
      if (url.origin === "https://cdn.test") {
        downloads += 1;
        return binaryResponse(PNG_BYTES, "image/png");
      }
      throw new Error(`Unexpected fetch ${call.method} ${call.url}`);
    });
    const create = await callWorker(worker, env, "/api/jobs", {
      method: "POST",
      body: { model: "image-sunburst", input: { prompt: "webhook test" } },
    });
    assert.equal(create.status, 202);
    const job = create.json.job;

    const now = Math.floor(Date.now() / 1000);
    const body = JSON.stringify({
      request_id: "r-hook",
      status: "completed",
      error: null,
      expires_at: "2027-01-03T00:00:00.000Z",
      payload: { images: [{ url: "https://cdn.test/webhook.png", content_type: "image/png" }] },
    });
    const sign = (id) => signWebhook({ secret: WEBHOOK_SECRET, id, timestamp: String(now), body });

    const bad = await callWorker(worker, env, "/api/webhooks/higgsfield", {
      method: "POST",
      auth: false,
      headers: {
        "Content-Type": "application/json",
        "webhook-id": "evt_bad",
        "webhook-timestamp": String(now),
        "webhook-signature": "v1,AAAA",
      },
      body,
    });
    assert.equal(bad.status, 401);
    assert.equal(bad.json.code, "invalid_signature");
    assert.equal(env.DB.jobs.get(job.id).status, "queued");

    const good = await callWorker(worker, env, "/api/webhooks/higgsfield", {
      method: "POST",
      auth: false,
      headers: {
        "Content-Type": "application/json",
        "webhook-id": "evt_1",
        "webhook-timestamp": String(now),
        "webhook-signature": sign("evt_1"),
      },
      body,
    });
    assert.equal(good.status, 200);
    assert.deepEqual(good.json, { ok: true });
    assert.equal(downloads, 1);
    const updated = (await callWorker(worker, env, `/api/jobs/${job.id}`)).json.job;
    assert.equal(updated.status, "completed");
    assert.equal(updated.outputs[0].url, `${ORIGIN}/media/${job.id}_image0`);
    assert.equal(updated.expiresAt, "2027-01-03T00:00:00.000Z");

    const duplicate = await callWorker(worker, env, "/api/webhooks/higgsfield", {
      method: "POST",
      auth: false,
      headers: {
        "Content-Type": "application/json",
        "webhook-id": "evt_1",
        "webhook-timestamp": String(now),
        "webhook-signature": sign("evt_1"),
      },
      body,
    });
    assert.equal(duplicate.status, 200);
    assert.equal(duplicate.json.duplicate, true);
    assert.equal(downloads, 1);
  });

  it("finalizes failed webhook events and retries unknown jobs", async () => {
    const env = makeEnv({ HF_WEBHOOK_SECRET: WEBHOOK_SECRET });
    activeMock = installFetch(async (call) => {
      const url = new URL(call.url);
      if (call.method === "POST" && url.pathname === "/bytedance/seedance-2.0/text-to-video") return queued("r-hook-fail");
      throw new Error(`Unexpected fetch ${call.method} ${call.url}`);
    });
    const create = await callWorker(worker, env, "/api/jobs", {
      method: "POST",
      body: { model: "seedance-2-text", input: { prompt: "waves" } },
    });
    const job = create.json.job;
    const now = Math.floor(Date.now() / 1000);

    const unknownBody = JSON.stringify({ request_id: "r-unknown", status: "failed", error: "x", payload: null });
    const unknown = await callWorker(worker, env, "/api/webhooks/higgsfield", {
      method: "POST",
      auth: false,
      headers: {
        "Content-Type": "application/json",
        "webhook-id": "evt_unknown",
        "webhook-timestamp": String(now),
        "webhook-signature": signWebhook({ secret: WEBHOOK_SECRET, id: "evt_unknown", timestamp: String(now), body: unknownBody }),
      },
      body: unknownBody,
    });
    assert.equal(unknown.status, 503);
    assert.equal(unknown.json.code, "unknown_request");

    const failBody = JSON.stringify({
      request_id: "r-hook-fail",
      status: "failed",
      error: "Generation failed",
      expires_at: "2027-01-04T00:00:00.000Z",
      payload: null,
    });
    const fail = await callWorker(worker, env, "/api/webhooks/higgsfield", {
      method: "POST",
      auth: false,
      headers: {
        "Content-Type": "application/json",
        "webhook-id": "evt_fail",
        "webhook-timestamp": String(now),
        "webhook-signature": signWebhook({ secret: WEBHOOK_SECRET, id: "evt_fail", timestamp: String(now), body: failBody }),
      },
      body: failBody,
    });
    assert.equal(fail.status, 200);
    const updated = await callWorker(worker, env, `/api/jobs/${job.id}`);
    assert.equal(updated.json.job.status, "failed");
    assert.equal(updated.json.job.error, "Generation failed");
    assert.equal(updated.json.job.expiresAt, "2027-01-04T00:00:00.000Z");
  });

  it("returns 503 when the webhook secret is not configured", async () => {
    const env = makeEnv();
    const res = await callWorker(worker, env, "/api/webhooks/higgsfield", {
      method: "POST",
      auth: false,
      body: { request_id: "x", status: "completed" },
    });
    assert.equal(res.status, 503);
    assert.equal(res.json.code, "webhook_not_configured");
  });
});

describe("cron reconciliation", () => {
  it("polls pending jobs and archives completed video output", async () => {
    const env = makeEnv();
    const videoBytes = new Uint8Array([0, 0, 0, 24, 102, 116, 121, 112]);
    activeMock = installFetch(async (call) => {
      const url = new URL(call.url);
      if (call.method === "POST" && url.pathname === "/bytedance/seedance-2.0/text-to-video") return queued("r-cron");
      if (url.pathname === "/requests/r-cron/status") {
        return jsonResponse({
          request_id: "r-cron",
          status: "completed",
          video: { url: "https://cdn.test/out.mp4" },
          expires_at: "2027-01-05T00:00:00.000Z",
        });
      }
      if (url.origin === "https://cdn.test") return binaryResponse(videoBytes, "video/mp4");
      throw new Error(`Unexpected fetch ${call.method} ${call.url}`);
    });
    const create = await callWorker(worker, env, "/api/jobs", {
      method: "POST",
      body: { model: "seedance-2-text", input: { prompt: "waves" } },
    });
    const job = create.json.job;
    const result = await reconcilePending(env);
    assert.equal(result.checked, 1);
    const stored = env.DB.jobs.get(job.id);
    assert.equal(stored.status, "completed");
    assert.equal(stored.output_json.includes(`"kind":"video"`), true);
    assert.equal(stored.output_json.includes(`"mediaId":"${job.id}_video0"`), true);
    assert.ok(env.MEDIA.objects.has(`outputs/${job.id}/${job.id}_video0.mp4`));
    const media = await fetchMedia(env, `/media/${job.id}_video0`);
    assert.equal(media.response.status, 200);
    assert.equal(media.response.headers.get("content-type"), "video/mp4");
    assert.deepEqual(media.bytes, videoBytes);
  });

  it("can be triggered through the scheduled handler with waitUntil", async () => {
    const env = makeEnv();
    activeMock = installFetch(async (call) => {
      const url = new URL(call.url);
      if (call.method === "POST" && url.pathname === "/marketing-studio/image/sunburst") return queued("r-sched");
      if (url.pathname === "/requests/r-sched/status") {
        return jsonResponse({ request_id: "r-sched", status: "completed", images: [{ url: "https://cdn.test/sched.png" }] });
      }
      if (url.origin === "https://cdn.test") return binaryResponse(PNG_BYTES, "image/png");
      throw new Error(`Unexpected fetch ${call.method} ${call.url}`);
    });
    const create = await callWorker(worker, env, "/api/jobs", {
      method: "POST",
      body: { model: "image-sunburst", input: { prompt: "scheduled" } },
    });
    let pending;
    await worker.scheduled({ cron: "* * * * *" }, env, {
      waitUntil(promise) {
        pending = promise;
      },
    });
    assert.ok(pending);
    await pending;
    assert.equal(env.DB.jobs.get(create.json.job.id).status, "completed");
  });
});
