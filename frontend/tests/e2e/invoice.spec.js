import { test, expect } from "@playwright/test";

test.describe("Frontend E2E - Invoice Documents", () => {
  test("should render login page prior to accessing documents route", async ({ page }) => {
    await page.goto("/documents");
    await expect(page).toHaveURL(/\/login/);
  });
});
