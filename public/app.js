/* Sunburst Studio — front-end controller (vanilla ES modules, no build step). */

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
  clock: stroke('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/>'),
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

const TERMINAL_STATUSES = new Set(["completed", "failed", "nsfw", "canceled"]);
const PENDING_STATUSES = new Set(["queued", "in_progress"]);
const STATUS_LABELS = {
  queued: "Queued",
  in_progress: "In progress",
  completed: "Completed",
  failed: "Failed",
  nsfw: "Blocked",
  canceled: "Canceled",
};
const PROMPT_IDEAS = {
  image: [
    "Premium skincare on sculpted stone, golden hour",
    "Editorial sneaker floating over wet asphalt",
    "Minimal perfume ad with amber glass and long shadows",
    "Matcha latte in a sunlit café, 35mm film",
  ],
  "text-to-video": [
    "Cinematic tracking shot along a coastal road at sunset, warm lens flare",
    "Macro product spin on a turntable, light sweeps across the label",
    "Slow push-in through a neon-lit alley after rain, reflections shimmering",
  ],
  "image-to-video": [
    "Slow orbit, light sweeps across the product",
    "Gentle push-in with drifting dust particles in warm sun",
    "Handheld follow shot with soft wind and shimmering highlights",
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
  return PENDING_STATUSES.has(status);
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
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function formatBytes(size) {
  if (!Number.isFinite(size) || size <= 0) return "";
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

// -------------------------------------------------------------------- state

const state = {
  health: null,
  catalog: null,
  modes: [],
  modelsByKey: {},
  modesById: {},
  mode: null,
  view: "create",
  modelByMode: {
    image: "image-sunburst",
    "text-to-video": "seedance-2-text",
    "image-to-video": "seedance-2-image",
  },
  prompts: {},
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
  imageInput: { start: null, end: null },
  uploadMaxBytes: 10 * 1024 * 1024,
  uploadTypes: ["image/jpeg", "image/png", "image/webp", "image/gif"],
  uploadingCount: 0,
  submitting: false,
  pendingSubmit: null,
  formError: null,
  currentJob: null,
  jobs: [],
  pollTimer: null,
  libraryFilter: "all",
  accessKey: sessionStorage.getItem("sunburst.accessKey") || "",
  toastTimers: new Map(),
  dialogMode: "unlock",
};

function currentMode() {
  return state.modesById[state.mode] || null;
}

function currentModel() {
  return state.modelsByKey[state.modelByMode[state.mode]] || null;
}

function isHealthReady() {
  return Boolean(state.health?.configured && state.health?.storageReady);
}

function isUploading() {
  return state.uploadingCount > 0;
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
    if (res.status === 401 && data?.code === "app_unauthorized") openKeyDialog("unlock");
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
  updateFormMessage();
  updateSubmitState();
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
  state.modes = data.modes || [];
  state.modelsByKey = Object.fromEntries((data.models || []).map((m) => [m.key, m]));
  state.modesById = Object.fromEntries(state.modes.map((m) => [m.id, m]));
  if (data.limits?.uploadMaxBytes) state.uploadMaxBytes = data.limits.uploadMaxBytes;
  if (Array.isArray(data.limits?.uploadContentTypes) && data.limits.uploadContentTypes.length) {
    state.uploadTypes = data.limits.uploadContentTypes;
  }
  for (const mode of state.modes) {
    if (!mode.models.includes(state.modelByMode[mode.id])) {
      state.modelByMode[mode.id] = mode.models[0];
    }
  }
  const preferred = state.mode && state.modesById[state.mode] ? state.mode : state.modes[0]?.id;
  if (preferred) setMode(preferred, { silent: true });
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
  const disabled = state.submitting || uploading || !state.catalog || !isHealthReady();
  btn.disabled = disabled;
  btn.classList.toggle("is-loading", state.submitting);
  if (!model) {
    label.textContent = "Loading…";
    icon.innerHTML = iconSvg("spinner");
    return;
  }
  if (state.submitting) {
    label.textContent = model.kind === "video" ? "Starting render…" : "Creating image…";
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
  if (model.kind === "image") return state.enhance.enabled ? "Apply preset & generate" : "Generate image";
  if (model.mode === "image-to-video") return "Animate image";
  return "Generate video";
}

// ------------------------------------------------------------------- prompts

function updatePromptCount() {
  const promptEl = $("#prompt");
  const countEl = $("#prompt-count");
  const model = currentModel();
  if (!promptEl || !countEl) return;
  const max = model?.prompt?.maxLength ?? 5000;
  const length = Array.from(promptEl.value).length;
  countEl.textContent = `${length} / ${max}`;
  countEl.classList.toggle("is-near", length > max * 0.9);
}

function renderPromptIdeas(model) {
  const container = $("#prompt-ideas");
  const ideas = PROMPT_IDEAS[model?.mode] || [];
  container.innerHTML = ideas
    .map((idea) => `<button type="button" class="idea-chip" data-idea="${esc(idea)}">${esc(idea)}</button>`)
    .join("");
}

// ---------------------------------------------------------------- mode tabs

function renderModeTabs() {
  const container = $("#mode-tabs");
  container.innerHTML = state.modes
    .map((mode) => {
      const active = mode.id === state.mode;
      return `
        <button type="button" class="mode-tab ${active ? "is-active" : ""}" data-mode="${esc(mode.id)}" role="tab" aria-selected="${active}">
          <span class="mode-tab-icon">${iconSvg(mode.icon)}</span>
          <span class="mode-tab-text">
            <strong>${esc(mode.label)}</strong>
            <small>${esc(mode.description)}</small>
          </span>
        </button>`;
    })
    .join("");
}

function setMode(modeId, { silent = false } = {}) {
  const mode = state.modesById[modeId];
  if (!mode) return;
  const promptEl = $("#prompt");
  if (state.mode && promptEl) state.prompts[state.mode] = promptEl.value;
  state.mode = modeId;
  if (!mode.models.includes(state.modelByMode[modeId])) {
    state.modelByMode[modeId] = mode.models[0];
  }
  if (promptEl) promptEl.value = state.prompts[modeId] ?? "";
  updatePromptCount();
  renderModeTabs();
  applyMode();
  if (!silent) {
    clearFormError();
    updateSubmitState();
  }
}

function applyMode() {
  const mode = currentMode();
  const model = currentModel();
  if (!mode || !model) return;
  renderModelPicker(mode);
  renderPromptMeta(model);
  renderControls(model);
  renderSpecials(model);
  renderPromptIdeas(model);
  updateSubmitState();
}

function renderModelPicker(mode) {
  const row = $("#model-row");
  const picker = $("#model-picker");
  if (!mode || mode.models.length <= 1) {
    row.classList.add("hidden");
    picker.innerHTML = "";
    return;
  }
  row.classList.remove("hidden");
  $("#model-row-label").textContent = `${mode.label} model`;
  picker.innerHTML = mode.models
    .map((key) => {
      const model = state.modelsByKey[key];
      if (!model) return "";
      const active = state.modelByMode[mode.id] === key;
      return `<button type="button" class="model-pill ${active ? "is-active" : ""}" data-model-key="${esc(key)}" role="radio" aria-checked="${active}">${esc(model.shortLabel || model.label)}</button>`;
    })
    .join("");
}

function renderPromptMeta(model) {
  const promptEl = $("#prompt");
  const label = $("#prompt-label");
  label.textContent = model.prompt.label;
  promptEl.placeholder = model.prompt.placeholder || "";
  promptEl.maxLength = model.prompt.maxLength || 5000;
  promptEl.required = Boolean(model.prompt.required);
  updatePromptCount();
}

function renderControls(model) {
  const container = $("#dynamic-controls");
  const html = model.controls
    .map((control) => {
      const id = `ctl-${control.name}`;
      const hint = control.hint ? `<p class="control-hint">${esc(control.hint)}</p>` : "";
      if (control.type === "select") {
        const options = control.options
          .map((opt) => `<option value="${esc(opt)}" ${opt === control.default ? "selected" : ""}>${esc(opt)}</option>`)
          .join("");
        return `
          <div class="control">
            <label class="control-label" for="${id}">${esc(control.label)}</label>
            <div class="select-wrap"><select id="${id}" data-control="${esc(control.name)}">${options}</select></div>
            ${hint}
          </div>`;
      }
      if (control.type === "number") {
        return `
          <div class="control">
            <label class="control-label" for="${id}">${esc(control.label)}</label>
            <div class="number-wrap">
              <input id="${id}" data-control="${esc(control.name)}" type="number" inputmode="numeric" min="${control.min}" max="${control.max}" step="${control.step ?? 1}" value="${control.default}" />
              ${control.suffix ? `<span class="input-suffix">${esc(control.suffix)}</span>` : ""}
            </div>
            ${hint}
          </div>`;
      }
      // toggle
      return `
        <label class="control toggle-control" for="${id}">
          <input id="${id}" data-control="${esc(control.name)}" type="checkbox" ${control.default ? "checked" : ""} />
          <span class="switch"></span>
          <span class="toggle-text">
            <span class="control-label">${esc(control.label)}</span>
            ${control.hint ? `<span class="control-hint">${esc(control.hint)}</span>` : ""}
          </span>
        </label>`;
    })
    .join("");
  container.innerHTML = html;
}

function readControls(model) {
  const values = {};
  for (const control of model.controls) {
    const el = $(`[data-control="${control.name}"]`);
    if (!el) {
      if (control.default !== undefined) values[control.name] = control.default;
      continue;
    }
    if (control.type === "toggle") {
      values[control.name] = el.checked;
    } else if (control.type === "number") {
      const n = Number(el.value);
      if (!Number.isInteger(n) || n < control.min || n > control.max) {
        throw new Error(`${control.label} must be a whole number between ${control.min} and ${control.max}.`);
      }
      values[control.name] = n;
    } else {
      values[control.name] = el.value;
    }
  }
  return values;
}

// ----------------------------------------------------------- special sections

function renderSpecials(model) {
  const container = $("#special-sections");
  const chunks = [];
  if (model.special?.referenceImages && !state.enhance.enabled) {
    chunks.push(renderReferencesSection(model));
  }
  if (model.special?.presetEnhancement) {
    chunks.push(renderEnhanceSection(model));
  }
  if (model.imageInput) {
    chunks.push(renderImageInputSection(model));
  }
  container.innerHTML = chunks.length ? `<div class="special-stack">${chunks.join("")}</div>` : "";
  bindDropZones(container);
  applyStaticIcons(container);
}

function renderReferencesSection(model) {
  const max = model.special.referenceImages.max ?? 16;
  const refs = state.refs;
  const zoneText = refs.length ? "Add more reference images" : "Drop images here or tap to upload";
  return `
    <div class="special-block" data-section="references">
      <div class="special-head">
        <div>
          <h3 class="special-title"><span data-icon="layers"></span> Reference images <span class="slot-label opt">optional</span></h3>
          <p class="special-sub">Add up to ${max} images to edit or guide the shot. Leave empty for pure text-to-image.</p>
        </div>
      </div>
      <div class="upload-zone" data-file-trigger="refs" role="button" tabindex="0" aria-label="Upload reference images">
        <input type="file" accept="${esc(state.uploadTypes.join(","))}" multiple data-file-input="refs" />
        <span class="upload-zone-icon">${iconSvg("upload")}</span>
        <span class="upload-zone-text">${esc(zoneText)}</span>
        <span class="upload-zone-sub">JPEG, PNG, WebP or GIF · up to ${formatBytes(state.uploadMaxBytes)} each · ${refs.length}/${max} added</span>
      </div>
      ${renderThumbs(refs, "refs")}
    </div>`;
}

function renderThumbs(items, bucket) {
  if (!items.length) return "";
  return `<div class="thumbs-grid">${items
    .map((item, index) => {
      if (item.status === "uploading") {
        return `<div class="thumb-card"><div class="thumb-overlay"><span class="spinner"></span></div></div>`;
      }
      if (item.status === "error") {
        return `<div class="thumb-card"><div class="thumb-overlay is-error">Failed</div></div>`;
      }
      return `
        <div class="thumb-card">
          <img src="${esc(item.url)}" alt="${esc(item.name || "Reference image")}" loading="lazy" />
          <button type="button" class="thumb-remove" data-remove-upload="${esc(bucket)}" data-uid="${esc(item.uid)}" aria-label="Remove image">${iconSvg("x")}</button>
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
        <button type="button" class="slot-mini-btn" data-action="reload-presets" title="Reload the live preset catalog" style="height:40px">Reload</button>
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
        <input type="file" accept="${esc(state.uploadTypes.join(","))}" data-file-input="enhance-${esc(slot)}" hidden />
        ${inner}
      </div>
    </div>`;
}

function renderImageInputSection(model) {
  const latest = latestImageUrl();
  return `
    <div class="special-block" data-section="image-input">
      <div class="special-head">
        <div>
          <h3 class="special-title"><span data-icon="image"></span> ${esc(model.imageInput.label)}</h3>
          <p class="special-sub">${esc(model.imageInput.hint || "")}</p>
        </div>
      </div>
      <div class="image-slots">
        ${renderImageSlot("start", model.imageInput.label, true, latest)}
        ${renderImageSlot("end", "End frame", false, null)}
      </div>
    </div>`;
}

function slotDropInner(slot, label, item) {
  if (item?.status === "uploading") {
    return `<div class="slot-uploading"><span class="spinner"></span></div>`;
  }
  if (item?.url && isHttpUrl(item.url)) {
    return `
      <img src="${esc(item.previewUrl || item.url)}" alt="${esc(label)}" onerror="this.style.opacity='0'" />
      <button type="button" class="slot-remove-btn" data-clear-slot="${esc(slot)}" aria-label="Remove ${esc(label)}">${iconSvg("x")}</button>`;
  }
  return `
    <span class="slot-placeholder">
      <span data-icon="upload"></span>
      <span>Tap to upload${slot === "end" ? "<br />optional" : ""}</span>
    </span>`;
}

function renderImageSlot(slot, label, required, latestUrl) {
  const item = state.imageInput[slot];
  const urlValue = item?.url || "";
  const labelHtml = `${esc(label)} ${required ? '<span class="req">*</span>' : '<span class="opt">optional</span>'}`;
  return `
    <div class="image-slot" data-slot="${esc(slot)}">
      <span class="slot-label">${labelHtml}</span>
      <div class="slot-drop" data-file-trigger="slot-${esc(slot)}" role="button" tabindex="0" aria-label="Upload ${esc(label)}">
        <input type="file" accept="${esc(state.uploadTypes.join(","))}" data-file-input="slot-${esc(slot)}" hidden />
        ${slotDropInner(slot, label, item)}
      </div>
      <div class="slot-url-row">
        <input type="url" inputmode="url" placeholder="or paste a public image URL" value="${esc(urlValue)}" data-slot-url="${esc(slot)}" aria-label="${esc(label)} URL" />
        ${slot === "start" && latestUrl ? `<button type="button" class="slot-mini-btn" data-use-latest-image="${esc(latestUrl)}" title="Use your most recent generated image">Use latest</button>` : ""}
      </div>
    </div>`;
}

function refreshSlotDrop(slot) {
  const drop = $(`.image-slot[data-slot="${slot}"] .slot-drop`);
  if (!drop) return;
  const model = currentModel();
  const label = slot === "start" ? model?.imageInput?.label || "Start image" : "End frame";
  const input = drop.querySelector("input[type=file]");
  drop.innerHTML = `${input ? input.outerHTML : ""}${slotDropInner(slot, label, state.imageInput[slot])}`;
  bindDropZones(drop.parentElement);
  applyStaticIcons(drop);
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

function latestImageUrl() {
  const candidates = [state.currentJob, ...state.jobs].filter(Boolean);
  for (const job of candidates) {
    if (job.kind !== "image" || job.status !== "completed") continue;
    const url = job.outputs?.[0]?.url;
    if (url) return url;
  }
  return null;
}

// ------------------------------------------------------------------ uploads

function validateFile(file) {
  const type = (file.type || "").toLowerCase();
  if (!state.uploadTypes.includes(type)) {
    return `Unsupported file type${file.name ? ` (${file.name})` : ""}. Use JPEG, PNG, WebP or GIF.`;
  }
  if (file.size > state.uploadMaxBytes) {
    return `${file.name || "File"} is larger than ${formatBytes(state.uploadMaxBytes)}.`;
  }
  if (file.size === 0) return `${file.name || "File"} is empty.`;
  return null;
}

async function uploadOne(file) {
  const data = await api("/api/uploads", {
    method: "POST",
    headers: {
      "Content-Type": file.type,
      "X-Filename": encodeURIComponent(file.name || "upload"),
    },
    body: file,
    raw: true,
  });
  return {
    id: data.id,
    url: data.url,
    name: data.filename || file.name || "Image",
    previewUrl: data.url,
  };
}

async function handleFilesForTarget(target, fileList) {
  const files = Array.from(fileList || []);
  if (!files.length) return;
  if (target === "refs") {
    const max = currentModel()?.special?.referenceImages?.max ?? 16;
    const remaining = max - state.refs.length;
    if (remaining <= 0) {
      showToast(`You can add up to ${max} reference images.`, "error");
      return;
    }
    const selected = files.slice(0, remaining);
    if (files.length > remaining) showToast(`Only ${remaining} more reference image${remaining === 1 ? "" : "s"} can be added.`, "error");
    const placeholders = [];
    for (const file of selected) {
      const problem = validateFile(file);
      if (problem) {
        showToast(problem, "error");
        continue;
      }
      const entry = { uid: crypto.randomUUID(), name: file.name, status: "uploading" };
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
          if (currentModel()?.kind === "image") renderSpecials(currentModel());
          updateSubmitState();
        }
      }),
    );
    return;
  }

  if (target === "enhance-product" || target === "enhance-model") {
    const slot = target === "enhance-product" ? "product" : "model";
    const file = files[0];
    const problem = validateFile(file);
    if (problem) {
      showToast(problem, "error");
      return;
    }
    const uid = crypto.randomUUID();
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
      if (currentModel()?.kind === "image") renderSpecials(currentModel());
      updateSubmitState();
    }
    return;
  }

  if (target === "slot-start" || target === "slot-end") {
    const slot = target === "slot-start" ? "start" : "end";
    const file = files[0];
    const problem = validateFile(file);
    if (problem) {
      showToast(problem, "error");
      return;
    }
    const uid = crypto.randomUUID();
    state.imageInput[slot] = { uid, name: file.name, status: "uploading" };
    state.uploadingCount += 1;
    refreshSlotDrop(slot);
    updateSubmitState();
    try {
      const uploaded = await uploadOne(file);
      if (state.imageInput[slot]?.uid === uid) {
        state.imageInput[slot] = { ...uploaded, uid, status: "ready" };
        const urlInput = $(`[data-slot-url="${slot}"]`);
        if (urlInput) urlInput.value = uploaded.url;
      }
    } catch (err) {
      if (state.imageInput[slot]?.uid === uid) state.imageInput[slot] = null;
      if (err.status !== 401) showToast(err.message || "Upload failed.", "error");
    } finally {
      state.uploadingCount -= 1;
      refreshSlotDrop(slot);
      updateSubmitState();
    }
  }
}

// ------------------------------------------------------------------ presets

async function loadPresets() {
  if (state.enhance.loading) return;
  state.enhance.loading = true;
  state.enhance.error = null;
  if (currentModel()?.special?.presetEnhancement) renderSpecials(currentModel());
  try {
    const data = await api("/api/presets");
    state.enhance.items = Array.isArray(data.items) ? data.items : [];
    state.enhance.loaded = true;
    if (!state.enhance.items.some((item) => item.id === state.enhance.selectedId)) {
      state.enhance.selectedId = "";
    }
  } catch (err) {
    if (err.status === 401) {
      state.enhance.error = null;
    } else {
      state.enhance.error = err.message || "Could not load presets.";
    }
  } finally {
    state.enhance.loading = false;
    if (currentModel()?.special?.presetEnhancement) renderSpecials(currentModel());
    updateSubmitState();
  }
}

function setEnhanceEnabled(enabled) {
  state.enhance.enabled = Boolean(enabled);
  clearFormError();
  if (currentModel()?.special?.presetEnhancement) renderSpecials(currentModel());
  if (state.enhance.enabled && !state.enhance.loaded && !state.enhance.loading) {
    loadPresets();
  }
  updateSubmitState();
}

// --------------------------------------------------------------- submission

function buildInputForSubmit(model) {
  const promptEl = $("#prompt");
  const rawPrompt = promptEl.value;
  const trimmed = rawPrompt.trim();
  const input = {};
  if (trimmed.length > 0) {
    input.prompt = rawPrompt;
  } else if (model.prompt.required) {
    throw Object.assign(new Error(`${model.prompt.label} is required.`), { field: "prompt" });
  }
  if (input.prompt && Array.from(input.prompt).length > model.prompt.maxLength) {
    throw Object.assign(new Error(`Prompt must be at most ${model.prompt.maxLength} characters.`), { field: "prompt" });
  }

  Object.assign(input, readControls(model));

  if (model.special?.presetEnhancement || model.special?.referenceImages) {
    if (isUploading()) throw new Error("Wait for your image uploads to finish.");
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

  if (model.imageInput) {
    if (isUploading()) throw new Error("Wait for your image uploads to finish.");
    const start = state.imageInput.start;
    if (!start?.url) {
      throw Object.assign(new Error("Add a start image by uploading one or pasting a public URL."), { field: "image_url" });
    }
    if (!isHttpUrl(start.url)) {
      throw Object.assign(new Error("Start image URL must be a valid http(s) URL."), { field: "image_url" });
    }
    input.image_url = start.url;
    const end = state.imageInput.end;
    if (end?.url) {
      if (!isHttpUrl(end.url)) {
        throw Object.assign(new Error("End frame URL must be a valid http(s) URL."), { field: "end_image_url" });
      }
      input.end_image_url = end.url;
    }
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
    return;
  }

  const signature = JSON.stringify({ model: model.key, input });
  if (!state.pendingSubmit || state.pendingSubmit.signature !== signature) {
    state.pendingSubmit = { key: crypto.randomUUID(), signature };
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
    if (err.status === 400 || err.status === 422) {
      // Rejected before acceptance: the key was not consumed, but let the next attempt start fresh.
      state.pendingSubmit = null;
    }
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
      ? "Recovered your earlier generation request."
      : job.kind === "video"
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
      if (TERMINAL_STATUSES.has(job.status)) {
        stopPolling();
        if (job.status === "completed" && previous.status !== "completed") {
          showToast(job.kind === "video" ? "Your video is ready." : "Your image is ready.", "success");
        } else if (job.status === "failed" && previous.status !== "failed") {
          showToast(job.error || "Generation failed.", "error");
        }
        loadJobs({ silent: true });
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
  if (!job || job.status !== "queued") return;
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

function detailChips(job) {
  const chips = [];
  const input = job.input || {};
  if (input.quality) chips.push(`<span class="detail-chip"><strong>${esc(input.quality)}</strong> quality</span>`);
  if (input.resolution) chips.push(`<span class="detail-chip">${esc(input.resolution)}</span>`);
  if (input.aspect_ratio && input.aspect_ratio !== "auto") chips.push(`<span class="detail-chip">${esc(input.aspect_ratio)}</span>`);
  if (input.duration) chips.push(`<span class="detail-chip">${esc(input.duration)}s</span>`);
  if (input.enhance_prompt) chips.push(`<span class="detail-chip"><strong>Preset</strong> enhanced</span>`);
  if (job.kind === "video") {
    if (input.generate_audio === false) chips.push(`<span class="detail-chip">Silent</span>`);
    else if (input.generate_audio) chips.push(`<span class="detail-chip">Audio</span>`);
  }
  if (Array.isArray(input.image_urls) && input.image_urls.length) {
    chips.push(`<span class="detail-chip">${input.image_urls.length} image${input.image_urls.length === 1 ? "" : "s"}</span>`);
  }
  if (job.requestId) chips.push(`<span class="detail-chip mono" title="${esc(job.requestId)}">req ${esc(shortId(job.requestId))}</span>`);
  return chips.join("");
}

function outputMarkup(job, output) {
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
        ${job.kind === "image" && kind === "image" ? `<button type="button" class="action-btn is-accent" data-action="animate" data-url="${esc(output.url)}"><span data-icon="spark"></span> Animate this</button>` : ""}
        <button type="button" class="action-btn ${job.kind === "image" ? "" : "spacer"}" data-action="copy" data-url="${esc(output.url)}"><span data-icon="copy"></span> Copy link</button>
      </div>
    </figure>
    ${fallbackNote}`;
}

function resultBodyMarkup(job) {
  if (isPending(job.status)) {
    const queued = job.status === "queued";
    const title = queued ? "Waiting in the queue" : job.kind === "video" ? "Rendering your video" : "Creating your image";
    const sub = queued
      ? "Your request is queued at Higgsfield and will start automatically."
      : job.kind === "video"
        ? "Video renders can take a few minutes. Feel free to keep this tab open."
        : "Sunburst is painting your image. This usually takes under a minute.";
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
          ${job.canCancel ? `<button type="button" class="cancel-btn" data-action="cancel">Cancel queued request</button>` : `<span>Rendering has started — cancellation is closed.</span>`}
        </div>
      </div>`;
  }
  if (job.status === "completed") {
    const outputs = job.outputs || [];
    if (!outputs.length) {
      return `
        <div class="result-error is-muted">
          <div class="result-error-icon">${iconSvg("alert")}</div>
          <div><strong>Completed without media</strong><p>Higgsfield reported this request as completed but did not return an output URL.</p></div>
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
      <div><strong>Generation failed</strong><p>${esc(job.error || "Higgsfield could not complete this request.")} Failed requests are not charged — adjust your prompt or settings and try again.</p></div>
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
  const prompt = job.prompt
    ? `<p class="result-prompt">${esc(job.prompt)}</p>`
    : `<p class="result-prompt" style="color:var(--faint)">No prompt — created from an image.</p>`;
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
    const output = job.outputs?.[0];
    if (output?.url) {
      if ((output.kind || job.kind) === "video") {
        return `<video src="${esc(output.url)}#t=0.1" muted playsinline preload="metadata"></video>`;
      }
      return `<img src="${esc(output.url)}" alt="" loading="lazy" />`;
    }
  }
  const name = job.status === "failed" || job.status === "nsfw" ? "alert" : job.kind === "video" ? "film" : "sun";
  return `<span data-icon="${name}" style="font-size:20px;color:${job.status === "failed" || job.status === "nsfw" ? "var(--red)" : "var(--amber-soft)"}"></span>`;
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
      const model = state.modelsByKey[job.modelKey];
      return `
        <button type="button" class="recent-item ${isCurrent ? "is-current" : ""}" data-job-id="${esc(job.id)}">
          <span class="recent-thumb">${jobThumbMarkup(job)}</span>
          <span class="recent-info">
            <span class="recent-title">${esc(job.prompt || model?.label || job.modelLabel || "Untitled")}</span>
            <span class="recent-meta">
              <span class="mini-status status-${esc(job.status)}">${esc(STATUS_LABELS[job.status] || job.status)}</span>
              <span>·</span>
              <span>${esc(model?.shortLabel || (job.kind === "video" ? "Video" : "Image"))}</span>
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
  const output = job.outputs?.[0];
  if (job.status === "completed" && output?.url) {
    if ((output.kind || job.kind) === "video") {
      return `<video src="${esc(output.url)}#t=0.1" muted playsinline preload="metadata"></video>`;
    }
    return `<img src="${esc(output.url)}" alt="${esc(job.prompt || "Generated image")}" loading="lazy" />`;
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
      const output = job.outputs?.[0];
      const canAnimate = job.kind === "image" && job.status === "completed" && output?.url;
      return `
        <article class="library-card" data-job-id="${esc(job.id)}" tabindex="0" role="button" aria-label="Open ${esc(job.prompt || "creation")}">
          <div class="library-media">
            ${libraryMediaMarkup(job)}
            <span class="library-badge"><span data-icon="${job.kind === "video" ? "film" : "image"}"></span> ${job.kind === "video" ? "Video" : "Image"}</span>
            <span class="library-status"><span class="status-pill status-${esc(job.status)}">${esc(STATUS_LABELS[job.status] || job.status)}</span></span>
            ${canAnimate ? `<button type="button" class="library-animate" data-animate-url="${esc(output.url)}"><span data-icon="spark"></span> Animate</button>` : ""}
          </div>
          <div class="library-body">
            <p class="library-title">${esc(job.prompt || model?.label || "Untitled creation")}</p>
            <div class="library-meta">
              <strong>${esc(model?.shortLabel || (job.kind === "video" ? "Video" : "Image"))}</strong>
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

function animateImage(url) {
  if (!url) return;
  const targetMode = "image-to-video";
  if (!state.modesById[targetMode]) {
    showToast("The image-to-video workflow is not available.", "error");
    return;
  }
  const promptEl = $("#prompt");
  if (state.mode && promptEl) state.prompts[state.mode] = promptEl.value;
  if (!state.modelByMode[targetMode] || !state.modesById[targetMode].models.includes(state.modelByMode[targetMode])) {
    state.modelByMode[targetMode] = state.modesById[targetMode].models[0];
  }
  state.imageInput.start = { id: null, url, name: "Start image", previewUrl: url };
  state.mode = targetMode;
  if (promptEl) promptEl.value = state.prompts[targetMode] ?? "";
  updatePromptCount();
  renderModeTabs();
  applyMode();
  clearFormError();
  updateSubmitState();
  setView("create");
  showToast("Image loaded as the start frame. Add motion direction if you like.", "success");
  requestAnimationFrame(() => {
    $("#studio-form")?.scrollIntoView({ behavior: "smooth", block: "start" });
  });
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

function openKeyDialog(mode = "unlock", message = "") {
  if (keyDialog.open) {
    if (message) {
      keyError.textContent = message;
      keyError.classList.remove("hidden");
    }
    return;
  }
  state.dialogMode = mode;
  if (mode === "change") {
    $("#key-dialog-title").textContent = "Change access key";
    $("#key-dialog-copy").textContent = "Enter the studio access key. It is kept only in this browser tab.";
    $("#key-save-btn .btn-label").textContent = "Save key";
  } else {
    $("#key-dialog-title").textContent = "Unlock the studio";
    $("#key-dialog-copy").textContent = "This studio is protected by an access key. Enter it to continue — it stays in this browser tab.";
    $("#key-save-btn .btn-label").textContent = "Unlock";
  }
  keyError.classList.add("hidden");
  keyError.textContent = message || "";
  if (message) keyError.classList.remove("hidden");
  $("#key-cancel-btn").classList.toggle("hidden", !state.catalog);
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
  saveBtn.disabled = true;
  state.accessKey = value;
  try {
    const health = await fetch("/api/health").then((r) => r.json()).catch(() => state.health);
    if (health) {
      state.health = health;
      renderHealth();
    }
    await loadCatalog();
    sessionStorage.setItem("sunburst.accessKey", value);
    closeKeyDialog();
    renderHealth();
    updateFormMessage();
    await loadJobs({ silent: true });
    await restoreCurrentJob();
    updateSubmitState();
    showToast("Studio unlocked.", "success");
  } catch (err) {
    if (err.status === 401 || err.code === "app_unauthorized") {
      state.accessKey = "";
      sessionStorage.removeItem("sunburst.accessKey");
      keyError.textContent = "That access key wasn't accepted. Check it and try again.";
      keyError.classList.remove("hidden");
    } else {
      closeKeyDialog();
      showToast(err.message || "Could not load the studio.", "error");
    }
  } finally {
    saveBtn.disabled = false;
  }
}

// -------------------------------------------------------------------- events

function bindEvents() {
  // top navigation
  for (const btn of $$(".nav-btn")) {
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

  // mode / model pickers
  $("#mode-tabs").addEventListener("click", (event) => {
    const btn = event.target.closest("[data-mode]");
    if (!btn) return;
    setMode(btn.dataset.mode);
  });
  $("#model-picker").addEventListener("click", (event) => {
    const btn = event.target.closest("[data-model-key]");
    if (!btn) return;
    const mode = currentMode();
    if (!mode || !mode.models.includes(btn.dataset.modelKey)) return;
    state.modelByMode[state.mode] = btn.dataset.modelKey;
    applyMode();
    clearFormError();
    updateSubmitState();
  });

  // prompt
  const promptEl = $("#prompt");
  promptEl.addEventListener("input", () => {
    if (state.mode) state.prompts[state.mode] = promptEl.value;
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

  // form submit
  $("#studio-form").addEventListener("submit", handleSubmit);

  // special sections (delegated)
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
    const clearSlot = event.target.closest("[data-clear-slot]");
    if (clearSlot) {
      event.stopPropagation();
      const slot = clearSlot.dataset.clearSlot;
      if (state.imageInput[slot]?.status !== "uploading") {
        state.imageInput[slot] = null;
        const urlInput = $(`[data-slot-url="${slot}"]`);
        if (urlInput) urlInput.value = "";
        refreshSlotDrop(slot);
        updateSubmitState();
      }
      return;
    }
    const remove = event.target.closest("[data-remove-upload]");
    if (remove) {
      const bucket = remove.dataset.removeUpload;
      const uid = remove.dataset.uid;
      if (bucket === "refs") {
        const item = state.refs.find((entry) => entry.uid === uid);
        if (item?.status === "uploading") return;
        state.refs = state.refs.filter((entry) => entry.uid !== uid);
        renderSpecials(currentModel());
        updateSubmitState();
      }
      return;
    }
    const reload = event.target.closest('[data-action="reload-presets"]');
    if (reload) {
      loadPresets();
      return;
    }
    const useLatest = event.target.closest("[data-use-latest-image]");
    if (useLatest) {
      const url = useLatest.dataset.useLatestImage;
      fillSlotFromUrl("start", url);
      return;
    }
    if (event.target.closest("input[type=file]")) return;
    const trigger = event.target.closest("[data-file-trigger]");
    if (trigger) {
      const input = trigger.querySelector("input[type=file]");
      input?.click();
    }
  });

  specials.addEventListener("change", (event) => {
    const target = event.target;
    if (target.id === "enhance-toggle") {
      setEnhanceEnabled(target.checked);
      return;
    }
    if (target.id === "preset-select") {
      state.enhance.selectedId = target.value;
      if (currentModel()?.special?.presetEnhancement) renderSpecials(currentModel());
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

  specials.addEventListener("input", (event) => {
    const target = event.target;
    if (target.matches("[data-slot-url]")) {
      fillSlotFromUrl(target.dataset.slotUrl, target.value, { fromInput: true });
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
    const animate = event.target.closest('[data-action="animate"]');
    if (animate) {
      animateImage(animate.dataset.url);
      return;
    }
    const copy = event.target.closest('[data-action="copy"]');
    if (copy) {
      copyText(copy.dataset.url);
      return;
    }
    const cancel = event.target.closest('[data-action="cancel"]');
    if (cancel) {
      cancelCurrentJob();
    }
  });

  // recent list
  $("#recent-list").addEventListener("click", (event) => {
    const item = event.target.closest("[data-job-id]");
    if (item) selectJob(item.dataset.jobId);
  });

  // library grid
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

  // key dialog
  $("#key-form").addEventListener("submit", handleKeySubmit);
  $("#key-cancel-btn").addEventListener("click", () => closeKeyDialog());
  keyDialog.addEventListener("cancel", (event) => {
    if (!state.catalog) event.preventDefault();
  });

  // mobile bottom nav spacing handled in CSS; update relative times every minute
  setInterval(() => {
    if (state.view === "library") renderLibrary();
  }, 60000);
}

function fillSlotFromUrl(slot, value, { fromInput = false } = {}) {
  const url = String(value || "").trim();
  state.imageInput[slot] = url ? { id: null, url, name: "Image URL", previewUrl: url } : null;
  if (!fromInput) {
    const input = $(`[data-slot-url="${slot}"]`);
    if (input) input.value = url;
  }
  refreshSlotDrop(slot);
  if (state.formError) clearFormError();
  updateSubmitState();
}

async function copyText(text) {
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
    showToast("Link copied to clipboard.", "success");
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    try {
      document.execCommand("copy");
      showToast("Link copied to clipboard.", "success");
    } catch {
      showToast("Could not copy the link.", "error");
    }
    area.remove();
  }
}

// -------------------------------------------------------------------- boot

async function boot() {
  applyStaticIcons();
  bindEvents();
  await loadHealth();
  try {
    await loadCatalog();
    await loadJobs();
    await restoreCurrentJob();
  } catch (err) {
    if (err.status !== 401) {
      showToast(err.message || "Could not load the studio.", "error");
    }
  }
  setInterval(updateElapsed, 1000);
  updateSubmitState();
}

boot();
