import test from "node:test";
import assert from "node:assert/strict";
import { GroqProvider } from "../src/services/ai/groq.ts";
import {
  createProvider,
  providerConfiguration,
} from "../src/services/ai/provider.ts";
import { createAnalyzeHandler } from "../src/services/ai/handler.ts";
import { parseAnalysisInput } from "../src/lib/engine/input.ts";
import { AppError } from "../src/lib/engine/security.ts";
import { aiReportSchema } from "../src/lib/engine/schemas.ts";
import { JSON_REPORT_INSTRUCTIONS, SYSTEM } from "../src/services/ai/prompt.ts";
import { debuggingFixtures, mockAIReport } from "./fixtures/debugging.ts";

const input = (f = debuggingFixtures[4]) =>
  parseAnalysisInput({
    files: [{ path: f.path, content: f.original }],
    error: f.error,
    consent: true,
  });
const code = (expected: string) => (error: unknown) =>
  error instanceof AppError && error.code === expected;
type Captured = { url: string; init?: RequestInit };
function fetcherReturning(
  factory: () => Response,
  captured: Captured[] = [],
): typeof fetch {
  return async (url, init) => {
    captured.push({ url: String(url), init });
    return factory();
  };
}
function completion(
  content: string | null,
  finish = "stop",
  refusal?: string,
) {
  return new Response(
    JSON.stringify({
      choices: [
        {
          finish_reason: finish,
          message: {
            role: "assistant",
            content,
            ...(refusal ? { refusal } : {}),
          },
        },
      ],
    }),
    { status: 200, headers: { "content-type": "application/json" } },
  );
}
function providerError(status: number) {
  return new Response(
    JSON.stringify({
      error: {
        message: "private provider body",
        type: "invalid_request_error",
      },
    }),
    { status, headers: { "content-type": "application/json" } },
  );
}

test("Groq is the default provider; Gemini remains explicitly selectable", () => {
  const config = providerConfiguration({});
  assert.equal(config.provider, "groq");
  assert.equal(config.model, "openai/gpt-oss-120b");
  assert.equal(config.configured, false);
  assert.throws(() => createProvider({}), code("PROVIDER_NOT_CONFIGURED"));
  assert.equal(createProvider({ GROQ_API_KEY: "test-only" }).name, "groq");
  assert.equal(
    createProvider({ GROQ_API_KEY: "test-only", GROQ_MODEL: "custom-model" })
      .model,
    "custom-model",
  );
  assert.equal(
    createProvider({ AI_PROVIDER: "gemini", GEMINI_API_KEY: "test-only" }).name,
    "gemini",
  );
  assert.equal(
    createProvider({ AI_PROVIDER: "openai", OPENAI_API_KEY: "test-only" }).name,
    "openai",
  );
  assert.throws(
    () =>
      createProvider({ AI_PROVIDER: "unknown", GROQ_API_KEY: "test-only" }),
    code("PROVIDER_NOT_CONFIGURED"),
  );
  assert.equal(
    providerConfiguration({ GROQ_API_KEY: "private-test-value" }).configured,
    true,
  );
  assert.equal(
    JSON.stringify(
      providerConfiguration({ GROQ_API_KEY: "private-test-value" }),
    ).includes("private-test-value"),
    false,
  );
});

test("Groq sends the official OpenAI-compatible request with strict JSON schema", async () => {
  const captured: Captured[] = [];
  const provider = new GroqProvider(
    "test-only-key",
    "openai/gpt-oss-120b",
    fetcherReturning(() => completion(JSON.stringify(mockAIReport())), captured),
  );
  const parsed = input();
  assert.deepEqual(await provider.analyze(parsed), mockAIReport());
  assert.equal(aiReportSchema.safeParse(mockAIReport()).success, true);
  assert.equal(captured.length, 1);
  const [{ url, init }] = captured;
  assert.equal(url, "https://api.groq.com/openai/v1/chat/completions");
  assert.equal(init?.method, "POST");
  const headers = init?.headers as Record<string, string>;
  assert.equal(headers.Authorization, "Bearer test-only-key");
  assert.equal(headers["Content-Type"], "application/json");
  const body = JSON.parse(String(init?.body)) as {
    model: string;
    messages: { role: string; content: string }[];
    response_format: {
      type: string;
      json_schema: {
        name: string;
        strict: boolean;
        schema: Record<string, unknown>;
      };
    };
    max_completion_tokens: number;
    reasoning_effort: string;
    stream: boolean;
  };
  assert.equal(body.model, "openai/gpt-oss-120b");
  assert.equal(body.stream, false);
  assert.equal(body.max_completion_tokens, 3072);
  assert.equal(body.reasoning_effort, "low");
  assert.equal(body.messages[0].role, "system");
  assert.ok(body.messages[0].content.includes(SYSTEM));
  assert.ok(body.messages[0].content.includes(JSON_REPORT_INSTRUCTIONS));
  assert.equal(body.messages[1].role, "user");
  assert.deepEqual(JSON.parse(body.messages[1].content), {
    primaryLanguage: parsed.language,
    files: parsed.files.map(({ path, content, language }) => ({
      path,
      content,
      language,
    })),
    error: parsed.error,
  });
  assert.equal(body.response_format.type, "json_schema");
  assert.equal(body.response_format.json_schema.name, "bug_mate_report");
  assert.equal(body.response_format.json_schema.strict, true);
  const schema = body.response_format.json_schema.schema;
  assert.equal(schema.additionalProperties, false);
  assert.deepEqual(schema.required, Object.keys(aiReportSchema.shape));
  const properties = schema.properties as Record<string, Record<string, unknown>>;
  assert.equal(properties.errorSummary.type, "string");
  assert.equal(properties.errorSummary.minLength, undefined);
  assert.equal(properties.errorSummary.maxLength, undefined);
  assert.equal(properties.limitations.minItems, 1);
});

test("Groq reports pass aiReportSchema and the existing finalizeReport pipeline", async () => {
  const f = debuggingFixtures[4];
  const provider = new GroqProvider(
    "test-only",
    "openai/gpt-oss-120b",
    fetcherReturning(() => completion(JSON.stringify(mockAIReport(f)))),
  );
  const response = await createAnalyzeHandler(
    () => provider,
    {},
  )(
    new Request("http://localhost/api/analyze", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        files: [{ path: f.path, content: f.original }],
        error: f.error,
        consent: true,
      }),
    }),
  );
  assert.equal(response.status, 200);
  const { report } = await response.json();
  assert.equal(report.provider, "groq");
  assert.equal(report.model, "openai/gpt-oss-120b");
  assert.equal(
    report.patches[0].corrected,
    f.original.replace(f.oldText, f.newText),
  );
  assert.equal(report.verification.status, "STATIC_CHECK_PASSED");
});

test("Groq rejects invalid JSON, schema violations, empty content and incomplete finishes", async () => {
  for (const content of [
    "not json",
    "{}",
    JSON.stringify({ ...mockAIReport(), extra: "unexpected" }),
  ])
    await assert.rejects(
      new GroqProvider(
        "test-only",
        "model",
        fetcherReturning(() => completion(content)),
      ).analyze(input()),
      code("INVALID_AI_RESPONSE"),
    );
  await assert.rejects(
    new GroqProvider(
      "test-only",
      "model",
      fetcherReturning(() => completion(null)),
    ).analyze(input()),
    code("INVALID_AI_RESPONSE"),
  );
  await assert.rejects(
    new GroqProvider(
      "test-only",
      "model",
      fetcherReturning(() => completion("{}", "length")),
    ).analyze(input()),
    code("INCOMPLETE_AI_RESPONSE"),
  );
  await assert.rejects(
    new GroqProvider(
      "test-only",
      "model",
      fetcherReturning(
        () =>
          new Response(JSON.stringify({ choices: [] }), {
            status: 200,
            headers: { "content-type": "application/json" },
          }),
      ),
    ).analyze(input()),
    code("INVALID_AI_RESPONSE"),
  );
  await assert.rejects(
    new GroqProvider(
      "test-only",
      "model",
      fetcherReturning(() => completion(null, "stop", "refused")),
    ).analyze(input()),
    code("PROVIDER_REFUSAL"),
  );
});

test("Groq maps authentication, model, quota, request and server errors safely", async () => {
  for (const [status, expected] of [
    [400, "PROVIDER_BAD_REQUEST"],
    [401, "PROVIDER_AUTH"],
    [403, "PROVIDER_AUTH"],
    [404, "PROVIDER_MODEL"],
    [413, "PROVIDER_INPUT_SIZE"],
    [422, "PROVIDER_BAD_REQUEST"],
    [429, "PROVIDER_LIMIT"],
    [500, "PROVIDER_FAILURE"],
    [503, "PROVIDER_FAILURE"],
  ] as const) {
    let calls = 0;
    await assert.rejects(
      new GroqProvider("test-only-key", "model", async () => {
        calls++;
        return providerError(status);
      }).analyze(input()),
      (error) =>
        code(expected)(error) &&
        !(error as Error).message.includes("private provider body") &&
        !(error as Error).message.includes("test-only-key"),
    );
    assert.equal(calls, 1);
  }
});

test("Groq handles timeouts and pre-aborted requests without sending", async () => {
  await assert.rejects(
    new GroqProvider("test-only", "model", async () => {
      throw new DOMException("timeout", "TimeoutError");
    }).analyze(input()),
    code("PROVIDER_TIMEOUT"),
  );
  let called = false;
  await assert.rejects(
    new GroqProvider("test-only", "model", async () => {
      called = true;
      return completion("{}");
    }).analyze(input(), AbortSignal.abort()),
    code("PROVIDER_TIMEOUT"),
  );
  assert.equal(called, false);
});

test("Groq input cap prevents free-tier oversized requests", async () => {
  let called = false;
  const oversized = input();
  oversized.files[0].content = "x".repeat(11 * 1024);
  await assert.rejects(
    new GroqProvider("test-only", "model", async () => {
      called = true;
      return completion("{}");
    }).analyze(oversized),
    code("PROVIDER_INPUT_SIZE"),
  );
  assert.equal(called, false);
});
