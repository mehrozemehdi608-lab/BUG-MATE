import { test, expect } from "@playwright/test";
test("landing, dashboard, filters and sample reports", async ({ page }) => {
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
  await expect(page.getByRole("status")).toContainText("Phase 2");
  await page.getByRole("link", { name: "Overview", exact: true }).click();
  await expect(
    page.getByText("Demo workspace", { exact: false }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Investigation History" }).click();
  await page
    .getByRole("textbox", { name: "Search investigations" })
    .fill("missing user");
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await page
    .getByRole("combobox", { name: "Filter language" })
    .selectOption("python");
  await expect(page.getByText("No sample investigations match")).toBeVisible();
  await page.getByRole("textbox", { name: "Search investigations" }).fill("");
  await page.getByRole("link", { name: "View Details" }).click();
  await expect(
    page.getByRole("heading", { name: "An empty list breaks the average" }),
  ).toBeVisible();
  await expect(
    page.getByText("No static checks or tests have been run", { exact: false }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Settings", exact: true }).click();
  await page.getByLabel("Theme preference").selectOption("light");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(page.getByLabel("Theme preference")).toHaveValue("light");
});
test("local Monaco editor, source files and restrictions", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", (r) => {
    if (r.method() === "POST") requests.push(r.url());
  });
  await page.goto("/dashboard/new");
  await expect(page.locator(".monaco-editor").first()).toBeVisible({
    timeout: 30000,
  });
  await page.getByLabel("Open source file").setInputFiles({
    name: "example.ts",
    mimeType: "text/plain",
    buffer: Buffer.from("const answer: number = 42;"),
  });
  await expect(page.getByRole("status")).toContainText("opened locally");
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
    buffer: Buffer.from("zip"),
  });
  await expect(page.getByRole("status")).toContainText(
    "ZIP processing is planned",
  );
  await page.getByLabel("What went wrong?").fill("Example stack trace");
  await page.getByRole("button", { name: "Analyze Bug" }).click();
  await expect(page.getByRole("status")).toContainText("has not been analyzed");
  expect(requests).toEqual([]);
});
for (const route of [
  "/",
  "/dashboard",
  "/dashboard/new",
  "/dashboard/history",
  "/dashboard/settings",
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
