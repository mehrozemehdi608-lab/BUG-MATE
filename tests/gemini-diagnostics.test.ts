import test from "node:test";
import assert from "node:assert/strict";
import {
  ApiError,
  GoogleGenAI,
  GenerateContentResponse,
  FinishReason,
} from "@google/genai";
import { GeminiProvider } from "../src/services/ai/gemini.ts";
import {
  geminiDiagnostic,
  type GeminiDiagnostic,
} from "../src/services/ai/diagnostics.ts";
import { parseAnalysisInput } from "../src/lib/engine/input.ts";
import { createAnalyzeHandler } from "../src/services/ai/handler.ts";
import { AppError } from "../src/lib/engine/security.ts";

const input = () =>
  parseAnalysisInput({
    files: [
      {
        path: "average.py",
        content: "def average(values):\n    return sum(values) / len(values)\n",
      },
    ],
    consent: true,
  });
const secret = "test-only-sensitive-value";
test("real SDK mocked HTTP 400 preserves only allowlisted Google error codes", async () => {
  const events: GeminiDiagnostic[] = [];
  let calls = 0;
  const client = new GoogleGenAI({
    apiKey: secret,
    vertexai: false,
    httpOptions: {
      baseUrl: "http://127.0.0.1:1/",
      retryOptions: { attempts: 1 },
      fetch: async (_url, options) => {
        calls++;
        const body = JSON.parse(String(options?.body));
        assert.equal(
          Object.hasOwn(body.generationConfig, "candidateCount"),
          false,
        );
        return new Response(
          JSON.stringify({
            error: {
              code: 400,
              status: "INVALID_ARGUMENT",
              message: secret,
              details: [
                {
                  "@type": "type.googleapis.com/google.rpc.ErrorInfo",
                  reason: "API_KEY_INVALID",
                  domain: "googleapis.com",
                  metadata: { secret },
                },
              ],
            },
          }),
          { status: 400, headers: { "content-type": "application/json" } },
        );
      },
    },
  });
  const provider = new GeminiProvider(
    secret,
    "gemini-3.5-flash-lite",
    (request) => client.models.generateContent(request),
    () => {},
    (event) => events.push(event),
  );
  await assert.rejects(
    provider.analyze(input()),
    (error) =>
      error instanceof AppError &&
      error.code === "PROVIDER_BAD_REQUEST" &&
      error.status === 502 &&
      !error.message.includes(secret),
  );
  assert.equal(calls, 1);
  assert.deepEqual(events, [
    {
      event: "gemini_provider_failure",
      stage: "sdk_request",
      exceptionType: "ApiError",
      httpStatus: 400,
      networkCode: null,
      sdkRequestInitiated: true,
      providerStatus: "INVALID_ARGUMENT",
      providerReason: "API_KEY_INVALID",
    },
  ]);
  assert.equal(JSON.stringify(events).includes(secret), false);
});

test("provider code extraction discards unrecognized, malformed, oversized and non-SDK payloads", () => {
  for (const message of [
    secret,
    "x".repeat(65537),
    JSON.stringify({
      error: {
        status: secret,
        details: [
          {
            "@type": "type.googleapis.com/google.rpc.ErrorInfo",
            reason: secret,
          },
        ],
      },
    }),
  ]) {
    const event = geminiDiagnostic(
      new ApiError({ status: 400, message }),
      "sdk_request",
      true,
    );
    assert.equal(event.providerStatus, null);
    assert.equal(event.providerReason, null);
    assert.equal(JSON.stringify(event).includes(secret), false);
  }
  const message = JSON.stringify({
    error: {
      status: "FAILED_PRECONDITION",
      details: [
        {
          "@type": "type.googleapis.com/google.rpc.ErrorInfo",
          reason: "FREE_TIER_VERIFICATION_REQUIRED",
        },
      ],
    },
  });
  assert.equal(
    geminiDiagnostic(new Error(message), "sdk_request", true).providerStatus,
    null,
  );
  const event = geminiDiagnostic(
    new ApiError({ status: 400, message }),
    "sdk_request",
    true,
  );
  assert.equal(event.providerStatus, "FAILED_PRECONDITION");
  assert.equal(event.providerReason, "FREE_TIER_VERIFICATION_REQUIRED");
});
for (const [label, error, expectedStatus, networkCode, exceptionType] of [
  [
    "unknown SDK error",
    Object.assign(new Error(secret), { name: secret }),
    null,
    null,
    "UnknownError",
  ],
  [
    "network error",
    new TypeError(secret, {
      cause: Object.assign(new Error(secret), { code: "EACCES" }),
    }),
    null,
    "EACCES",
    "TypeError",
  ],
  ...[401, 403, 404, 429, 500, 503].map((status) => [
    `HTTP ${status}`,
    Object.assign(new Error(secret), { name: "ApiError", status }),
    status,
    null,
    "ApiError",
  ]),
  [
    "timeout",
    new DOMException(secret, "TimeoutError"),
    null,
    null,
    "TimeoutError",
  ],
] as const)
  test(`safe Gemini diagnostics: ${label}`, async () => {
    const events: GeminiDiagnostic[] = [];
    let calls = 0;
    const provider = new GeminiProvider(
      secret,
      "model",
      async () => {
        calls++;
        throw error;
      },
      () => {},
      (event) => events.push(event),
    );
    await assert.rejects(
      provider.analyze(input()),
      (e) => e instanceof AppError && !e.message.includes(secret),
    );
    assert.equal(calls, 1);
    assert.deepEqual(events, [
      {
        event: "gemini_provider_failure",
        stage: "sdk_request",
        exceptionType,
        httpStatus: expectedStatus,
        networkCode,
        sdkRequestInitiated: true,
        providerStatus: null,
        providerReason: null,
      },
    ]);
    assert.equal(JSON.stringify(events).includes(secret), false);
  });

test("invalid JSON and schema output have separate stages without logging provider content", async () => {
  for (const [text, stage] of [
    [secret, "json_parsing"],
    [JSON.stringify({ secret }), "schema_validation"],
  ] as const) {
    const events: GeminiDiagnostic[] = [];
    const provider = new GeminiProvider(
      secret,
      "model",
      async () =>
        Object.assign(new GenerateContentResponse(), {
          candidates: [
            { finishReason: FinishReason.STOP, content: { parts: [{ text }] } },
          ],
        }),
      () => {},
      (event) => events.push(event),
    );
    await assert.rejects(
      provider.analyze(input()),
      (e) => e instanceof AppError && e.code === "INVALID_AI_RESPONSE",
    );
    assert.equal(events[0].stage, stage);
    assert.equal(events[0].sdkRequestInitiated, true);
    assert.equal(JSON.stringify(events).includes(secret), false);
  }
});

test("preflight cancellation records that SDK invocation never started", async () => {
  const events: GeminiDiagnostic[] = [];
  let calls = 0;
  const provider = new GeminiProvider(
    secret,
    "model",
    async () => {
      calls++;
      throw new Error(secret);
    },
    () => {},
    (event) => events.push(event),
  );
  await assert.rejects(
    provider.analyze(input(), AbortSignal.abort()),
    (e) => e instanceof AppError && e.code === "PROVIDER_TIMEOUT",
  );
  assert.equal(calls, 0);
  assert.equal(events[0].stage, "preflight");
  assert.equal(events[0].sdkRequestInitiated, false);
});

test("diagnostic allowlists discard arbitrary properties, status strings, and secret-bearing codes", () => {
  const event = geminiDiagnostic(
    {
      name: secret,
      status: "401",
      code: secret,
      cause: { code: secret },
      headers: { authorization: secret },
      url: secret,
      response: secret,
      stack: secret,
      message: secret,
    },
    "sdk_request",
    true,
  );
  assert.deepEqual(event, {
    event: "gemini_provider_failure",
    stage: "sdk_request",
    exceptionType: "UnknownError",
    httpStatus: null,
    networkCode: null,
    sdkRequestInitiated: true,
    providerStatus: null,
    providerReason: null,
  });
  assert.equal(
    geminiDiagnostic(secret, "sdk_request", true).exceptionType,
    "NonErrorException",
  );
  assert.equal(
    geminiDiagnostic(
      {
        get name() {
          throw new Error(secret);
        },
      },
      "sdk_request",
      true,
    ).exceptionType,
    "UnknownError",
  );
});

test("diagnostics remain server-only and a broken logger cannot change API error handling", async () => {
  const provider = new GeminiProvider(
    secret,
    "model",
    async () => {
      throw new TypeError(secret, { cause: { code: "ECONNRESET" } });
    },
    () => {},
    () => {
      throw new Error(secret);
    },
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
  assert.equal(result.status, 502);
  const text = await result.text();
  assert.equal(JSON.parse(text).error.code, "PROVIDER_FAILURE");
  for (const value of [
    secret,
    "ECONNRESET",
    "sdk_request",
    "TypeError",
    "networkCode",
  ])
    assert.equal(text.includes(value), false);
});
