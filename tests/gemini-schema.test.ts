import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { z } from "zod";
import { GenerateContentResponse } from "@google/genai";
import { aiReportSchema } from "../src/lib/engine/schemas.ts";
import {
  geminiResponseJsonSchema,
  projectGeminiSchema,
} from "../src/services/ai/gemini-schema.ts";
import { GeminiProvider } from "../src/services/ai/gemini.ts";
import { createAnalyzeHandler } from "../src/services/ai/handler.ts";
import { mockAIReport, debuggingFixtures } from "./fixtures/debugging.ts";

test("projection removes only ignored string constraints and dialect metadata, preserving all report structure and supported bounds", () => {
  const strict = z.toJSONSchema(aiReportSchema);
  const before = JSON.stringify(strict);
  const projected = projectGeminiSchema(strict);
  const compare = (
    original: Record<string, unknown>,
    provider: Record<string, unknown>,
  ) => {
    assert.deepEqual(
      Object.keys(provider),
      Object.keys(original).filter(
        (k) => !["$schema", "minLength", "maxLength"].includes(k),
      ),
    );
    for (const [key, value] of Object.entries(provider)) {
      if (key === "properties") {
        const left = original.properties as Record<
          string,
          Record<string, unknown>
        >;
        const right = value as Record<string, Record<string, unknown>>;
        assert.deepEqual(Object.keys(right), Object.keys(left));
        for (const name of Object.keys(left)) compare(left[name], right[name]);
      } else if (key === "items")
        compare(
          original.items as Record<string, unknown>,
          value as Record<string, unknown>,
        );
      else assert.deepEqual(value, original[key]);
    }
  };
  compare(strict, projected);
  assert.equal(JSON.stringify(strict), before);
  assert.ok(JSON.stringify(projected).length < before.length);
});

test("projection handles nested property names as data and rejects unknown schema semantics", () => {
  const source = {
    type: "object",
    properties: { maxLength: { type: "string", minLength: 1, maxLength: 10 } },
    required: ["maxLength"],
    additionalProperties: false,
  };
  assert.deepEqual(projectGeminiSchema(source), {
    type: "object",
    properties: { maxLength: { type: "string" } },
    required: ["maxLength"],
    additionalProperties: false,
  });
  for (const keyword of [
    "exclusiveMinimum",
    "exclusiveMaximum",
    "anyOf",
    "$ref",
    "pattern",
    "unexpected",
  ])
    assert.throws(
      () => projectGeminiSchema({ type: "integer", [keyword]: 0 }),
      /compatibility review/,
    );
});

test("provider snapshot matches the deterministic current projection", () => {
  assert.deepEqual(
    JSON.parse(
      readFileSync(
        new URL(
          "../docs/gemini-provider-response-schema.json",
          import.meta.url,
        ),
        "utf8",
      ),
    ),
    geminiResponseJsonSchema(),
  );
});

test("provider-shaped responses still fail strict Zod and produce no report when values violate application constraints", async () => {
  const fixture = debuggingFixtures[4];
  for (const report of [
    { ...mockAIReport(), errorSummary: "" },
    { ...mockAIReport(), explanation: "x".repeat(12001) },
    { ...mockAIReport(), relatedFiles: [{ path: fixture.path, lines: [0] }] },
    { ...mockAIReport(), limitations: [] },
    { ...mockAIReport(), extra: "not allowed" },
  ]) {
    assert.equal(aiReportSchema.safeParse(report).success, false);
    const provider = new GeminiProvider(
      "test-only",
      "gemini-3.5-flash-lite",
      async () =>
        Object.assign(new GenerateContentResponse(), {
          candidates: [
            {
              finishReason: "STOP",
              content: { parts: [{ text: JSON.stringify(report) }] },
            },
          ],
        }),
      () => {},
      () => {},
    );
    const result = await createAnalyzeHandler(
      () => provider,
      {},
    )(
      new Request("http://localhost/api/analyze", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          files: [{ path: fixture.path, content: fixture.original }],
          consent: true,
        }),
      }),
    );
    assert.equal(result.status, 502);
    const body = await result.json();
    assert.equal(body.error.code, "INVALID_AI_RESPONSE");
    assert.equal(body.report, undefined);
  }
});
