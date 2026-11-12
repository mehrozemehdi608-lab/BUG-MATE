import test from "node:test";
import assert from "node:assert/strict";
import {
  detectLanguage,
  detectPastedLanguage,
  languageRegistry,
  primaryLanguage,
} from "../src/lib/engine/languages.ts";
import { parseAnalysisInput } from "../src/lib/engine/input.ts";
import {
  safePath,
  getLimits,
  defaultLimits,
  redactSecrets,
} from "../src/lib/engine/security.ts";
import { inspectZip } from "../src/lib/engine/zip.ts";
import { finalizeReport } from "../src/lib/engine/report.ts";
import { aiReportSchema } from "../src/lib/engine/schemas.ts";
import {
  staticCheck,
  combineVerification,
} from "../src/services/debugging/verification.ts";
import { createAnalyzeHandler } from "../src/services/ai/handler.ts";
import { OpenAIProvider } from "../src/services/ai/openai.ts";
import { createProvider } from "../src/services/ai/provider.ts";
import { readBoundedBody, checkAccess } from "../src/lib/engine/http.ts";
import { makeZip } from "./fixtures/zip-builder.ts";
import { debuggingFixtures, mockAIReport } from "./fixtures/debugging.ts";
const input = (f = debuggingFixtures[4]) =>
  parseAnalysisInput({
    files: [{ path: f.path, content: f.original }],
    error: f.error,
    consent: true,
  });
const request = (body: unknown, headers: Record<string, string> = {}) =>
  new Request("http://localhost/api/analyze", {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
test("registry covers every extension and project primary language with mixed file preservation", () => {
  for (const l of languageRegistry)
    for (const ext of l.extensions)
      assert.equal(detectLanguage(`src/TEST.${ext.toUpperCase()}`), l.id);
  assert.equal(detectLanguage("x.txt"), null);
  const files = [
    { path: "x.js", language: "javascript" as const },
    { path: "x.ts", language: "typescript" as const },
    { path: "tsconfig.json", language: null },
  ];
  assert.equal(primaryLanguage(files), "typescript");
  for (const f of debuggingFixtures)
    assert.equal(detectPastedLanguage(f.original, f.error), f.language);
});
test("input rejects unsafe paths, duplicate files, binary text, unsupported files, missing consent and size limits", () => {
  for (const path of [
    "../a.py",
    "/a.py",
    "C:/a.py",
    "a\\b.py",
    "a/../b.py",
    "a\n.py",
    "NUL.py",
    "a//b.py",
  ]) {
    assert.equal(safePath(path), false);
    assert.throws(() =>
      parseAnalysisInput({
        files: [{ path, content: "print(1)" }],
        consent: true,
      }),
    );
  }
  assert.throws(() =>
    parseAnalysisInput({
      files: [{ path: ".env", content: "TOKEN=secret" }],
      consent: true,
    }),
  );
  for (const content of ["", "\0bad"])
    assert.throws(() =>
      parseAnalysisInput({ files: [{ path: "x.py", content }], consent: true }),
    );
  assert.throws(() =>
    parseAnalysisInput({
      files: [
        { path: "x.py", content: "print(1)" },
        { path: "X.py", content: "print(2)" },
      ],
      consent: true,
    }),
  );
  assert.throws(() =>
    parseAnalysisInput({
      files: [{ path: "x.exe", content: "code" }],
      consent: true,
    }),
  );
  assert.throws(() =>
    parseAnalysisInput({ files: [{ path: "x.py", content: "code" }] }),
  );
  assert.throws(() =>
    parseAnalysisInput({
      files: [
        { path: "x.py", content: "a".repeat(defaultLimits.fileBytes + 1) },
      ],
      consent: true,
    }),
  );
  assert.equal(getLimits({ BUG_MATE_MAX_FILES: "99999" }).maxFiles, 60);
  assert.equal(getLimits({ BUG_MATE_MAX_FILES: "2" }).maxFiles, 2);
});
test("known secrets are redacted from source and error data", () => {
  const secret = "sk-" + "a".repeat(30);
  const raw = `api_key = "${secret}"\npassword="super-secret"`;
  const redacted = redactSecrets(raw);
  assert.ok(redacted.count >= 2);
  assert.ok(!redacted.text.includes(secret));
  const value = parseAnalysisInput({
    files: [{ path: "x.py", content: raw }],
    error: `Authorization: Bearer ${"b".repeat(30)}`,
    consent: true,
  });
  assert.ok(value.files[0].redacted);
  assert.ok(!value.error.includes("b".repeat(30)));
  assert.ok(value.warnings.length);
});
test("ZIP safely selects mixed-language sources and project configuration, excludes dependencies and binary", async () => {
  const zip = makeZip([
    { name: "a.py", content: "print(1)" },
    { name: "b.ts", content: "const x: number = 1;" },
    { name: "tsconfig.json", content: "{}" },
    { name: "node_modules/a.js", content: "alert(1)" },
    { name: ".env", content: "secret" },
    { name: "image.py", content: "\0\0" },
  ]);
  const result = await inspectZip(zip);
  assert.equal(result.files.length, 3);
  assert.equal(result.files[0].language, "python");
  assert.equal(result.files[1].language, "typescript");
  assert.equal(result.files[2].language, null);
  assert.equal(result.warnings.length, 3);
});
test("ZIP rejects malformed archives, traversal, absolute paths, links, special entries, encryption and duplicate paths", async () => {
  await assert.rejects(() => inspectZip(Buffer.from("invalid")));
  for (const entry of [
    { name: "../evil.py" },
    { name: "/evil.py" },
    { name: "C:/evil.py" },
    { name: "a\\evil.py" },
    { name: "link.py", mode: 0xa1ff },
    { name: "device.py", mode: 0x21a4 },
    { name: "secret.py", encrypted: true },
  ])
    await assert.rejects(() => inspectZip(makeZip([entry])));
  await assert.rejects(() =>
    inspectZip(makeZip([{ name: "x.py" }, { name: "X.py" }])),
  );
});
test("ZIP enforces compressed, entry, per-file, and extracted-total limits", async () => {
  const zip = makeZip([
    { name: "a.py", content: "print(1)" },
    { name: "b.py", content: "print(2)" },
  ]);
  for (const custom of [
    { uploadBytes: 10 },
    { maxEntries: 1 },
    { maxFiles: 1 },
    { fileBytes: 2 },
    { totalBytes: 9 },
  ])
    await assert.rejects(() =>
      inspectZip(zip, { ...defaultLimits, ...custom }),
    );
  await assert.rejects(() =>
    inspectZip(
      makeZip([{ name: "x.py", declaredSize: defaultLimits.totalBytes + 1 }]),
    ),
  );
});
for (const f of debuggingFixtures)
  test(`TEST MOCK ONLY: validates ${f.language} report and derived patch`, () => {
    const result = finalizeReport(
      mockAIReport(f),
      input(f),
      "test-mock",
      "fixture",
    );
    assert.equal(result.patches.length, 1);
    assert.equal(result.language, f.language);
    assert.ok(result.patches[0].diff.includes(`a/${f.path}`));
    assert.equal(
      result.patches[0].corrected,
      f.original.replace(f.oldText, f.newText),
    );
    assert.ok(!result.verification.status.includes("TEST_VERIFIED"));
    assert.equal(
      result.verification.status,
      ["javascript", "typescript"].includes(f.language)
        ? "STATIC_CHECK_PASSED"
        : "VERIFICATION_UNAVAILABLE",
    );
  });
test("schema rejects malformed reports and model-authored verification", () => {
  assert.equal(aiReportSchema.safeParse({}).success, false);
  assert.equal(
    aiReportSchema.safeParse({
      ...mockAIReport(),
      verification: { status: "TEST_VERIFIED" },
    }).success,
    false,
  );
  assert.throws(() =>
    finalizeReport({ errorSummary: "no" }, input(), "mock", "fixture"),
  );
});
test("patch validation rejects arbitrary files, ambiguous or missing context, duplicate changes, no-op changes and secret-bearing files", () => {
  for (const patch of [
    { path: "../evil.ts" },
    { path: "not-submitted.ts" },
    { oldText: "not present" },
    { newText: debuggingFixtures[4].oldText },
    { newText: "\0bad" },
  ]) {
    const raw = mockAIReport();
    raw.changes[0] = { ...raw.changes[0], ...patch };
    assert.throws(() => finalizeReport(raw, input(), "mock", "fixture"));
  }
  const duplicate = mockAIReport();
  duplicate.changes.push(duplicate.changes[0]);
  assert.throws(() => finalizeReport(duplicate, input(), "mock", "fixture"));
  const ambiguous = input();
  ambiguous.files[0].content += ambiguous.files[0].content;
  assert.throws(() =>
    finalizeReport(mockAIReport(), ambiguous, "mock", "fixture"),
  );
  const redacted = input();
  redacted.files[0].redacted = true;
  assert.throws(() =>
    finalizeReport(mockAIReport(), redacted, "mock", "fixture"),
  );
  const line = mockAIReport();
  line.relatedFiles[0].lines = [999];
  assert.throws(() => finalizeReport(line, input(), "mock", "fixture"));
});
test("static checks detect syntax failure and cannot produce TEST_VERIFIED or certify other languages", () => {
  const bad = staticCheck("x.ts", "const x = ;", "typescript");
  assert.equal(bad.status, "STATIC_CHECK_FAILED");
  const good = staticCheck("x.ts", "const x: number = 1;", "typescript");
  assert.equal(good.status, "STATIC_CHECK_PASSED");
  const unavailable = staticCheck("x.py", "broken python", "python");
  assert.equal(unavailable.status, "VERIFICATION_UNAVAILABLE");
  assert.equal(
    combineVerification([good, unavailable]).status,
    "VERIFICATION_UNAVAILABLE",
  );
  assert.equal(combineVerification([bad, good]).status, "STATIC_CHECK_FAILED");
  assert.equal(combineVerification([]).status, "NOT_TESTED");
});
test("API returns safe validation, consent, configuration, origin and auth errors", async () => {
  const handler = createAnalyzeHandler(() => createProvider({}), {
    NODE_ENV: "test",
  });
  for (const [body, status] of [
    [{}, 400],
    [{ files: [{ path: "x.py", content: "print(1)" }], consent: true }, 503],
  ] as const) {
    const response = await handler(request(body));
    assert.equal(response.status, status);
    assert.ok((await response.json()).error.code);
  }
  const badJson = new Request("http://localhost/api/analyze", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{",
  });
  assert.equal((await handler(badJson)).status, 400);
  const cross = await handler(request({}, { origin: "https://evil.test" }));
  assert.equal(cross.status, 403);
  const secure = createAnalyzeHandler(() => createProvider({}), {
    NODE_ENV: "production",
    BUG_MATE_ACCESS_TOKEN: "test-token",
  });
  assert.equal((await secure(request({}))).status, 401);
  assert.throws(() => checkAccess(request({}), { NODE_ENV: "production" }));
  const tooBig = new Request("http://localhost", {
    method: "POST",
    body: "abc",
  });
  await assert.rejects(() => readBoundedBody(tooBig, 2));
});
test("API success integrates mocked provider only in tests; invalid provider report yields 502", async () => {
  const f = debuggingFixtures[4];
  const body = {
    files: [{ path: f.path, content: f.original }],
    consent: true,
  };
  const provider = {
    name: "test-mock",
    model: "fixture",
    analyze: async () => mockAIReport(),
  };
  const response = await createAnalyzeHandler(() => provider, {
    NODE_ENV: "test",
  })(request(body));
  assert.equal(response.status, 200);
  const result = await response.json();
  assert.equal(result.report.provider, "test-mock");
  assert.equal(result.report.verification.status, "STATIC_CHECK_PASSED");
  const bad = await createAnalyzeHandler(
    () => ({ ...provider, analyze: async () => ({}) }),
    { NODE_ENV: "test" },
  )(request(body));
  assert.equal(bad.status, 502);
  assert.equal(bad.headers.get("cache-control"), "no-store");
});
test("OpenAI adapter uses strict structured output, no tools, no storage; maps auth, quota, malformed and refusal errors", async () => {
  let sent: Record<string, unknown> = {};
  const adapter = new OpenAIProvider(
    "test-only-not-a-key",
    "test-model",
    async (_url, options) => {
      sent = JSON.parse(String(options?.body));
      return Response.json({
        status: "completed",
        output: [
          {
            type: "message",
            content: [
              { type: "output_text", text: JSON.stringify(mockAIReport()) },
            ],
          },
        ],
      });
    },
  );
  const result = await adapter.analyze(input());
  assert.deepEqual(result, mockAIReport());
  assert.equal(sent.store, false);
  assert.equal(sent.tools, undefined);
  assert.ok((sent.text as { format: { strict: boolean } }).format.strict);
  for (const status of [401, 403, 429, 500]) {
    const failed = new OpenAIProvider(
      "test-only",
      "test",
      async () => new Response("{}", { status }),
    );
    await assert.rejects(
      () => failed.analyze(input()),
      (error: unknown) =>
        error instanceof Error && !error.message.includes("test-only"),
    );
  }
  const malformed = new OpenAIProvider("test", "test", async () =>
    Response.json({ status: "completed", output: [] }),
  );
  await assert.rejects(() => malformed.analyze(input()));
  const refusal = new OpenAIProvider("test", "test", async () =>
    Response.json({
      status: "completed",
      output: [{ type: "message", content: [{ type: "refusal" }] }],
    }),
  );
  await assert.rejects(() => refusal.analyze(input()));
  const abort = new AbortController();
  abort.abort();
  const aborted = new OpenAIProvider("test", "test", async () => {
    throw new Error("aborted");
  });
  await assert.rejects(
    () => aborted.analyze(input(), abort.signal),
    /cancelled|timed out/,
  );
});

test("ZIP rejects compression bombs and checksum corruption; normal deflate works", async () => {
  await assert.rejects(() =>
    inspectZip(
      makeZip([{ name: "bomb.py", content: "a".repeat(10000), deflate: true }]),
    ),
  );
  const clean = makeZip([
    { name: "x.py", content: "print(123)", deflate: true },
  ]);
  assert.equal((await inspectZip(clean)).files.length, 1);
  const corrupt = makeZip([{ name: "x.py", content: "print(123)" }]);
  corrupt[34] ^= 1;
  await assert.rejects(() => inspectZip(corrupt));
});
test("declaration-only syntax checker failures remain unavailable, never verified", () => {
  assert.equal(
    staticCheck("x.d.ts", "declare const x: string;", "typescript").status,
    "VERIFICATION_UNAVAILABLE",
  );
});
test("instance budget rejects repeated analysis attempts without calling a provider", async () => {
  let calls = 0;
  const provider = {
    name: "test-mock",
    model: "fixture",
    analyze: async () => {
      calls++;
      return mockAIReport();
    },
  };
  const handler = createAnalyzeHandler(() => provider, { NODE_ENV: "test" });
  const f = debuggingFixtures[4];
  const body = {
    files: [{ path: f.path, content: f.original }],
    consent: true,
  };
  for (let i = 0; i < 10; i++)
    assert.equal((await handler(request(body))).status, 200);
  assert.equal((await handler(request(body))).status, 429);
  assert.equal(calls, 10);
});
