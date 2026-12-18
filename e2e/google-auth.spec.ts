import { expect, test } from "@playwright/test";

test.describe("Google sign-in entry", () => {
  test("login page renders the account entry without errors", async ({ page }) => {
    const response = await page.goto("/login");
    expect(response?.status()).toBe(200);
    await expect(
      page.getByRole("heading", { name: "Sync your learning." }),
    ).toBeVisible();
  });

  test("google start route fails cleanly when not configured", async ({ request }) => {
    const response = await request.get("/api/auth/google", { maxRedirects: 0 });
    expect([302, 307]).toContain(response.status());
    expect(response.headers()["location"]).toContain("/login?error=google_unavailable");
  });
});
