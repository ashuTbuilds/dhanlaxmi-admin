import { expect, test } from "@playwright/test";

test.describe("Stage 1 Admin Shell & Security", () => {
  test("unauthenticated /admin redirects to /admin/login and sets noindex + security headers", async ({
    request,
  }) => {
    const res = await request.get("/admin", { maxRedirects: 0 });
    expect([302, 307]).toContain(res.status());
    expect(res.headers()["location"]).toContain("/admin/login");
    expect(res.headers()["x-robots-tag"]).toContain("noindex");
    expect(res.headers()["x-frame-options"]).toBe("DENY");
  });

  test("/api/version and /api/health return valid JSON without exposing secrets", async ({
    request,
  }) => {
    const vRes = await request.get("/api/version");
    expect(vRes.status()).toBe(200);
    const vJson = await vRes.json();
    expect(vJson.appName).toBe("Dhanlaxmi Admin");
    expect(typeof vJson.commit).toBe("string");

    const hRes = await request.get("/api/health");
    expect(hRes.status()).toBe(200);
    const hText = await hRes.text();
    expect(hText).not.toContain("eyJ");
    const hJson = JSON.parse(hText);
    expect(hJson.ok).toBe(true);
    expect(hJson.envConfigured.SUPABASE_SERVICE_ROLE_KEY).toBe(true);
  });

  test("/robots.txt disallows indexing", async ({ request }) => {
    const res = await request.get("/robots.txt");
    expect(res.status()).toBe(200);
    const body = await res.text();
    expect(body).toContain("Disallow: /");
  });

  test("login page renders cleanly at 390px and 1440px in light and dark mode with zero console errors", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") {
        consoleErrors.push(msg.text());
      }
    });

    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto("/admin/login", { waitUntil: "networkidle" });
      await expect(page.getByText("Super Admin Sign In")).toBeVisible();
      await expect(page.getByLabel("Admin Email")).toBeVisible();
      await expect(page.getByLabel("Password")).toBeVisible();

      if (process.env.CAPTURE_SCREENSHOTS === "1") {
        await page.screenshot({
          path: `/Users/tripathiashutosh1999icloude.com/.gemini/antigravity/brain/da051e97-50d1-449c-99d6-90aeb7bf418f/stage1_login_${width}_light.png`,
          fullPage: true,
        });
      }

      // Test validation message on empty submit
      await page.getByRole("button", { name: "Continue to MFA" }).click();
      await expect(page.getByText("Enter a valid admin email address.")).toBeVisible();

      // Toggle dark mode and verify class flips
      await page.getByRole("button", { name: /Switch to dark mode/i }).click();
      const hasDark = await page.evaluate(() =>
        document.documentElement.classList.contains("dark")
      );
      expect(hasDark).toBe(true);
      await page.waitForTimeout(250);

      if (process.env.CAPTURE_SCREENSHOTS === "1") {
        await page.screenshot({
          path: `/Users/tripathiashutosh1999icloude.com/.gemini/antigravity/brain/da051e97-50d1-449c-99d6-90aeb7bf418f/stage1_login_${width}_dark.png`,
          fullPage: true,
        });
      }

      await page.getByRole("button", { name: /Switch to light mode/i }).click();
    }

    expect(consoleErrors).toEqual([]);
  });
});
