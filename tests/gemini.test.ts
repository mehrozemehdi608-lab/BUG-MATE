import test from "node:test";
import assert from "node:assert/strict";
import { GenerateContentResponse, FinishReason } from "@google/genai";
import {
  GeminiProvider,
  createGeminiBudget,
} from "../src/services/ai/gemini.ts";
import {
  createProvider,
  providerConfiguration,
} from "../src/services/ai/provider.ts";
import { createAnalyzeHandler } from "../src/services/ai/handler.ts";
import { parseAnalysisInput } from "../src/lib/engine/input.ts";
import { AppError } from "../src/lib/engine/security.ts";
import { debuggingFixtures, mockAIReport } from "./fixtures/debugging.ts";

test("Google key patterns are redacted from submitted source and debugging context", () => {
  const fakeKey = "AIza" + "x".repeat(35);
  const parsed = parseAnalysisInput({
    files: [{ path: "x.py", content: `# ${fakeKey}\nprint(1)` }],
    error: fakeKey,
    consent: true,
  });
  assert.equal(parsed.files[0].redacted, true);
  assert.equal(parsed.files[0].content.includes(fakeKey), false);
  assert.equal(parsed.error, "[REDACTED_SECRET]");
});

const input = (f = debuggingFixtures[4]) =>
  parseAnalysisInput({
    files: [{ path: f.path, content: f.original }],
    error: f.error,
    consent: true,
  });
function response(text: string, finishReason = FinishReason.STOP) {
  return Object.assign(new GenerateContentResponse(), {
    candidates: [{ finishReason, content: { parts: [{ text }] } }],
  });
}
const code = (expected: string) => (error: unknown) =>
  error instanceof AppError && error.code === expected;

test("Gemini is default; configuration selects only the requested provider and never leaks keys", () => {
  assert.equal(providerConfiguration({}).provider, "gemini");
  assert.equal(providerConfiguration({}).configured, false);
  assert.throws(() => createProvider({}), code("PROVIDER_NOT_CONFIGURED"));
  assert.equal(
    createProvider({
      GEMINI_API_KEY: "test-only",
      GEMINI_MODEL: "custom-model",
    }).model,
    "custom-model",
  );
  assert.equal(
    createProvider({ AI_PROVIDER: "openai", OPENAI_API_KEY: "test-only" }).name,
    "openai",
  );
  assert.throws(
    () =>
      createProvider({ AI_PROVIDER: "unknown", GEMINI_API_KEY: "test-only" }),
    code("PROVIDER_NOT_CONFIGURED"),
  );
  assert.equal(
    providerConfiguration({ OPENAI_API_KEY: "test-only" }).configured,
    false,
  );
  assert.equal(
    JSON.stringify(
      providerConfiguration({ GEMINI_API_KEY: "private-test-value" }),
    ).includes("private-test-value"),
    false,
  );
});

for (const fixture of debuggingFixtures)
  test(`Gemini ${fixture.language}: structured request through API to validated patch and honest verification`, async () => {
    let calls = 0;
    const provider = new GeminiProvider(
      "test-only",
      "gemini-2.5-flash-lite",
      async (request) => {
        calls++;
        assert.equal(request.model, "gemini-2.5-flash-lite");
        const payload = JSON.parse(String(request.contents));
        assert.equal(payload.primaryLanguage, fixture.language);
        assert.equal(payload.files[0].content, fixture.original);
        assert.equal(payload.error, fixture.error);
        assert.equal(request.config?.responseMimeType, "application/json");
        assert.ok(request.config?.responseJsonSchema);
        assert.equal(request.config?.automaticContinuation, false);
        assert.equal(request.config?.httpOptions?.retryOptions?.attempts, 1);
        assert.equal(request.config?.httpOptions?.timeout, 45000);
        assert.equal(request.config?.tools, undefined);
        assert.match(String(request.config?.systemInstruction), /untrusted/);
        return response(JSON.stringify(mockAIReport(fixture)));
      },
      () => {},
    );
    const handler = createAnalyzeHandler(() => provider, {});
    const result = await handler(
      new Request("http://localhost/api/analyze", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          files: [{ path: fixture.path, content: fixture.original }],
          error: fixture.error,
          consent: true,
        }),
      }),
    );
    assert.equal(result.status, 200);
    const { report } = await result.json();
    assert.equal(calls, 1);
    assert.equal(report.provider, "gemini");
    assert.equal(
      report.patches[0].corrected,
      fixture.original.replace(fixture.oldText, fixture.newText),
    );
    assert.equal(
      report.verification.status,
      ["javascript", "typescript"].includes(fixture.language)
        ? "STATIC_CHECK_PASSED"
        : "VERIFICATION_UNAVAILABLE",
    );
  });

test("Gemini rejects invalid JSON, schema violations, empty and incomplete output", async () => {
  for (const text of [
    "not json",
    "{}",
    JSON.stringify({ ...mockAIReport(), verification: "TEST_VERIFIED" }),
    "",
  ]) {
    await assert.rejects(
      new GeminiProvider(
        "test-only",
        "model",
        async () => response(text),
        () => {},
      ).analyze(input()),
      code("INVALID_AI_RESPONSE"),
    );
  }
  await assert.rejects(
    new GeminiProvider(
      "test-only",
      "model",
      async () => response("{}", FinishReason.MAX_TOKENS),
      () => {},
    ).analyze(input()),
    code("INCOMPLETE_AI_RESPONSE"),
  );
});

test("Gemini maps auth, model, quota, downtime and timeouts safely without retries", async () => {
  for (const [status, expected] of [
    [400, "PROVIDER_AUTH"],
    [401, "PROVIDER_AUTH"],
    [403, "PROVIDER_AUTH"],
    [404, "PROVIDER_MODEL"],
    [429, "PROVIDER_LIMIT"],
    [503, "PROVIDER_FAILURE"],
  ] as const) {
    let calls = 0;
    await assert.rejects(
      new GeminiProvider(
        "test-only",
        "model",
        async () => {
          calls++;
          throw Object.assign(new Error("private provider body"), { status });
        },
        () => {},
      ).analyze(input()),
      (error) =>
        code(expected)(error) &&
        !(error as Error).message.includes("private provider body"),
    );
    assert.equal(calls, 1);
  }
  await assert.rejects(
    new GeminiProvider(
      "test-only",
      "model",
      async () => {
        throw new DOMException("timeout", "TimeoutError");
      },
      () => {},
    ).analyze(input()),
    code("PROVIDER_TIMEOUT"),
  );
  let called = false;
  await assert.rejects(
    new GeminiProvider(
      "test-only",
      "model",
      async () => {
        called = true;
        return response("{}");
      },
      () => {},
    ).analyze(input(), AbortSignal.abort()),
    code("PROVIDER_TIMEOUT"),
  );
  assert.equal(called, false);
});

test("Gemini unsafe patches are rejected by the unchanged server validation pipeline", async () => {
  const report = mockAIReport();
  report.changes[0].path = "unsubmitted.ts";
  const provider = new GeminiProvider(
    "test-only",
    "model",
    async () => response(JSON.stringify(report)),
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
        files: input().files.map(({ path, content }) => ({ path, content })),
        consent: true,
      }),
    }),
  );
  assert.notEqual(result.status, 200);
  assert.equal((await result.json()).report, undefined);
});

test("Gemini input and minute/day budgets prevent extra provider calls", async () => {
  let called = false;
  const oversized = input();
  oversized.files[0].content = "x".repeat(65537);
  await assert.rejects(
    new GeminiProvider(
      "test-only",
      "model",
      async () => {
        called = true;
        return response("{}");
      },
      () => {},
    ).analyze(oversized),
    code("PROVIDER_INPUT_SIZE"),
  );
  assert.equal(called, false);
  let time = 0;
  const reserve = createGeminiBudget(() => time);
  reserve();
  reserve();
  assert.throws(reserve, code("PROVIDER_LOCAL_LIMIT"));
  for (let minute = 1; minute < 10; minute++) {
    time = minute * 60000;
    reserve();
    reserve();
  }
  time = 600000;
  assert.throws(reserve, code("PROVIDER_LOCAL_LIMIT"));
  time = 86400000;
  reserve();
});
