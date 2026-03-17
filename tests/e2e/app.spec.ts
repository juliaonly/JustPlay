import { expect, test } from '@playwright/test';

test('loads the hub and opens the Keys menu', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('canvas')).toBeVisible();

  await expect
    .poll(async () =>
      page.evaluate(() => window.__JUSTPLAY__?.scene.isActive('main-menu') ?? false),
    )
    .toBe(true);

  await page.locator('canvas').click({
    position: { x: 640, y: 360 },
  });

  await expect
    .poll(async () =>
      page.evaluate(() => window.__JUSTPLAY__?.scene.isActive('keys-menu') ?? false),
    )
    .toBe(true);
});

test('opens the Adventure class menu from the hub', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('canvas')).toBeVisible();

  await expect
    .poll(async () =>
      page.evaluate(() => window.__JUSTPLAY__?.scene.isActive('main-menu') ?? false),
    )
    .toBe(true);

  await page.locator('canvas').click({
    position: { x: 640, y: 440 },
  });

  await expect
    .poll(async () =>
      page.evaluate(() => window.__JUSTPLAY__?.scene.isActive('adventure-menu') ?? false),
    )
    .toBe(true);
});
