import { test, expect } from "@playwright/test";

test.describe("Frontend E2E - Login Flow", () => {
  test("should display login form and elements", async ({ page }) => {
    await page.goto("/login");

    await expect(page.locator("h2")).toContainText("Welcome Back");
    await expect(page.getByPlaceholder("Enter your email")).toBeVisible();
    await expect(page.getByPlaceholder("Enter your password")).toBeVisible();
    await expect(page.getByRole("button", { name: "Login" })).toBeVisible();
  });

  test("should show validation error for empty input submission", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: "Login" }).click();

    await expect(page.getByText("Email is required")).toBeVisible();
    await expect(page.getByText("Password is required")).toBeVisible();
  });
});
