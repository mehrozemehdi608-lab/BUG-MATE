import test from "node:test";
import assert from "node:assert/strict";
import { createAnalyzeHandler } from "../src/services/ai/handler.ts";
import { debuggingFixtures, mockAIReport } from "./fixtures/debugging.ts";

const fixture = debuggingFixtures[4];
function request(url: string, headers: Record<string, string>) {
  return new Request(url, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify({
      files: [{ path: fixture.path, content: fixture.original }],
      consent: true,
    }),
  });
}
function setup(env: Record<string, string> = { NODE_ENV: "development" }) {
  let calls = 0;
  const handler = createAnalyzeHandler(
    () => ({
      name: "test-mock",
      model: "fixture",
      analyze: async () => {
        calls++;
        return mockAIReport();
      },
    }),
    env,
  );
  return { handler, calls: () => calls };
}
for (const host of ["localhost:3000", "127.0.0.1:3000"])
  test(`same-origin ${host} succeeds with a mocked provider despite Next dev URL normalization`, async () => {
    const { handler, calls } = setup();
    const result = await handler(
      request("http://localhost:3000/api/analyze", {
        host,
        origin: `http://${host}`,
      }),
    );
    assert.equal(result.status, 200);
    assert.equal((await result.json()).report.provider, "test-mock");
    assert.equal(calls(), 1);
  });
test("malicious, mismatched, malformed and forwarded origins cannot contact a provider", async () => {
  const cases: Record<string, string>[] = [
    { host: "127.0.0.1:3000", origin: "https://evil.test" },
    { host: "127.0.0.1:3000", origin: "http://localhost:3000" },
    { host: "localhost:3000", origin: "http://127.0.0.1:3000" },
    { host: "127.0.0.1:4000", origin: "http://127.0.0.1:4000" },
    { host: "evil.test:3000", origin: "http://evil.test:3000" },
    { host: "127.0.0.1:3000@evil.test", origin: "http://evil.test" },
    { host: "127.0.0.1:3000", origin: "null" },
    {
      host: "localhost:3000",
      origin: "https://evil.test",
      "x-forwarded-host": "evil.test",
      "x-forwarded-proto": "https",
    },
  ];
  for (const headers of cases) {
    const { handler, calls } = setup();
    const result = await handler(
      request("http://localhost:3000/api/analyze", headers),
    );
    assert.equal(result.status, 403);
    assert.equal((await result.json()).error.code, "ORIGIN_DENIED");
    assert.equal(calls(), 0);
  }
});
test("development loopback origin fix preserves bearer-token enforcement", async () => {
  for (const authorization of [
    undefined,
    "Bearer wrong",
    "Bearer test-only-token",
  ]) {
    const { handler, calls } = setup({
      NODE_ENV: "development",
      BUG_MATE_ACCESS_TOKEN: "test-only-token",
    });
    const result = await handler(
      request("http://localhost:3000/api/analyze", {
        host: "127.0.0.1:3000",
        origin: "http://127.0.0.1:3000",
        ...(authorization ? { authorization } : {}),
      }),
    );
    assert.equal(
      result.status,
      authorization === "Bearer test-only-token" ? 200 : 401,
    );
    assert.equal(calls(), authorization === "Bearer test-only-token" ? 1 : 0);
  }
});
test("production requires exact URL/Host/Origin and a configured valid token, ignoring forwarded claims", async () => {
  for (const [host, origin, expected] of [
    ["bug-mate.vercel.app", "https://bug-mate.vercel.app", 200],
    ["bug-mate.vercel.app", "https://evil.test", 403],
    ["evil.test", "https://evil.test", 403],
    ["127.0.0.1:3000", "http://127.0.0.1:3000", 403],
  ] as const) {
    const { handler, calls } = setup({
      NODE_ENV: "production",
      BUG_MATE_ACCESS_TOKEN: "test-only-token",
    });
    const result = await handler(
      request("https://bug-mate.vercel.app/api/analyze", {
        host,
        origin,
        authorization: "Bearer test-only-token",
        "x-forwarded-host": "evil.test",
        "x-forwarded-proto": "http",
      }),
    );
    assert.equal(result.status, expected);
    assert.equal(calls(), expected === 200 ? 1 : 0);
  }
  const missing = setup({ NODE_ENV: "production" });
  assert.equal(
    (
      await missing.handler(
        request("https://bug-mate.vercel.app/api/analyze", {
          host: "bug-mate.vercel.app",
          origin: "https://bug-mate.vercel.app",
        }),
      )
    ).status,
    503,
  );
  assert.equal(missing.calls(), 0);
});
