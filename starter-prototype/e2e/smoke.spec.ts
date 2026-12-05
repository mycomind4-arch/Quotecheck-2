import { expect, test } from "@playwright/test";

test("starter renders its server-rendered home page", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle("MyComind App");
  await expect(
    page.getByRole("heading", { name: "MyComind App" }),
  ).toBeVisible();
  await expect(
    page.getByText("TanStack Start application shell loaded"),
  ).toBeVisible();
});
