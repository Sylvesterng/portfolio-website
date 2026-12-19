import { expect, test } from '@playwright/test';

const LIGHT = 'rgb(243, 245, 253)';
const DARK = 'rgb(12, 17, 40)';

for (const [colorScheme, color] of [['light', LIGHT], ['dark', DARK]] as const) {
  test(`follows the system theme: ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await page.goto('./');
    await expect(page.locator('body')).toHaveCSS('background-color', color);
  });
}

test('remembers a chosen theme on the next page', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('./');
  await page.getByRole('button', { name: 'Dark mode' }).click();
  await page.goto('./no-such-page/');
  await expect(page.getByRole('heading', { name: "This page doesn't exist." })).toBeVisible();
  await expect(page.locator('body')).toHaveCSS('background-color', DARK);
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark');
  await expect(page.getByRole('button', { name: 'Light mode' })).toBeVisible();
});

const storageProblems = {
  junk: () => localStorage.setItem('theme', 'banana'),
  blocked: () =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('blocked');
      },
    }),
};
for (const [name, setup] of Object.entries(storageProblems)) {
  test(`survives ${name} storage`, async ({ page }) => {
    const errors: Error[] = [];
    page.on('pageerror', (e) => errors.push(e));
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.addInitScript(setup);
    await page.goto('./');
    await expect(page.locator('body')).toHaveCSS('background-color', DARK);
    await page.getByRole('button', { name: 'Light mode' }).click();
    await expect(page.locator('body')).toHaveCSS('background-color', LIGHT);
    expect(errors).toEqual([]);
  });
}

for (const width of [375, 320]) {
  test(`phone menu reaches every section at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    await page.goto('./');
    const menu = page.locator('header summary');
    const home = page.getByRole('link', { name: 'SN', exact: true });
    const [a, b] = [await menu.boundingBox(), await home.boundingBox()];
    expect(Math.abs(a!.y - b!.y)).toBeLessThanOrEqual(10);

    await menu.click();
    const header = page.locator('header');
    for (const name of ['Projects', 'About', 'Contact', 'Resume']) {
      await expect(header.getByRole('link', { name, exact: true })).toBeVisible();
    }
    await expect(header.getByRole('button', { name: /mode$/ })).toBeVisible();

    await header.getByRole('link', { name: 'Projects', exact: true }).click();
    await expect(header.getByRole('link', { name: 'Projects', exact: true })).toBeHidden();
  });
}

test('head tags', async ({ page }) => {
  await page.goto('./');
  await expect(page).toHaveTitle(/Sylvester Ng Jun Hong/);
  const content = (selector: string) => page.locator(selector).getAttribute('content');
  expect(await content('meta[name="description"]')).toBeTruthy();
  expect(await content('meta[property="og:title"]')).toBeTruthy();
  expect(await content('meta[property="og:description"]')).toBeTruthy();
  expect(await content('meta[property="og:image"]')).toBe(
    'https://sylvesterng.github.io/portfolio-website/og.png',
  );
  expect(await page.locator('link[rel="canonical"]').getAttribute('href')).toBe(
    'https://sylvesterng.github.io/portfolio-website/',
  );
});

test('resume keeps its address', async ({ request }) => {
  expect((await request.get('./resume.pdf')).status()).toBe(200);
});
