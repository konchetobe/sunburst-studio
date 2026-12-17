import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  CATALOG_META,
  getModel,
  MODELS,
  publicModels,
  validateModelInput,
  ValidationError,
} from "../src/models.js";

const PRESET_ID = "7e68c81e-5f97-4f48-bcab-f0d4dd75a99d";
const SUNBURST = "marketing-studio/image/sunburst";
const SEEDANCE25 = "bytedance/seedance-2.5/text-to-video";
const SEEDANCE2 = "bytedance/seedance-2.0/image-to-video";
const SOUL_ID = "soul-id/create-character";

function minimalInputFor(schema) {
  const props = schema.properties || {};
  const required = new Set(schema.required || []);
  const out = {};
  const resolve = (p) => {
    if (p?.$ref) {
      const target = schema.$defs?.[p.$ref.split("/").pop()] || {};
      return { ...target, ...Object.fromEntries(Object.entries(p).filter(([k]) => k !== "$ref")) };
    }
    return p || {};
  };
  for (const [name, raw] of Object.entries(props)) {
    let p = resolve(raw);
    if (Array.isArray(p.anyOf)) {
      p = resolve(p.anyOf.find((b) => resolve(b).type !== "null") || {});
    }
    const requiredField = required.has(name);
    if (p.const !== undefined) {
      if (requiredField) out[name] = p.const;
      continue;
    }
    if (p.default !== undefined && p.default !== null && requiredField) {
      out[name] = p.default;
      continue;
    }
    if (!requiredField) {
      if (p.default !== undefined && p.default !== null && !["array", "object"].includes(p.type)) {
        out[name] = p.default;
      }
      continue;
    }
    const type = p.type;
    if (Array.isArray(p.enum)) out[name] = p.enum[0];
    else if (type === "string") {
      out[name] = p.format === "uri"
        ? "https://example.com/file.jpg"
        : p.format === "uuid"
          ? "123e4567-e89b-42d3-a456-426614174000"
          : "test";
    } else if (type === "integer" || type === "number") out[name] = p.minimum ?? 1;
    else if (type === "boolean") out[name] = true;
    else if (type === "array") {
      const item = resolve(p.items || {});
      const count = Math.max(1, p.minItems || 0);
      out[name] = Array.from({ length: count }, () => {
        if (Array.isArray(item.enum)) return item.enum[0];
        if (item.type === "string") return item.format === "uri" ? "https://example.com/file.jpg" : "item";
        if (item.type === "object") {
          const obj = {};
          for (const [k, vRaw] of Object.entries(item.properties || {})) {
            const v = resolve(vRaw);
            if (v.const !== undefined) obj[k] = v.const;
            else if (v.type === "string") obj[k] = v.format === "uri" ? "https://example.com/file.jpg" : "text";
            else if (v.type === "integer" || v.type === "number") obj[k] = v.minimum ?? 0;
            else if (v.type === "array") obj[k] = Array.from({ length: v.minItems || 0 }, () => v.items?.minimum ?? 0);
          }
          return obj;
        }
        return null;
      });
    } else if (type === "object") {
      out[name] = {};
    }
  }
  return out;
}

describe("full Higgsfield catalog", () => {
  it("contains all 97 documented workflows (17 image, 80 video)", () => {
    assert.equal(CATALOG_META.total, 97);
    assert.equal(CATALOG_META.images, 17);
    assert.equal(CATALOG_META.videos, 80);
    assert.equal(Object.keys(MODELS).length, 97);
    const catalog = publicModels();
    assert.equal(catalog.models.length, 97);
    assert.deepEqual(catalog.categories.map((c) => [c.id, c.count]), [["image", 17], ["video", 80]]);
    assert.ok(catalog.featured.length >= 5);
    const keys = new Set(catalog.models.map((m) => m.key));
    for (const key of [
      "higgsfield-ai/soul/standard",
      "higgsfield-ai/soul/v2/standard",
      "higgsfield-ai/soul/cinema",
      SOUL_ID,
      "marketing-studio/image",
      "marketing-studio/image/flare",
      SUNBURST,
      "higgsfield/ads-studio/v1.0",
      "xai/grok-imagine-image-2.0",
      "recraft/v4.1/text-to-image",
      "alibaba/qwen-image-3/edit",
      "ideogram/v4.0",
      "z-image/turbo",
      "bytedance/seedance-2.0/text-to-video",
      "bytedance/seedance-2.0/image-to-video",
      "bytedance/seedance-2.0/reference-to-video",
      "bytedance/seedance-2.5/video-edit",
      "bytedance/seedance-2.5/video-extend",
      "kling-video/v4.5-preview/finalize-draft",
      "kling-video/v3.0/pro/text-to-video",
      "kling-video/o3/video-reference",
      "kling-video/omni/first-last-frame",
      "alibaba/happy-wan/video-edit",
      "alibaba/happy-wan-prime/image-to-video",
      "alibaba/wan-3.0/reference-to-video",
      "higgsfield/cinema-studio/4.0",
      "lightricks/ltx-2.5/text-to-video/fast",
      "minimax/h3/reference-to-video",
      "pixverse/v6/text-to-video",
      "wan/v2.7/image-to-video",
      "xai/grok-imagine-video/v1.5/reference-to-video",
    ]) {
      assert.ok(keys.has(key), `missing ${key}`);
    }
    assert.equal(getModel("image-sunburst").key, SUNBURST, "legacy alias resolves");
    assert.equal(getModel("nope"), null);
  });

  it("exposes prompt metadata, fields and features for the UI", () => {
    const catalog = publicModels();
    const byKey = Object.fromEntries(catalog.models.map((m) => [m.key, m]));
    const sb = byKey[SUNBURST];
    assert.equal(sb.feature, "marketing-presets");
    assert.deepEqual(sb.fields.map((f) => f.name), ["resolution", "aspect_ratio", "quality", "moderation"]);
    assert.equal(sb.prompt.maxLength, 5000);
    assert.equal(sb.prompt.required, true);
    assert.deepEqual(sb.special.marketingPresets, {
      presetCatalog: "/marketing-studio/image/presets",
      maxReferences: 16,
      maxEnhanceImages: 2,
    });

    const soulId = byKey[SOUL_ID];
    assert.equal(soulId.prompt, null);
    assert.equal(soulId.feature, "custom-reference");
    assert.deepEqual(soulId.fields.map((f) => [f.name, f.type, f.advanced]), [
      ["name", "text", false],
      ["input_images", "image_object_list", false],
      ["model_version", "select", true],
    ]);
    assert.deepEqual(soulId.fields[2].options, ["v1", "v2", "cinema"]);
    assert.equal(soulId.fields[1].minItems, 1);
    assert.equal(soulId.fields[1].maxItems, 100);

    const recraft = byKey["recraft/v4.1/text-to-image"];
    assert.equal(recraft.fields.find((f) => f.name === "colors").type, "rgb_list");
    assert.equal(recraft.fields.find((f) => f.name === "colors").advanced, true);
    assert.equal(recraft.fields.find((f) => f.name === "background_color").type, "rgb_object");

    const klingTurbo = byKey["kling-video/v2.5-turbo/pro/text-to-video"];
    assert.equal(klingTurbo.fields.find((f) => f.name === "duration").options.length, 2); // [5, 10]

    const restyle = byKey["higgsfield/genjutsu/restyle/v1.0"];
    assert.equal(restyle.feature, "restyle-presets");
    assert.equal(restyle.fields.some((f) => f.name === "preset_id"), false);

    const seedance = byKey["bytedance/seedance-2.5/reference-to-video"];
    assert.equal(seedance.fields.find((f) => f.name === "image_urls").type, "url_list");
    assert.equal(seedance.fields.find((f) => f.name === "image_urls").maxItems, 30);
    assert.equal(seedance.fields.find((f) => f.name === "image_urls").advanced, false);

    const kling3 = byKey["kling-video/v3.0/std/text-to-video"];
    assert.equal(kling3.fields.find((f) => f.name === "multi_prompt").type, "multi_prompt_list");
    assert.equal(kling3.fields.find((f) => f.name === "elements").type, "string_list");
    const cinema = byKey["higgsfield/cinema-studio/4.0"];
    assert.equal(cinema.fields.filter((f) => f.advanced).length, 9);
  });

  it("every model exposes fields with valid shape and at least one can be validated with minimal input", () => {
    const catalog = publicModels();
    const allowedTypes = new Set([
      "select", "number", "text", "toggle", "url", "url_list", "string_list",
      "image_object_list", "rgb_list", "rgb_object", "multi_prompt_list", "textarea", "json",
    ]);
    const seenFeatures = new Set();
    for (const model of catalog.models) {
      for (const field of model.fields) {
        assert.ok(field.name && field.label, `field label in ${model.key}`);
        assert.ok(allowedTypes.has(field.type), `bad field type ${field.type} in ${model.key}.${field.name}`);
        assert.ok(typeof field.advanced === "boolean");
      }
      seenFeatures.add(model.feature || "none");
    }
    assert.ok(seenFeatures.has("marketing-presets"));
    assert.ok(seenFeatures.has("restyle-presets"));
    assert.ok(seenFeatures.has("custom-reference"));
  });
});

describe("marketing-studio image validation (all three variants)", () => {
  for (const key of ["marketing-studio/image", "marketing-studio/image/flare", SUNBURST]) {
    it(`validates defaults for ${key}`, () => {
      assert.deepEqual(validateModelInput(key, { prompt: "A cinematic scene at sunset" }), {
        prompt: "A cinematic scene at sunset",
        quality: "high",
        moderation: "auto",
        resolution: "2k",
        aspect_ratio: "auto",
        enhance_prompt: false,
      });
    });
  }

  it("accepts all documented options", () => {
    assert.deepEqual(
      validateModelInput(SUNBURST, {
        prompt: "hi",
        quality: "max",
        resolution: "4k",
        aspect_ratio: "21:9",
        moderation: "low",
        enhance_prompt: false,
        image_urls: ["https://example.com/a.png"],
      }),
      {
        prompt: "hi",
        quality: "max",
        resolution: "4k",
        aspect_ratio: "21:9",
        moderation: "low",
        enhance_prompt: false,
        image_urls: ["https://example.com/a.png"],
      },
    );
  });

  it("validates prompt, enums, unknown fields and URLs", () => {
    assert.throws(() => validateModelInput(SUNBURST, {}), ValidationError);
    assert.throws(() => validateModelInput(SUNBURST, { prompt: "" }), ValidationError);
    assert.throws(() => validateModelInput(SUNBURST, { prompt: "x".repeat(5001) }), ValidationError);
    assert.throws(() => validateModelInput(SUNBURST, { prompt: "hi", quality: "ultra" }), ValidationError);
    assert.throws(() => validateModelInput(SUNBURST, { prompt: "hi", moderation: "strict" }), ValidationError);
    assert.throws(() => validateModelInput(SUNBURST, { prompt: "hi", resolution: "8k" }), ValidationError);
    assert.throws(() => validateModelInput(SUNBURST, { prompt: "hi", aspect_ratio: "1:2" }), ValidationError);
    assert.throws(() => validateModelInput(SUNBURST, { prompt: "hi", seed: 1 }), ValidationError);
    assert.throws(() => validateModelInput(SUNBURST, { prompt: "hi", image_urls: ["ftp://example.com/a.png"] }), ValidationError);
    const urls = Array.from({ length: 16 }, (_, i) => `https://example.com/${i}.png`);
    assert.equal(validateModelInput(SUNBURST, { prompt: "hi", image_urls: urls }).image_urls.length, 16);
    assert.throws(() => validateModelInput(SUNBURST, { prompt: "hi", image_urls: [...urls, "https://example.com/17.png"] }), ValidationError);
  });

  it("enforces enhanced mode rules and normalizes preset_id", () => {
    assert.throws(
      () => validateModelInput(SUNBURST, { prompt: "hi", enhance_prompt: true, image_urls: ["https://example.com/a.png"] }),
      ValidationError,
    );
    assert.throws(
      () => validateModelInput(SUNBURST, { prompt: "hi", enhance_prompt: true, preset_id: PRESET_ID }),
      ValidationError,
    );
    assert.throws(
      () =>
        validateModelInput(SUNBURST, {
          prompt: "hi",
          enhance_prompt: true,
          preset_id: PRESET_ID,
          image_urls: ["https://example.com/a.png", "https://example.com/b.png", "https://example.com/c.png"],
        }),
      ValidationError,
    );
    const payload = validateModelInput(SUNBURST, {
      prompt: "Minimal, bright and premium",
      enhance_prompt: true,
      preset_id: PRESET_ID.toUpperCase(),
      image_urls: ["https://example.com/product.png", "https://example.com/model.png"],
    });
    assert.equal(payload.preset_id, PRESET_ID);
    assert.equal(payload.enhance_prompt, true);
    assert.equal(payload.image_urls.length, 2);
  });
});

describe("Seedance, Soul, Recraft, Kling and generic schema validation", () => {
  it("validates Seedance 2.5 text-to-video", () => {
    assert.deepEqual(validateModelInput(SEEDANCE25, { prompt: "Ocean waves" }), {
      prompt: "Ocean waves",
      duration: 5,
      resolution: "720p",
      aspect_ratio: "16:9",
      bitrate_mode: "high",
      output_format: "mp4",
      generate_audio: true,
    });
    const custom = validateModelInput(SEEDANCE25, {
      prompt: "Ocean waves",
      duration: 30,
      resolution: "1080p",
      aspect_ratio: "21:9",
      bitrate_mode: "standard",
      output_format: "mov",
      generate_audio: false,
    });
    assert.equal(custom.duration, 30);
    assert.equal(custom.output_format, "mov");
    assert.throws(() => validateModelInput(SEEDANCE25, { prompt: "hi", resolution: "4k" }), ValidationError);
    assert.throws(() => validateModelInput(SEEDANCE25, { prompt: "hi", duration: 31 }), ValidationError);
    assert.throws(() => validateModelInput(SEEDANCE25, { prompt: "hi", bitrate_mode: "max" }), ValidationError);
  });

  it("validates image-to-video optional prompt and required image", () => {
    assert.deepEqual(validateModelInput(SEEDANCE2, { image_url: "https://example.com/in.jpg" }), {
      duration: 5,
      resolution: "720p",
      generate_audio: true,
      image_url: "https://example.com/in.jpg",
    });
    const withAll = validateModelInput(SEEDANCE2, {
      image_url: "https://example.com/in.jpg",
      prompt: "Slow push in",
      end_image_url: "https://example.com/end.jpg",
      duration: 15,
      resolution: "480p",
      generate_audio: false,
    });
    assert.equal(withAll.prompt, "Slow push in");
    assert.throws(() => validateModelInput(SEEDANCE2, {}), ValidationError);
    assert.throws(() => validateModelInput(SEEDANCE2, { image_url: "not-a-url" }), ValidationError);
    assert.throws(() => validateModelInput(SEEDANCE2, { image_url: "https://example.com/in.jpg", aspect_ratio: "16:9" }), ValidationError);
  });

  it("validates Soul ID character training inputs (nested $ref object array)", () => {
    assert.deepEqual(
      validateModelInput(SOUL_ID, {
        name: "My character",
        input_images: [{ type: "image_url", image_url: "https://example.com/portrait.jpg" }],
      }),
      {
        name: "My character",
        model_version: "v1",
        input_images: [{ type: "image_url", image_url: "https://example.com/portrait.jpg" }],
      },
    );
    assert.throws(() => validateModelInput(SOUL_ID, { name: "x", input_images: [] }), ValidationError);
    assert.throws(
      () => validateModelInput(SOUL_ID, { name: "x", input_images: [{ type: "wrong", image_url: "https://example.com/a.jpg" }] }),
      ValidationError,
    );
    assert.throws(() => validateModelInput(SOUL_ID, { name: "x".repeat(101), input_images: [{ type: "image_url", image_url: "https://example.com/a.jpg" }] }), ValidationError);
    assert.throws(
      () => validateModelInput(SOUL_ID, { name: "x", model_version: "v3", input_images: [{ type: "image_url", image_url: "https://example.com/a.jpg" }] }),
      ValidationError,
    );
  });

  it("validates Recraft RGB palette objects and colors", () => {
    const payload = validateModelInput("recraft/v4.1/text-to-image", {
      prompt: "hi",
      colors: [{ rgb: [255, 100, 0] }],
      background_color: { rgb: [0, 0, 0] },
    });
    assert.deepEqual(payload.colors, [{ rgb: [255, 100, 0] }]);
    assert.deepEqual(payload.background_color, { rgb: [0, 0, 0] });
    assert.throws(() => validateModelInput("recraft/v4.1/text-to-image", { prompt: "hi", colors: [{ rgb: [300, 0, 0] }] }), ValidationError);
    assert.throws(() => validateModelInput("recraft/v4.1/text-to-image", { prompt: "hi", colors: [{ rgb: [1, 2] }] }), ValidationError);
  });

  it("validates Kling multi-prompt and elements lists", () => {
    const payload = validateModelInput("kling-video/v3.0/std/text-to-video", {
      prompt: "A city at night",
      sound: "on",
      duration: 10,
      cfg_scale: 0.5,
      multi_shots: true,
      aspect_ratio: "16:9",
      multi_prompt: [{ prompt: "Wide establishing shot", duration: 4 }],
      elements: ["1234567890"],
    });
    assert.equal(payload.sound, "on");
    assert.equal(payload.multi_prompt.length, 1);
    assert.deepEqual(payload.elements, ["1234567890"]);
    assert.throws(
      () =>
        validateModelInput("kling-video/v3.0/std/text-to-video", {
          prompt: "hi",
          multi_prompt: Array.from({ length: 7 }, () => ({ prompt: "shot", duration: 2 })),
        }),
      ValidationError,
    );
  });

  it("validates fixed/const and enum-number fields", () => {
    const happyWan = validateModelInput("alibaba/happy-wan/video-edit", {
      prompt: "Make it sunny",
      video_url: "https://example.com/input.mp4",
    });
    assert.equal(happyWan.mode, "video_edit");
    // duration is a const -1 field and is auto-filled
    assert.equal(happyWan.duration, -1);
    assert.equal(happyWan.resolution, "1080p");

    const klingTurbo = validateModelInput("kling-video/v2.5-turbo/pro/text-to-video", { prompt: "hi", duration: 10 });
    assert.equal(klingTurbo.duration, 10);
    assert.throws(() => validateModelInput("kling-video/v2.5-turbo/pro/text-to-video", { prompt: "hi", duration: 7 }), ValidationError);
  });

  it("validates required media fields for edit/finalize workflows", () => {
    assert.throws(() => validateModelInput("kling-video/v4.5-preview/finalize-draft", {}), ValidationError);
    const draft = validateModelInput("kling-video/v4.5-preview/finalize-draft", {
      draft_id: "123E4567-E89B-42D3-A456-426614174000",
    });
    assert.equal(draft.draft_id, "123e4567-e89b-42d3-a456-426614174000");
    assert.throws(() => validateModelInput("higgsfield/genjutsu/restyle/v1.0", { video_url: "https://example.com/v.mp4" }), ValidationError);
    const restyle = validateModelInput("higgsfield/genjutsu/restyle/v1.0", {
      video_url: "https://example.com/v.mp4",
      preset_id: PRESET_ID,
    });
    assert.equal(restyle.preset_id, PRESET_ID);
  });

  it("minimal required-field inputs validate for every workflow in the catalog", () => {
    for (const model of Object.values(MODELS)) {
      const input = minimalInputFor(model.inputSchema);
      try {
        const out = validateModelInput(model.key, input);
        assert.equal(typeof out, "object", model.key);
      } catch (err) {
        assert.fail(`${model.key} failed minimal validation: ${err.message} (input=${JSON.stringify(input)})`);
      }
    }
  });
});
