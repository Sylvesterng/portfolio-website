import { expect, test } from '@playwright/test';

test('home links to the Softwell story', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('link', { name: 'Read the full story' }).click();
  await expect(page).toHaveURL(/\/portfolio-website\/work\/softwell\/$/);
  await expect(page.getByRole('heading', { level: 2 })).toHaveText([
    'The problem',
    'What I did',
    'The result',
    'What else I built',
  ]);
});

test('only featured projects have pages', async ({ request }) => {
  for (const id of ['propbot', 'unisphere', 'mathmind']) {
    expect((await request.get(`./projects/${id}/`)).status(), id).toBe(200);
  }
  expect((await request.get('./projects/klccc/')).status()).toBe(404);
});

test('team projects say so, unknown ones stay silent', async ({ page }) => {
  await page.goto('./projects/unisphere/');
  await expect(page.getByText('Team project')).toBeVisible();
  await page.goto('./projects/propbot/');
  await expect(page.locator('main')).not.toContainText(/team|solo/i);
});

test('video loads only after a click', async ({ page }) => {
  const youtube: string[] = [];
  page.on('request', (r) => {
    if (/youtube|youtu\.be|ytimg/.test(new URL(r.url()).hostname)) youtube.push(r.url());
  });
  await page.route(/youtube/, (route) => route.abort());
  await page.goto('./projects/unisphere/');
  await page.waitForLoadState('networkidle');
  expect(youtube).toEqual([]);

  await page.getByRole('link', { name: 'Watch demo' }).click();
  const frame = page.locator('iframe');
  await expect(frame).toHaveCount(1);
  await expect(frame).toHaveAttribute('src', /youtube-nocookie\.com\/embed\/domUbFc7RoU/);
  await expect(frame).toHaveAttribute('title', 'UniSphere demo video');
});

test('long hyphenated titles and wide pictures fit a small phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('./work/softwell/');
  await page.locator('h1 span').evaluate((el) => (el.textContent = 'Machine-learning-recommendation-based'));
  await page.locator('.text').evaluate((el) => {
    const img = document.createElement('img');
    img.src = "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='1600' height='900'/>";
    el.append(img);
    return img.decode();
  });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('project pages lead back to all projects', async ({ page }) => {
  await page.goto('./projects/mathmind/');
  await page.getByRole('link', { name: 'See all projects' }).click();
  await expect(page).toHaveURL(/\/portfolio-website\/#projects$/);
});
