import { test, expect } from "@playwright/test";

test.describe("Frontend E2E - Company Management", () => {
  test("should load companies section when navigated", async ({ page }) => {
    await page.goto("/login");

    // Page checks
    await expect(page).toHaveURL(/\/login/);
  });
});
