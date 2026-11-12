import { test, expect, type Download } from "@playwright/test";
import { makeZip } from "./fixtures/zip-builder";
import { debuggingFixtures, mockAIReport } from "./fixtures/debugging";
import { parseAnalysisInput } from "../src/lib/engine/input";
import { finalizeReport } from "../src/lib/engine/report";
const ACCESS = process.env.BUG_MATE_TEST_TOKEN ?? "test-only-workspace-token";
async function downloadedText(download: Download) {
  const stream = await download.createReadStream();
  if (!stream) throw new Error("Downloaded file could not be read.");
  const chunks: Buffer[] = [];
  for await (const chunk of stream) chunks.push(Buffer.from(chunk));
  return Buffer.concat(chunks).toString("utf8");
}
async function unlock(page: import("@playwright/test").Page) {
  const field = page.getByLabel("Workspace access token");
  await expect(field).toBeVisible();
  await field.fill(ACCESS);
}
test("landing, dashboard, history filters, demo distinction and theme persistence", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Debug Smarter. Fix Faster." }),
  ).toBeVisible();
  await page
    .getByRole("link", { name: "Start Debugging", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Let’s understand the bug." }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Analyze Bug" }).click();
  await expect(page.getByRole("status")).toContainText("consent");
  await page.getByRole("link", { name: "Overview", exact: true }).click();
  await expect(
    page.getByText("No AI investigations in this session yet.", {
      exact: false,
    }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Investigation History" }).click();
  await page
    .getByRole("textbox", { name: "Search investigations" })
    .fill("missing user");
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await page
    .getByRole("combobox", { name: "Filter language" })
    .selectOption("python");
  await expect(
    page.getByText("No investigations match your filters.", { exact: false }),
  ).toBeVisible();
  await page.getByRole("textbox", { name: "Search investigations" }).fill("");
  await page.getByRole("link", { name: "View Details" }).click();
  await expect(
    page.getByRole("heading", { name: "An empty list breaks the average" }),
  ).toBeVisible();
  await expect(
    page.getByText("No static checks or tests have been run", { exact: false }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Settings", exact: true }).click();
  await expect(
    page.getByText("gemini · gemini-2.5-flash-lite.", { exact: false }),
  ).toBeVisible();
  await expect(
    page.getByText("Set server-side GEMINI_API_KEY", { exact: false }),
  ).toBeVisible();
  await page.getByLabel("Theme preference").selectOption("light");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(page.getByLabel("Theme preference")).toHaveValue("light");
});
test("real upload API, mixed ZIP, invalid files, provider-not-configured error", async ({
  page,
}) => {
  await page.goto("/dashboard/new");
  await expect(page.locator(".monaco-editor").first()).toBeVisible({
    timeout: 30000,
  });
  await expect(page.getByLabel("Workspace access token")).toBeVisible();
  await unlock(page);
  await page.getByLabel("Open source file").setInputFiles({
    name: "example.ts",
    mimeType: "text/plain",
    buffer: Buffer.from("const answer: number = 42;"),
  });
  await expect(page.getByRole("status")).toContainText("Opened 1 validated");
  await expect(page.getByLabel("Language", { exact: true })).toHaveValue(
    "typescript",
  );
  await expect(page.locator(".monaco-editor").first()).toContainText(
    "const answer",
  );
  await page.getByLabel("Open source file").setInputFiles({
    name: "unsafe.exe",
    mimeType: "application/octet-stream",
    buffer: Buffer.from("no"),
  });
  await expect(page.getByRole("status")).toContainText("Choose a Python");
  await page.getByLabel("Open source file").setInputFiles({
    name: "project.zip",
    mimeType: "application/zip",
    buffer: makeZip([
      { name: "a.py", content: "print(1)" },
      { name: "b.ts", content: "const x = 1;" },
    ]),
  });
  await expect(page.getByRole("status")).toContainText("Opened 2 validated");
  await expect(page.getByRole("tab", { name: "a.py python" })).toBeVisible();
  await expect(
    page.getByRole("tab", { name: "b.ts typescript" }),
  ).toBeVisible();
  await page.getByRole("tab", { name: "b.ts typescript" }).click();
  await expect(page.locator(".monaco-editor").first()).toContainText("const x");
  await page.getByLabel("What went wrong?").fill("Example error");
  await page.getByRole("checkbox", { name: "I consent" }).check();
  await page.getByRole("button", { name: "Analyze Bug" }).click();
  await expect(page.getByRole("status")).toContainText(
    "AI provider is not configured",
  );
  await expect(
    page.getByRole("region", { name: "Analysis results" }),
  ).toHaveCount(0);
});
test("TEST MOCK ONLY: results, comparison, downloads and session history lifecycle", async ({
  page,
  context,
}) => {
  const f = debuggingFixtures[4];
  const report = finalizeReport(
    mockAIReport(f),
    parseAnalysisInput({
      files: [{ path: f.path, content: f.original }],
      consent: true,
    }),
    "test-mock",
    "fixture",
  );
  await page.route("**/api/analyze", async (route) => {
    const body = route.request().postDataJSON();
    expect(body.consent).toBe(true);
    await route.fulfill({ json: { report } });
  });
  await page.goto("/dashboard/new");
  await unlock(page);
  await page.getByLabel("Open source file").setInputFiles({
    name: f.path,
    mimeType: "text/plain",
    buffer: Buffer.from(f.original),
  });
  await expect(page.getByRole("status")).toContainText("Opened 1");
  await page.getByRole("checkbox", { name: "I consent" }).check();
  await page.getByRole("button", { name: "Analyze Bug" }).click();
  await expect(
    page.getByRole("region", { name: "Analysis results" }),
  ).toBeVisible();
  await expect(
    page.getByText("TEST MOCK ONLY: this report", { exact: false }),
  ).toBeVisible();
  await expect(page.locator(".monaco-diff-editor")).toBeVisible();
  const download = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Download patch", exact: true })
    .click();
  const patchDownload = await download;
  expect(patchDownload.suggestedFilename()).toContain(".patch");
  expect(await downloadedText(patchDownload)).toBe(
    report.patches.map((patch) => patch.diff).join("\n"),
  );
  const corrected = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download corrected file" }).click();
  const correctedDownload = await corrected;
  expect(correctedDownload.suggestedFilename()).toBe(f.path);
  expect(await downloadedText(correctedDownload)).toBe(
    report.patches[0].corrected,
  );
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.getByRole("button", { name: "Copy corrected code" }).click();
  await expect(
    page.getByRole("region", { name: "Analysis results" }).getByRole("status"),
  ).toHaveText("Corrected code copied.");
  // Windows converts LF to CRLF through the native clipboard. Normalize only
  // that representation; preserve indentation, blank lines, and final newlines.
  const clipboardText = await page.evaluate(() =>
    navigator.clipboard.readText(),
  );
  expect(clipboardText.replace(/\r\n/g, "\n")).toBe(
    report.patches[0].corrected.replace(/\r\n/g, "\n"),
  );
  await page.getByRole("link", { name: "Investigation History" }).click();
  await page.getByRole("checkbox", { name: "Show samples" }).uncheck();
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await page.getByRole("link", { name: "View Details" }).click();
  await expect(
    page.getByRole("region", { name: "Analysis results" }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("region", { name: "Analysis results" }),
  ).toBeVisible();
  const isolated = await context.browser()!.newContext();
  const other = await isolated.newPage();
  await other.goto(`/dashboard/results?id=${report.id}`);
  await expect(
    other.getByRole("heading", {
      name: "Report not available in this session.",
    }),
  ).toBeVisible();
  await isolated.close();
  await page.getByRole("link", { name: "Investigation History" }).click();
  await page.getByRole("button", { name: "Clear session history" }).click();
  await expect(page.getByRole("status")).toContainText("cleared");
  await expect(page.locator("tbody tr")).toHaveCount(2);
});
test("real API rejects unauthenticated, unsafe and unconsented requests", async ({
  request,
}) => {
  const body = {
    files: [{ path: "x.py", content: "print(1)" }],
    consent: true,
  };
  const missing = await request.post("/api/analyze", { data: body });
  expect(missing.status()).toBe(401);
  const bad = await request.post("/api/analyze", {
    headers: { Authorization: `Bearer ${ACCESS}` },
    data: { ...body, files: [{ path: "../evil.py", content: "print(1)" }] },
  });
  expect(bad.status()).toBe(400);
  const consent = await request.post("/api/analyze", {
    headers: { Authorization: `Bearer ${ACCESS}` },
    data: { files: body.files },
  });
  expect(consent.status()).toBe(400);
  const zip = await request.post("/api/upload", {
    headers: { Authorization: `Bearer ${ACCESS}` },
    multipart: {
      file: {
        name: "bad.zip",
        mimeType: "application/zip",
        buffer: makeZip([{ name: "../bad.py" }]),
      },
    },
  });
  expect(zip.status()).toBe(400);
});
for (const route of [
  "/",
  "/dashboard",
  "/dashboard/new",
  "/dashboard/history",
  "/dashboard/settings",
  "/dashboard/results",
  "/dashboard/investigations/sample-python",
])
  test(`mobile layout ${route}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(route);
    await expect(page.locator("h1")).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
  });
