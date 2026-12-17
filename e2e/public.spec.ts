import { expect, test } from "@playwright/test";

test.describe("failed action recovery", () => {
  test.use({ serviceWorkers: "block" });
  test("a failed login request shows the retry control and restores the form", async ({ page }) => {
    await page.goto("/");
    await page.locator("[name=email]").fill("outage@example.test");
    await page.locator("[name=password]").fill("Synthetic-password!");
    await page.route("**/", async route => {
      if (route.request().method() === "POST") {
        await route.fulfill({ status: 503, contentType: "text/plain", body: "Synthetic outage" });
      } else {
        await route.continue();
      }
    });
    await page.getByRole("button", { name: "Masuk", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Terjadi kesalahan" })).toBeVisible();
    await page.getByRole("button", { name: "Coba lagi" }).click();
    await expect(page.getByRole("button", { name: "Masuk", exact: true })).toBeVisible();
  });
});

test("login and registration fit the viewport and expose the account controls", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('[name="email"]')).toBeInViewport();
  await expect(page.getByRole("button", { name: "Masuk", exact: true })).toBeVisible();
  await page.locator('a[href="/register"]').click();
  await expect(page.locator('[name="fullName"]')).toBeVisible();
  await expect(page.getByRole("button", { name: "Daftar", exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole("button", { name: "Daftar", exact: true }).click();
  await expect(page.locator('input:invalid').first()).toBeFocused();
});

test("expired confirmation redirect surfaces an accessible error banner without overflow or console errors", async ({ page }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.goto("/?auth_error=confirm");
  await expect(page.getByText(/Tautan verifikasi tidak valid atau sudah kedaluwarsa/i)).toBeVisible();

  for (const size of [
    { width: 360, height: 800 },
    { width: 768, height: 1024 },
    { width: 1280, height: 800 },
  ]) {
    await page.setViewportSize(size);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  expect(pageErrors).toEqual([]);
});

test("anonymous role routes return to the login form", async ({ page }) => {
  for (const path of ["/dashboard", "/worker/dashboard", "/supplier", "/admin"]) {
    await page.goto(path);
    await expect(page).toHaveURL("/");
    await expect(page.locator('[name="password"]')).toBeVisible();
  }
});

test("offline navigation serves the fallback and reconnecting restores login", async ({ page, context }) => {
  await page.goto("/");
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  const offline = await page.goto("/dashboard");
  expect(offline?.fromServiceWorker()).toBe(true);
  expect(offline?.status()).toBe(503);
  await expect(page.getByRole("heading", { name: "Tidak ada koneksi" })).toBeVisible();
  await context.setOffline(false);
  await page.getByRole("link", { name: /Kembali/ }).click();
  await expect(page.locator('[name="email"]')).toBeVisible();
});
