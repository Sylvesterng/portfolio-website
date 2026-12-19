import { expect, test } from '@playwright/test';

test('featured projects are in order and the first card is widest', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('./');
  const cards = page.locator('#projects article');
  await expect(cards.getByRole('heading')).toHaveText(['Propbot', 'UniSphere', 'MathMind']);
  const widths = await cards.evaluateAll((all) => all.map((c) => c.getBoundingClientRect().width));
  expect(widths[0]).toBeGreaterThan(widths[1]);
  expect(widths[0]).toBeGreaterThan(widths[2]);
});

test('filters show the right projects and counts', async ({ page }) => {
  await page.goto('./');
  const more = page.locator('#more');
  const buttons = more.getByRole('button');
  const visible = more.locator('li:visible h3');
  await expect(buttons).toHaveText(['All 5', 'Web 1', 'AI and data 1', 'Desktop 3']);
  await expect(visible).toHaveCount(5);

  await more.getByRole('button', { name: 'Desktop 3' }).click();
  await expect(visible).toHaveText([
    'Automotive Service Center',
    'Hostel Fees Payment',
    'KLCCC Transaction System',
  ]);
  await expect(more.locator('button[aria-pressed="true"]')).toHaveText(['Desktop 3']);
  await expect(more.getByRole('status')).toHaveText('3 projects shown');

  await more.getByRole('button', { name: 'Web 1' }).click();
  await expect(more.getByRole('status')).toHaveText('1 project shown');

  await more.getByRole('button', { name: 'All 5' }).click();
  await expect(visible).toHaveCount(5);
});

test('no dead links', async ({ page }) => {
  await page.goto('./');
  const hrefs = await page
    .locator('#projects a, #more a')
    .evaluateAll((links) => links.map((a) => a.getAttribute('href')));
  expect(hrefs.length).toBeGreaterThan(0);
  for (const href of hrefs) expect(href).toMatch(/^(https:\/\/|\/portfolio-website\/)/);
  const hostel = page.locator('#more li', { hasText: 'Hostel Fees Payment' });
  await expect(hostel).toHaveCount(1);
  await expect(hostel.getByRole('link')).toHaveCount(0);
});

test('long titles and tool lists wrap on a small phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('./');
  await page.evaluate(() => {
    for (const section of ['#projects', '#more']) {
      document.querySelector(`${section} h3`)!.textContent = 'W'.repeat(80);
      document.querySelector(`${section} [data-tools]`)!.textContent = Array(15)
        .fill('JavaScript')
        .join(', ');
    }
  });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('lists everything and hides the filters', async ({ page }) => {
    await page.goto('./');
    await expect(page.locator('#more li:visible')).toHaveCount(5);
    await expect(page.locator('#more').getByRole('button')).toHaveCount(0);
  });
});
