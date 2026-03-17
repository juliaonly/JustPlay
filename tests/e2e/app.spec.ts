import { expect, test } from '@playwright/test';

test('loads the main menu and opens level select', async ({ page }) => {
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
      page.evaluate(() => window.__JUSTPLAY__?.scene.isActive('level-select') ?? false),
    )
    .toBe(true);
});
