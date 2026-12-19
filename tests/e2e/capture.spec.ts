// Not a test: "npm run capture" remakes the picture shown when someone shares a link to the site.
import { test } from '@playwright/test';

test('link preview image', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1200, height: 630 });
  await page.goto('./');
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: 'public/og.png' });
});
