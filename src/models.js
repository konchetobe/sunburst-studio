/**
 * Model registry and request validation for the Higgsfield models used by Sunburst Studio.
 *
 * Every schema here is transcribed from the model-specific Higgsfield API docs:
 *  - marketing-studio/image/sunburst       (image generation / edit / preset enhancement)
 *  - bytedance/seedance-2.0/text-to-video
 *  - bytedance/seedance-2.0/image-to-video
 *  - bytedance/seedance-2.5/text-to-video
 *  - bytedance/seedance-2.5/image-to-video
 */

export const QUALITIES = ["low", "medium", "high", "xhigh", "max"];
export const MODERATIONS = ["auto", "low"];
export const IMAGE_RESOLUTIONS = ["1k", "2k", "4k"];
export const IMAGE_ASPECT_RATIOS = [
  "auto",
  "1:1",
  "3:2",
  "2:3",
  "4:3",
  "3:4",
  "16:9",
  "9:16",
  "21:9",
];

export const TERMINAL_STATUSES = new Set(["completed", "failed", "nsfw", "canceled"]);
export const PENDING_STATUSES = new Set(["queued", "in_progress"]);
export const ALL_STATUSES = new Set([...TERMINAL_STATUSES, ...PENDING_STATUSES]);

const SEEDANCE20_ASPECT_RATIOS = ["16:9", "4:3", "1:1", "3:4", "9:16", "21:9"];
const SEEDANCE20_RESOLUTIONS = ["480p", "720p", "1080p", "4k"];
const SEEDANCE25_RESOLUTIONS = ["480p", "720p", "1080p"];

export const MODELS = {
  "image-sunburst": {
    key: "image-sunburst",
    endpointId: "marketing-studio/image/sunburst",
    label: "GPT Image 2.5 Sunburst",
    shortLabel: "Sunburst",
    provider: "Marketing Studio",
    kind: "image",
    mode: "image",
    tagline: "Campaign-ready images and product edits with live Ads preset enhancement.",
    prompt: {
      label: "Describe the image",
      placeholder: "A premium skincare campaign on sculptural stone, soft morning light…",
      required: true,
      minLength: 1,
      maxLength: 5000,
    },
    controls: [
      {
        name: "quality",
        label: "Quality",
        type: "select",
        options: QUALITIES,
        default: "high",
        hint: "Higher quality uses more output tokens.",
      },
      {
        name: "resolution",
        label: "Resolution",
        type: "select",
        options: IMAGE_RESOLUTIONS,
        default: "2k",
      },
      {
        name: "aspect_ratio",
        label: "Aspect ratio",
        type: "select",
        options: IMAGE_ASPECT_RATIOS,
        default: "auto",
      },
      {
        name: "moderation",
        label: "Moderation",
        type: "select",
        options: MODERATIONS,
        default: "auto",
      },
    ],
    special: {
      referenceImages: { max: 16, label: "Reference images" },
      presetEnhancement: true,
    },
  },

  "seedance-2-text": {
    key: "seedance-2-text",
    endpointId: "bytedance/seedance-2.0/text-to-video",
    label: "Seedance 2.0 · Text to video",
    shortLabel: "Seedance 2.0",
    provider: "ByteDance",
    kind: "video",
    mode: "text-to-video",
    tagline: "Cinematic text-to-video with optional generated audio, 4–15 seconds.",
    prompt: {
      label: "Describe the shot",
      placeholder: "A cinematic tracking shot along a sunlit coastal road, warm evening light…",
      required: true,
      minLength: 1,
      maxLength: 4000,
    },
    controls: [
      {
        name: "duration",
        label: "Duration",
        type: "number",
        min: 4,
        max: 15,
        step: 1,
        default: 5,
        suffix: "s",
      },
      {
        name: "resolution",
        label: "Resolution",
        type: "select",
        options: SEEDANCE20_RESOLUTIONS,
        default: "720p",
      },
      {
        name: "aspect_ratio",
        label: "Aspect ratio",
        type: "select",
        options: SEEDANCE20_ASPECT_RATIOS,
        default: "16:9",
      },
      {
        name: "generate_audio",
        label: "Generate audio",
        type: "toggle",
        default: true,
        hint: "Adds a generated soundtrack to the clip.",
      },
    ],
  },

  "seedance-2-image": {
    key: "seedance-2-image",
    endpointId: "bytedance/seedance-2.0/image-to-video",
    label: "Seedance 2.0 · Image to video",
    shortLabel: "Seedance 2.0",
    provider: "ByteDance",
    kind: "video",
    mode: "image-to-video",
    tagline: "Animate a still into video. Framing follows the start image.",
    prompt: {
      label: "Motion prompt (optional)",
      placeholder: "Slow push-in, product rotates gently, light sweeps across the label…",
      required: false,
      minLength: 1,
      maxLength: 4000,
    },
    controls: [
      {
        name: "duration",
        label: "Duration",
        type: "number",
        min: 4,
        max: 15,
        step: 1,
        default: 5,
        suffix: "s",
      },
      {
        name: "resolution",
        label: "Resolution",
        type: "select",
        options: SEEDANCE20_RESOLUTIONS,
        default: "720p",
      },
      {
        name: "generate_audio",
        label: "Generate audio",
        type: "toggle",
        default: true,
      },
    ],
    imageInput: {
      required: true,
      label: "Start image",
      hint: "Output framing follows this image. Upload one or paste a public URL.",
    },
  },

  "seedance-25-text": {
    key: "seedance-25-text",
    endpointId: "bytedance/seedance-2.5/text-to-video",
    label: "Seedance 2.5 · Text to video",
    shortLabel: "Seedance 2.5",
    provider: "ByteDance",
    kind: "video",
    mode: "text-to-video",
    tagline: "Longer clips up to 30 seconds, bitrate control and MP4/MOV output.",
    prompt: {
      label: "Describe the shot",
      placeholder: "A cinematic tracking shot along a sunlit coastal road, warm evening light…",
      required: true,
      minLength: 1,
      maxLength: 4000,
    },
    controls: [
      {
        name: "duration",
        label: "Duration",
        type: "number",
        min: 4,
        max: 30,
        step: 1,
        default: 5,
        suffix: "s",
      },
      {
        name: "resolution",
        label: "Resolution",
        type: "select",
        options: SEEDANCE25_RESOLUTIONS,
        default: "720p",
      },
      {
        name: "aspect_ratio",
        label: "Aspect ratio",
        type: "select",
        options: SEEDANCE20_ASPECT_RATIOS,
        default: "16:9",
      },
      {
        name: "bitrate_mode",
        label: "Bitrate",
        type: "select",
        options: ["high", "standard"],
        default: "high",
      },
      {
        name: "output_format",
        label: "Format",
        type: "select",
        options: ["mp4", "mov"],
        default: "mp4",
      },
      {
        name: "generate_audio",
        label: "Generate audio",
        type: "toggle",
        default: true,
      },
    ],
  },

  "seedance-25-image": {
    key: "seedance-25-image",
    endpointId: "bytedance/seedance-2.5/image-to-video",
    label: "Seedance 2.5 · Image to video",
    shortLabel: "Seedance 2.5",
    provider: "ByteDance",
    kind: "video",
    mode: "image-to-video",
    tagline: "Animate a still for up to 30 seconds with Seedance 2.5.",
    prompt: {
      label: "Motion prompt (optional)",
      placeholder: "Slow push-in, product rotates gently, light sweeps across the label…",
      required: false,
      minLength: 1,
      maxLength: 4000,
    },
    controls: [
      {
        name: "duration",
        label: "Duration",
        type: "number",
        min: 4,
        max: 30,
        step: 1,
        default: 5,
        suffix: "s",
      },
      {
        name: "resolution",
        label: "Resolution",
        type: "select",
        options: SEEDANCE25_RESOLUTIONS,
        default: "720p",
      },
      {
        name: "bitrate_mode",
        label: "Bitrate",
        type: "select",
        options: ["high", "standard"],
        default: "high",
      },
      {
        name: "generate_audio",
        label: "Generate audio",
        type: "toggle",
        default: true,
      },
    ],
    imageInput: {
      required: true,
      label: "Start image",
      hint: "Output framing follows this image. Upload one or paste a public URL.",
    },
  },
};

export const MODES = [
  {
    id: "image",
    label: "Image",
    icon: "image",
    description: "Generate or edit campaign images",
    models: ["image-sunburst"],
  },
  {
    id: "text-to-video",
    label: "Text → Video",
    icon: "video",
    description: "Turn a prompt into a cinematic clip",
    models: ["seedance-2-text", "seedance-25-text"],
  },
  {
    id: "image-to-video",
    label: "Image → Video",
    icon: "spark",
    description: "Animate a still into motion",
    models: ["seedance-2-image", "seedance-25-image"],
  },
];

export class ValidationError extends Error {
  constructor(message, field) {
    super(message);
    this.name = "ValidationError";
    this.field = field;
  }
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function charLength(value) {
  // JSON Schema maxLength counts Unicode code points, not UTF-16 code units.
  return Array.from(value).length;
}

export function isValidHttpUrl(value) {
  if (typeof value !== "string" || value.length === 0 || value.length > 4096) return false;
  try {
    const url = new URL(value);
    return (url.protocol === "http:" || url.protocol === "https:") && Boolean(url.hostname);
  } catch {
    return false;
  }
}

function requireHttpUrl(value, field) {
  if (!isValidHttpUrl(value)) {
    throw new ValidationError(`${field} must be a valid http(s) URL`, field);
  }
  return value;
}

export function getModel(modelKey) {
  return typeof modelKey === "string" && Object.prototype.hasOwnProperty.call(MODELS, modelKey)
    ? MODELS[modelKey]
    : null;
}

/** UI-facing model catalog (no secrets, no server-only details). */
export function publicModels() {
  return {
    modes: MODES,
    models: Object.values(MODELS),
    limits: {
      uploadMaxBytes: 10 * 1024 * 1024,
      uploadContentTypes: ["image/jpeg", "image/png", "image/webp", "image/gif"],
    },
  };
}

function validatePrompt(model, raw, out) {
  const spec = model.prompt;
  if (raw.prompt === undefined || raw.prompt === null) {
    if (spec.required) throw new ValidationError(`${spec.label} is required`, "prompt");
    return;
  }
  if (typeof raw.prompt !== "string") throw new ValidationError("prompt must be a string", "prompt");
  const len = charLength(raw.prompt);
  if (len < spec.minLength) {
    throw new ValidationError(
      spec.required
        ? `${spec.label} cannot be empty`
        : "prompt must be at least 1 character when provided",
      "prompt",
    );
  }
  if (len > spec.maxLength) {
    throw new ValidationError(`prompt must be at most ${spec.maxLength} characters`, "prompt");
  }
  out.prompt = raw.prompt;
}

function validateControl(control, raw, out) {
  const value = raw[control.name];
  if (value === undefined) {
    if (control.default !== undefined) out[control.name] = control.default;
    return;
  }
  if (value === null) throw new ValidationError(`${control.name} cannot be null`, control.name);
  switch (control.type) {
    case "select":
      if (typeof value !== "string" || !control.options.includes(value)) {
        throw new ValidationError(
          `${control.name} must be one of: ${control.options.join(", ")}`,
          control.name,
        );
      }
      out[control.name] = value;
      break;
    case "number":
      if (typeof value !== "number" || !Number.isInteger(value)) {
        throw new ValidationError(`${control.name} must be an integer`, control.name);
      }
      if (value < control.min || value > control.max) {
        throw new ValidationError(
          `${control.name} must be between ${control.min} and ${control.max}`,
          control.name,
        );
      }
      out[control.name] = value;
      break;
    case "toggle":
      if (typeof value !== "boolean") {
        throw new ValidationError(`${control.name} must be true or false`, control.name);
      }
      out[control.name] = value;
      break;
    default:
      throw new Error(`Unsupported control type: ${control.type}`);
  }
}

/**
 * Validate a studio input object for a model and return the exact JSON body
 * that will be sent to Higgsfield (defaults filled in, unknown fields rejected).
 */
export function validateModelInput(modelKey, rawInput) {
  const model = getModel(modelKey);
  if (!model) throw new ValidationError(`Unknown model: ${String(modelKey)}`, "model");
  if (!isPlainObject(rawInput)) throw new ValidationError("input must be a JSON object", "input");

  const special = model.special ?? {};
  const allowed = new Set(["prompt", ...model.controls.map((c) => c.name)]);
  if (special.presetEnhancement || special.referenceImages) {
    for (const key of ["enhance_prompt", "preset_id", "image_urls"]) allowed.add(key);
  }
  if (model.imageInput) {
    allowed.add("image_url");
    allowed.add("end_image_url");
  }
  for (const key of Object.keys(rawInput)) {
    if (!allowed.has(key)) {
      throw new ValidationError(`Unknown input field for ${model.key}: ${key}`, key);
    }
  }

  const out = {};
  validatePrompt(model, rawInput, out);
  for (const control of model.controls) validateControl(control, rawInput, out);

  if (special.presetEnhancement || special.referenceImages) {
    const enhance = rawInput.enhance_prompt === undefined ? false : rawInput.enhance_prompt;
    if (typeof enhance !== "boolean") {
      throw new ValidationError("enhance_prompt must be true or false", "enhance_prompt");
    }
    out.enhance_prompt = enhance;

    let presetId;
    if (rawInput.preset_id !== undefined) {
      if (typeof rawInput.preset_id !== "string" || !UUID_RE.test(rawInput.preset_id)) {
        throw new ValidationError("preset_id must be a UUID string", "preset_id");
      }
      presetId = rawInput.preset_id.toLowerCase();
      out.preset_id = presetId;
    }

    let imageUrls = [];
    if (rawInput.image_urls !== undefined) {
      if (!Array.isArray(rawInput.image_urls)) {
        throw new ValidationError("image_urls must be an array of URLs", "image_urls");
      }
      if (rawInput.image_urls.length > 16) {
        throw new ValidationError("image_urls accepts at most 16 URLs", "image_urls");
      }
      imageUrls = rawInput.image_urls.map((url, i) =>
        requireHttpUrl(url, `image_urls[${i}]`),
      );
    }

    if (enhance) {
      if (!presetId) {
        throw new ValidationError(
          "Preset enhancement requires a preset selected from the live catalog",
          "preset_id",
        );
      }
      if (imageUrls.length < 1 || imageUrls.length > 2) {
        throw new ValidationError(
          "Preset enhancement requires 1 product image and an optional second model reference image",
          "image_urls",
        );
      }
    }
    if (imageUrls.length > 0) out.image_urls = imageUrls;
  }

  if (model.imageInput) {
    if (rawInput.image_url === undefined || rawInput.image_url === null || rawInput.image_url === "") {
      throw new ValidationError(`${model.imageInput.label} is required`, "image_url");
    }
    out.image_url = requireHttpUrl(rawInput.image_url, "image_url");
    if (rawInput.end_image_url !== undefined && rawInput.end_image_url !== null && rawInput.end_image_url !== "") {
      out.end_image_url = requireHttpUrl(rawInput.end_image_url, "end_image_url");
    }
  }

  return out;
}
