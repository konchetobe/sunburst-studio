/* Sunburst Studio — front-end controller (vanilla ES modules, schema-driven UI). */

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

// ------------------------------------------------------------------- icons

const stroke = (paths) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;

const ICONS = {
  image: stroke('<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.6"/><path d="M21 15l-4.2-4.2a2 2 0 0 0-2.8 0L4 20"/>'),
  video: stroke('<rect x="2.5" y="5" width="14" height="14" rx="3"/><path d="M16.5 10l5-3v10l-5-3z"/>'),
  spark: stroke('<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16z"/>'),
  sun: stroke('<circle cx="12" cy="12" r="4"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M19.1 4.9l-1.8 1.8M6.7 17.3l-1.8 1.8"/>'),
  film: stroke('<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/>'),
  cloud: stroke('<path d="M7 18a4 4 0 0 1-.6-7.95 5.5 5.5 0 0 1 10.7 1.2A3.5 3.5 0 0 1 17 18H7z"/>'),
  arrow: stroke('<path d="M5 12h14M13 6l6 6-6 6"/>'),
  'arrow-right': stroke('<path d="M5 12h14M13 6l6 6-6 6"/>'),
  key: stroke('<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3M14.5 8.5l2 2"/>'),
  upload: stroke('<path d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>'),
  x: stroke('<path d="M6 6l12 12M18 6L6 18"/>'),
  copy: stroke('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>'),
  link: stroke('<path d="M10 13a5 5 0 0 0 7.07 0l2.12-2.12a5 5 0 0 0-7.07-7.07L11 4.9"/><path d="M14 11a5 5 0 0 0-7.07 0L4.8 13.12a5 5 0 0 0 7.07 7.07L13 19.1"/>'),
  download: stroke('<path d="M12 4v12M7 11l5 5 5-5M4 20h16"/>'),
  external: stroke('<path d="M14 4h6v6M20 4l-9 9M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/>'),
  refresh: stroke('<path d="M20 11a8 8 0 0 0-14.9-3M4 4v4h4M4 13a8 8 0 0 0 14.9 3M20 20v-4h-4"/>'),
  check: stroke('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  alert: stroke('<path d="M12 3.5l9.5 16.5h-19L12 3.5z"/><path d="M12 10v4.5M12 17.5v.2"/>'),
  spinner: stroke('<path d="M12 3a9 9 0 1 0 9 9" />'),
  layers: stroke('<path d="M12 3l9 5-9 5-9-5 9-5z"/><path d="M3 12.5l9 5 9-5M3 17l9 5 9-5"/>'),
  wand: stroke('<path d="M4 20L16 8M14 4l1 2.5L17.5 8 15 9.5 14 12l-1-2.5L10.5 8 13 6.5 14 4z"/><path d="M19 14l.6 1.4L21 16l-1.4.6L19 18l-.6-1.4L17 16l1.4-.6L19 14z"/>'),
  search: stroke('<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/>'),
  chevron: stroke('<path d="M6 9l6 6 6-6"/>'),
  plus: stroke('<path d="M12 5v14M5 12h14"/>'),
  sliders: stroke('<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>'),
  music: stroke('<path d="M9 18V5l10-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>'),
  file: stroke('<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5z"/><path d="M14 3v5h5"/>'),
  info: stroke('<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8v.2"/>'),
  wallet: stroke('<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M3 10h18M16.5 15h1.5"/><path d="M6 6V5a2 2 0 0 1 2-2h8"/>'),
  chart: stroke('<path d="M4 20V11M10 20V5M16 20v-6M22 20H2"/>'),
  receipt: stroke('<path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3z"/><path d="M9 8h6M9 12h6M9 16h3"/>'),
};

function iconSvg(name) {
  return ICONS[name] || "";
}

function applyStaticIcons(root = document) {
  for (const el of $$("[data-icon]", root)) {
    const name = el.dataset.icon;
    if (!name || el.dataset.iconReady === name) continue;
    el.innerHTML = iconSvg(name);
    el.dataset.iconReady = name;
  }
}

// ------------------------------------------------------------------ helpers

const STATUS_LABELS = {
  queued: "Queued",
  in_progress: "In progress",
  completed: "Completed",
  failed: "Failed",
  nsfw: "Blocked",
  canceled: "Canceled",
};

const KIND_ACCEPT = {
  image: "image/jpeg,image/png,image/webp,image/gif",
  video: "video/mp4",
  audio: "audio/wav,audio/x-wav,audio/mpeg,audio/mp3,.wav,.mp3",
  file: "image/jpeg,image/png,image/webp,image/gif,video/mp4,audio/wav,audio/x-wav,audio/mpeg,audio/mp3",
};
const KIND_TYPES = {
  image: new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]),
  video: new Set(["video/mp4"]),
  audio: new Set(["audio/wav", "audio/x-wav", "audio/mpeg", "audio/mp3"]),
  file: new Set([
    "image/jpeg", "image/png", "image/webp", "image/gif",
    "video/mp4", "audio/wav", "audio/x-wav", "audio/mpeg", "audio/mp3",
  ]),
};
const KIND_LABEL = { image: "image", video: "video", audio: "audio", file: "file" };
const SIMPLE_TYPES = new Set(["select", "number", "text", "toggle"]);
const DEFAULT_UPLOAD_LIMITS = { image: 10 * 1024 * 1024, video: 95 * 1024 * 1024, audio: 25 * 1024 * 1024 };
const KEY_STORAGE = "sunburst.accessKey";

const PROMPT_IDEAS = {
  image: [
    "Premium skincare on sculpted stone, golden hour",
    "Editorial sneaker floating over wet asphalt",
    "Minimal perfume ad with amber glass and long shadows",
    "Matcha latte in a sunlit café, 35mm film",
  ],
  imageEdit: [
    "Replace the background with warm sculpted stone",
    "Keep the product, add soft golden rim light and long shadows",
    "Turn this into a clean editorial studio shot",
  ],
  video: [
    "Cinematic tracking shot along a coastal road at sunset, warm lens flare",
    "Macro product spin on a turntable, light sweeps across the label",
    "Slow push-in through a neon-lit alley after rain, reflections shimmering",
  ],
  videoEdit: [
    "Change the scene to a golden-hour beach while keeping the motion",
    "Add drifting dust particles and warm cinematic grade",
    "Make the camera move slower and smoother",
  ],
  imageToVideo: [
    "Slow orbit, light sweeps across the product",
    "Gentle push-in with drifting dust particles in warm sun",
    "Handheld follow shot with soft wind and shimmering highlights",
  ],
  reference: [
    "Use the references to build a cohesive campaign scene",
    "Blend the referenced subjects into one cinematic frame",
    "Keep the subject consistent while moving the camera slowly",
  ],
};

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => {
    switch (ch) {
      case "&": return "&amp;";
      case "<": return "&lt;";
      case ">": return "&gt;";
      case '"': return "&quot;";
      default: return "&#39;";
    }
  });
}

function isPending(status) {
  return status === "queued" || status === "in_progress";
}

function isHttpUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function shortId(id) {
  return typeof id === "string" ? id.slice(0, 8) : "";
}

function formatElapsed(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  if (total < 60) return `${total}s`;
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  if (minutes < 60) return `${minutes}m ${String(seconds).padStart(2, "0")}s`;
  const hours = Math.floor(minutes / 60);
  return `${hours}h ${String(minutes % 60).padStart(2, "0")}m`;
}

function timeAgo(timestamp) {
  if (!timestamp) return "";
  const diff = Math.max(0, Date.now() - timestamp);
  const seconds = Math.floor(diff / 1000);
  if (seconds < 45) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

function formatBytes(size) {
  if (!Number.isFinite(size) || size <= 0) return "";
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function shortDesc(text, limit = 170) {
  if (!text) return "";
  const clean = String(text).replace(/\s+/g, " ").trim();
  if (clean.length <= limit) return clean;
  const cut = clean.slice(0, limit);
  const lastSpace = cut.lastIndexOf(" ");
  return `${cut.slice(0, lastSpace > limit * 0.6 ? lastSpace : limit)}…`;
}

function humanizeKey(name) {
  const acronyms = { id: "ID", ids: "IDs", url: "URL", urls: "URLs", uuid: "UUID", hdr: "HDR", fps: "FPS", rgb: "RGB" };
  return String(name)
    .split("_")
    .map((part) => acronyms[part.toLowerCase()] || part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function hexToRgb(hex) {
  const match = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(String(hex || ""));
  if (!match) return [0, 0, 0];
  return [parseInt(match[1], 16), parseInt(match[2], 16), parseInt(match[3], 16)];
}

function newUid() {
  return crypto.randomUUID();
}

function formatUsd(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return "—";
  const decimals = n > 0 && n < 0.01 ? 4 : n < 100 ? 3 : 2;
  let text = n.toFixed(decimals);
  if (text.includes(".")) text = text.replace(/0+$/, "").replace(/\.$/, "");
  if (!text.includes(".")) text += ".00";
  else {
    const frac = text.split(".")[1];
    if (frac.length < 2) text += "0".repeat(2 - frac.length);
  }
  return `$${text}`;
}

function formatDayLabel(value) {
  try {
    return new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric" });
  } catch {
    return "";
  }
}

function formatClock(timestamp) {
  try {
    return new Date(timestamp).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

// -------------------------------------------------------------------- state

const state = {
  health: null,
  catalog: null,
  modelsByKey: {},
  modelKey: null,
  view: "create",
  prompts: {},
  complex: {},
  advancedOpen: {},
  refs: [],
  enhance: {
    enabled: false,
    loading: false,
    loaded: false,
    items: [],
    selectedId: "",
    error: null,
    product: null,
    model: null,
  },
  restyle: {
    loading: false,
    loaded: false,
    items: [],
    selectedId: "",
    error: null,
  },
  uploadLimits: { ...DEFAULT_UPLOAD_LIMITS },
  uploadingCount: 0,
  submitting: false,
  pendingSubmit: null,
  formError: null,
  currentJob: null,
  jobs: [],
  pollTimer: null,
  libraryFilter: "all",
  accessKey:
    localStorage.getItem(KEY_STORAGE) || sessionStorage.getItem(KEY_STORAGE) || "",
  keyRemembered: Boolean(localStorage.getItem(KEY_STORAGE)),
  auth: null,
  adminKeys: {
    loading: false,
    loaded: false,
    items: [],
    bootstrap: null,
    error: null,
    creating: false,
    createError: null,
    newSecret: null,
    newKey: null,
    revokingId: null,
  },
  modelDialog: { filter: "all", query: "" },
  usage: {
    loading: false,
    loaded: false,
    data: null,
    error: null,
    requestId: 0,
  },
  estimate: {
    status: "idle",
    signature: "",
    usd: null,
    credits: null,
    discount: null,
    pricingDescription: null,
    message: "",
    requestId: 0,
  },
  toastTimers: new Map(),
  dialogMode: "unlock",
};

let estimateTimer = null;
const estimateCache = new Map();

function currentModel() {
  return state.modelsByKey[state.modelKey] || null;
}

function isHealthReady() {
  return Boolean(state.health?.configured && state.health?.storageReady);
}

function isUploading() {
  return state.uploadingCount > 0;
}

function locateFieldElement(name) {
  return (
    $(`#dynamic-controls [data-field="${name}"]`) ||
    $(`#dynamic-controls [data-url-block="${name}"]`) ||
    $(`#dynamic-controls [data-list-block="${name}"]`) ||
    $(`#dynamic-controls [data-string-list-block="${name}"]`) ||
    $(`#dynamic-controls [data-multiprompt-block="${name}"]`) ||
    $(`#dynamic-controls [data-rgb-list-block="${name}"]`) ||
    $(`#dynamic-controls [data-rgb-object-block="${name}"]`) ||
    $(`#dynamic-controls [data-slot-block="${name}"]`) ||
    $("#prompt")
  );
}

function fieldByName(model, name) {
  return model?.fields?.find((field) => field.name === name) || null;
}

function maxBytesForKind(kind) {
  return state.uploadLimits[kind] ?? DEFAULT_UPLOAD_LIMITS.image;
}

// ------------------------------------------------------------------ network

function authHeaders(extra = {}) {
  const headers = { ...extra };
  if (state.accessKey) headers["X-App-Key"] = state.accessKey;
  return headers;
}

async function parseResponse(res) {
  const contentType = res.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    try { return await res.json(); } catch { return null; }
  }
  const text = await res.text();
  if (!text) return null;
  try { return JSON.parse(text); } catch { return { raw: text }; }
}

async function api(path, { method = "GET", body, headers = {}, raw = false } = {}) {
  const init = { method, headers: authHeaders(headers) };
  if (body !== undefined) {
    if (raw) {
      init.body = body;
    } else {
      init.headers["Content-Type"] = "application/json";
      init.body = JSON.stringify(body);
    }
  }
  let res;
  try {
    res = await fetch(path, init);
  } catch {
    const err = new Error("Network error — check your connection and try again.");
    err.code = "network_error";
    throw err;
  }
  const data = await parseResponse(res);
  if (!res.ok) {
    if (res.status === 401 && data?.code === "app_unauthorized") {
      state.auth = null;
      renderAuth();
      closeKeysDialog();
      openKeyDialog("unlock");
    }
    const err = new Error(data?.error || data?.detail || `Request failed (${res.status})`);
    err.status = res.status;
    err.code = data?.code;
    err.field = data?.field;
    err.retryAfter = data?.retryAfter ?? res.headers.get("Retry-After");
    err.data = data;
    throw err;
  }
  return data;
}

async function loadHealth() {
  try {
    const res = await fetch("/api/health", { headers: { Accept: "application/json" } });
    state.health = await res.json();
  } catch {
    state.health = { ok: false, configured: false, accessKeyRequired: false, storageReady: false };
  }
  renderHealth();
  renderAuth();
  updateFormMessage();
  updateSubmitState();
}

function renderAuth() {
  const role = state.auth?.role;
  const keysBtn = $("#admin-keys-btn");
  const nav = $(".main-nav");
  if (keysBtn) keysBtn.hidden = role !== "admin";
  if (nav) nav.classList.toggle("is-admin", role === "admin");
  const label = $("#access-key-label");
  if (label) label.textContent = role === "admin" ? "Admin" : role === "member" ? "Member" : "Access key";
  const btn = $("#access-key-btn");
  if (btn) {
    btn.title =
      role === "admin"
        ? `Admin access key${state.auth?.label ? ` · ${state.auth.label}` : ""}`
        : role === "member"
          ? `Member access key${state.auth?.label ? ` · ${state.auth.label}` : ""}`
          : "Studio access key";
  }
  renderUsageBar();
}

async function loadAuth() {
  if (!state.accessKey) {
    state.auth = null;
    renderAuth();
    return false;
  }
  try {
    const res = await fetch("/api/auth/me", { headers: { "X-App-Key": state.accessKey } });
    if (res.ok) {
      state.auth = await res.json();
      renderAuth();
      return true;
    }
    state.auth = null;
    renderAuth();
    return false;
  } catch {
    state.auth = null;
    renderAuth();
    return false;
  }
}

function renderHealth() {
  const pill = $("#config-pill");
  const text = $(".status-text", pill);
  const keyBtn = $("#access-key-btn");
  const health = state.health;
  pill.classList.remove("is-ready", "is-warn", "is-error");
  let label = "Connecting…";
  if (!health) {
    label = "Connecting…";
  } else if (!health.storageReady) {
    pill.classList.add("is-error");
    label = "Storage not ready";
  } else if (!health.configured) {
    pill.classList.add("is-warn");
    label = "HF_API_KEY missing";
  } else {
    pill.classList.add("is-ready");
    label = "Higgsfield connected";
  }
  text.textContent = label;
  pill.title = label;
  pill.setAttribute("aria-label", `Server status: ${label}`);
  if (health?.accessKeyRequired || state.accessKey) keyBtn.classList.remove("hidden");
  else keyBtn.classList.add("hidden");
}

async function loadCatalog() {
  const data = await api("/api/models");
  state.catalog = data;
  state.modelsByKey = Object.fromEntries((data.models || []).map((model) => [model.key, model]));
  if (data.limits?.uploadLimits) {
    state.uploadLimits = { ...DEFAULT_UPLOAD_LIMITS, ...data.limits.uploadLimits };
  }
  const counts = { all: data.models.length, image: 0, video: 0 };
  for (const model of data.models) counts[model.kind] = (counts[model.kind] || 0) + 1;
  const setText = (id, value) => { const el = $(id); if (el) el.textContent = String(value); };
  setText("#count-all", counts.all);
  setText("#count-image", counts.image);
  setText("#count-video", counts.video);
  const subtitle = $("#model-dialog-subtitle");
  if (subtitle) {
    subtitle.textContent = `${counts.all} Higgsfield workflows · ${counts.image} image · ${counts.video} video`;
  }

  let preferred = state.modelKey;
  if (!preferred || !state.modelsByKey[preferred]) {
    try {
      const saved = localStorage.getItem("sunburst.model");
      if (saved && state.modelsByKey[saved]) preferred = saved;
    } catch { /* ignore */ }
  }
  if (!preferred || !state.modelsByKey[preferred]) {
    preferred = state.modelsByKey["marketing-studio/image/sunburst"]
      ? "marketing-studio/image/sunburst"
      : data.models[0]?.key;
  }
  // refresh metadata for already loaded models without losing the selected key
  if (preferred) setModel(preferred, { initial: !state.modelKey });
}

async function loadJobs({ silent = false } = {}) {
  try {
    const data = await api("/api/jobs?limit=60");
    state.jobs = Array.isArray(data.jobs) ? data.jobs : [];
    if (state.currentJob) {
      const fresh = state.jobs.find((job) => job.id === state.currentJob.id);
      if (fresh && !state.submitting) state.currentJob = fresh;
    }
    updateLibraryCount();
    renderRecent();
    renderLibrary();
  } catch (err) {
    if (err.status === 401) return;
    if (!silent) showToast(err.message || "Could not load your library.", "error");
  }
}

function updateLibraryCount() {
  const badge = $("#library-count");
  const count = state.jobs.length;
  badge.textContent = String(count);
  badge.hidden = count === 0;
}

// ------------------------------------------------------------- form messages

function setFormError(message) {
  state.formError = message ? { message, type: "error" } : null;
  updateFormMessage();
}

function clearFormError() {
  if (!state.formError) return;
  state.formError = null;
  updateFormMessage();
}

function updateFormMessage() {
  const box = $("#form-message");
  const health = state.health;
  let message = null;
  let type = "error";
  if (state.formError) {
    message = state.formError.message;
    type = state.formError.type;
  } else if (health && (!health.storageReady || !health.configured)) {
    type = "info";
    message = !health.storageReady
      ? "Storage is not ready yet. Bind the D1 database and R2 bucket, run the migration, and redeploy."
      : "Higgsfield credentials aren't configured on the server yet. Add the HF_API_KEY Worker secret, then reload.";
  }
  if (!message) {
    box.classList.add("hidden");
    box.textContent = "";
    box.classList.remove("is-info");
    return;
  }
  box.textContent = message;
  box.classList.remove("hidden");
  box.classList.toggle("is-info", type === "info");
}

function updateSubmitState() {
  const btn = $("#submit-btn");
  if (!btn) return;
  const model = currentModel();
  const label = $(".btn-label", btn);
  const icon = $(".btn-icon", btn);
  const uploading = isUploading();
  btn.disabled = state.submitting || uploading || !state.catalog || !model || !isHealthReady();
  btn.classList.toggle("is-loading", state.submitting);
  if (!model) {
    label.textContent = "Loading…";
    icon.innerHTML = iconSvg("spinner");
    return;
  }
  if (state.submitting) {
    label.textContent = model.kind === "video" ? "Starting render…" : "Starting…";
    icon.innerHTML = iconSvg("spinner");
  } else if (uploading) {
    label.textContent = "Uploading…";
    icon.innerHTML = iconSvg("upload");
  } else {
    label.textContent = submitLabel(model);
    icon.innerHTML = iconSvg("arrow");
  }
}

function submitLabel(model) {
  if (model.feature === "custom-reference") return "Start character training";
  if (model.feature === "restyle-presets") return "Restyle video";
  const w = model.workflow.toLowerCase();
  if (w.includes("finalize")) return "Finalize draft";
  if (w.includes("extend")) return "Extend video";
  if (w.includes("generate ads")) return "Generate ads";
  if (model.kind === "image") return w.includes("edit") ? "Edit image" : "Generate image";
  if (w.includes("edit")) return "Edit video";
  if (w.includes("image to video") || w.includes("frames") || w.includes("motion")) return "Animate image";
  return "Generate video";
}

// ------------------------------------------------------------- model picker

function modelPromptPlaceholder(model) {
  const w = model.workflow.toLowerCase();
  if (model.kind === "image") {
    if (w.includes("edit") || w.includes("generate and edit") || model.family.startsWith("Marketing Studio")) {
      return "Describe the image — or how to edit your reference images…";
    }
    return "Describe the image, style, lighting and composition…";
  }
  if (w.includes("edit") || w.includes("restyle") || w.includes("swap")) return "Describe the change to apply…";
  if (w.includes("extend")) return "Describe what happens next in the clip…";
  if (w.includes("finalize")) return "";
  if (w.includes("image to video") || w.includes("frames")) return "Describe the motion, camera move and mood (optional)…";
  if (w.includes("reference")) return "Describe the scene and how to use your references…";
  if (w.includes("draft")) return "";
  return "Describe the shot, subject, motion and camera…";
}

function promptIdeasFor(model) {
  if (!model.prompt) return [];
  const w = model.workflow.toLowerCase();
  if (model.feature === "restyle-presets") {
    return ["Preserve the original movement and camera composition.", "Styled anime look with crisp, clean lighting."];
  }
  if (w.includes("extend")) return ["The camera continues to glide forward as the scene opens into a golden skyline."];
  if (w.includes("edit") || w.includes("swap") || w.includes("restyle")) return PROMPT_IDEAS.imageEdit;
  if (model.kind === "image") return PROMPT_IDEAS.image;
  if (w.includes("reference")) return PROMPT_IDEAS.reference;
  if (w.includes("image to video") || w.includes("frames")) return PROMPT_IDEAS.imageToVideo;
  return PROMPT_IDEAS.video;
}

function renderModelSelector() {
  const model = currentModel();
  if (!model) return;
  const icon = $("#model-selector-icon");
  const meta = $("#model-selector-meta");
  const label = $("#model-selector-label");
  const btn = $("#model-selector-btn");
  icon.innerHTML = iconSvg(model.kind === "image" ? "image" : "film");
  meta.textContent = `${model.provider} · ${model.kind === "image" ? "Image" : "Video"} · ${model.workflow}`;
  label.textContent = model.label;
  btn.title = model.label;
}

function renderPromptArea(model) {
  const field = $("#prompt-field");
  const promptEl = $("#prompt");
  const label = $("#prompt-label");
  if (!model.prompt) {
    field.classList.add("hidden");
    $("#prompt-ideas").innerHTML = "";
    return;
  }
  field.classList.remove("hidden");
  label.textContent = model.prompt.required ? "Prompt" : "Prompt (optional)";
  promptEl.placeholder = modelPromptPlaceholder(model);
  promptEl.required = Boolean(model.prompt.required);
  promptEl.value = state.prompts[model.key] ?? "";
  updatePromptCount();
  const ideas = promptIdeasFor(model);
  const container = $("#prompt-ideas");
  container.innerHTML = ideas
    .map((idea) => `<button type="button" class="idea-chip" data-idea="${esc(idea)}">${esc(idea)}</button>`)
    .join("");
}

function updatePromptCount() {
  const promptEl = $("#prompt");
  const countEl = $("#prompt-count");
  const model = currentModel();
  if (!promptEl || !countEl || !model?.prompt) return;
  const max = model.prompt.maxLength;
  const length = Array.from(promptEl.value).length;
  countEl.textContent = max ? `${length} / ${max}` : `${length}`;
  countEl.classList.toggle("is-near", Boolean(max) && length > max * 0.9);
}

function renderNotes(model) {
  const container = $("#model-notes");
  if (!model) {
    container.classList.add("hidden");
    return;
  }
  const notes = Array.isArray(model.notes) ? model.notes : [];
  const details = notes.length
    ? `<details class="model-notes-details"><summary>${iconSvg("info")} Usage notes (${notes.length})</summary><ul>${notes
        .map((note) => `<li>${esc(note)}</li>`)
        .join("")}</ul></details>`
    : "";
  const docs = model.sourceUrl
    ? `<a class="model-notes-link" href="${esc(model.sourceUrl)}" target="_blank" rel="noreferrer">API docs ${iconSvg("external")}</a>`
    : "";
  container.innerHTML = `
    <div class="model-notes-head">
      <p class="model-notes-desc">${esc(model.description || model.label)}</p>
      ${docs}
    </div>
    ${details}`;
  container.classList.remove("hidden");
}

// ------------------------------------------------------------------- models

function setModel(modelKey, { initial = false } = {}) {
  const model = state.modelsByKey[modelKey];
  if (!model) return;
  const promptEl = $("#prompt");
  if (state.modelKey && state.modelKey !== modelKey && promptEl) {
    state.prompts[state.modelKey] = promptEl.value;
  }
  state.modelKey = modelKey;
  try {
    localStorage.setItem("sunburst.model", modelKey);
  } catch { /* ignore */ }
  state.formError = null;
  state.pendingSubmit = null;
  resetComplexState(model);
  renderModelSelector();
  renderPromptArea(model);
  renderNotes(model);
  renderControls(model);
  renderSpecials(model);
  applyStaticIcons($("#special-sections"));
  updateFormMessage();
  updateSubmitState();
  if (model.feature === "restyle-presets" && !state.restyle.loaded && !state.restyle.loading) {
    loadRestylePresets();
  }
  if (!initial && window.scrollY > 360) {
    $("#studio-form")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  resetEstimate();
  scheduleEstimate(650);
}

function openModelDialog() {
  const dialog = $("#model-dialog");
  if (!dialog || dialog.open) return;
  closeKeysDialog();
  closeUsageDialog();
  state.modelDialog.query = "";
  state.modelDialog.filter = "all";
  const search = $("#model-search");
  if (search) search.value = "";
  for (const btn of $$("#model-filter-tabs [data-model-filter]")) {
    btn.classList.toggle("is-active", btn.dataset.modelFilter === "all");
  }
  renderModelDialogList();
  if (typeof dialog.showModal === "function") dialog.showModal();
  else dialog.setAttribute("open", "");
  setTimeout(() => {
    const selected = $(".model-option.is-selected", dialog);
    if (selected) selected.scrollIntoView({ block: "center" });
  }, 30);
}

function closeModelDialog() {
  const dialog = $("#model-dialog");
  if (!dialog) return;
  if (dialog.open) dialog.close();
  else dialog.removeAttribute("open");
}

function matchesQuery(model, tokens) {
  if (!tokens.length) return true;
  const haystack = [
    model.label,
    model.family,
    model.workflow,
    model.provider,
    model.kind,
    model.description,
    model.key,
  ]
    .join(" ")
    .toLowerCase();
  return tokens.every((token) => haystack.includes(token));
}

function modelOptionMarkup(model, { compact = false } = {}) {
  const selected = model.key === state.modelKey;
  const iconName = model.kind === "image" ? "image" : "film";
  if (compact) {
    return `
      <button type="button" class="featured-pick ${selected ? "is-selected" : ""}" data-select-model="${esc(model.key)}">
        <span class="featured-pick-icon">${iconSvg(iconName)}</span>
        <span class="featured-pick-text">
          <strong>${esc(model.family)}</strong>
          <small>${esc(model.workflow)}</small>
        </span>
      </button>`;
  }
  return `
    <button type="button" class="model-option ${selected ? "is-selected" : ""}" data-select-model="${esc(model.key)}" aria-pressed="${selected}">
      <span class="model-option-icon">${iconSvg(iconName)}</span>
      <span class="model-option-text">
        <span class="model-option-top">
          <strong>${esc(model.label)}</strong>
          ${selected ? `<span class="model-option-check">${iconSvg("check")}</span>` : ""}
        </span>
        <span class="model-option-meta">${esc(model.provider)} · ${model.kind === "image" ? "Image" : "Video"} · ${esc(model.workflow)}</span>
        <span class="model-option-desc">${esc(shortDesc(model.description, 110))}</span>
      </span>
    </button>`;
}

function renderModelDialogList() {
  const list = $("#model-list");
  if (!list || !state.catalog) return;
  const filter = state.modelDialog.filter;
  const tokens = state.modelDialog.query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const all = state.catalog.models || [];
  const filtered = all.filter(
    (model) => (filter === "all" || model.kind === filter) && matchesQuery(model, tokens),
  );

  if (!filtered.length) {
    list.innerHTML = `
      <div class="model-empty">
        <div class="empty-glyph">${iconSvg("search")}</div>
        <h3>No models match “${esc(state.modelDialog.query)}”</h3>
        <p>Try a family name like Kling, Seedance, Recraft or Wan, or clear the search to browse all 97 workflows.</p>
        <button type="button" class="ghost-btn" id="model-clear-search">Clear search</button>
      </div>`;
    return;
  }

  if (tokens.length) {
    list.innerHTML = `
      <div class="model-results-count">${filtered.length} result${filtered.length === 1 ? "" : "s"}</div>
      <div class="model-results-list">${filtered.map((model) => modelOptionMarkup(model)).join("")}</div>`;
    return;
  }

  const featured = (state.catalog.featured || [])
    .map((key) => state.modelsByKey[key])
    .filter((model) => model && (filter === "all" || model.kind === filter));
  const featuredHtml = featured.length
    ? `<div class="model-section-label">Popular</div><div class="featured-strip">${featured
        .map((model) => modelOptionMarkup(model, { compact: true }))
        .join("")}</div>`
    : "";

  const families = new Map();
  for (const model of filtered) {
    if (!families.has(model.family)) families.set(model.family, []);
    families.get(model.family).push(model);
  }
  const groupsHtml = Array.from(families.entries())
    .map(
      ([family, items]) => `
        <section class="model-family">
          <div class="model-family-head">
            <h3>${esc(family)}</h3>
            <span>${items.length} workflow${items.length === 1 ? "" : "s"}</span>
          </div>
          <div class="model-family-items">${items.map((model) => modelOptionMarkup(model)).join("")}</div>
        </section>`,
    )
    .join("");
  list.innerHTML = `${featuredHtml}<div class="model-section-label">All models</div>${groupsHtml}`;
}

function chooseModelFromDialog(modelKey) {
  if (!state.modelsByKey[modelKey]) return;
  closeModelDialog();
  setModel(modelKey);
}

// ----------------------------------------------------------- generic fields

function fieldHelp(field) {
  const parts = [];
  if (field.description) parts.push(shortDesc(field.description, 180));
  if (field.type === "number") {
    const range = [];
    if (field.min !== undefined) range.push(`min ${field.min}`);
    if (field.max !== undefined) range.push(`max ${field.max}`);
    if (range.length) parts.push(range.join(" · "));
  }
  if (field.type === "text" || field.type === "textarea") {
    if (field.minLength || field.maxLength) {
      const bits = [];
      if (field.minLength) bits.push(`≥ ${field.minLength}`);
      if (field.maxLength) bits.push(`≤ ${field.maxLength}`);
      parts.push(`${bits.join(" / ")} chars`);
    }
  }
  if (field.format === "uuid" && !field.description) parts.push("UUID");
  return parts.join(" · ");
}

function addCustomDefaults(field) {
  if (field.type === "url") return null;
  if (field.type === "url_list" || field.type === "image_object_list") {
    const min = field.minItems ?? (field.required ? 1 : 0);
    const items = [];
    const startCount = field.required ? Math.max(1, min) : 0;
    for (let i = 0; i < startCount; i += 1) items.push({ uid: newUid(), url: "", status: "ready" });
    return items;
  }
  if (field.type === "string_list") {
    const min = field.minItems ?? 0;
    const items = [];
    const startCount = field.required ? Math.max(1, min) : 0;
    for (let i = 0; i < startCount; i += 1) items.push({ uid: newUid(), value: "" });
    return items;
  }
  if (field.type === "number_list") {
    const min = field.minItems ?? 0;
    const items = [];
    const startCount = field.required ? Math.max(1, min) : 0;
    for (let i = 0; i < startCount; i += 1) items.push({ uid: newUid(), value: "" });
    return items;
  }
  if (field.type === "multi_prompt_list") {
    const min = field.minItems ?? 0;
    const items = [];
    const startCount = field.required ? Math.max(1, min) : 0;
    for (let i = 0; i < startCount; i += 1) items.push({ uid: newUid(), prompt: "", duration: "" });
    return items;
  }
  if (field.type === "rgb_list") return [];
  if (field.type === "rgb_object") return null;
  return null;
}

function resetComplexState(model) {
  state.complex = {};
  for (const field of model.fields) {
    if (!SIMPLE_TYPES.has(field.type)) state.complex[field.name] = addCustomDefaults(field);
  }
}

function renderControls(model) {
  const container = $("#dynamic-controls");
  if (!model) {
    container.innerHTML = "";
    return;
  }
  const basic = model.fields.filter((field) => !field.advanced);
  const advanced = model.fields.filter((field) => field.advanced);
  const isOpen = Boolean(state.advancedOpen[model.key]);
  let html = renderFieldRun(basic);
  if (advanced.length) {
    html += `
      <button type="button" class="advanced-toggle" data-advanced-toggle aria-expanded="${isOpen}">
        <span class="advanced-toggle-icon">${iconSvg("sliders")}</span>
        <span class="advanced-toggle-label">${isOpen ? "Hide" : "Show"} more settings</span>
        <span class="advanced-toggle-count">${advanced.length}</span>
        <span class="advanced-toggle-chevron">${iconSvg("chevron")}</span>
      </button>
      <div class="advanced-fields ${isOpen ? "" : "hidden"}" data-advanced-panel>
        ${renderFieldRun(advanced)}
      </div>`;
  }
  container.innerHTML = html || `<p class="no-options-note">This workflow only needs the prompt — no extra settings.</p>`;
  applyStaticIcons(container);
}

function renderFieldRun(fields) {
  let html = "";
  let run = [];
  const flush = () => {
    if (!run.length) return;
    html += `<div class="controls-grid ${run.length === 1 ? "is-single" : ""}">${run.map(renderSimpleField).join("")}</div>`;
    run = [];
  };
  for (const field of fields) {
    if (SIMPLE_TYPES.has(field.type)) {
      run.push(field);
    } else {
      flush();
      html += `<div class="field-stack">${renderComplexField(field)}</div>`;
    }
  }
  flush();
  return html;
}

function requiredMark(field) {
  if (field.required) return `<span class="req-star" aria-hidden="true">*</span>`;
  return "";
}

function helpHtml(field) {
  const help = fieldHelp(field);
  if (!help) return "";
  return `<p class="control-hint" title="${esc(field.description || help)}">${esc(help)}</p>`;
}

function helpHtmlBlock(field) {
  const help = fieldHelp(field);
  if (!help) return "";
  return `<p class="field-desc" title="${esc(field.description || help)}">${esc(help)}</p>`;
}

function renderSimpleField(field) {
  const id = `field-${field.name}`;
  const label = `<label class="control-label" for="${id}">${esc(field.label)}${requiredMark(field)}</label>`;
  if (field.type === "select") {
    const options = field.options || [];
    const hasDefault = field.defaultValue !== undefined;
    let selectedIndex = hasDefault ? options.indexOf(field.defaultValue) : -1;
    if (selectedIndex === -1) selectedIndex = -1;
    const emptyOption = field.required ? "" : `<option value="" ${selectedIndex === -1 ? "selected" : ""}>${hasDefault ? "Default" : "Not set"}</option>`;
    const optionHtml = options
      .map((opt, i) => `<option value="${i}" ${i === selectedIndex ? "selected" : ""}>${esc(String(opt))}</option>`)
      .join("");
    return `
      <div class="control">
        ${label}
        <div class="select-wrap"><select id="${id}" data-field="${esc(field.name)}">${emptyOption}${optionHtml}</select></div>
        ${helpHtml(field)}
      </div>`;
  }
  if (field.type === "number") {
    const attrs = [];
    if (field.min !== undefined) attrs.push(`min="${field.min}"`);
    if (field.max !== undefined) attrs.push(`max="${field.max}"`);
    attrs.push(`step="${field.step === "any" ? "any" : "1"}"`);
    const placeholder = field.defaultValue !== undefined ? "" : field.required ? "Required" : field.min !== undefined && field.max !== undefined ? `${field.min}–${field.max}` : "Auto";
    const value = field.defaultValue !== undefined ? `value="${esc(String(field.defaultValue))}"` : "";
    return `
      <div class="control">
        ${label}
        <input id="${id}" data-field="${esc(field.name)}" type="number" inputmode="${field.step === "any" ? "decimal" : "numeric"}" ${attrs.join(" ")} ${value} placeholder="${esc(placeholder)}" />
        ${helpHtml(field)}
      </div>`;
  }
  if (field.type === "toggle") {
    return `
      <label class="control toggle-control" for="${id}">
        <input id="${id}" data-field="${esc(field.name)}" type="checkbox" ${field.defaultValue ? "checked" : ""} />
        <span class="switch"></span>
        <span class="toggle-text">
          <span class="control-label">${esc(field.label)}${requiredMark(field)}</span>
          ${fieldHelp(field) ? `<span class="control-hint">${esc(shortDesc(fieldHelp(field), 110))}</span>` : ""}
        </span>
      </label>`;
  }
  // text
  const placeholder = field.name === "name" ? "e.g. My character" : field.required ? "Required" : "Optional";
  const value = field.defaultValue !== undefined ? `value="${esc(String(field.defaultValue))}"` : "";
  return `
    <div class="control">
      ${label}
      <input id="${id}" data-field="${esc(field.name)}" type="text" ${value} placeholder="${esc(placeholder)}" autocomplete="off" />
      ${helpHtml(field)}
    </div>`;
}

function previewInner(kind, item) {
  if (item?.status === "uploading") return `<span class="spinner"></span>`;
  const hasUrl = item?.url && isHttpUrl(item.url);
  if (hasUrl && kind === "image") {
    return `<img src="${esc(item.previewUrl || item.url)}" alt="" loading="lazy" onerror="this.style.opacity='0.15'" />`;
  }
  const iconName = hasUrl
    ? kind === "video"
      ? "film"
      : kind === "audio"
        ? "music"
        : kind === "image"
          ? "image"
          : "file"
    : kind === "video"
      ? "film"
      : kind === "audio"
        ? "music"
        : kind === "image"
          ? "image"
          : "link";
  return `<span class="media-kind-icon">${iconSvg(iconName)}</span>`;
}

function urlPlaceholder(kind) {
  switch (kind) {
    case "image": return "Paste a public image URL or upload";
    case "video": return "Paste a public video URL (.mp4) or upload";
    case "audio": return "Paste a public audio URL (WAV/MP3) or upload";
    default: return "Paste a public URL or upload";
  }
}

function renderComplexField(field) {
  switch (field.type) {
    case "url": return renderUrlField(field);
    case "url_list":
    case "image_object_list": return renderUrlListField(field);
    case "string_list": return renderStringListField(field);
    case "number_list": return renderNumberListField(field);
    case "multi_prompt_list": return renderMultiPromptField(field);
    case "rgb_list": return renderRgbListField(field);
    case "rgb_object": return renderRgbObjectField(field);
    case "textarea": return renderTextareaField(field);
    case "json": return renderJsonField(field);
    default: return "";
  }
}

function renderTextareaField(field) {
  const help = fieldHelp(field);
  const value = field.defaultValue !== undefined ? esc(String(field.defaultValue)) : "";
  return `
    <div class="field-block">
      <div class="field-label-row">
        <label class="field-label" for="field-${esc(field.name)}">${esc(field.label)}${requiredMark(field)}</label>
      </div>
      ${helpHtmlBlock(field)}
      <textarea id="field-${esc(field.name)}" class="field-textarea" data-field="${esc(field.name)}" rows="3" placeholder="${esc(shortDesc(field.description || field.label, 120))}">${value}</textarea>
    </div>`;
}

function renderJsonField(field) {
  const value = field.defaultValue !== undefined ? esc(JSON.stringify(field.defaultValue, null, 2)) : "";
  return `
    <div class="field-block">
      <div class="field-label-row">
        <label class="field-label" for="field-${esc(field.name)}">${esc(field.label)}${requiredMark(field)}</label>
        <span class="field-type-tag">JSON</span>
      </div>
      ${helpHtmlBlock(field)}
      <textarea id="field-${esc(field.name)}" class="field-textarea json-input" data-json-field="${esc(field.name)}" rows="4" spellcheck="false" placeholder="${esc(field.example || "{}")}">${value}</textarea>
    </div>`;
}

function renderUrlField(field) {
  const kind = field.mediaKind || "image";
  const item = state.complex[field.name];
  const help = fieldHelp(field);
  const inputId = `field-${field.name}`;
  const clearHidden = item?.url ? "" : "hidden";
  return `
    <div class="field-block" data-url-block="${esc(field.name)}">
      <div class="field-label-row">
        <label class="field-label" for="${esc(inputId)}">${esc(field.label)}${requiredMark(field)}</label>
        <span class="field-type-tag">${esc(KIND_LABEL[kind] || kind)}</span>
      </div>
      ${helpHtmlBlock(field)}
      <div class="media-url-control">
        <div class="media-preview" data-url-preview="${esc(field.name)}">${previewInner(kind, item)}</div>
        <div class="media-url-main">
          <input type="url" id="${esc(inputId)}" data-url-input="${esc(field.name)}" inputmode="url" autocomplete="off" spellcheck="false" placeholder="${esc(urlPlaceholder(kind))}" value="${esc(item?.url || "")}" />
          <div class="media-url-actions">
            <button type="button" class="slot-mini-btn" data-url-browse="${esc(field.name)}">${iconSvg("upload")} Upload ${esc(KIND_LABEL[kind] || "file")}</button>
            <button type="button" class="slot-mini-btn" data-url-clear="${esc(field.name)}" ${clearHidden}>Clear</button>
            <input type="file" accept="${esc(KIND_ACCEPT[kind] || KIND_ACCEPT.file)}" data-url-file="${esc(field.name)}" hidden />
          </div>
        </div>
      </div>
    </div>`;
}

function renderUrlListField(field) {
  const kind = field.mediaKind || "image";
  const items = state.complex[field.name] || [];
  const minItems = field.minItems ?? 0;
  const maxItems = field.maxItems;
  const canAdd = maxItems === undefined || items.length < maxItems;
  const help = fieldHelp(field);
  const rows = items
    .map((item) => {
      const removable = !field.required || items.length > Math.max(1, minItems);
      return `
        <div class="url-row" data-uid="${esc(item.uid)}">
          <div class="url-thumb" data-list-preview="${esc(field.name)}" data-uid="${esc(item.uid)}">${previewInner(kind, item)}</div>
          <input type="url" data-list-input="${esc(field.name)}" data-uid="${esc(item.uid)}" inputmode="url" autocomplete="off" spellcheck="false" placeholder="${esc(urlPlaceholder(kind))}" value="${esc(item.url || "")}" aria-label="${esc(field.label)} URL" />
          <div class="url-row-actions">
            <button type="button" class="icon-action" data-list-upload="${esc(field.name)}" data-uid="${esc(item.uid)}" title="Upload ${esc(KIND_LABEL[kind] || "file")}" aria-label="Upload ${esc(KIND_LABEL[kind] || "file")}">${iconSvg("upload")}</button>
            <button type="button" class="icon-action" data-list-remove="${esc(field.name)}" data-uid="${esc(item.uid)}" title="Remove" aria-label="Remove" ${removable ? "" : "hidden"}>${iconSvg("x")}</button>
            <input type="file" accept="${esc(KIND_ACCEPT[kind] || KIND_ACCEPT.file)}" data-list-file="${esc(field.name)}" data-uid="${esc(item.uid)}" hidden />
          </div>
        </div>`;
    })
    .join("");
  const emptyText = !items.length ? `<div class="list-empty">No ${esc(KIND_LABEL[kind] || "file")} added yet.</div>` : "";
  return `
    <div class="field-block" data-list-block="${esc(field.name)}">
      <div class="field-label-row">
        <span class="field-label">${esc(field.label)}${requiredMark(field)}</span>
        <span class="list-count">${items.length}${maxItems ? ` / ${maxItems}` : ""} ${esc(KIND_LABEL[kind] || "file")}${items.length === 1 || maxItems === 1 ? "" : "s"}</span>
      </div>
      ${helpHtmlBlock(field)}
      <div class="url-list">${rows}</div>
      ${emptyText}
      ${canAdd ? `<button type="button" class="url-add-btn" data-list-add="${esc(field.name)}">${iconSvg("plus")} Add ${esc(KIND_LABEL[kind] || "item")}</button>` : ""}
    </div>`;
}

function renderStringListField(field) {
  const items = state.complex[field.name] || [];
  const minItems = field.minItems ?? 0;
  const maxItems = field.maxItems;
  const canAdd = maxItems === undefined || items.length < maxItems;
  const rows = items
    .map((item) => {
      const removable = !field.required || items.length > Math.max(1, minItems);
      return `
        <div class="url-row plain-row" data-uid="${esc(item.uid)}">
          <input type="text" data-string-input="${esc(field.name)}" data-uid="${esc(item.uid)}" placeholder="${esc(shortDesc(field.description || field.label, 60))}" value="${esc(item.value || "")}" aria-label="${esc(field.label)} value" />
          <div class="url-row-actions">
            <button type="button" class="icon-action" data-string-remove="${esc(field.name)}" data-uid="${esc(item.uid)}" title="Remove" aria-label="Remove" ${removable ? "" : "hidden"}>${iconSvg("x")}</button>
          </div>
        </div>`;
    })
    .join("");
  const emptyText = !items.length ? `<div class="list-empty">No ${esc(field.label.toLowerCase())} added yet.</div>` : "";
  return `
    <div class="field-block" data-string-list-block="${esc(field.name)}">
      <div class="field-label-row">
        <span class="field-label">${esc(field.label)}${requiredMark(field)}</span>
        <span class="list-count">${items.length}${maxItems ? ` / ${maxItems}` : ""}</span>
      </div>
      ${helpHtmlBlock(field)}
      <div class="url-list">${rows}</div>
      ${emptyText}
      ${canAdd ? `<button type="button" class="url-add-btn" data-string-add="${esc(field.name)}">${iconSvg("plus")} Add ${esc(field.label.replace(/s$/i, ""))}</button>` : ""}
    </div>`;
}

function renderNumberListField(field) {
  const items = state.complex[field.name] || [];
  const minItems = field.minItems ?? 0;
  const maxItems = field.maxItems;
  const canAdd = maxItems === undefined || items.length < maxItems;
  const step = field.itemType === "integer" ? "1" : "any";
  const minAttr = field.itemMin !== undefined ? `min="${field.itemMin}"` : "";
  const rows = items
    .map((item) => {
      const removable = !field.required || items.length > Math.max(1, minItems);
      return `
        <div class="url-row plain-row" data-uid="${esc(item.uid)}">
          <input type="number" inputmode="${field.itemType === "integer" ? "numeric" : "decimal"}" step="${step}" ${minAttr} data-number-input="${esc(field.name)}" data-uid="${esc(item.uid)}" placeholder="${esc(field.description ? shortDesc(field.description, 60) : "Integer value")}" value="${esc(item.value || "")}" aria-label="${esc(field.label)} value" />
          <div class="url-row-actions">
            <button type="button" class="icon-action" data-number-remove="${esc(field.name)}" data-uid="${esc(item.uid)}" title="Remove" aria-label="Remove" ${removable ? "" : "hidden"}>${iconSvg("x")}</button>
          </div>
        </div>`;
    })
    .join("");
  const emptyText = !items.length ? `<div class="list-empty">No ${esc(field.label.toLowerCase())} added yet.</div>` : "";
  return `
    <div class="field-block" data-number-list-block="${esc(field.name)}">
      <div class="field-label-row">
        <span class="field-label">${esc(field.label)}${requiredMark(field)}</span>
        <span class="list-count">${items.length}${maxItems ? ` / ${maxItems}` : ""}</span>
      </div>
      ${helpHtmlBlock(field)}
      <div class="url-list">${rows}</div>
      ${emptyText}
      ${canAdd ? `<button type="button" class="url-add-btn" data-number-add="${esc(field.name)}">${iconSvg("plus")} Add ${esc(field.label.replace(/s$/i, ""))}</button>` : ""}
    </div>`;
}

function renderMultiPromptField(field) {
  const items = state.complex[field.name] || [];
  const minItems = field.minItems ?? 0;
  const maxItems = field.maxItems;
  const canAdd = maxItems === undefined || items.length < maxItems;
  const rows = items
    .map((item) => {
      const removable = !field.required || items.length > Math.max(1, minItems);
      return `
        <div class="shot-row" data-uid="${esc(item.uid)}">
          <input type="text" data-shot-prompt="${esc(field.name)}" data-uid="${esc(item.uid)}" placeholder="Shot description" value="${esc(item.prompt || "")}" aria-label="Shot prompt" />
          <div class="shot-duration">
            <input type="number" data-shot-duration="${esc(field.name)}" data-uid="${esc(item.uid)}" min="1" max="15" step="1" placeholder="sec" value="${esc(item.duration || "")}" aria-label="Shot duration" />
            <span>s</span>
          </div>
          <button type="button" class="icon-action" data-shot-remove="${esc(field.name)}" data-uid="${esc(item.uid)}" title="Remove shot" aria-label="Remove shot" ${removable ? "" : "hidden"}>${iconSvg("x")}</button>
        </div>`;
    })
    .join("");
  return `
    <div class="field-block" data-multiprompt-block="${esc(field.name)}">
      <div class="field-label-row">
        <span class="field-label">${esc(field.label)}${requiredMark(field)}</span>
        <span class="list-count">${items.length}${maxItems ? ` / ${maxItems}` : ""} shots</span>
      </div>
      ${helpHtmlBlock(field)}
      <div class="shot-list">${rows}</div>
      ${!items.length ? `<div class="list-empty">No custom shots yet — add one to enable multi-shot prompts.</div>` : ""}
      ${canAdd ? `<button type="button" class="url-add-btn" data-shot-add="${esc(field.name)}">${iconSvg("plus")} Add shot</button>` : ""}
    </div>`;
}

function renderRgbListField(field) {
  const items = state.complex[field.name] || [];
  const maxItems = field.maxItems;
  const canAdd = maxItems === undefined || items.length < maxItems;
  const rows = items
    .map(
      (item) => `
        <div class="color-row" data-uid="${esc(item.uid)}">
          <input type="color" data-rgb-color="${esc(field.name)}" data-uid="${esc(item.uid)}" value="${esc(item.hex || "#ffb347")}" aria-label="Pick color" />
          <input type="text" class="color-hex-input" data-rgb-hex="${esc(field.name)}" data-uid="${esc(item.uid)}" value="${esc(item.hex || "#ffb347")}" maxlength="7" spellcheck="false" aria-label="Hex color" />
          <button type="button" class="icon-action" data-rgb-remove="${esc(field.name)}" data-uid="${esc(item.uid)}" title="Remove color" aria-label="Remove color">${iconSvg("x")}</button>
        </div>`,
    )
    .join("");
  return `
    <div class="field-block" data-rgb-list-block="${esc(field.name)}">
      <div class="field-label-row">
        <span class="field-label">${esc(field.label)}${requiredMark(field)}</span>
        <span class="list-count">${items.length}${maxItems ? ` / ${maxItems}` : ""} colors</span>
      </div>
      ${helpHtmlBlock(field)}
      <div class="color-list">${rows}</div>
      ${!items.length ? `<div class="list-empty">No palette colors — optional RGB swatches.</div>` : ""}
      ${canAdd ? `<button type="button" class="url-add-btn" data-rgb-add="${esc(field.name)}">${iconSvg("plus")} Add color</button>` : ""}
    </div>`;
}

function renderRgbObjectField(field) {
  const hex = state.complex[field.name];
  return `
    <div class="field-block" data-rgb-object-block="${esc(field.name)}">
      <div class="field-label-row">
        <span class="field-label">${esc(field.label)}${requiredMark(field)}</span>
        <span class="field-type-tag">RGB</span>
      </div>
      ${helpHtmlBlock(field)}
      <div class="rgb-object-row">
        <input type="color" data-rgb-object-color="${esc(field.name)}" value="${esc(hex || "#ffb347")}" aria-label="Pick ${esc(field.label)}" />
        <span class="rgb-object-value">${hex ? esc(hex) : "Not set — model default"}</span>
        <button type="button" class="slot-mini-btn" data-rgb-object-clear="${esc(field.name)}" ${hex ? "" : "hidden"}>Clear</button>
      </div>
    </div>`;
}

function refreshUrlPreview(name) {
  const model = currentModel();
  const field = fieldByName(model, name);
  if (!field) return;
  const kind = field.mediaKind || "image";
  const item = state.complex[name];
  const preview = $(`[data-url-preview="${name}"]`);
  if (preview) preview.innerHTML = previewInner(kind, item);
  const clearBtn = $(`[data-url-clear="${name}"]`);
  if (clearBtn) clearBtn.classList.toggle("hidden", !(item?.url));
}

function rerenderBlock(selector) {
  const model = currentModel();
  if (!model) return;
  const old = $(selector);
  if (!old) return;
  const name =
    old.dataset.listBlock ||
    old.dataset.stringListBlock ||
    old.dataset.numberListBlock ||
    old.dataset.multipromptBlock ||
    old.dataset.rgbListBlock ||
    old.dataset.rgbObjectBlock;
  const field = fieldByName(model, name);
  if (!field) return;
  let markup = "";
  if (old.hasAttribute("data-list-block")) markup = renderUrlListField(field);
  else if (old.hasAttribute("data-string-list-block")) markup = renderStringListField(field);
  else if (old.hasAttribute("data-number-list-block")) markup = renderNumberListField(field);
  else if (old.hasAttribute("data-multiprompt-block")) markup = renderMultiPromptField(field);
  else if (old.hasAttribute("data-rgb-list-block")) markup = renderRgbListField(field);
  else if (old.hasAttribute("data-rgb-object-block")) markup = renderRgbObjectField(field);
  const wrapper = document.createElement("div");
  wrapper.innerHTML = markup;
  old.replaceWith(wrapper.firstElementChild);
  applyStaticIcons($("#dynamic-controls"));
}

function rerenderListField(name) {
  const model = currentModel();
  const field = fieldByName(model, name);
  if (!field) return;
  if (field.type === "url_list" || field.type === "image_object_list") rerenderBlock(`[data-list-block="${name}"]`);
  else if (field.type === "string_list") rerenderBlock(`[data-string-list-block="${name}"]`);
  else if (field.type === "number_list") rerenderBlock(`[data-number-list-block="${name}"]`);
  else if (field.type === "multi_prompt_list") rerenderBlock(`[data-multiprompt-block="${name}"]`);
  else if (field.type === "rgb_list") rerenderBlock(`[data-rgb-list-block="${name}"]`);
  else if (field.type === "rgb_object") rerenderBlock(`[data-rgb-object-block="${name}"]`);
}

// ------------------------------------------------------------------ uploads

function validateFileForKind(file, kind = "image") {
  const type = (file.type || "").toLowerCase();
  let normalizedType = type;
  if (!normalizedType && /\.mp3$/i.test(file.name || "")) normalizedType = "audio/mpeg";
  if (!KIND_TYPES[kind].has(normalizedType)) {
    const label = kind === "file" ? "an image, MP4 video or WAV/MP3 audio file" : `${kind === "audio" ? "a WAV or MP3" : `a ${KIND_LABEL[kind] || kind}`}`;
    return `Unsupported file type${file.name ? ` (${file.name})` : ""}. Choose ${label}.`;
  }
  const max = maxBytesForKind(kind);
  if (file.size > max) return `${file.name || "File"} is larger than ${formatBytes(max)}.`;
  if (file.size === 0) return `${file.name || "File"} is empty.`;
  return null;
}

async function uploadOne(file) {
  let contentType = (file.type || "").toLowerCase();
  if (!contentType && /\.mp3$/i.test(file.name || "")) contentType = "audio/mpeg";
  const data = await api("/api/uploads", {
    method: "POST",
    headers: {
      "Content-Type": contentType,
      "X-Filename": encodeURIComponent(file.name || "upload"),
    },
    body: file,
    raw: true,
  });
  return {
    id: data.id,
    url: data.url,
    name: data.filename || file.name || "File",
    contentType: data.contentType || contentType,
  };
}

async function handleUrlUpload(name, file) {
  const model = currentModel();
  const field = fieldByName(model, name);
  if (!field || !file) return;
  const kind = field.mediaKind || "image";
  const problem = validateFileForKind(file, kind);
  if (problem) {
    showToast(problem, "error");
    return;
  }
  const previous = state.complex[name]?.url ? { ...state.complex[name] } : null;
  const uid = state.complex[name]?.uid || newUid();
  state.complex[name] = { uid, url: state.complex[name]?.url || "", status: "uploading", name: file.name };
  state.uploadingCount += 1;
  refreshUrlPreview(name);
  updateSubmitState();
  try {
    const uploaded = await uploadOne(file);
    if (state.complex[name]?.uid === uid) {
      state.complex[name] = { uid, url: uploaded.url, previewUrl: uploaded.url, status: "ready", name: uploaded.name };
      const input = $(`[data-url-input="${name}"]`);
      if (input) input.value = uploaded.url;
    }
  } catch (err) {
    if (state.complex[name]?.uid === uid) state.complex[name] = previous;
    if (err.status !== 401) showToast(err.message || "Upload failed.", "error");
  } finally {
    state.uploadingCount -= 1;
    refreshUrlPreview(name);
    updateSubmitState();
    scheduleEstimate(900);
  }
}

async function handleListUpload(name, uid, file) {
  const model = currentModel();
  const field = fieldByName(model, name);
  if (!field || !file) return;
  const kind = field.mediaKind || "image";
  const problem = validateFileForKind(file, kind);
  if (problem) {
    showToast(problem, "error");
    return;
  }
  const items = state.complex[name] || [];
  const index = items.findIndex((item) => item.uid === uid);
  if (index === -1) return;
  const previous = { ...items[index] };
  items[index] = { ...previous, status: "uploading", name: file.name };
  state.uploadingCount += 1;
  rerenderListField(name);
  updateSubmitState();
  try {
    const uploaded = await uploadOne(file);
    const target = (state.complex[name] || []).find((item) => item.uid === uid);
    if (target) Object.assign(target, { url: uploaded.url, previewUrl: uploaded.url, status: "ready", name: uploaded.name });
  } catch (err) {
    const target = (state.complex[name] || []).find((item) => item.uid === uid);
    if (target) Object.assign(target, previous, { status: previous.url ? "ready" : "ready" });
    if (err.status !== 401) showToast(err.message || "Upload failed.", "error");
  } finally {
    state.uploadingCount -= 1;
    rerenderListField(name);
    updateSubmitState();
    scheduleEstimate(900);
  }
}

// --------------------------------------------------------- marketing special

function isMarketingFeature(model) {
  return model?.feature === "marketing-presets";
}

function renderSpecials(model) {
  const container = $("#special-sections");
  if (!model) {
    container.innerHTML = "";
    return;
  }
  let html = "";
  if (isMarketingFeature(model)) {
    const parts = [];
    if (!state.enhance.enabled) parts.push(renderReferencesSection(model));
    parts.push(renderEnhanceSection(model));
    html = `<div class="special-stack">${parts.join("")}</div>`;
  } else if (model.feature === "restyle-presets") {
    html = renderRestyleSection(model);
  }
  container.innerHTML = html;
  bindDropZones(container);
  applyStaticIcons(container);
}

function renderReferencesSection(model) {
  const max = model.special?.marketingPresets?.maxReferences ?? 16;
  const refs = state.refs;
  const zoneText = refs.length ? "Add more reference images" : "Drop images here or tap to upload";
  return `
    <div class="special-block" data-section="references">
      <div class="special-head">
        <div>
          <h3 class="special-title"><span data-icon="layers"></span> Reference images <span class="slot-label opt">optional</span></h3>
          <p class="special-sub">Add up to ${max} images to edit or guide the shot, or leave empty for text-to-image.</p>
        </div>
      </div>
      <div class="upload-zone" data-file-trigger="refs" role="button" tabindex="0" aria-label="Upload reference images">
        <input type="file" accept="${esc(KIND_ACCEPT.image)}" multiple data-file-input="refs" />
        <span class="upload-zone-icon">${iconSvg("upload")}</span>
        <span class="upload-zone-text">${esc(zoneText)}</span>
        <span class="upload-zone-sub">JPEG, PNG, WebP or GIF · up to ${formatBytes(maxBytesForKind("image"))} each · ${refs.length}/${max} added</span>
      </div>
      ${renderThumbs(refs)}
    </div>`;
}

function renderThumbs(items) {
  if (!items.length) return "";
  return `<div class="thumbs-grid">${items
    .map((item) => {
      if (item.status === "uploading") {
        return `<div class="thumb-card"><div class="thumb-overlay"><span class="spinner"></span></div></div>`;
      }
      return `
        <div class="thumb-card">
          <img src="${esc(item.url)}" alt="${esc(item.name || "Reference image")}" loading="lazy" />
          <button type="button" class="thumb-remove" data-remove-upload="refs" data-uid="${esc(item.uid)}" aria-label="Remove image">${iconSvg("x")}</button>
        </div>`;
    })
    .join("")}</div>`;
}

function renderEnhanceSection() {
  const enabled = state.enhance.enabled;
  return `
    <div class="special-block" data-section="enhance">
      <div class="special-head">
        <div>
          <h3 class="special-title"><span data-icon="wand"></span> Preset enhancement</h3>
          <p class="special-sub">Apply a live Marketing Studio Ads preset. Needs 1 product image and an optional model reference.</p>
        </div>
        <label class="toggle-control" for="enhance-toggle" title="Toggle preset enhancement">
          <input type="checkbox" id="enhance-toggle" ${enabled ? "checked" : ""} />
          <span class="switch"></span>
          <span class="toggle-text"><span class="control-label">${enabled ? "On" : "Off"}</span></span>
        </label>
      </div>
      ${enabled ? renderEnhanceBody() : ""}
    </div>`;
}

function renderEnhanceBody() {
  const enhance = state.enhance;
  if (enhance.loading) {
    return `<div class="preset-body"><div class="preset-status"><span class="spinner"></span> Loading visible Ads presets…</div></div>`;
  }
  if (enhance.error) {
    return `
      <div class="preset-body">
        <div class="preset-status">
          <span data-icon="alert"></span>
          <span>${esc(enhance.error)}</span>
          <button type="button" class="slot-mini-btn" data-action="reload-presets">Retry</button>
        </div>
      </div>`;
  }
  if (!enhance.loaded) {
    return `
      <div class="preset-body">
        <div class="preset-status">
          <span>Presets are loaded live from your Higgsfield account.</span>
          <button type="button" class="slot-mini-btn" data-action="reload-presets">Load presets</button>
        </div>
      </div>`;
  }
  const items = enhance.items;
  const options = [
    `<option value="" ${enhance.selectedId ? "" : "selected"}>${items.length ? "Choose a preset…" : "No presets available"}</option>`,
    ...items.map(
      (preset) =>
        `<option value="${esc(preset.id)}" ${preset.id === enhance.selectedId ? "selected" : ""}>${esc(preset.name)}</option>`,
    ),
  ].join("");
  const selected = items.find((preset) => preset.id === enhance.selectedId);
  return `
    <div class="preset-body">
      <div class="preset-row">
        <div class="control">
          <label class="control-label" for="preset-select">Ads preset</label>
          <div class="select-wrap">
            <select id="preset-select" ${items.length ? "" : "disabled"}>${options}</select>
          </div>
        </div>
        <button type="button" class="slot-mini-btn" data-action="reload-presets" title="Reload the live preset catalog" style="height:44px">Reload</button>
      </div>
      ${
        selected
          ? `<p class="preset-note">${esc(selected.name)} selected. With <strong>auto</strong> aspect ratio, the preset's framing is used.</p>`
          : `<p class="preset-note">${items.length ? "Pick the ad format you want the product placed into." : "No visible Ads presets were returned for this account."}</p>`
      }
      <div class="enhance-images">
        ${renderEnhanceImageSlot("product", "Product image", true)}
        ${renderEnhanceImageSlot("model", "Model reference", false)}
      </div>
    </div>`;
}

function renderEnhanceImageSlot(slot, label, required) {
  const item = state.enhance[slot];
  const uploading = item?.status === "uploading";
  const labelHtml = `${esc(label)} ${required ? '<span class="req">*</span>' : '<span class="opt">optional</span>'}`;
  let inner;
  if (uploading) {
    inner = `<div class="slot-uploading"><span class="spinner"></span></div>`;
  } else if (item?.url) {
    inner = `
      <img src="${esc(item.url)}" alt="${esc(label)}" />
      <button type="button" class="slot-remove-btn" data-clear-enhance="${esc(slot)}" aria-label="Remove ${esc(label)}">${iconSvg("x")}</button>`;
  } else {
    inner = `
      <span class="slot-placeholder">
        <span data-icon="upload"></span>
        <span>Tap or drop<br />${esc(label.toLowerCase())}</span>
      </span>`;
  }
  return `
    <div class="enhance-image-col">
      <span class="slot-label">${labelHtml}</span>
      <div class="slot-preview" data-file-trigger="enhance-${esc(slot)}" role="button" tabindex="0" aria-label="Upload ${esc(label)}">
        <input type="file" accept="${esc(KIND_ACCEPT.image)}" data-file-input="enhance-${esc(slot)}" hidden />
        ${inner}
      </div>
    </div>`;
}

function renderRestyleSection() {
  const r = state.restyle;
  let body;
  if (r.loading) {
    body = `<div class="preset-status"><span class="spinner"></span> Loading Restyle styles…</div>`;
  } else if (r.error) {
    body = `
      <div class="preset-status">
        <span data-icon="alert"></span>
        <span>${esc(r.error)}</span>
        <button type="button" class="slot-mini-btn" data-action="reload-restyle">Retry</button>
      </div>`;
  } else if (!r.loaded) {
    body = `<div class="preset-status"><span>Load the live Restyle style catalog.</span><button type="button" class="slot-mini-btn" data-action="reload-restyle">Load styles</button></div>`;
  } else if (!r.items.length) {
    body = `<div class="preset-status"><span>No Restyle styles are available for this account.</span><button type="button" class="slot-mini-btn" data-action="reload-restyle">Reload</button></div>`;
  } else {
    const selected = r.items.find((item) => item.id === r.selectedId);
    const options = [
      `<option value="" ${selected ? "" : "selected"}>Choose a style…</option>`,
      ...r.items.map((item) => `<option value="${esc(item.id)}" ${item.id === r.selectedId ? "selected" : ""}>${esc(item.name)}</option>`),
    ].join("");
    body = `
      <div class="preset-row">
        <div class="control">
          <label class="control-label" for="restyle-select">Visual style</label>
          <div class="select-wrap"><select id="restyle-select">${options}</select></div>
        </div>
        <button type="button" class="slot-mini-btn" data-action="reload-restyle" title="Reload styles" style="height:44px">Reload</button>
      </div>
      ${
        selected?.preview_url
          ? `<div class="restyle-preview"><img src="${esc(selected.preview_url)}" alt="${esc(selected.name)} style preview" loading="lazy" /><div><strong>${esc(selected.name)}</strong><span>${esc(selected.id)}</span></div></div>`
          : selected
            ? `<p class="preset-note">${esc(selected.name)} selected.</p>`
            : `<p class="preset-note">Pick a style from the live catalog. Required for Restyle.</p>`
      }`;
  }
  return `
    <div class="special-block" data-section="restyle">
      <div class="special-head">
        <div>
          <h3 class="special-title"><span data-icon="wand"></span> Restyle preset <span class="req">*</span></h3>
          <p class="special-sub">Restyle keeps the source motion and composition while applying a published visual style.</p>
        </div>
      </div>
      <div class="preset-body">${body}</div>
    </div>`;
}

async function loadPresets() {
  if (state.enhance.loading) return;
  state.enhance.loading = true;
  state.enhance.error = null;
  if (isMarketingFeature(currentModel())) renderSpecials(currentModel());
  try {
    const data = await api("/api/presets");
    state.enhance.items = Array.isArray(data.items) ? data.items : [];
    state.enhance.loaded = true;
    if (!state.enhance.items.some((item) => item.id === state.enhance.selectedId)) state.enhance.selectedId = "";
  } catch (err) {
    if (err.status === 401) state.enhance.error = null;
    else state.enhance.error = err.message || "Could not load presets.";
  } finally {
    state.enhance.loading = false;
    if (isMarketingFeature(currentModel())) renderSpecials(currentModel());
    updateSubmitState();
  }
}

async function loadRestylePresets() {
  if (state.restyle.loading) return;
  state.restyle.loading = true;
  state.restyle.error = null;
  if (currentModel()?.feature === "restyle-presets") renderSpecials(currentModel());
  try {
    const data = await api("/api/presets?catalog=genjutsu-restyle");
    state.restyle.items = Array.isArray(data.items) ? data.items : [];
    state.restyle.loaded = true;
    if (!state.restyle.items.some((item) => item.id === state.restyle.selectedId)) state.restyle.selectedId = "";
  } catch (err) {
    if (err.status === 401) state.restyle.error = null;
    else state.restyle.error = err.message || "Could not load Restyle styles.";
  } finally {
    state.restyle.loading = false;
    if (currentModel()?.feature === "restyle-presets") renderSpecials(currentModel());
    updateSubmitState();
  }
}

function setEnhanceEnabled(enabled) {
  state.enhance.enabled = Boolean(enabled);
  clearFormError();
  if (isMarketingFeature(currentModel())) renderSpecials(currentModel());
  if (state.enhance.enabled && !state.enhance.loaded && !state.enhance.loading) loadPresets();
  updateSubmitState();
}

function bindDropZones(root) {
  for (const zone of $$("[data-file-trigger]", root)) {
    if (zone.dataset.dropBound === "1") continue;
    zone.dataset.dropBound = "1";
    zone.addEventListener("dragover", (event) => {
      event.preventDefault();
      zone.classList.add("is-dragover");
    });
    zone.addEventListener("dragleave", (event) => {
      if (!zone.contains(event.relatedTarget)) zone.classList.remove("is-dragover");
    });
    zone.addEventListener("drop", (event) => {
      event.preventDefault();
      zone.classList.remove("is-dragover");
      const files = event.dataTransfer?.files;
      if (files?.length) handleFilesForTarget(zone.dataset.fileTrigger, files);
    });
  }
}

async function handleFilesForTarget(target, fileList) {
  const files = Array.from(fileList || []);
  if (!files.length) return;
  if (target === "refs") {
    const model = currentModel();
    const max = model?.special?.marketingPresets?.maxReferences ?? 16;
    const remaining = max - state.refs.length;
    if (remaining <= 0) {
      showToast(`You can add up to ${max} reference images.`, "error");
      return;
    }
    const selected = files.slice(0, remaining);
    if (files.length > remaining) {
      showToast(`Only ${remaining} more reference image${remaining === 1 ? "" : "s"} can be added.`, "error");
    }
    const placeholders = [];
    for (const file of selected) {
      const problem = validateFileForKind(file, "image");
      if (problem) {
        showToast(problem, "error");
        continue;
      }
      const entry = { uid: newUid(), name: file.name, status: "uploading" };
      state.refs.push(entry);
      placeholders.push({ entry, file });
    }
    if (!placeholders.length) return;
    renderSpecials(currentModel());
    state.uploadingCount += placeholders.length;
    updateSubmitState();
    await Promise.all(
      placeholders.map(async ({ entry, file }) => {
        try {
          const uploaded = await uploadOne(file);
          const index = state.refs.findIndex((item) => item.uid === entry.uid);
          if (index !== -1) state.refs[index] = { ...uploaded, uid: entry.uid, status: "ready" };
        } catch (err) {
          const index = state.refs.findIndex((item) => item.uid === entry.uid);
          if (index !== -1) state.refs.splice(index, 1);
          if (err.status !== 401) showToast(err.message || "Upload failed.", "error");
        } finally {
          state.uploadingCount -= 1;
          if (isMarketingFeature(currentModel())) renderSpecials(currentModel());
          updateSubmitState();
          scheduleEstimate(900);
        }
      }),
    );
    return;
  }

  if (target === "enhance-product" || target === "enhance-model") {
    const slot = target === "enhance-product" ? "product" : "model";
    const file = files[0];
    const problem = validateFileForKind(file, "image");
    if (problem) {
      showToast(problem, "error");
      return;
    }
    const uid = newUid();
    state.enhance[slot] = { uid, name: file.name, status: "uploading" };
    state.uploadingCount += 1;
    renderSpecials(currentModel());
    updateSubmitState();
    try {
      const uploaded = await uploadOne(file);
      if (state.enhance[slot]?.uid === uid) state.enhance[slot] = { ...uploaded, uid, status: "ready" };
    } catch (err) {
      if (state.enhance[slot]?.uid === uid) state.enhance[slot] = null;
      if (err.status !== 401) showToast(err.message || "Upload failed.", "error");
    } finally {
      state.uploadingCount -= 1;
      if (isMarketingFeature(currentModel())) renderSpecials(currentModel());
      updateSubmitState();
      scheduleEstimate(900);
    }
  }
}

// --------------------------------------------------------------- submission

function buildInputForSubmit(model) {
  const input = {};
  const promptEl = $("#prompt");
  if (model.prompt && promptEl) {
    const rawPrompt = promptEl.value;
    const trimmed = rawPrompt.trim();
    if (trimmed.length > 0) {
      if (model.prompt.maxLength && Array.from(rawPrompt).length > model.prompt.maxLength) {
        throw Object.assign(new Error(`Prompt must be at most ${model.prompt.maxLength} characters.`), { field: "prompt" });
      }
      input.prompt = rawPrompt;
    } else if (model.prompt.required) {
      throw Object.assign(new Error("Prompt is required for this workflow."), { field: "prompt" });
    }
  }

  if (isUploading()) throw new Error("Wait for your uploads to finish.");

  for (const field of model.fields) {
    const name = field.name;
    if (SIMPLE_TYPES.has(field.type)) {
      const el = $(`#dynamic-controls [data-field="${name}"]`);
      if (!el) continue;
      if (field.type === "select") {
        const raw = el.value;
        if (raw === "") continue;
        const value = field.options[Number(raw)];
        if (value === undefined) continue;
        input[name] = value;
      } else if (field.type === "number") {
        const raw = el.value.trim();
        if (raw === "") {
          if (field.required) throw Object.assign(new Error(`${field.label} is required.`), { field: name });
          continue;
        }
        const value = Number(raw);
        if (!Number.isFinite(value)) throw Object.assign(new Error(`${field.label} must be a number.`), { field: name });
        if (field.valueType === "integer" && !Number.isInteger(value)) {
          throw Object.assign(new Error(`${field.label} must be a whole number.`), { field: name });
        }
        if (field.min !== undefined && value < field.min) {
          throw Object.assign(new Error(`${field.label} must be at least ${field.min}.`), { field: name });
        }
        if (field.max !== undefined && value > field.max) {
          throw Object.assign(new Error(`${field.label} must be at most ${field.max}.`), { field: name });
        }
        input[name] = value;
      } else if (field.type === "toggle") {
        input[name] = el.checked;
      } else {
        const raw = el.value;
        if (raw.trim() === "") {
          if (field.required) throw Object.assign(new Error(`${field.label} is required.`), { field: name });
          continue;
        }
        input[name] = raw.trim();
      }
      continue;
    }

    if (field.type === "url") {
      const item = state.complex[name];
      if (item?.status === "uploading") throw new Error("Wait for your uploads to finish.");
      const url = (item?.url || "").trim();
      if (!url) {
        if (field.required) throw Object.assign(new Error(`${field.label} is required.`), { field: name });
        continue;
      }
      if (!isHttpUrl(url)) throw Object.assign(new Error(`${field.label} must be a valid public http(s) URL.`), { field: name });
      input[name] = url;
      continue;
    }

    if (field.type === "url_list" || field.type === "image_object_list") {
      const items = state.complex[name] || [];
      if (items.some((item) => item.status === "uploading")) throw new Error("Wait for your uploads to finish.");
      const urls = items.map((item) => (item.url || "").trim()).filter(Boolean);
      if (urls.some((url) => !isHttpUrl(url))) {
        throw Object.assign(new Error(`${field.label} entries must be valid public http(s) URLs.`), { field: name });
      }
      const min = field.minItems ?? (field.required ? 1 : 0);
      if (urls.length === 0 && !field.required) continue;
      if (urls.length < min) {
        throw Object.assign(new Error(`${field.label} needs at least ${min} ${min === 1 ? "item" : "items"}.`), { field: name });
      }
      if (field.maxItems !== undefined && urls.length > field.maxItems) {
        throw Object.assign(new Error(`${field.label} accepts at most ${field.maxItems} items.`), { field: name });
      }
      if (field.type === "image_object_list") {
        input[name] = urls.map((url) => ({ type: "image_url", image_url: url }));
      } else {
        input[name] = urls;
      }
      continue;
    }

    if (field.type === "string_list") {
      const items = state.complex[name] || [];
      const values = items.map((item) => (item.value || "").trim()).filter(Boolean);
      const min = field.minItems ?? (field.required ? 1 : 0);
      if (!values.length && !field.required) continue;
      if (values.length < min) throw Object.assign(new Error(`${field.label} needs at least ${min} ${min === 1 ? "item" : "items"}.`), { field: name });
      if (field.maxItems !== undefined && values.length > field.maxItems) {
        throw Object.assign(new Error(`${field.label} accepts at most ${field.maxItems} items.`), { field: name });
      }
      input[name] = values;
      continue;
    }

    if (field.type === "number_list") {
      const items = state.complex[name] || [];
      const rawValues = items.map((item) => String(item.value ?? "").trim()).filter((value) => value !== "");
      const min = field.minItems ?? (field.required ? 1 : 0);
      if (!rawValues.length && !field.required) continue;
      if (rawValues.length < min) {
        throw Object.assign(new Error(`${field.label} needs at least ${min} ${min === 1 ? "item" : "items"}.`), { field: name });
      }
      if (field.maxItems !== undefined && rawValues.length > field.maxItems) {
        throw Object.assign(new Error(`${field.label} accepts at most ${field.maxItems} items.`), { field: name });
      }
      const numbers = rawValues.map((raw, index) => {
        const value = Number(raw);
        if (!Number.isFinite(value)) {
          throw Object.assign(new Error(`${field.label} item ${index + 1} must be a number.`), { field: name });
        }
        if (field.itemType === "integer" && !Number.isInteger(value)) {
          throw Object.assign(new Error(`${field.label} item ${index + 1} must be a whole number.`), { field: name });
        }
        if (field.itemMin !== undefined && value < field.itemMin) {
          throw Object.assign(new Error(`${field.label} item ${index + 1} must be at least ${field.itemMin}.`), { field: name });
        }
        if (field.itemMax !== undefined && value > field.itemMax) {
          throw Object.assign(new Error(`${field.label} item ${index + 1} must be at most ${field.itemMax}.`), { field: name });
        }
        return value;
      });
      input[name] = numbers;
      continue;
    }

    if (field.type === "multi_prompt_list") {
      const items = state.complex[name] || [];
      if (!items.length) {
        if (field.required) throw Object.assign(new Error(`${field.label} is required.`), { field: name });
        continue;
      }
      const arr = items.map((item, index) => {
        const prompt = (item.prompt || "").trim();
        if (!prompt) {
          throw Object.assign(new Error(`${field.label} shot ${index + 1} needs a description.`), { field: name });
        }
        const durationRaw = String(item.duration ?? "").trim();
        if (durationRaw === "") return { prompt };
        const duration = Number(durationRaw);
        if (!Number.isFinite(duration) || duration <= 0 || !Number.isInteger(duration)) {
          throw Object.assign(new Error(`${field.label} shot ${index + 1} duration must be a whole number of seconds.`), { field: name });
        }
        return { prompt, duration };
      });
      if (field.maxItems !== undefined && arr.length > field.maxItems) {
        throw Object.assign(new Error(`${field.label} accepts at most ${field.maxItems} shots.`), { field: name });
      }
      input[name] = arr;
      continue;
    }

    if (field.type === "rgb_list") {
      const items = state.complex[name] || [];
      if (!items.length) continue;
      input[name] = items.map((item) => ({ rgb: hexToRgb(item.hex) }));
      continue;
    }

    if (field.type === "rgb_object") {
      const hex = state.complex[name];
      if (hex) input[name] = { rgb: hexToRgb(hex) };
      continue;
    }

    if (field.type === "textarea") {
      const el = $(`#dynamic-controls [data-field="${name}"]`);
      if (!el) continue;
      const raw = el.value;
      if (raw.trim() === "") {
        if (field.required) throw Object.assign(new Error(`${field.label} is required.`), { field: name });
        continue;
      }
      input[name] = raw;
      continue;
    }

    if (field.type === "json") {
      const el = $(`#dynamic-controls [data-json-field="${name}"]`);
      if (!el) continue;
      const raw = el.value.trim();
      if (!raw) {
        if (field.required) throw Object.assign(new Error(`${field.label} is required.`), { field: name });
        continue;
      }
      try {
        input[name] = JSON.parse(raw);
      } catch {
        throw Object.assign(new Error(`${field.label} must be valid JSON.`), { field: name });
      }
    }
  }

  if (model.feature === "marketing-presets") {
    if (state.enhance.enabled) {
      if (!state.enhance.selectedId) {
        throw Object.assign(new Error("Choose a preset (or turn preset enhancement off)."), { field: "preset_id" });
      }
      if (!state.enhance.product?.url) {
        throw Object.assign(new Error("Preset enhancement needs one product image."), { field: "image_urls" });
      }
      input.enhance_prompt = true;
      input.preset_id = state.enhance.selectedId;
      input.image_urls = [state.enhance.product.url];
      if (state.enhance.model?.url) input.image_urls.push(state.enhance.model.url);
    } else {
      input.enhance_prompt = false;
      const urls = state.refs.filter((item) => item.status === "ready" && item.url).map((item) => item.url);
      if (urls.length) input.image_urls = urls;
    }
  }

  if (model.feature === "restyle-presets") {
    if (!state.restyle.selectedId) {
      throw Object.assign(new Error("Choose a Restyle style first."), { field: "preset_id" });
    }
    input.preset_id = state.restyle.selectedId;
  }

  return input;
}

async function handleSubmit(event) {
  event.preventDefault();
  if (state.submitting) return;
  if (!isHealthReady()) return;
  clearFormError();
  const model = currentModel();
  if (!model) return;

  let input;
  try {
    input = buildInputForSubmit(model);
  } catch (err) {
    setFormError(err.message || "Please check the form.");
    showToast(err.message || "Please check the form.", "error");
    if (err.field) {
      const target = locateFieldElement(err.field);
      target?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    return;
  }

  const signature = JSON.stringify({ model: model.key, input });
  if (!state.pendingSubmit || state.pendingSubmit.signature !== signature) {
    state.pendingSubmit = { key: newUid(), signature };
  }
  const idempotencyKey = state.pendingSubmit.key;

  state.submitting = true;
  updateSubmitState();

  let data;
  try {
    data = await api("/api/jobs", {
      method: "POST",
      body: { model: model.key, input },
      headers: { "Idempotency-Key": idempotencyKey },
    });
  } catch (err) {
    state.submitting = false;
    updateSubmitState();
    if (err.code === "app_unauthorized") return;
    if (err.status === 400 || err.status === 422) state.pendingSubmit = null;
    let message = err.message || "Could not start the generation.";
    if (err.status === 429 && err.retryAfter) message += ` Try again in ${err.retryAfter}s.`;
    if (err.code === "missing_credentials") {
      message = "Higgsfield credentials aren't configured on the server. Add the HF_API_KEY secret first.";
    }
    setFormError(message);
    showToast(message, "error");
    return;
  }

  state.submitting = false;
  state.pendingSubmit = null;
  const job = data?.job;
  if (!job) {
    setFormError("The server returned an unexpected response.");
    updateSubmitState();
    return;
  }
  upsertJob(job);
  selectJobObject(job, { refresh: false });
  updateSubmitState();
  showToast(
    data.reused
      ? "Recovered your earlier request."
      : model.feature === "custom-reference"
        ? "Character training started."
        : model.kind === "video"
          ? "Video request submitted to Higgsfield."
          : "Image request submitted to Higgsfield.",
    "success",
  );
  if (window.innerWidth <= 1080) {
    document.activeElement?.blur?.();
    $("#result-card")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

// -------------------------------------------------------------------- jobs

function upsertJob(job) {
  if (!job?.id) return;
  const index = state.jobs.findIndex((item) => item.id === job.id);
  if (index === -1) state.jobs.unshift(job);
  else state.jobs[index] = job;
  state.jobs.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  if (state.jobs.length > 80) state.jobs.length = 80;
  updateLibraryCount();
}

function stopPolling() {
  if (state.pollTimer) {
    clearTimeout(state.pollTimer);
    state.pollTimer = null;
  }
}

function startPolling(jobId) {
  stopPolling();
  let delay = 900;
  const tick = async () => {
    if (state.currentJob?.id !== jobId) return;
    try {
      const data = await api(`/api/jobs/${jobId}`);
      if (state.currentJob?.id !== jobId) return;
      const previous = state.currentJob;
      const job = data.job;
      state.currentJob = job;
      upsertJob(job);
      renderCurrentJob();
      renderRecent();
      renderLibrary();
      if (!isPending(job.status)) {
        stopPolling();
        if (job.status === "completed" && previous.status !== "completed") {
          showToast(
            job.outputs?.some((o) => o.kind === "reference")
              ? "Character reference ready."
              : job.kind === "video"
                ? "Your video is ready."
                : "Your image is ready.",
            "success",
          );
        } else if (job.status === "failed" && previous.status !== "failed") {
          showToast(job.error || "Generation failed.", "error");
        }
        loadJobs({ silent: true });
        if (job.status === "completed") loadUsage({ force: true });
        return;
      }
    } catch (err) {
      if (err.status === 401) return;
      if (err.status === 404) {
        stopPolling();
        return;
      }
    }
    delay = Math.min(5000, Math.round(delay * 1.35));
    state.pollTimer = setTimeout(tick, delay);
  };
  state.pollTimer = setTimeout(tick, delay);
}

function selectJobObject(job, { refresh = true } = {}) {
  if (!job) return;
  upsertJob(job);
  state.currentJob = job;
  sessionStorage.setItem("sunburst.currentJob", job.id);
  renderCurrentJob();
  renderRecent();
  renderLibrary();
  if (isPending(job.status)) {
    startPolling(job.id);
  } else {
    stopPolling();
    if (refresh) {
      api(`/api/jobs/${job.id}`)
        .then((data) => {
          if (state.currentJob?.id !== data.job.id) return;
          state.currentJob = data.job;
          upsertJob(data.job);
          renderCurrentJob();
          renderRecent();
          renderLibrary();
        })
        .catch(() => {});
    }
  }
}

async function selectJob(jobId) {
  let job = state.jobs.find((item) => item.id === jobId);
  if (!job) {
    try {
      const data = await api(`/api/jobs/${jobId}`);
      job = data.job;
    } catch (err) {
      if (err.status !== 401) showToast(err.message || "Could not open that creation.", "error");
      return;
    }
  }
  setView("create", { scroll: false });
  selectJobObject(job, { refresh: true });
  $("#result-card")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

async function restoreCurrentJob() {
  const id = sessionStorage.getItem("sunburst.currentJob");
  if (!id) return;
  try {
    const data = await api(`/api/jobs/${id}`);
    const job = data.job;
    state.currentJob = job;
    upsertJob(job);
    renderCurrentJob();
    renderRecent();
    renderLibrary();
    if (isPending(job.status)) startPolling(job.id);
  } catch {
    // ignore missing/expired job id
  }
}

async function cancelCurrentJob() {
  const job = state.currentJob;
  if (!job || job.status !== "queued" || !job.canCancel) return;
  const btn = $('[data-action="cancel"]');
  if (btn) btn.disabled = true;
  try {
    const data = await api(`/api/jobs/${job.id}/cancel`, { method: "POST" });
    const updated = data.job;
    state.currentJob = updated;
    upsertJob(updated);
    stopPolling();
    renderCurrentJob();
    renderRecent();
    renderLibrary();
    showToast("Queued request canceled.", "success");
  } catch (err) {
    if (err.status === 401) return;
    if (err.data?.job) {
      state.currentJob = err.data.job;
      upsertJob(err.data.job);
      renderCurrentJob();
      renderRecent();
      renderLibrary();
      if (isPending(err.data.job.status)) startPolling(err.data.job.id);
    }
    showToast(err.message || "Could not cancel the request.", "error");
  }
}

// ---------------------------------------------------------------- rendering

function jobSummary(job) {
  if (job.prompt) return job.prompt;
  if (job.input?.name) return `Character reference: ${job.input.name}`;
  if (job.input?.draft_id) return `Draft: ${job.input.draft_id}`;
  return null;
}

function detailChips(job) {
  const chips = [];
  const input = job.input || {};
  const simpleKeys = [
    "quality", "resolution", "aspect_ratio", "duration", "sound", "mode", "batch_size",
    "model_version", "bitrate_mode", "dynamic_range", "output_format", "fps", "draft",
  ];
  for (const key of simpleKeys) {
    const value = input[key];
    if (value === undefined || value === null || value === "") continue;
    if (key === "aspect_ratio" && value === "auto") continue;
    if (key === "mode" && typeof value === "string" && value.length > 14) continue;
    let text;
    if (key === "duration") text = `${value}s`;
    else if (key === "quality") text = `${value} quality`;
    else if (key === "batch_size") text = `batch ${value}`;
    else if (key === "model_version") text = `Soul ${String(value).toUpperCase()}`;
    else if (key === "bitrate_mode") text = `${value} bitrate`;
    else if (key === "fps") text = `${value} fps`;
    else if (key === "draft") text = "Draft";
    else text = String(value);
    chips.push(`<span class="detail-chip">${esc(text)}</span>`);
  }
  if (job.kind === "video" && input.generate_audio !== undefined) {
    chips.push(`<span class="detail-chip">${input.generate_audio ? "Audio" : "Silent"}</span>`);
  }
  const mediaCounts = [
    ["image_urls", "image"], ["video_urls", "video"], ["audio_urls", "audio clip"],
  ];
  for (const [key, label] of mediaCounts) {
    const count = Array.isArray(input[key]) ? input[key].length : 0;
    if (count) chips.push(`<span class="detail-chip">${count} ${label}${count === 1 ? "" : "s"}</span>`);
  }
  if (input.input_images?.length) chips.push(`<span class="detail-chip">${input.input_images.length} training images</span>`);
  if (input.image_url && job.kind === "video") chips.push(`<span class="detail-chip">1 image</span>`);
  if (input.preset_id && !isMarketingFeature(state.modelsByKey[job.modelKey])) chips.push(`<span class="detail-chip">Preset</span>`);
  if (Array.isArray(input.elements) && input.elements.length) chips.push(`<span class="detail-chip">${input.elements.length} element${input.elements.length === 1 ? "" : "s"}</span>`);
  if (job.requestId) chips.push(`<span class="detail-chip mono" title="${esc(job.requestId)}">req ${esc(shortId(job.requestId))}</span>`);
  return chips.join("");
}

function outputMarkup(job, output) {
  if (output.kind === "reference") {
    const ref = output.reference || {};
    return `
      <div class="output-tile reference-tile">
        <div class="reference-body">
          <div class="reference-icon">${iconSvg("spark")}</div>
          <div class="reference-info">
            <span class="reference-kicker">Character reference ready</span>
            <strong>${esc(ref.name || "Soul ID character")}</strong>
            <code>${esc(ref.id || "")}</code>
            <p>Use this ID as <code>custom_reference_id</code> in a SOUL, SOUL V2 or SOUL Cinema workflow.${ref.model_version ? ` Trained for ${esc(ref.model_version)}.` : ""}</p>
          </div>
        </div>
        <div class="output-actions">
          <button type="button" class="action-btn is-accent" data-action="copy" data-url="${esc(ref.id || "")}"><span data-icon="copy"></span> Copy reference ID</button>
          <button type="button" class="action-btn" data-action="use-reference" data-id="${esc(ref.id || "")}" data-version="${esc(ref.model_version || "")}">Use in SOUL</button>
        </div>
      </div>`;
  }
  const kind = output.kind || job.kind;
  let media;
  if (kind === "video") {
    media = `<video src="${esc(output.url)}" controls playsinline preload="metadata"></video>`;
  } else if (kind === "audio") {
    media = `<audio src="${esc(output.url)}" controls style="width:100%;padding:18px"></audio>`;
  } else {
    media = `<img src="${esc(output.url)}" alt="${esc(job.prompt || "Generated image")}" loading="lazy" />`;
  }
  const fallbackNote = !output.mediaId
    ? `<p class="output-fallback-note">Archiving to R2 failed, so this is Higgsfield's temporary output link${output.expiresAt ? ` (expires ${esc(output.expiresAt)})` : ""}.</p>`
    : "";
  return `
    <figure class="output-tile">
      <div class="output-media">${media}</div>
      <div class="output-actions">
        <a class="action-btn" href="${esc(output.url)}" target="_blank" rel="noreferrer"><span data-icon="external"></span> Open</a>
        <a class="action-btn" href="${esc(output.downloadUrl || output.url)}" download><span data-icon="download"></span> Download</a>
        ${job.kind === "image" && kind === "image" ? `<button type="button" class="action-btn is-accent" data-action="animate" data-url="${esc(output.url)}"><span data-icon="spark"></span> Animate</button>` : ""}
        <button type="button" class="action-btn ${job.kind === "image" ? "" : "spacer"}" data-action="copy" data-url="${esc(output.url)}"><span data-icon="copy"></span> Copy link</button>
      </div>
    </figure>
    ${fallbackNote}`;
}

function resultBodyMarkup(job) {
  if (isPending(job.status)) {
    const queued = job.status === "queued";
    const isTraining = job.modelKey === "soul-id/create-character" || job.modelId === "soul-id/create-character";
    const title = queued
      ? "Waiting in the queue"
      : isTraining
        ? "Training your character"
        : job.kind === "video"
          ? "Rendering your video"
          : "Creating your image";
    const sub = queued
      ? "Your request is queued at Higgsfield and will start automatically."
      : isTraining
        ? "Soul ID is learning the character reference. This can take a little while."
        : job.kind === "video"
          ? "Video renders can take a few minutes. Feel free to keep this tab open."
          : "Higgsfield is rendering your image. This usually takes under a minute.";
    return `
      <div class="result-progress">
        <div class="progress-visual">
          <div class="progress-rings"><span></span><span></span><span></span></div>
          <div class="progress-sun"></div>
        </div>
        <div class="progress-main">
          <span class="progress-title">${title}</span>
          <span class="progress-sub">${sub}</span>
        </div>
        <div class="progress-track"><div class="progress-fill"></div></div>
        <div class="result-progress-foot">
          <span>Elapsed <strong data-elapsed data-created="${job.createdAt}">0s</strong></span>
          ${job.canCancel ? `<button type="button" class="cancel-btn" data-action="cancel">Cancel queued request</button>` : `<span>${job.status === "queued" ? "Waiting for processing to start." : "Processing has started."}</span>`}
        </div>
      </div>`;
  }
  if (job.status === "completed") {
    const outputs = job.outputs || [];
    if (!outputs.length) {
      return `
        <div class="result-error is-muted">
          <div class="result-error-icon">${iconSvg("alert")}</div>
          <div><strong>Completed without media</strong><p>Higgsfield reported this request as completed but did not return output media.</p></div>
        </div>`;
    }
    return `<div class="result-outputs">${outputs.map((output) => outputMarkup(job, output)).join("")}</div>`;
  }
  if (job.status === "nsfw") {
    return `
      <div class="result-error">
        <div class="result-error-icon">${iconSvg("alert")}</div>
        <div><strong>Blocked by content moderation</strong><p>${esc(job.error || "The prompt or result was rejected by moderation.")} This request was not charged. Try rephrasing the prompt.</p></div>
      </div>`;
  }
  if (job.status === "canceled") {
    return `
      <div class="result-error is-muted">
        <div class="result-error-icon">${iconSvg("x")}</div>
        <div><strong>Request canceled</strong><p>${esc(job.error || "This queued request was canceled before processing started. Canceled requests are refunded.")}</p></div>
      </div>`;
  }
  return `
    <div class="result-error">
      <div class="result-error-icon">${iconSvg("alert")}</div>
      <div><strong>Generation failed</strong><p>${esc(job.error || "Higgsfield could not complete this request.")} Failed requests are not charged — adjust your inputs and try again.</p></div>
    </div>`;
}

function renderCurrentJob() {
  const card = $("#result-card");
  const empty = $("#result-empty");
  const job = state.currentJob;
  if (!job) {
    card.classList.add("hidden");
    card.innerHTML = "";
    empty.classList.remove("hidden");
    return;
  }
  empty.classList.add("hidden");
  card.classList.remove("hidden");
  const model = state.modelsByKey[job.modelKey];
  const statusLabel = STATUS_LABELS[job.status] || job.status;
  const isVideo = job.kind === "video";
  const summary = jobSummary(job);
  const prompt = summary
    ? `<p class="result-prompt">${esc(summary)}</p>`
    : "";
  card.innerHTML = `
    <div class="result-head">
      <div class="result-title-group">
        <div class="result-kind-icon">${iconSvg(isVideo ? "film" : "sun")}</div>
        <div>
          <p class="result-model">${esc(model?.label || job.modelLabel || job.modelKey)}</p>
          <p class="result-sub">${esc(job.id)}</p>
        </div>
      </div>
      <span class="status-pill status-${esc(job.status)}">${esc(statusLabel)}</span>
    </div>
    ${prompt}
    <div class="result-meta">${detailChips(job)}</div>
    ${resultBodyMarkup(job)}
  `;
  applyStaticIcons(card);
  updateElapsed();
}

function jobThumbMarkup(job) {
  if (job.status === "completed") {
    const output = (job.outputs || []).find((item) => item.kind !== "reference" && item.url);
    if (output?.url) {
      if ((output.kind || job.kind) === "video") {
        return `<video src="${esc(output.url)}#t=0.1" muted playsinline preload="metadata"></video>`;
      }
      return `<img src="${esc(output.url)}" alt="" loading="lazy" />`;
    }
    if ((job.outputs || []).some((item) => item.kind === "reference")) {
      return `<span data-icon="spark" style="font-size:20px;color:var(--amber-soft)"></span>`;
    }
  }
  const name = job.status === "failed" || job.status === "nsfw" ? "alert" : job.kind === "video" ? "film" : "sun";
  return `<span data-icon="${name}" style="font-size:20px;color:${job.status === "failed" || job.status === "nsfw" ? "var(--red)" : "var(--amber-soft)"}"></span>`;
}

function modelShortName(job) {
  const model = state.modelsByKey[job.modelKey];
  if (model?.family) return model.family;
  return job.kind === "video" ? "Video" : "Image";
}

function renderRecent() {
  const container = $("#recent-list");
  const jobs = state.jobs.slice(0, 4);
  if (!jobs.length) {
    container.innerHTML = `<div class="recent-empty">No creations yet — your first generation will appear here.</div>`;
    return;
  }
  container.innerHTML = jobs
    .map((job) => {
      const isCurrent = state.currentJob?.id === job.id;
      const summary = jobSummary(job) || state.modelsByKey[job.modelKey]?.label || "Untitled creation";
      return `
        <button type="button" class="recent-item ${isCurrent ? "is-current" : ""}" data-job-id="${esc(job.id)}">
          <span class="recent-thumb">${jobThumbMarkup(job)}</span>
          <span class="recent-info">
            <span class="recent-title">${esc(summary)}</span>
            <span class="recent-meta">
              <span class="mini-status status-${esc(job.status)}">${esc(STATUS_LABELS[job.status] || job.status)}</span>
              <span>·</span>
              <span class="recent-model">${esc(modelShortName(job))}</span>
              <span>·</span>
              <span>${esc(timeAgo(job.createdAt))}</span>
            </span>
          </span>
        </button>`;
    })
    .join("");
  applyStaticIcons(container);
}

function libraryMediaMarkup(job) {
  const output = (job.outputs || []).find((item) => item.kind !== "reference" && item.url);
  if (job.status === "completed" && output?.url) {
    if ((output.kind || job.kind) === "video") {
      return `<video src="${esc(output.url)}#t=0.1" muted playsinline preload="metadata"></video>`;
    }
    return `<img src="${esc(output.url)}" alt="${esc(job.prompt || "Generated image")}" loading="lazy" />`;
  }
  if (job.status === "completed" && (job.outputs || []).some((item) => item.kind === "reference")) {
    return `<div class="library-placeholder"><span data-icon="spark" style="font-size:26px"></span><span>Reference ready</span></div>`;
  }
  if (isPending(job.status)) {
    return `<div class="library-placeholder"><span class="spinner"></span><span>${job.status === "queued" ? "In queue…" : "Rendering…"}</span></div>`;
  }
  const iconName = job.kind === "video" ? "film" : "sun";
  const label = job.status === "nsfw" ? "Blocked" : job.status === "canceled" ? "Canceled" : job.status === "failed" ? "Failed" : "No media";
  return `<div class="library-placeholder"><span data-icon="${iconName}" style="font-size:26px"></span><span>${label}</span></div>`;
}

function renderLibrary() {
  const grid = $("#library-grid");
  const empty = $("#library-empty");
  const filter = state.libraryFilter;
  const jobs = state.jobs.filter((job) => filter === "all" || job.kind === filter);
  for (const btn of $$("#library-filters [data-filter]")) {
    btn.classList.toggle("is-active", btn.dataset.filter === filter);
  }
  if (!jobs.length) {
    grid.innerHTML = "";
    empty.classList.remove("hidden");
    applyStaticIcons(empty);
    const heading = $("h2", empty);
    if (heading) heading.textContent = state.jobs.length ? `No ${filter}s yet` : "Nothing here yet";
    const copy = $("p", empty);
    if (copy) {
      copy.textContent = state.jobs.length
        ? `You have ${state.jobs.length} creation${state.jobs.length === 1 ? "" : "s"} in another format. Switch the filter to see them.`
        : "Create your first image or video and it will show up in the library.";
    }
    return;
  }
  empty.classList.add("hidden");
  grid.innerHTML = jobs
    .map((job) => {
      const model = state.modelsByKey[job.modelKey];
      const output = (job.outputs || []).find((item) => item.kind !== "reference" && item.url);
      const canAnimate = job.kind === "image" && job.status === "completed" && output?.url;
      const summary = jobSummary(job) || model?.label || "Untitled creation";
      return `
        <article class="library-card" data-job-id="${esc(job.id)}" tabindex="0" role="button" aria-label="Open ${esc(summary)}">
          <div class="library-media">
            ${libraryMediaMarkup(job)}
            <span class="library-badge"><span data-icon="${job.kind === "video" ? "film" : "image"}"></span> ${job.kind === "video" ? "Video" : "Image"}</span>
            <span class="library-status"><span class="status-pill status-${esc(job.status)}">${esc(STATUS_LABELS[job.status] || job.status)}</span></span>
            ${canAnimate ? `<button type="button" class="library-animate" data-animate-url="${esc(output.url)}"><span data-icon="spark"></span> Animate</button>` : ""}
          </div>
          <div class="library-body">
            <p class="library-title">${esc(summary)}</p>
            <div class="library-meta">
              <strong>${esc(modelShortName(job))}</strong>
              <span>${esc(timeAgo(job.createdAt))}</span>
            </div>
          </div>
        </article>`;
    })
    .join("");
  applyStaticIcons(grid);
}

function updateElapsed() {
  const now = Date.now();
  for (const el of $$("[data-elapsed]")) {
    const created = Number(el.dataset.created);
    if (Number.isFinite(created)) el.textContent = formatElapsed(now - created);
  }
}

// ------------------------------------------------------------------- views

function setView(view, { scroll = true } = {}) {
  state.view = view;
  for (const section of $$(".view")) {
    section.classList.toggle("hidden", section.id !== `view-${view}`);
  }
  for (const btn of $$(".nav-btn")) {
    btn.classList.toggle("is-active", btn.dataset.view === view);
  }
  if (view === "library") {
    renderLibrary();
    loadJobs({ silent: true });
  }
  if (scroll) window.scrollTo({ top: 0, behavior: "smooth" });
}

function applyImageToModelField(url, { focusPrompt = false } = {}) {
  const model = currentModel();
  if (!model) return;
  const field = fieldByName(model, "image_url");
  if (!field) return;
  state.complex.image_url = { uid: newUid(), url, previewUrl: url, status: "ready", name: "Start image" };
  const input = $('[data-url-input="image_url"]');
  if (input) input.value = url;
  refreshUrlPreview("image_url");
  updateSubmitState();
  if (focusPrompt) {
    const promptEl = $("#prompt");
    if (promptEl && !promptEl.closest(".hidden")) promptEl.focus({ preventScroll: true });
  }
}

function animateImage(url) {
  if (!url) return;
  const targetKey = state.modelsByKey["bytedance/seedance-2.5/image-to-video"]
    ? "bytedance/seedance-2.5/image-to-video"
    : state.modelsByKey["bytedance/seedance-2.0/image-to-video"]
      ? "bytedance/seedance-2.0/image-to-video"
      : null;
  if (!targetKey) {
    showToast("No image-to-video workflow is available in the catalog.", "error");
    return;
  }
  setModel(targetKey);
  applyImageToModelField(url, { focusPrompt: true });
  setView("create");
  showToast("Image loaded as the start frame. Add motion direction if you like.", "success");
  requestAnimationFrame(() => {
    $("#studio-form")?.scrollIntoView({ behavior: "smooth", block: "start" });
  });
}

function useReferenceInSoul(referenceId, version) {
  if (!referenceId) return;
  const candidates = {
    v1: "higgsfield-ai/soul/standard",
    v2: "higgsfield-ai/soul/v2/standard",
    cinema: "higgsfield-ai/soul/cinema",
  };
  const targetKey = candidates[String(version || "").toLowerCase()] && state.modelsByKey[candidates[String(version || "").toLowerCase()]]
    ? candidates[String(version || "").toLowerCase()]
    : state.modelsByKey["higgsfield-ai/soul/v2/standard"]
      ? "higgsfield-ai/soul/v2/standard"
      : "higgsfield-ai/soul/standard";
  if (!state.modelsByKey[targetKey]) return;
  setModel(targetKey);
  const targetField = fieldByName(currentModel(), "custom_reference_id");
  if (targetField) {
    state.advancedOpen[targetKey] = true;
    renderControls(currentModel());
    const input = $('#dynamic-controls [data-field="custom_reference_id"]');
    if (input) input.value = referenceId;
    showToast(`Reference ID added to ${currentModel().label}.`, "success");
  } else {
    copyText(referenceId);
  }
  setView("create");
}

// ------------------------------------------------------------------ toasts

function showToast(message, type = "info") {
  const region = $("#toast-region");
  const toast = document.createElement("div");
  toast.className = `toast ${type === "error" ? "is-error" : type === "success" ? "is-success" : ""}`;
  const iconName = type === "error" ? "alert" : type === "success" ? "check" : "spark";
  toast.innerHTML = `<span data-icon="${iconName}"></span><span>${esc(message)}</span>`;
  applyStaticIcons(toast);
  region.appendChild(toast);
  while (region.children.length > 3) region.firstElementChild?.remove();
  setTimeout(() => {
    toast.classList.add("is-leaving");
    setTimeout(() => toast.remove(), 260);
  }, type === "error" ? 5200 : 3600);
}

// --------------------------------------------------------------- key dialog

const keyDialog = $("#key-dialog");
const keyInput = $("#key-input");
const keyError = $("#key-error");
const modelDialog = $("#model-dialog");

function persistAccessKey(value, remember) {
  if (remember) {
    localStorage.setItem(KEY_STORAGE, value);
    sessionStorage.removeItem(KEY_STORAGE);
  } else {
    sessionStorage.setItem(KEY_STORAGE, value);
    localStorage.removeItem(KEY_STORAGE);
  }
  state.keyRemembered = remember;
}

function clearStoredAccessKey() {
  localStorage.removeItem(KEY_STORAGE);
  sessionStorage.removeItem(KEY_STORAGE);
  state.keyRemembered = false;
}

function formatKeyDate(timestamp) {
  if (!timestamp) return "—";
  try {
    return new Date(timestamp).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  } catch {
    return "—";
  }
}

function openKeyDialog(mode = "unlock", message = "") {
  if (keyDialog.open) {
    if (message) {
      keyError.textContent = message;
      keyError.classList.remove("hidden");
    }
    return;
  }
  closeKeysDialog();
  closeUsageDialog();
  state.dialogMode = mode;
  if (mode === "change") {
    $("#key-dialog-title").textContent = "Studio access key";
    $("#key-dialog-copy").textContent = "Save a new key on this device. Admin keys also unlock key management.";
  } else {
    $("#key-dialog-title").textContent = "Unlock the studio";
    $("#key-dialog-copy").textContent = "Enter your studio access key. Admin keys can also create keys for others.";
  }
  $("#key-save-btn .btn-label").textContent = "Save key";
  $("#key-save-btn .btn-icon").innerHTML = iconSvg("check");
  keyError.classList.add("hidden");
  keyError.textContent = message || "";
  if (message) keyError.classList.remove("hidden");
  const stored = Boolean(localStorage.getItem(KEY_STORAGE) || sessionStorage.getItem(KEY_STORAGE));
  $("#key-forget-btn").hidden = !stored;
  $("#key-cancel-btn").hidden = !state.catalog;
  const remember = $("#key-remember");
  remember.checked = state.keyRemembered || !sessionStorage.getItem(KEY_STORAGE);
  keyInput.value = state.accessKey || "";
  if (typeof keyDialog.showModal === "function") keyDialog.showModal();
  else keyDialog.setAttribute("open", "");
  setTimeout(() => keyInput.focus(), 50);
}

function closeKeyDialog() {
  if (keyDialog.open) keyDialog.close();
  else keyDialog.removeAttribute("open");
}

async function handleKeySubmit(event) {
  event.preventDefault();
  const value = keyInput.value.trim();
  if (!value) {
    keyError.textContent = "Enter the access key to continue.";
    keyError.classList.remove("hidden");
    return;
  }
  keyError.classList.add("hidden");
  const saveBtn = $("#key-save-btn");
  const saveLabel = $("#key-save-btn .btn-label");
  const saveIcon = $("#key-save-btn .btn-icon");
  saveBtn.disabled = true;
  saveBtn.classList.add("is-loading");
  saveLabel.textContent = "Checking…";
  saveIcon.innerHTML = iconSvg("spinner");
  let me;
  try {
    const res = await fetch("/api/auth/me", { headers: { "X-App-Key": value } });
    const data = await parseResponse(res);
    if (res.status === 401) {
      keyError.textContent = "That access key wasn't accepted. Check it and try again.";
      keyError.classList.remove("hidden");
      return;
    }
    if (!res.ok) throw new Error(data?.error || `Could not verify that key (${res.status}).`);
    me = data;
  } catch (err) {
    keyError.textContent = err.message || "Could not reach the server to verify that key.";
    keyError.classList.remove("hidden");
    return;
  } finally {
    saveBtn.disabled = false;
    saveBtn.classList.remove("is-loading");
    saveLabel.textContent = "Save key";
    saveIcon.innerHTML = iconSvg("check");
  }

  state.accessKey = value;
  state.auth = me;
  persistAccessKey(value, $("#key-remember").checked);
  closeKeyDialog();
  renderHealth();
  renderAuth();
  resetUsage();
  updateFormMessage();
  updateSubmitState();
  try {
    await loadCatalog();
    await loadJobs({ silent: true });
    await restoreCurrentJob();
    updateSubmitState();
    loadUsage();
  } catch (err) {
    if (err.status !== 401) showToast(err.message || "Key saved, but the studio failed to load.", "error");
    return;
  }
  showToast(
    me.role === "admin"
      ? "Admin key saved — key management unlocked."
      : "Access key saved on this device.",
    "success",
  );
}

function handleForgetKey() {
  clearStoredAccessKey();
  state.accessKey = "";
  state.auth = null;
  renderAuth();
  closeKeyDialog();
  closeKeysDialog();
  showToast("Saved access key removed.", "success");
  if (state.catalog) {
    setTimeout(() => window.location.reload(), 250);
  } else {
    openKeyDialog("unlock");
  }
}

// ----------------------------------------------------- admin: access keys

function closeKeysDialog() {
  const dialog = $("#keys-dialog");
  if (!dialog) return;
  if (dialog.open) dialog.close();
  else dialog.removeAttribute("open");
}

function openKeysDialog() {
  if (state.auth?.role !== "admin") {
    showToast("Admin access key required for key management.", "error");
    return;
  }
  closeModelDialog();
  closeUsageDialog();
  const dialog = $("#keys-dialog");
  if (!dialog) return;
  state.adminKeys.createError = null;
  state.adminKeys.newSecret = null;
  state.adminKeys.newKey = null;
  $("#new-key-label").value = "";
  $("#new-key-role").value = "member";
  $("#new-key-expiry").value = "";
  renderKeysDialog();
  if (typeof dialog.showModal === "function") dialog.showModal();
  else dialog.setAttribute("open", "");
  loadAdminKeys();
}

function keyRoleLabel(role) {
  return role === "admin" ? "Admin" : "Member";
}

function keyStatusLabel(status) {
  return status === "revoked" ? "Revoked" : status === "expired" ? "Expired" : "Active";
}

function renderKeysDialog() {
  const st = state.adminKeys;
  const errorBox = $("#create-key-error");
  if (st.createError) {
    errorBox.textContent = st.createError;
    errorBox.classList.remove("hidden");
  } else {
    errorBox.classList.add("hidden");
    errorBox.textContent = "";
  }
  const createBtn = $("#create-key-btn");
  if (createBtn) {
    createBtn.disabled = st.creating;
    createBtn.classList.toggle("is-loading", st.creating);
    const label = $(".btn-label", createBtn);
    const icon = $(".btn-icon", createBtn);
    if (label) label.textContent = st.creating ? "Creating…" : "Create key";
    if (icon) icon.innerHTML = iconSvg(st.creating ? "spinner" : "plus");
  }

  const resultBox = $("#new-key-result");
  if (resultBox) {
    if (st.newSecret && st.newKey) {
      resultBox.innerHTML = `
        <div class="new-key-top">
          <span class="new-key-kicker">New ${esc(keyRoleLabel(st.newKey.role).toLowerCase())} key</span>
          <strong>${esc(st.newKey.label)}</strong>
        </div>
        <div class="secret-row">
          <input id="new-key-secret" type="text" readonly value="${esc(st.newSecret)}" aria-label="New access key" spellcheck="false" autocomplete="off" />
          <button type="button" class="primary-btn compact" data-copy-new-key>
            <span data-icon="copy"></span><span class="btn-label">Copy key</span>
          </button>
        </div>
        <p class="new-key-warning">Copy this key now — it is shown once and cannot be recovered later.</p>`;
      applyStaticIcons(resultBox);
      resultBox.classList.remove("hidden");
    } else {
      resultBox.classList.add("hidden");
      resultBox.innerHTML = "";
    }
  }

  const countEl = $("#keys-count");
  const activeCount = st.items.filter((key) => key.status === "active").length;
  if (countEl) countEl.textContent = st.loaded ? `${activeCount} active · ${st.items.length} total` : "";

  const list = $("#keys-list");
  if (!list) return;
  if (st.loading && !st.loaded) {
    list.innerHTML = `<div class="keys-loading"><span class="spinner"></span> Loading access keys…</div>`;
  } else if (st.error) {
    list.innerHTML = `
      <div class="keys-error">
        <span>${esc(st.error)}</span>
        <button type="button" class="slot-mini-btn" id="keys-retry-btn">Retry</button>
      </div>`;
  } else if (!st.items.length) {
    list.innerHTML = `
      <div class="keys-empty">
        <div class="empty-glyph">${iconSvg("key")}</div>
        <h3>No generated keys yet</h3>
        <p>Create a key above for a collaborator. Members can generate content; admins can also manage keys here.</p>
      </div>`;
  } else {
    list.innerHTML = st.items
      .map((key) => {
        const canRevoke = key.status === "active" && !key.current;
        const created = formatKeyDate(key.createdAt);
        return `
          <div class="key-row is-${esc(key.status)}">
            <div class="key-row-top">
              <div class="key-identity">
                <strong>${esc(key.label)}</strong>
                <code>${esc(key.prefix)}…</code>
              </div>
              <div class="key-tags">
                <span class="key-role role-${esc(key.role)}">${esc(keyRoleLabel(key.role))}</span>
                <span class="key-status status-${esc(key.status)}">${esc(keyStatusLabel(key.status))}</span>
                ${key.current ? `<span class="key-current">This key</span>` : ""}
              </div>
            </div>
            <div class="key-row-meta">
              <span>Created ${esc(created)}${key.createdByLabel ? ` by ${esc(key.createdByLabel)}` : ""}</span>
              <span>Last used ${key.lastUsedAt ? esc(timeAgo(key.lastUsedAt)) : "never"}</span>
              ${key.expiresAt ? `<span>Expires ${esc(formatKeyDate(key.expiresAt))}</span>` : ""}
              ${key.revokedAt ? `<span>Revoked ${esc(formatKeyDate(key.revokedAt))}</span>` : ""}
            </div>
            ${
              canRevoke
                ? `<div class="key-row-actions"><button type="button" class="ghost-btn compact key-revoke-btn" data-revoke-key="${esc(key.id)}" ${st.revokingId === key.id ? "disabled" : ""}>${iconSvg("x")} ${st.revokingId === key.id ? "Revoking…" : "Revoke"}</button></div>`
                : ""
            }
          </div>`;
      })
      .join("");
  }

  const bootNote = $("#keys-bootstrap-note");
  if (bootNote) {
    const notes = [];
    if (st.bootstrap?.adminSecretConfigured) notes.push("The bootstrap admin secret is configured in Worker secrets and isn't listed here.");
    if (st.bootstrap?.legacyMemberKeyConfigured) notes.push("The legacy studio access key still works with member permissions.");
    if (notes.length) {
      bootNote.innerHTML = notes.map((note) => `<span>${esc(note)}</span>`).join("");
      bootNote.classList.remove("hidden");
    } else {
      bootNote.classList.add("hidden");
      bootNote.innerHTML = "";
    }
  }
  applyStaticIcons(list);
}

async function loadAdminKeys() {
  const st = state.adminKeys;
  if (st.loading) return;
  st.loading = true;
  st.error = null;
  renderKeysDialog();
  try {
    const data = await api("/api/admin/keys");
    st.items = Array.isArray(data.keys) ? data.keys : [];
    st.bootstrap = data.bootstrap || null;
    st.loaded = true;
  } catch (err) {
    if (err.status !== 401) st.error = err.message || "Could not load access keys.";
  } finally {
    st.loading = false;
    const dialog = $("#keys-dialog");
    if (dialog?.open) renderKeysDialog();
  }
}

async function handleCreateKey(event) {
  event.preventDefault();
  const st = state.adminKeys;
  if (st.creating) return;
  const labelEl = $("#new-key-label");
  const label = labelEl.value.trim();
  if (!label) {
    st.createError = "Give this key a label so you can recognize it later.";
    renderKeysDialog();
    labelEl.focus();
    return;
  }
  if (label.length > 60) {
    st.createError = "Label must be 60 characters or fewer.";
    renderKeysDialog();
    labelEl.focus();
    return;
  }
  st.createError = null;
  st.creating = true;
  renderKeysDialog();
  try {
    const expiry = $("#new-key-expiry").value;
    const data = await api("/api/admin/keys", {
      method: "POST",
      body: {
        label,
        role: $("#new-key-role").value,
        expiresInDays: expiry ? Number(expiry) : null,
      },
    });
    st.newSecret = data.secret;
    st.newKey = data.key;
    st.items = [data.key, ...st.items.filter((key) => key.id !== data.key.id)];
    st.loaded = true;
    labelEl.value = "";
    $("#new-key-role").value = "member";
    $("#new-key-expiry").value = "";
    showToast("Access key created — copy it now.", "success");
  } catch (err) {
    if (err.status !== 401) st.createError = err.message || "Could not create the key.";
  } finally {
    st.creating = false;
    const dialog = $("#keys-dialog");
    if (dialog?.open) renderKeysDialog();
  }
}

async function revokeAccessKey(id) {
  if (!id) return;
  const st = state.adminKeys;
  if (st.revokingId) return;
  if (!window.confirm("Revoke this access key? Anyone using it will lose access immediately.")) return;
  st.revokingId = id;
  renderKeysDialog();
  try {
    const data = await api(`/api/admin/keys/${encodeURIComponent(id)}/revoke`, { method: "POST" });
    st.items = st.items.map((key) => (key.id === id ? data.key : key));
    showToast("Access key revoked.", "success");
  } catch (err) {
    if (err.status !== 401) showToast(err.message || "Could not revoke the key.", "error");
  } finally {
    st.revokingId = null;
    const dialog = $("#keys-dialog");
    if (dialog?.open) renderKeysDialog();
  }
}

// ------------------------------------------------------- usage + estimates

function renderUsageBar() {
  const spend = $("#usage-spend");
  const meta = $("#usage-meta");
  const bar = $("#account-bar");
  if (!spend || !meta) return;
  const u = state.usage;
  bar?.classList.remove("is-loading", "is-error");
  if (!state.auth) {
    spend.textContent = "—";
    meta.textContent = "Unlock the studio to load account usage";
    return;
  }
  if (!state.health?.configured) {
    spend.textContent = "—";
    meta.textContent = "Higgsfield credentials aren't configured on the server";
    return;
  }
  if (u.loading && !u.data) {
    bar?.classList.add("is-loading");
    spend.textContent = "…";
    meta.textContent = "Loading account usage…";
    return;
  }
  if (u.error && !u.data) {
    bar?.classList.add("is-error");
    spend.textContent = "—";
    meta.textContent = u.error;
    return;
  }
  if (u.data) {
    const generations = Number(u.data.generations) || 0;
    spend.textContent = formatUsd(u.data.spentUsd);
    meta.textContent = `${generations} completed generation${generations === 1 ? "" : "s"} · last ${u.data.days} days · balance in Console`;
    return;
  }
  spend.textContent = "—";
  meta.textContent = "Usage unavailable";
}

function usageStat(label, value, sub) {
  return `
    <div class="usage-stat">
      <span class="usage-stat-label">${esc(label)}</span>
      <strong>${esc(value)}</strong>
      <small>${esc(sub)}</small>
    </div>`;
}

function renderUsageDialog() {
  const body = $("#usage-body");
  if (!body) return;
  const u = state.usage;
  if (!state.auth) {
    body.innerHTML = `
      <div class="usage-empty">
        <div class="empty-glyph">${iconSvg("wallet")}</div>
        <h3>Unlock the studio</h3>
        <p>Save your access key to view API usage analytics.</p>
      </div>`;
    return;
  }
  if (!state.health?.configured) {
    body.innerHTML = `
      <div class="usage-empty">
        <div class="empty-glyph">${iconSvg("alert")}</div>
        <h3>Usage unavailable</h3>
        <p>Higgsfield credentials aren't configured on the server yet.</p>
      </div>`;
    return;
  }
  if (u.loading && !u.data) {
    body.innerHTML = `<div class="usage-loading"><span class="spinner"></span> Loading account usage…</div>`;
    return;
  }
  if (u.error && !u.data) {
    body.innerHTML = `
      <div class="usage-empty">
        <div class="empty-glyph">${iconSvg("alert")}</div>
        <h3>Couldn't load usage</h3>
        <p>${esc(u.error)}</p>
        <button type="button" class="ghost-btn" id="usage-retry-btn">Retry</button>
      </div>`;
    return;
  }
  if (!u.data) {
    body.innerHTML = `<div class="usage-loading"><span class="spinner"></span> Loading account usage…</div>`;
    return;
  }
  const d = u.data;
  const points = Array.isArray(d.timeSeries) ? d.timeSeries : [];
  const maxCost = Math.max(0, ...points.map((p) => Number(p.costUsd) || 0));
  const bars = points
    .map((p) => {
      const cost = Number(p.costUsd) || 0;
      const height = cost > 0 && maxCost > 0 ? Math.max(4, Math.round((cost / maxCost) * 100)) : 2;
      return `<span class="usage-bar ${cost > 0 ? "has-cost" : ""}" style="height:${height}%" title="${esc(formatDayLabel(p.bucket))}: ${esc(formatUsd(cost))}"></span>`;
    })
    .join("");
  const chart = points.length
    ? `<div class="usage-chart">${bars}</div><div class="usage-chart-axis"><span>${esc(formatDayLabel(points[0].bucket))}</span><span>${points.length > 1 ? esc(formatDayLabel(points[points.length - 1].bucket)) : ""}</span></div>`
    : `<div class="usage-chart-empty">No completed generations recorded in this period.</div>`;
  const models = Array.isArray(d.byModel) ? d.byModel : [];
  const maxModel = Math.max(0, ...models.map((m) => Number(m.costUsd) || 0));
  const modelRows = models.length
    ? models
        .map((m) => {
          const pct = maxModel > 0 ? Math.max(3, Math.round(((Number(m.costUsd) || 0) / maxModel) * 100)) : 0;
          return `
            <div class="usage-model-row">
              <div class="usage-model-top"><strong>${esc(m.label || m.model)}</strong><span>${esc(formatUsd(m.costUsd))}</span></div>
              <div class="usage-model-meta">${esc(String(m.generations ?? 0))} completed · ${esc(m.model)}</div>
              <div class="usage-model-track"><span style="width:${pct}%"></span></div>
            </div>`;
        })
        .join("")
    : `<div class="usage-chart-empty">No model usage yet.</div>`;
  body.innerHTML = `
    <div class="usage-notice">
      <div class="usage-notice-icon">${iconSvg("info")}</div>
      <div>
        <strong>Remaining balance isn't exposed by the Higgsfield API</strong>
        <p>${esc(d.balanceNote || "Check Higgsfield Console Billing for your prepaid balance.")} Spend below comes from <code>GET /models/usage</code>.</p>
      </div>
      <a class="ghost-btn compact" href="https://console.higgsfield.ai" target="_blank" rel="noreferrer">${iconSvg("external")} Console billing</a>
    </div>
    <div class="usage-toolbar">
      <span>Last ${esc(String(d.days))} days · updated ${esc(formatClock(d.fetchedAt || Date.now()))}</span>
      <button type="button" class="ghost-btn compact" id="usage-refresh-inline" ${u.loading ? "disabled" : ""}>
        ${iconSvg("refresh")} ${u.loading ? "Refreshing…" : "Refresh"}
      </button>
    </div>
    <div class="usage-stats">
      ${usageStat("Spent", formatUsd(d.spentUsd), `Last ${d.days} days`)}
      ${usageStat("Completed generations", String(d.generations ?? 0), "Only completed requests are counted")}
      ${usageStat("Avg / generation", d.averageUsd != null ? formatUsd(d.averageUsd) : "—", "Across completed requests")}
      ${usageStat("Models used", String(models.length), "With recorded usage")}
    </div>
    <div class="usage-section">
      <h3>Daily spend</h3>
      ${chart}
    </div>
    <div class="usage-section">
      <h3>Spend by model</h3>
      <div class="usage-models">${modelRows}</div>
    </div>
    <p class="usage-footnote">Usage analytics is not a billing record; data can lag and totals may differ from your invoice. Failed, NSFW, and canceled requests are excluded.</p>`;
  applyStaticIcons(body);
}

function openUsageDialog() {
  const dialog = $("#usage-dialog");
  if (!dialog || dialog.open) return;
  closeModelDialog();
  closeKeysDialog();
  renderUsageDialog();
  if (typeof dialog.showModal === "function") dialog.showModal();
  else dialog.setAttribute("open", "");
  const data = state.usage.data;
  if (!state.usage.loading && (!data || Date.now() - (data.fetchedAt || 0) > 30_000)) {
    loadUsage({ force: true });
  }
}

function closeUsageDialog() {
  const dialog = $("#usage-dialog");
  if (!dialog) return;
  if (dialog.open) dialog.close();
  else dialog.removeAttribute("open");
}

async function loadUsage({ force = false } = {}) {
  if (!state.auth) {
    renderUsageBar();
    return;
  }
  if (state.usage.loading) return;
  if (!state.health?.configured) {
    renderUsageBar();
    renderUsageDialog();
    return;
  }
  const requestId = state.usage.requestId + 1;
  state.usage.requestId = requestId;
  state.usage.loading = true;
  if (!state.usage.data) state.usage.error = null;
  renderUsageBar();
  if ($("#usage-dialog")?.open) renderUsageDialog();
  try {
    const data = await api(`/api/usage?days=30${force ? "&refresh=1" : ""}`);
    if (requestId !== state.usage.requestId) return;
    state.usage.data = data;
    state.usage.loaded = true;
    state.usage.error = null;
  } catch (err) {
    if (requestId !== state.usage.requestId) return;
    if (err.status === 401) return;
    state.usage.error = err.message || "Could not load account usage.";
  } finally {
    if (requestId === state.usage.requestId) {
      state.usage.loading = false;
      renderUsageBar();
      if ($("#usage-dialog")?.open) renderUsageDialog();
    }
  }
}

function resetUsage() {
  state.usage.requestId += 1;
  state.usage.loading = false;
  state.usage.loaded = false;
  state.usage.data = null;
  state.usage.error = null;
  renderUsageBar();
}

function renderEstimate() {
  const card = $("#estimate-card");
  const valueEl = $("#estimate-value");
  const noteEl = $("#estimate-note");
  const btn = $("#estimate-refresh-btn");
  const detailsEl = $("#estimate-details");
  if (!card || !valueEl || !noteEl) return;
  const est = state.estimate;
  card.dataset.status = est.status;
  card.classList.toggle("is-loading", est.status === "loading");
  if (btn) {
    btn.disabled = est.status === "loading" || state.submitting;
    btn.classList.toggle("is-loading", est.status === "loading");
  }
  if (detailsEl) {
    if (est.pricingDescription) {
      detailsEl.innerHTML = `<details class="estimate-pricing"><summary>Pricing details from Higgsfield</summary><p>${esc(est.pricingDescription)}</p></details>`;
      detailsEl.classList.remove("hidden");
    } else {
      detailsEl.innerHTML = "";
      detailsEl.classList.add("hidden");
    }
  }
  switch (est.status) {
    case "loading":
      valueEl.textContent = "…";
      noteEl.textContent = "Checking price with Higgsfield…";
      break;
    case "ready":
      valueEl.textContent = formatUsd(est.usd);
      noteEl.textContent =
        "Estimate only — final cost uses actual usage and is reconciled on completion. Failed, blocked or canceled requests aren't charged.";
      break;
    case "unavailable":
      valueEl.textContent = est.pricingDescription ? "Pricing only" : "Not available";
      noteEl.textContent = shortDesc(est.message || "Price estimate is not available for this workflow.", 160);
      break;
    case "error":
      valueEl.textContent = "—";
      noteEl.textContent = shortDesc(est.message || "Could not calculate an estimate.", 160);
      break;
    case "incomplete":
      valueEl.textContent = "—";
      noteEl.textContent = shortDesc(est.message || "Complete the required fields to see a price estimate.", 160);
      break;
    default:
      valueEl.textContent = "—";
      noteEl.textContent = !isHealthReady()
        ? "Higgsfield credentials aren't configured on the server."
        : "Complete the required fields to see a price estimate.";
  }
}

function resetEstimate() {
  if (estimateTimer) {
    clearTimeout(estimateTimer);
    estimateTimer = null;
  }
  state.estimate = {
    status: "idle",
    signature: "",
    usd: null,
    credits: null,
    discount: null,
    pricingDescription: null,
    message: "",
    requestId: state.estimate.requestId + 1,
  };
  renderEstimate();
}

function scheduleEstimate(delay = 800) {
  if (estimateTimer) clearTimeout(estimateTimer);
  estimateTimer = setTimeout(() => {
    estimateTimer = null;
    runEstimate();
  }, delay);
}

async function runEstimate({ force = false } = {}) {
  const model = currentModel();
  if (!model || state.submitting) return;
  if (!isHealthReady()) {
    state.estimate = {
      status: "idle",
      signature: "",
      usd: null,
      credits: null,
      discount: null,
      pricingDescription: null,
      message: "",
      requestId: state.estimate.requestId + 1,
    };
    renderEstimate();
    return;
  }
  let input;
  try {
    input = buildInputForSubmit(model);
  } catch (err) {
    state.estimate = {
      status: "incomplete",
      signature: "",
      usd: null,
      credits: null,
      discount: null,
      pricingDescription: null,
      message: err.message || "Complete the required fields to see a price estimate.",
      requestId: state.estimate.requestId + 1,
    };
    renderEstimate();
    return;
  }
  const signature = `${model.key}::${JSON.stringify(input)}`;
  if (!force) {
    if (
      state.estimate.signature === signature &&
      ["loading", "ready", "unavailable"].includes(state.estimate.status)
    ) {
      return;
    }
    const cached = estimateCache.get(signature);
    if (cached) {
      state.estimate = { ...cached, signature, requestId: state.estimate.requestId + 1 };
      renderEstimate();
      return;
    }
  }
  const requestId = state.estimate.requestId + 1;
  state.estimate = {
    status: "loading",
    signature,
    usd: null,
    credits: null,
    discount: null,
    pricingDescription: null,
    message: "",
    requestId,
  };
  renderEstimate();
  try {
    const data = await api("/api/estimate", {
      method: "POST",
      body: { model: model.key, input },
    });
    if (requestId !== state.estimate.requestId) return;
    let next;
    if (data.available === false) {
      next = {
        status: "unavailable",
        signature,
        usd: null,
        credits: null,
        discount: null,
        pricingDescription: typeof data.pricingDescription === "string" ? data.pricingDescription : null,
        message: data.reason || "Price estimate is not available for this workflow.",
        requestId,
      };
    } else {
      next = {
        status: "ready",
        signature,
        usd: data.usd,
        credits: data.credits ?? null,
        discount: data.discount ?? null,
        pricingDescription: null,
        message: "",
        requestId,
      };
    }
    if (estimateCache.size > 120) estimateCache.clear();
    estimateCache.set(signature, { ...next });
    state.estimate = next;
    renderEstimate();
  } catch (err) {
    if (requestId !== state.estimate.requestId) return;
    if (err.status === 401) return;
    state.estimate = {
      status: "error",
      signature,
      usd: null,
      credits: null,
      discount: null,
      pricingDescription: null,
      message: err.message || "Could not calculate an estimate.",
      requestId,
    };
    renderEstimate();
  }
}

// ------------------------------------------------------------------- events

function findField(name) {
  return fieldByName(currentModel(), name);
}

function bindEvents() {
  for (const btn of $$(".nav-btn[data-view]")) {
    btn.addEventListener("click", () => setView(btn.dataset.view));
  }
  $("#brand-link").addEventListener("click", (event) => {
    event.preventDefault();
    setView("create");
  });
  $("#view-all-btn").addEventListener("click", () => setView("library"));
  $("#library-create-btn").addEventListener("click", () => setView("create"));
  $("#library-refresh-btn").addEventListener("click", () => loadJobs());
  $("#library-filters").addEventListener("click", (event) => {
    const btn = event.target.closest("[data-filter]");
    if (!btn) return;
    state.libraryFilter = btn.dataset.filter;
    renderLibrary();
  });
  $("#access-key-btn").addEventListener("click", () => openKeyDialog("change"));
  $("#key-forget-btn").addEventListener("click", handleForgetKey);

  // admin: access keys dialog
  $("#admin-keys-btn").addEventListener("click", openKeysDialog);
  $("#keys-dialog-close").addEventListener("click", closeKeysDialog);
  $("#keys-dialog").addEventListener("click", (event) => {
    if (event.target === $("#keys-dialog")) closeKeysDialog();
  });
  $("#create-key-form").addEventListener("submit", handleCreateKey);
  $("#keys-refresh-btn").addEventListener("click", () => loadAdminKeys());
  $("#keys-list").addEventListener("click", (event) => {
    const revoke = event.target.closest("[data-revoke-key]");
    if (revoke) {
      revokeAccessKey(revoke.dataset.revokeKey);
      return;
    }
    if (event.target.closest("#keys-retry-btn")) loadAdminKeys();
  });
  $("#new-key-result").addEventListener("click", (event) => {
    if (!event.target.closest("[data-copy-new-key]")) return;
    const secret = $("#new-key-secret");
    if (secret) copyText(secret.value);
  });
  $("#new-key-label").addEventListener("input", () => {
    if (!state.adminKeys.createError) return;
    state.adminKeys.createError = null;
    renderKeysDialog();
  });

  // model selector + dialog
  $("#model-selector-btn").addEventListener("click", openModelDialog);
  $("#model-dialog-close").addEventListener("click", closeModelDialog);
  modelDialog.addEventListener("click", (event) => {
    if (event.target === modelDialog) closeModelDialog();
  });
  modelDialog.addEventListener("cancel", () => {
    /* native dialog closes itself */
  });
  $("#model-search").addEventListener("input", (event) => {
    state.modelDialog.query = event.target.value;
    renderModelDialogList();
  });
  $("#model-filter-tabs").addEventListener("click", (event) => {
    const btn = event.target.closest("[data-model-filter]");
    if (!btn) return;
    state.modelDialog.filter = btn.dataset.modelFilter;
    for (const item of $$("#model-filter-tabs [data-model-filter]")) {
      item.classList.toggle("is-active", item === btn);
    }
    renderModelDialogList();
  });
  $("#model-list").addEventListener("click", (event) => {
    const clear = event.target.closest("#model-clear-search");
    if (clear) {
      state.modelDialog.query = "";
      $("#model-search").value = "";
      renderModelDialogList();
      return;
    }
    const option = event.target.closest("[data-select-model]");
    if (option) chooseModelFromDialog(option.dataset.selectModel);
  });

  // prompt
  const promptEl = $("#prompt");
  promptEl.addEventListener("input", () => {
    if (state.modelKey) state.prompts[state.modelKey] = promptEl.value;
    updatePromptCount();
    if (state.formError) clearFormError();
  });
  $("#prompt-ideas").addEventListener("click", (event) => {
    const btn = event.target.closest("[data-idea]");
    if (!btn) return;
    promptEl.value = btn.dataset.idea;
    promptEl.dispatchEvent(new Event("input", { bubbles: true }));
    promptEl.focus();
  });

  $("#studio-form").addEventListener("submit", handleSubmit);
  $("#studio-form").addEventListener("input", (event) => {
    if (event.target.closest("#estimate-card")) return;
    scheduleEstimate();
  });
  $("#studio-form").addEventListener("change", () => scheduleEstimate());
  $("#studio-form").addEventListener("click", (event) => {
    if (event.target.closest("#submit-btn, #estimate-refresh-btn")) return;
    scheduleEstimate(900);
  });
  $("#estimate-refresh-btn").addEventListener("click", () => {
    if (state.estimate.status === "loading") return;
    runEstimate({ force: true });
  });

  // account usage bar + dialog
  $("#account-open-btn").addEventListener("click", openUsageDialog);
  $("#usage-details-btn").addEventListener("click", openUsageDialog);
  $("#usage-dialog-close").addEventListener("click", closeUsageDialog);
  $("#usage-dialog").addEventListener("click", (event) => {
    if (event.target === $("#usage-dialog")) closeUsageDialog();
  });
  $("#usage-body").addEventListener("click", (event) => {
    if (event.target.closest("#usage-refresh-inline, #usage-retry-btn")) loadUsage({ force: true });
  });

  // generic dynamic controls (delegated)
  const controls = $("#dynamic-controls");
  controls.addEventListener("click", (event) => {
    if (event.target.closest("[data-advanced-toggle]")) {
      const toggle = event.target.closest("[data-advanced-toggle]");
      const model = currentModel();
      if (!model) return;
      const open = !state.advancedOpen[model.key];
      state.advancedOpen[model.key] = open;
      const panel = $("[data-advanced-panel]");
      if (panel) panel.classList.toggle("hidden", !open);
      toggle.setAttribute("aria-expanded", String(open));
      const label = $(".advanced-toggle-label", toggle);
      if (label) label.textContent = open ? "Hide more settings" : "Show more settings";
      toggle.querySelector(".advanced-toggle-chevron")?.classList.toggle("is-open", open);
      return;
    }
    const urlBrowse = event.target.closest("[data-url-browse]");
    if (urlBrowse) {
      controls.querySelector(`[data-url-file="${urlBrowse.dataset.urlBrowse}"]`)?.click();
      return;
    }
    const urlClear = event.target.closest("[data-url-clear]");
    if (urlClear) {
      const name = urlClear.dataset.urlClear;
      state.complex[name] = null;
      const input = controls.querySelector(`[data-url-input="${name}"]`);
      if (input) input.value = "";
      refreshUrlPreview(name);
      clearFormError();
      updateSubmitState();
      return;
    }
    const listUpload = event.target.closest("[data-list-upload]");
    if (listUpload) {
      const { listUpload: name, uid } = listUpload.dataset;
      controls.querySelector(`[data-list-file="${name}"][data-uid="${uid}"]`)?.click();
      return;
    }
    const listRemove = event.target.closest("[data-list-remove]");
    if (listRemove) {
      const { listRemove: name, uid } = listRemove.dataset;
      state.complex[name] = (state.complex[name] || []).filter((item) => item.uid !== uid);
      rerenderListField(name);
      clearFormError();
      updateSubmitState();
      return;
    }
    const listAdd = event.target.closest("[data-list-add]");
    if (listAdd) {
      const name = listAdd.dataset.listAdd;
      const items = state.complex[name] || [];
      items.push({ uid: newUid(), url: "", status: "ready" });
      state.complex[name] = items;
      rerenderListField(name);
      const inputs = controls.querySelectorAll(`[data-list-input="${name}"]`);
      inputs[inputs.length - 1]?.focus();
      return;
    }
    const stringAdd = event.target.closest("[data-string-add]");
    if (stringAdd) {
      const name = stringAdd.dataset.stringAdd;
      const items = state.complex[name] || [];
      items.push({ uid: newUid(), value: "" });
      state.complex[name] = items;
      rerenderListField(name);
      const inputs = controls.querySelectorAll(`[data-string-input="${name}"]`);
      inputs[inputs.length - 1]?.focus();
      return;
    }
    const stringRemove = event.target.closest("[data-string-remove]");
    if (stringRemove) {
      const { stringRemove: name, uid } = stringRemove.dataset;
      state.complex[name] = (state.complex[name] || []).filter((item) => item.uid !== uid);
      rerenderListField(name);
      updateSubmitState();
      return;
    }
    const numberAdd = event.target.closest("[data-number-add]");
    if (numberAdd) {
      const name = numberAdd.dataset.numberAdd;
      const items = state.complex[name] || [];
      items.push({ uid: newUid(), value: "" });
      state.complex[name] = items;
      rerenderListField(name);
      const inputs = controls.querySelectorAll(`[data-number-input="${name}"]`);
      inputs[inputs.length - 1]?.focus();
      return;
    }
    const numberRemove = event.target.closest("[data-number-remove]");
    if (numberRemove) {
      const { numberRemove: name, uid } = numberRemove.dataset;
      state.complex[name] = (state.complex[name] || []).filter((item) => item.uid !== uid);
      rerenderListField(name);
      updateSubmitState();
      return;
    }
    const shotAdd = event.target.closest("[data-shot-add]");
    if (shotAdd) {
      const name = shotAdd.dataset.shotAdd;
      const items = state.complex[name] || [];
      items.push({ uid: newUid(), prompt: "", duration: "" });
      state.complex[name] = items;
      rerenderListField(name);
      const inputs = controls.querySelectorAll(`[data-shot-prompt="${name}"]`);
      inputs[inputs.length - 1]?.focus();
      return;
    }
    const shotRemove = event.target.closest("[data-shot-remove]");
    if (shotRemove) {
      const { shotRemove: name, uid } = shotRemove.dataset;
      state.complex[name] = (state.complex[name] || []).filter((item) => item.uid !== uid);
      rerenderListField(name);
      updateSubmitState();
      return;
    }
    const rgbAdd = event.target.closest("[data-rgb-add]");
    if (rgbAdd) {
      const name = rgbAdd.dataset.rgbAdd;
      const items = state.complex[name] || [];
      items.push({ uid: newUid(), hex: "#ffb347" });
      state.complex[name] = items;
      rerenderListField(name);
      return;
    }
    const rgbRemove = event.target.closest("[data-rgb-remove]");
    if (rgbRemove) {
      const { rgbRemove: name, uid } = rgbRemove.dataset;
      state.complex[name] = (state.complex[name] || []).filter((item) => item.uid !== uid);
      rerenderListField(name);
      return;
    }
    const rgbClear = event.target.closest("[data-rgb-object-clear]");
    if (rgbClear) {
      const name = rgbClear.dataset.rgbObjectClear;
      state.complex[name] = null;
      rerenderListField(name);
      return;
    }
  });

  controls.addEventListener("change", (event) => {
    const target = event.target;
    if (target.matches("[data-url-file]")) {
      const name = target.dataset.urlFile;
      const file = target.files?.[0];
      target.value = "";
      if (file) handleUrlUpload(name, file);
      return;
    }
    if (target.matches("[data-list-file]")) {
      const name = target.dataset.listFile;
      const uid = target.dataset.uid;
      const file = target.files?.[0];
      target.value = "";
      if (file) handleListUpload(name, uid, file);
      return;
    }
    if (target.matches("[data-rgb-color]")) {
      const name = target.dataset.rgbColor;
      const item = (state.complex[name] || []).find((entry) => entry.uid === target.dataset.uid);
      if (item) {
        item.hex = target.value;
        const hexInput = controls.querySelector(`[data-rgb-hex="${name}"][data-uid="${target.dataset.uid}"]`);
        if (hexInput) hexInput.value = target.value;
      }
      return;
    }
    if (target.matches("[data-rgb-hex]")) {
      const name = target.dataset.rgbHex;
      const item = (state.complex[name] || []).find((entry) => entry.uid === target.dataset.uid);
      if (!item) return;
      const value = target.value.trim();
      if (/^#[0-9a-f]{6}$/i.test(value)) {
        item.hex = value;
        const picker = controls.querySelector(`[data-rgb-color="${name}"][data-uid="${target.dataset.uid}"]`);
        if (picker) picker.value = value;
      } else {
        target.value = item.hex;
        showToast("Enter a hex color like #ffb347.", "error");
      }
      return;
    }
    if (target.matches("[data-rgb-object-color]")) {
      const name = target.dataset.rgbObjectColor;
      state.complex[name] = target.value;
      rerenderListField(name);
      return;
    }
    if (target.matches("[data-field]") || target.matches("[data-list-input]") || target.matches("[data-shot-prompt]") || target.matches("[data-shot-duration]")) {
      if (state.formError) clearFormError();
    }
  });

  controls.addEventListener("input", (event) => {
    const target = event.target;
    if (target.matches("[data-url-input]")) {
      const name = target.dataset.urlInput;
      const value = target.value.trim();
      const prev = state.complex[name];
      state.complex[name] = value ? { uid: prev?.uid || newUid(), url: value, previewUrl: value, status: "ready" } : null;
      refreshUrlPreview(name);
      if (state.formError) clearFormError();
      return;
    }
    if (target.matches("[data-list-input]")) {
      const name = target.dataset.listInput;
      const item = (state.complex[name] || []).find((entry) => entry.uid === target.dataset.uid);
      if (!item) return;
      item.url = target.value;
      const model = currentModel();
      const field = fieldByName(model, name);
      const preview = controls.querySelector(`[data-list-preview="${name}"][data-uid="${target.dataset.uid}"]`);
      if (preview && field) preview.innerHTML = previewInner(field.mediaKind || "image", item);
      if (state.formError) clearFormError();
      return;
    }
    if (target.matches("[data-string-input]")) {
      const name = target.dataset.stringInput;
      const item = (state.complex[name] || []).find((entry) => entry.uid === target.dataset.uid);
      if (item) item.value = target.value;
      if (state.formError) clearFormError();
      return;
    }
    if (target.matches("[data-number-input]")) {
      const name = target.dataset.numberInput;
      const item = (state.complex[name] || []).find((entry) => entry.uid === target.dataset.uid);
      if (item) item.value = target.value;
      if (state.formError) clearFormError();
      return;
    }
    if (target.matches("[data-shot-prompt]")) {
      const name = target.dataset.shotPrompt;
      const item = (state.complex[name] || []).find((entry) => entry.uid === target.dataset.uid);
      if (item) item.prompt = target.value;
      if (state.formError) clearFormError();
      return;
    }
    if (target.matches("[data-shot-duration]")) {
      const name = target.dataset.shotDuration;
      const item = (state.complex[name] || []).find((entry) => entry.uid === target.dataset.uid);
      if (item) item.duration = target.value;
      if (state.formError) clearFormError();
      return;
    }
    if (target.matches("[data-rgb-hex]")) {
      const name = target.dataset.rgbHex;
      const item = (state.complex[name] || []).find((entry) => entry.uid === target.dataset.uid);
      if (item && /^#[0-9a-f]{6}$/i.test(target.value.trim())) {
        item.hex = target.value.trim();
        const picker = controls.querySelector(`[data-rgb-color="${name}"][data-uid="${target.dataset.uid}"]`);
        if (picker) picker.value = item.hex;
      }
      return;
    }
    if (target.matches("[data-field]") || target.matches("[data-json-field]")) {
      if (state.formError) clearFormError();
    }
  });

  // special sections (marketing presets + restyle presets)
  const specials = $("#special-sections");
  specials.addEventListener("click", (event) => {
    const clearEnhance = event.target.closest("[data-clear-enhance]");
    if (clearEnhance) {
      event.stopPropagation();
      const slot = clearEnhance.dataset.clearEnhance;
      if (state.enhance[slot]?.status !== "uploading") {
        state.enhance[slot] = null;
        renderSpecials(currentModel());
        updateSubmitState();
      }
      return;
    }
    const remove = event.target.closest("[data-remove-upload]");
    if (remove) {
      const uid = remove.dataset.uid;
      const item = state.refs.find((entry) => entry.uid === uid);
      if (item?.status === "uploading") return;
      state.refs = state.refs.filter((entry) => entry.uid !== uid);
      renderSpecials(currentModel());
      updateSubmitState();
      return;
    }
    const action = event.target.closest("[data-action]");
    if (action) {
      if (action.dataset.action === "reload-presets") loadPresets();
      else if (action.dataset.action === "reload-restyle") loadRestylePresets();
      return;
    }
    if (event.target.closest("input[type=file]")) return;
    const trigger = event.target.closest("[data-file-trigger]");
    if (trigger) trigger.querySelector("input[type=file]")?.click();
  });

  specials.addEventListener("change", (event) => {
    const target = event.target;
    if (target.id === "enhance-toggle") {
      setEnhanceEnabled(target.checked);
      return;
    }
    if (target.id === "preset-select") {
      state.enhance.selectedId = target.value;
      if (isMarketingFeature(currentModel())) renderSpecials(currentModel());
      clearFormError();
      updateSubmitState();
      return;
    }
    if (target.id === "restyle-select") {
      state.restyle.selectedId = target.value;
      renderSpecials(currentModel());
      clearFormError();
      updateSubmitState();
      return;
    }
    if (target.matches("[data-file-input]")) {
      const files = target.files;
      if (files?.length) handleFilesForTarget(target.dataset.fileInput, files);
      target.value = "";
    }
  });

  specials.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    const trigger = event.target.closest("[data-file-trigger]");
    if (!trigger || event.target.matches("input, button")) return;
    event.preventDefault();
    trigger.querySelector("input[type=file]")?.click();
  });

  // result card actions
  $("#result-card").addEventListener("click", (event) => {
    const actionEl = event.target.closest("[data-action]");
    if (!actionEl) return;
    const action = actionEl.dataset.action;
    if (action === "animate") {
      animateImage(actionEl.dataset.url);
      return;
    }
    if (action === "copy") {
      copyText(actionEl.dataset.url);
      return;
    }
    if (action === "cancel") {
      cancelCurrentJob();
      return;
    }
    if (action === "use-reference") {
      useReferenceInSoul(actionEl.dataset.id, actionEl.dataset.version);
    }
  });

  $("#recent-list").addEventListener("click", (event) => {
    const item = event.target.closest("[data-job-id]");
    if (item) selectJob(item.dataset.jobId);
  });

  $("#library-grid").addEventListener("click", (event) => {
    const animate = event.target.closest("[data-animate-url]");
    if (animate) {
      event.stopPropagation();
      animateImage(animate.dataset.animateUrl);
      return;
    }
    const card = event.target.closest("[data-job-id]");
    if (card) selectJob(card.dataset.jobId);
  });
  $("#library-grid").addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    if (event.target.closest("button, a, input")) return;
    const card = event.target.closest(".library-card[data-job-id]");
    if (!card) return;
    event.preventDefault();
    selectJob(card.dataset.jobId);
  });

  $("#key-form").addEventListener("submit", handleKeySubmit);
  $("#key-cancel-btn").addEventListener("click", () => closeKeyDialog());
  keyDialog.addEventListener("cancel", (event) => {
    if (!state.catalog) event.preventDefault();
  });

  setInterval(() => {
    if (state.view === "library") renderLibrary();
  }, 60000);
}

async function copyText(text) {
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
    showToast("Copied to clipboard.", "success");
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    try {
      document.execCommand("copy");
      showToast("Copied to clipboard.", "success");
    } catch {
      showToast("Could not copy to clipboard.", "error");
    }
    area.remove();
  }
}

// -------------------------------------------------------------------- boot

async function boot() {
  applyStaticIcons();
  bindEvents();
  await loadHealth();
  await loadAuth();
  try {
    await loadCatalog();
    await loadJobs();
    await restoreCurrentJob();
    if (state.auth) loadUsage();
  } catch (err) {
    if (err.status !== 401) {
      showToast(err.message || "Could not load the studio.", "error");
    }
  }
  setInterval(updateElapsed, 1000);
  updateSubmitState();
  renderEstimate();
  renderUsageBar();
}

boot();
