import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  getModel,
  MODELS,
  publicModels,
  validateModelInput,
  ValidationError,
} from "../src/models.js";

const PRESET_ID = "7e68c81e-5f97-4f48-bcab-f0d4dd75a99d";

describe("model catalog", () => {
  it("exposes all five documented workflows", () => {
    assert.deepEqual(Object.keys(MODELS), [
      "image-sunburst",
      "seedance-2-text",
      "seedance-2-image",
      "seedance-25-text",
      "seedance-25-image",
    ]);
    const catalog = publicModels();
    assert.equal(catalog.models.length, 5);
    assert.deepEqual(
      catalog.modes.map((mode) => mode.id),
      ["image", "text-to-video", "image-to-video"],
    );
    assert.equal(getModel("missing"), null);
  });
});

describe("image-sunburst validation", () => {
  it("fills documented defaults and omits empty references", () => {
    assert.deepEqual(validateModelInput("image-sunburst", { prompt: "A cinematic scene at sunset" }), {
      prompt: "A cinematic scene at sunset",
      quality: "high",
      resolution: "2k",
      aspect_ratio: "auto",
      moderation: "auto",
      enhance_prompt: false,
    });
  });

  it("accepts all documented options", () => {
    assert.deepEqual(
      validateModelInput("image-sunburst", {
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

  it("validates prompt length and required prompt", () => {
    assert.throws(() => validateModelInput("image-sunburst", {}), ValidationError);
    assert.throws(() => validateModelInput("image-sunburst", { prompt: "" }), ValidationError);
    assert.throws(() => validateModelInput("image-sunburst", { prompt: "x".repeat(5001) }), ValidationError);
    assert.equal(Array.from(validateModelInput("image-sunburst", { prompt: "😀".repeat(5000) }).prompt).length, 5000);
  });

  it("rejects bad enums and unknown fields", () => {
    assert.throws(() => validateModelInput("image-sunburst", { prompt: "hi", quality: "ultra" }), ValidationError);
    assert.throws(() => validateModelInput("image-sunburst", { prompt: "hi", moderation: "strict" }), ValidationError);
    assert.throws(() => validateModelInput("image-sunburst", { prompt: "hi", resolution: "8k" }), ValidationError);
    assert.throws(() => validateModelInput("image-sunburst", { prompt: "hi", aspect_ratio: "1:2" }), ValidationError);
    assert.throws(() => validateModelInput("image-sunburst", { prompt: "hi", seed: 1 }), ValidationError);
    assert.throws(() => validateModelInput("image-sunburst", null), ValidationError);
  });

  it("enforces direct reference image limits and URL format", () => {
    const urls = Array.from({ length: 16 }, (_, i) => `https://example.com/${i}.png`);
    assert.equal(validateModelInput("image-sunburst", { prompt: "hi", image_urls: urls }).image_urls.length, 16);
    assert.throws(
      () => validateModelInput("image-sunburst", { prompt: "hi", image_urls: [...urls, "https://example.com/17.png"] }),
      ValidationError,
    );
    assert.throws(
      () => validateModelInput("image-sunburst", { prompt: "hi", image_urls: ["ftp://example.com/a.png"] }),
      ValidationError,
    );
    assert.throws(() => validateModelInput("image-sunburst", { prompt: "hi", preset_id: "nope" }), ValidationError);
  });

  it("enforces enhanced-mode rules", () => {
    assert.throws(
      () => validateModelInput("image-sunburst", { prompt: "hi", enhance_prompt: true, image_urls: ["https://example.com/a.png"] }),
      ValidationError,
    );
    assert.throws(
      () => validateModelInput("image-sunburst", { prompt: "hi", enhance_prompt: true, preset_id: PRESET_ID }),
      ValidationError,
    );
    assert.throws(
      () =>
        validateModelInput("image-sunburst", {
          prompt: "hi",
          enhance_prompt: true,
          preset_id: PRESET_ID,
          image_urls: [
            "https://example.com/a.png",
            "https://example.com/b.png",
            "https://example.com/c.png",
          ],
        }),
      ValidationError,
    );
    const payload = validateModelInput("image-sunburst", {
      prompt: "Minimal, bright and premium",
      enhance_prompt: true,
      preset_id: PRESET_ID.toUpperCase(),
      image_urls: ["https://example.com/product.png", "https://example.com/model.png"],
    });
    assert.equal(payload.preset_id, PRESET_ID);
    assert.equal(payload.enhance_prompt, true);
    assert.equal(payload.image_urls.length, 2);
    assert.equal(payload.aspect_ratio, "auto");
    assert.equal(payload.quality, "high");
  });
});

describe("Seedance workflows", () => {
  it("validates Seedance 2.0 text-to-video", () => {
    assert.deepEqual(validateModelInput("seedance-2-text", { prompt: "Waves at sunset" }), {
      prompt: "Waves at sunset",
      duration: 5,
      resolution: "720p",
      aspect_ratio: "16:9",
      generate_audio: true,
    });
    const custom = validateModelInput("seedance-2-text", {
      prompt: "hi",
      duration: 15,
      resolution: "4k",
      aspect_ratio: "9:16",
      generate_audio: false,
    });
    assert.equal(custom.resolution, "4k");
    assert.equal(custom.duration, 15);
    assert.throws(() => validateModelInput("seedance-2-text", {}), ValidationError);
    assert.throws(() => validateModelInput("seedance-2-text", { prompt: "hi", duration: 3 }), ValidationError);
    assert.throws(() => validateModelInput("seedance-2-text", { prompt: "hi", duration: 16 }), ValidationError);
    assert.throws(() => validateModelInput("seedance-2-text", { prompt: "hi", duration: 5.5 }), ValidationError);
    assert.throws(() => validateModelInput("seedance-2-text", { prompt: "hi", aspect_ratio: "auto" }), ValidationError);
    assert.throws(() => validateModelInput("seedance-2-text", { prompt: "hi", generate_audio: "yes" }), ValidationError);
  });

  it("validates Seedance 2.0 image-to-video", () => {
    assert.deepEqual(validateModelInput("seedance-2-image", { image_url: "https://example.com/in.jpg" }), {
      duration: 5,
      resolution: "720p",
      generate_audio: true,
      image_url: "https://example.com/in.jpg",
    });
    const withAll = validateModelInput("seedance-2-image", {
      image_url: "https://example.com/in.jpg",
      prompt: "Slow push in",
      end_image_url: "https://example.com/end.jpg",
      duration: 15,
      resolution: "480p",
      generate_audio: false,
    });
    assert.equal(withAll.prompt, "Slow push in");
    assert.equal(withAll.end_image_url, "https://example.com/end.jpg");
    assert.throws(() => validateModelInput("seedance-2-image", {}), ValidationError);
    assert.throws(() => validateModelInput("seedance-2-image", { image_url: "not-a-url" }), ValidationError);
    assert.throws(() => validateModelInput("seedance-2-image", { image_url: "https://example.com/in.jpg", prompt: "" }), ValidationError);
    assert.throws(() => validateModelInput("seedance-2-image", { image_url: "https://example.com/in.jpg", aspect_ratio: "16:9" }), ValidationError);
  });

  it("validates Seedance 2.5 text-to-video", () => {
    assert.deepEqual(validateModelInput("seedance-25-text", { prompt: "Ocean waves" }), {
      prompt: "Ocean waves",
      duration: 5,
      resolution: "720p",
      aspect_ratio: "16:9",
      bitrate_mode: "high",
      output_format: "mp4",
      generate_audio: true,
    });
    const custom = validateModelInput("seedance-25-text", {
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
    assert.throws(() => validateModelInput("seedance-25-text", { prompt: "hi", resolution: "4k" }), ValidationError);
    assert.throws(() => validateModelInput("seedance-25-text", { prompt: "hi", duration: 31 }), ValidationError);
    assert.throws(() => validateModelInput("seedance-25-text", { prompt: "hi", bitrate_mode: "max" }), ValidationError);
    assert.throws(() => validateModelInput("seedance-25-text", { prompt: "hi", output_format: "webm" }), ValidationError);
  });

  it("validates Seedance 2.5 image-to-video", () => {
    assert.deepEqual(validateModelInput("seedance-25-image", { image_url: "https://example.com/in.jpg" }), {
      duration: 5,
      resolution: "720p",
      bitrate_mode: "high",
      generate_audio: true,
      image_url: "https://example.com/in.jpg",
    });
    const withEnd = validateModelInput("seedance-25-image", {
      image_url: "https://example.com/in.jpg",
      end_image_url: "https://example.com/end.jpg",
      duration: 30,
    });
    assert.equal(withEnd.end_image_url, "https://example.com/end.jpg");
    assert.throws(() => validateModelInput("seedance-25-image", { image_url: "https://example.com/in.jpg", output_format: "mov" }), ValidationError);
    assert.throws(() => validateModelInput("seedance-25-image", { image_url: "https://example.com/in.jpg", aspect_ratio: "16:9" }), ValidationError);
    assert.throws(() => validateModelInput("seedance-25-image", { image_url: "https://example.com/in.jpg", resolution: "4k" }), ValidationError);
  });
});
