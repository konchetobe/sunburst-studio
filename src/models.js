/**
 * Full Higgsfield model catalog + schema-driven validation.
 *
 * The catalog (97 workflows: 17 image, 80 video) is generated from the official
 * model docs by scripts/build-catalog.mjs into src/model-catalog.generated.js.
 * Each workflow's documented "Complete JSON schema" is the source of truth for
 * validation and for the dynamic UI generated in public/app.js.
 */

import { CATALOG_META, MODEL_CATALOG } from "./model-catalog.generated.js";

export { CATALOG_META };

export const TERMINAL_STATUSES = new Set(["completed", "failed", "nsfw", "canceled"]);
export const PENDING_STATUSES = new Set(["queued", "in_progress"]);
export const ALL_STATUSES = new Set([...TERMINAL_STATUSES, ...PENDING_STATUSES]);

export class ValidationError extends Error {
  constructor(message, field) {
    super(message);
    this.name = "ValidationError";
    this.field = field;
  }
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Models are keyed by endpoint id (or a synthetic key for Soul ID training). */
export const MODELS = Object.fromEntries(MODEL_CATALOG.map((model) => [model.key, model]));

// Backwards compatibility with jobs created by the first 5-model version of the app.
const LEGACY_ALIASES = {
  "image-sunburst": "marketing-studio/image/sunburst",
  "seedance-2-text": "bytedance/seedance-2.0/text-to-video",
  "seedance-2-image": "bytedance/seedance-2.0/image-to-video",
  "seedance-25-text": "bytedance/seedance-2.5/text-to-video",
  "seedance-25-image": "bytedance/seedance-2.5/image-to-video",
};

export const FEATURED_MODELS = [
  "marketing-studio/image/sunburst",
  "bytedance/seedance-2.5/text-to-video",
  "bytedance/seedance-2.5/image-to-video",
  "kling-video/v3.0/pro/text-to-video",
  "xai/grok-imagine-image-2.0",
  "alibaba/qwen-image-3/edit",
  "higgsfield-ai/soul/v2/standard",
  "bytedance/seedance-2.0/reference-to-video",
].filter((key) => Boolean(MODELS[key]));

export function getModel(modelKey) {
  if (typeof modelKey !== "string") return null;
  const key = LEGACY_ALIASES[modelKey] || modelKey;
  return Object.prototype.hasOwnProperty.call(MODELS, key) ? MODELS[key] : null;
}

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function charLength(value) {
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

// ----------------------------------------------------------- schema helpers

function resolveRef(schema, root) {
  let current = schema;
  let guard = 0;
  let extras = {};
  while (current && typeof current === "object" && typeof current.$ref === "string" && guard < 20) {
    // Keep sibling keywords on the referencing object (e.g. {"$ref": "...", "default": "v1"}).
    const sibling = {};
    for (const [key, value] of Object.entries(current)) {
      if (key !== "$ref") sibling[key] = value;
    }
    extras = { ...sibling, ...extras };
    const match = current.$ref.match(/^#\/(?:\$defs|definitions)\/(.+)$/);
    if (!match) break;
    const target = (root.$defs && root.$defs[match[1]]) || (root.definitions && root.definitions[match[1]]);
    if (!target) break;
    current = target;
    guard += 1;
  }
  if (!current || typeof current !== "object") return current || {};
  return Object.keys(extras).length ? { ...current, ...extras } : current;
}

/** Dereference and collapse nullable anyOf wrappers into a single usable schema. */
function flattenSchema(rawSchema, root) {
  if (!rawSchema || typeof rawSchema !== "object") return {};
  const resolved = resolveRef(rawSchema, root);
  let schema = resolved;
  let nullable = resolved.type === "null";
  if (Array.isArray(resolved.type) && resolved.type.includes("null")) {
    const types = resolved.type.filter((t) => t !== "null");
    schema = { ...resolved, type: types.length === 1 ? types[0] : types };
    nullable = true;
  }
  if (Array.isArray(schema.anyOf)) {
    const nonNull = schema.anyOf.filter((branch) => {
      const b = resolveRef(branch, root);
      return !(b.type === "null" || (Array.isArray(b.type) && b.type.length === 1 && b.type[0] === "null"));
    });
    if (nonNull.length === 1) {
      const base = resolveRef(nonNull[0], root);
      const merged = {
        ...base,
        ...(schema.default !== undefined ? { default: schema.default } : {}),
        ...(schema.title ? { title: schema.title } : {}),
        ...(schema.description ? { description: schema.description } : {}),
      };
      return { ...merged, nullable: nullable || nonNull.length !== schema.anyOf.length };
    }
    return { ...schema, nullable };
  }
  if (nullable) return { ...schema, nullable: true };
  return schema;
}

function scalarType(type) {
  return type === "string" || type === "integer" || type === "number" || type === "boolean";
}

// --------------------------------------------------------------- UI fields

const PRIMARY_FIELDS = new Set([
  "duration",
  "resolution",
  "aspect_ratio",
  "quality",
  "generate_audio",
  "enhance_prompt",
  "sound",
  "mode",
  "batch_size",
  "multi_shots",
  "multi_prompt",
  "elements",
  "draft",
]);

const FIELD_ORDER = [
  "name",
  "image_url",
  "image_urls",
  "video_url",
  "video_urls",
  "audio_url",
  "audio_urls",
  "input_images",
  "first_frame_url",
  "last_frame_url",
  "first_image_url",
  "last_image_url",
  "end_image_url",
  "image_reference_url",
  "preset_id",
  "draft_id",
  "file_url",
  "link_url",
  "draft",
  "duration",
  "resolution",
  "aspect_ratio",
  "quality",
  "generate_audio",
  "sound",
  "mode",
  "batch_size",
  "multi_shots",
  "multi_prompt",
  "elements",
];

function humanize(name) {
  const acronyms = { id: "ID", ids: "IDs", url: "URL", urls: "URLs", uuid: "UUID", hdr: "HDR", fps: "FPS", cfg: "CFG", rgb: "RGB", aigc: "AIGC", lora: "LoRA" };
  return String(name)
    .split("_")
    .map((part) => acronyms[part.toLowerCase()] || part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function mediaKindFor(name) {
  const n = String(name).toLowerCase();
  if (n.includes("video")) return "video";
  if (n.includes("audio")) return "audio";
  if (/(image|frame|photo|portrait|reference|character|model)/.test(n)) return "image";
  return "file";
}

function classifyField(name, schema, root, model) {
  const type = Array.isArray(schema.type) ? schema.type.find((t) => t !== "null") : schema.type;
  if (Array.isArray(schema.enum)) return { type: "select", options: schema.enum };
  if (type === "string") {
    if (schema.format === "uri" || /(^|_)(url|urls)$/i.test(name)) {
      return { type: "url", mediaKind: mediaKindFor(name, model.workflow) };
    }
    if (/prompt|description|instruction/i.test(name) || (typeof schema.maxLength === "number" && schema.maxLength > 300)) {
      return { type: "textarea" };
    }
    return { type: "text" };
  }
  if (type === "integer" || type === "number") {
    return { type: "number", valueType: type, step: type === "integer" ? 1 : "any" };
  }
  if (type === "boolean") return { type: "toggle" };
  if (type === "array") {
    const items = flattenSchema(schema.items, root);
    const itemType = items.type;
    if (name === "input_images" && itemType === "object" && items.properties && items.properties.image_url) {
      return { type: "image_object_list", mediaKind: "image" };
    }
    if (name === "colors" && itemType === "object" && items.properties && items.properties.rgb) {
      return { type: "rgb_list" };
    }
    if (name === "multi_prompt" && itemType === "object") {
      return { type: "multi_prompt_list" };
    }
    if (items.format === "uri" || /_urls?$/i.test(name)) {
      return { type: "url_list", mediaKind: mediaKindFor(name, model.workflow) };
    }
    if (itemType === "string") return { type: "string_list" };
    if (itemType === "integer" || itemType === "number") {
      return {
        type: "number_list",
        itemType,
        ...(typeof items.minimum === "number" ? { itemMin: items.minimum } : {}),
        ...(typeof items.maximum === "number" ? { itemMax: items.maximum } : {}),
      };
    }
    return { type: "json" };
  }
  if (type === "object") {
    if (name === "background_color" && schema.properties && schema.properties.rgb) {
      return { type: "rgb_object" };
    }
    return { type: "json" };
  }
  return { type: "json" };
}

function exampleFromSchema(rawSchema, root, depth = 0) {
  if (depth > 6) return null;
  const schema = flattenSchema(rawSchema, root);
  if (schema.const !== undefined) return schema.const;
  if (Array.isArray(schema.enum) && schema.enum.length) return schema.enum[0];
  if (schema.default !== undefined && schema.default !== null) return schema.default;
  const type = Array.isArray(schema.type) ? schema.type.find((t) => t !== "null") : schema.type;
  if (type === "string") {
    if (schema.format === "uri") return "https://example.com/file.jpg";
    if (schema.format === "uuid") return "00000000-0000-4000-8000-000000000000";
    return "text";
  }
  if (type === "integer" || type === "number") return schema.minimum ?? 0;
  if (type === "boolean") return true;
  if (type === "array") {
    if (schema.items) return [exampleFromSchema(schema.items, root, depth + 1)];
    return [];
  }
  if (type === "object" && schema.properties) {
    const obj = {};
    for (const [key, prop] of Object.entries(schema.properties)) {
      if (prop && (prop.const !== undefined || prop.default !== undefined)) {
        obj[key] = exampleFromSchema(prop, root, depth + 1);
      }
    }
    if (Object.keys(obj).length === 0) {
      for (const [key, prop] of Object.entries(schema.properties)) {
        obj[key] = exampleFromSchema(prop, root, depth + 1);
      }
    }
    return obj;
  }
  return null;
}

function buildUiMeta(model) {
  const root = model.inputSchema || {};
  const properties = root.properties || {};
  const required = new Set(root.required || []);
  const specialFields = new Set();
  if (model.feature === "marketing-presets") {
    for (const name of ["enhance_prompt", "preset_id", "image_urls"]) specialFields.add(name);
  }
  if (model.feature === "restyle-presets") specialFields.add("preset_id");

  let prompt = null;
  if (properties.prompt) {
    const ps = flattenSchema(properties.prompt, root);
    prompt = {
      label: "Prompt",
      required: required.has("prompt"),
      minLength: ps.minLength ?? null,
      maxLength: ps.maxLength ?? null,
      pattern: ps.pattern ?? null,
    };
  }

  const fields = [];
  let index = 0;
  for (const [name, rawProp] of Object.entries(properties)) {
    if (name === "prompt" || specialFields.has(name)) continue;
    const schema = flattenSchema(rawProp, root);
    // Const fields (Happy Wan mode/duration markers) are auto-filled and hidden from the form.
    if (schema.const !== undefined) continue;
    const kind = classifyField(name, schema, root, model);
    const requiredField = required.has(name);
    const isPrimary =
      requiredField ||
      PRIMARY_FIELDS.has(name) ||
      kind.type === "url" ||
      kind.type === "url_list" ||
      kind.type === "image_object_list";
    const rawDefault = schema.default;
    let defaultValue;
    if (kind.type === "toggle") {
      defaultValue = typeof rawDefault === "boolean" ? rawDefault : false;
    } else if (kind.type === "select") {
      if (rawDefault !== undefined && rawDefault !== null && kind.options.includes(rawDefault)) defaultValue = rawDefault;
    } else if (kind.type === "number" || kind.type === "text" || kind.type === "textarea") {
      if (rawDefault !== undefined && rawDefault !== null && rawDefault !== "") defaultValue = rawDefault;
    }
    const field = {
      name,
      label: schema.title || humanize(name),
      type: kind.type,
      required: requiredField,
      advanced: !isPrimary,
      order: FIELD_ORDER.indexOf(name) === -1 ? 500 : FIELD_ORDER.indexOf(name),
      index: index++,
      defaultValue,
      ...(kind.options ? { options: kind.options } : {}),
      ...(kind.mediaKind ? { mediaKind: kind.mediaKind } : {}),
      ...(kind.valueType ? { valueType: kind.valueType, step: kind.step } : {}),
      ...(kind.itemType ? { itemType: kind.itemType } : {}),
      ...(typeof kind.itemMin === "number" ? { itemMin: kind.itemMin } : {}),
      ...(typeof kind.itemMax === "number" ? { itemMax: kind.itemMax } : {}),
      ...(typeof schema.minimum === "number" ? { min: schema.minimum } : {}),
      ...(typeof schema.maximum === "number" ? { max: schema.maximum } : {}),
      ...(typeof schema.minLength === "number" ? { minLength: schema.minLength } : {}),
      ...(typeof schema.maxLength === "number" ? { maxLength: schema.maxLength } : {}),
      ...(typeof schema.minItems === "number" ? { minItems: schema.minItems } : {}),
      ...(typeof schema.maxItems === "number" ? { maxItems: schema.maxItems } : {}),
      ...(schema.pattern ? { pattern: schema.pattern } : {}),
      ...(schema.format ? { format: schema.format } : {}),
      ...(schema.description ? { description: String(schema.description) } : {}),
      ...(schema.nullable ? { nullable: true } : {}),
    };
    if (field.type === "json") {
      field.example = JSON.stringify(exampleFromSchema(schema, root), null, 2);
    }
    fields.push(field);
  }

  fields.sort((a, b) => {
    if (a.advanced !== b.advanced) return a.advanced ? 1 : -1;
    if (a.order !== b.order) return a.order - b.order;
    return a.index - b.index;
  });

  const special = {};
  if (model.feature === "marketing-presets") {
    special.marketingPresets = {
      presetCatalog: "/marketing-studio/image/presets",
      maxReferences: 16,
      maxEnhanceImages: 2,
    };
  }
  if (model.feature === "restyle-presets") {
    special.restylePresets = { catalog: "genjutsu-restyle" };
  }
  if (model.feature === "custom-reference") {
    special.customReference = { pollPath: "/v1/custom-references/{id}" };
  }

  const meta = { prompt, fields, special };
  UI_META.set(model.key, meta);
  return meta;
}

const UI_META = new Map();

function uiMeta(model) {
  return UI_META.get(model.key) || buildUiMeta(model);
}

/** Model catalog exposed to the browser (no raw schemas or secrets). */
export function publicModels() {
  const models = MODEL_CATALOG.map((model) => {
    const meta = uiMeta(model);
    return {
      key: model.key,
      endpointId: model.endpointId,
      family: model.family,
      workflow: model.workflow,
      label: model.label,
      provider: model.provider,
      kind: model.kind,
      description: model.description,
      notes: model.notes,
      feature: model.feature,
      prompt: meta.prompt,
      fields: meta.fields,
      special: meta.special,
      sourceUrl: model.sourceUrl,
    };
  });
  return {
    meta: CATALOG_META,
    categories: [
      { id: "image", label: "Image", count: CATALOG_META.images },
      { id: "video", label: "Video", count: CATALOG_META.videos },
    ],
    featured: FEATURED_MODELS,
    models,
    limits: {
      uploadMaxBytes: 10 * 1024 * 1024,
      uploadContentTypes: ["image/jpeg", "image/png", "image/webp", "image/gif"],
      uploadLimits: {
        image: 10 * 1024 * 1024,
        video: 95 * 1024 * 1024,
        audio: 25 * 1024 * 1024,
      },
    },
  };
}

// ------------------------------------------------------------- validation

function fail(path, message) {
  throw new ValidationError(`${path ? `${path}: ` : ""}${message}`, path);
}

function validateValue(rawSchema, value, root, path) {
  const schema = flattenSchema(rawSchema, root);
  if (Array.isArray(schema.anyOf)) {
    for (const branch of schema.anyOf) {
      try {
        return validateValue(branch, value, root, path);
      } catch {
        // try next branch
      }
    }
    fail(path, "does not match any allowed type");
  }
  if (schema.const !== undefined && value !== schema.const) {
    fail(path, `must be ${JSON.stringify(schema.const)}`);
  }
  if (Array.isArray(schema.enum) && !schema.enum.includes(value)) {
    fail(path, `must be one of: ${schema.enum.join(", ")}`);
  }
  const type = Array.isArray(schema.type) ? schema.type.find((t) => t !== "null") : schema.type;
  if (type === "string") {
    if (typeof value !== "string") fail(path, "must be a string");
    const len = charLength(value);
    if (typeof schema.minLength === "number" && len < schema.minLength) {
      fail(path, `must be at least ${schema.minLength} characters`);
    }
    if (typeof schema.maxLength === "number" && len > schema.maxLength) {
      fail(path, `must be at most ${schema.maxLength} characters`);
    }
    if (schema.pattern) {
      let re;
      try {
        re = new RegExp(schema.pattern);
      } catch {
        re = null;
      }
      if (re && !re.test(value)) fail(path, "has an invalid format");
    }
    if (schema.format === "uri" && !isValidHttpUrl(value)) {
      fail(path, "must be a valid public http(s) URL");
    }
    if (schema.format === "uuid") {
      if (!UUID_RE.test(value)) fail(path, "must be a UUID");
      return value.toLowerCase();
    }
    return value;
  }
  if (type === "integer" || type === "number") {
    if (typeof value !== "number" || !Number.isFinite(value)) fail(path, "must be a number");
    if (type === "integer" && !Number.isInteger(value)) fail(path, "must be an integer");
    if (typeof schema.minimum === "number" && value < schema.minimum) {
      fail(path, `must be >= ${schema.minimum}`);
    }
    if (typeof schema.maximum === "number" && value > schema.maximum) {
      fail(path, `must be <= ${schema.maximum}`);
    }
    return value;
  }
  if (type === "boolean") {
    if (typeof value !== "boolean") fail(path, "must be true or false");
    return value;
  }
  if (type === "array") {
    if (!Array.isArray(value)) fail(path, "must be an array");
    if (typeof schema.minItems === "number" && value.length < schema.minItems) {
      fail(path, `needs at least ${schema.minItems} item${schema.minItems === 1 ? "" : "s"}`);
    }
    if (typeof schema.maxItems === "number" && value.length > schema.maxItems) {
      fail(path, `accepts at most ${schema.maxItems} item${schema.maxItems === 1 ? "" : "s"}`);
    }
    if (schema.items) {
      return value.map((item, i) => validateValue(schema.items, item, root, `${path}[${i}]`));
    }
    return value;
  }
  if (type === "object") {
    if (!isPlainObject(value)) fail(path, "must be an object");
    const properties = schema.properties || {};
    const required = new Set(schema.required || []);
    const out = {};
    for (const key of Object.keys(value)) {
      if (!properties[key]) fail(path ? `${path}.${key}` : key, "is not an allowed field");
    }
    for (const [key, propRaw] of Object.entries(properties)) {
      const prop = flattenSchema(propRaw, root);
      const childPath = path ? `${path}.${key}` : key;
      let propValue = value[key];
      if (propValue === undefined) {
        if (prop.const !== undefined) propValue = prop.default !== undefined ? prop.default : prop.const;
        else if (prop.default !== undefined && prop.default !== null && scalarType(prop.type)) propValue = prop.default;
        else if (required.has(key)) fail(childPath, "is required");
        else continue;
      }
      if (propValue === null) {
        if (prop.nullable) continue;
        fail(childPath, "cannot be null");
      }
      out[key] = validateValue(propRaw, propValue, root, childPath);
    }
    return out;
  }
  if (type === "null") {
    if (value !== null) fail(path, "must be null");
    return null;
  }
  return value;
}

const KLING4_HDR_MODELS = new Set([
  "kling-video/v4.0/text-to-video",
  "kling-video/v4.0/image-to-video",
  "kling-video/v4.0/reference-to-video",
  "kling-video/v4.0/video-edit",
]);

const KLING4_REFERENCE_RULES = new Map([
  [
    "kling-video/v4.0/reference-to-video",
    { fields: ["image_url", "image_urls", "end_image_url", "video_urls", "elements"], field: "image_urls" },
  ],
  [
    "kling-video/v4.0-flash/reference-to-video",
    { fields: ["image_url", "image_urls", "video_urls"], field: "image_urls" },
  ],
]);

function hasReferenceValue(value) {
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === "string") return value.length > 0;
  return value !== undefined && value !== null;
}

/**
 * Validate and normalize a model input against the workflow's documented JSON schema.
 * Defaults are filled in, const fields are inserted, unknown fields are rejected.
 */
export function validateModelInput(modelKey, rawInput) {
  const model = getModel(modelKey);
  if (!model) throw new ValidationError(`Unknown model: ${String(modelKey)}`, "model");
  if (!isPlainObject(rawInput)) throw new ValidationError("input must be a JSON object", "input");
  const root = model.inputSchema || {};
  const properties = root.properties || {};
  const required = new Set(root.required || []);

  for (const key of Object.keys(rawInput)) {
    if (!properties[key]) {
      throw new ValidationError(`Unknown input field for ${model.key}: ${key}`, key);
    }
  }

  const out = {};
  for (const [name, propRaw] of Object.entries(properties)) {
    const schema = flattenSchema(propRaw, root);
    let value = rawInput[name];
    if (value === undefined) {
      if (schema.const !== undefined) {
        value = schema.default !== undefined ? schema.default : schema.const;
      } else if (
        schema.default !== undefined &&
        schema.default !== null &&
        scalarType(schema.type) &&
        !(name === "prompt" && schema.default === "")
      ) {
        value = schema.default;
      } else if (required.has(name)) {
        throw new ValidationError(`${schema.title || humanize(name)} is required`, name);
      } else {
        continue;
      }
    }
    if (value === null) {
      if (schema.nullable) continue;
      throw new ValidationError(`${schema.title || humanize(name)} cannot be null`, name);
    }
    out[name] = validateValue(propRaw, value, root, name);
  }

  if (model.feature === "marketing-presets") {
    if (out.enhance_prompt === true) {
      if (!out.preset_id) {
        throw new ValidationError(
          "Preset enhancement requires a preset selected from the live catalog.",
          "preset_id",
        );
      }
      const urls = out.image_urls || [];
      if (urls.length < 1 || urls.length > 2) {
        throw new ValidationError(
          "Preset enhancement requires 1 product image and an optional second model reference image.",
          "image_urls",
        );
      }
    }
  }

  if (
    model.endpointId &&
    KLING4_HDR_MODELS.has(model.endpointId) &&
    out.dynamic_range === "hdr" &&
    !["1080p", "4k"].includes(out.resolution)
  ) {
    throw new ValidationError("HDR requires 1080p or 4K resolution.", "resolution");
  }

  const referenceRule = model.endpointId ? KLING4_REFERENCE_RULES.get(model.endpointId) : null;
  if (referenceRule) {
    const hasReference = referenceRule.fields.some((field) => hasReferenceValue(out[field]));
    if (!hasReference) {
      throw new ValidationError(
        `Provide at least one reference: ${referenceRule.fields.join(", ")}.`,
        referenceRule.field,
      );
    }
  }

  return out;
}
