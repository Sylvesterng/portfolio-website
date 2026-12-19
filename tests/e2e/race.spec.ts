import { expect, test, type Page } from '@playwright/test';
import { site } from '../../src/site.ts';

const before = (page: Page) => page.locator('[data-lane="before"]');
const after = (page: Page) => page.locator('[data-lane="after"]');
const time = (page: Page, lane: 'before' | 'after') =>
  page.locator(`[data-lane="${lane}"] [data-time]`);
const replay = (page: Page) =>
  page.getByRole('button', { name: 'Replay' }).evaluate((b: HTMLElement) => b.click());

/** Opens the page, lets autoplay begin, then freezes time so tests never wait for real. */
async function openWithFrozenClock(page: Page) {
  await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') });
  await page.goto('./');
  await expect(before(page)).toHaveAttribute('data-state', 'loading');
  await page.clock.pauseAt(new Date('2026-01-01T01:00:00Z'));
}

test('after finishes first, then before', async ({ page }) => {
  await openWithFrozenClock(page);
  await replay(page);
  await page.clock.runFor(1500);
  await expect(after(page)).toHaveAttribute('data-state', 'done');
  await expect(time(page, 'after')).toHaveText('1.0s');
  await expect(before(page)).toHaveAttribute('data-state', 'loading');
  await page.clock.runFor(4000);
  await expect(before(page)).toHaveAttribute('data-state', 'done');
  await expect(time(page, 'before')).toHaveText('5.0s');
  await expect(time(page, 'after')).toHaveText('1.0s');
});

test('replay mid-race restarts both timers', async ({ page }) => {
  await openWithFrozenClock(page);
  await replay(page);
  await page.clock.runFor(3000);
  await replay(page);
  await page.clock.runFor(500);
  await expect(after(page)).toHaveAttribute('data-state', 'loading');
  await page.clock.runFor(1000);
  const shown = parseFloat((await time(page, 'before').textContent()) ?? '');
  expect(shown).toBeGreaterThanOrEqual(1.3);
  expect(shown).toBeLessThanOrEqual(1.6);
  await page.clock.runFor(5000);
  await expect(time(page, 'before')).toHaveText('5.0s');
  await expect(time(page, 'after')).toHaveText('1.0s');
});

test('reduced motion does not autoplay, but replay works', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  await page.waitForTimeout(400);
  // Read once. A retrying check would also pass after an unwanted autoplay had finished.
  expect(await before(page).getAttribute('data-state')).toBe('done');
  expect(await time(page, 'before').textContent()).toBe('5.0s');
  await replay(page);
  await expect(before(page)).toHaveAttribute('data-state', 'loading');
});

test('stays quiet for screen readers', async ({ page }) => {
  await page.goto('./');
  const race = page.locator('[data-race]');
  await expect(race.locator('output, [aria-live], [role="status"]')).toHaveCount(0);
  await expect(race.getByText(site.proof.spoken)).toHaveCount(1);
  await expect(race.locator('[aria-hidden="true"] [data-time]')).toHaveCount(2);
  await expect(race.locator('[aria-hidden="true"] .rooms')).toHaveCount(2);
});

test('opening leaves room for the next section on a laptop', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 680 });
  await page.goto('./');
  const opening = await page.locator('[data-opening]').boundingBox();
  expect(opening!.y + opening!.height).toBeLessThanOrEqual(520);
  await expect(page.getByRole('heading', { name: 'How the wait went away' })).toBeInViewport();
});

test('"five-second" never splits across two lines', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  for (const path of ['./', './work/softwell/']) {
    await page.goto(path);
    const word = page.getByText('five-second', { exact: true });
    const lines = await word.evaluate((el) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      return new Set([...range.getClientRects()].map((r) => r.top)).size;
    });
    expect(lines, path).toBe(1);
  }
});

test('grids have two rows on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('./');
  const tops = await before(page)
    .locator('.rooms i:visible')
    .evaluateAll((rooms) => new Set(rooms.map((r) => r.getBoundingClientRect().top)).size);
  expect(tops).toBe(2);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('shows the finished result and no replay button', async ({ page }) => {
    await page.goto('./');
    await expect(time(page, 'before')).toHaveText('5.0s');
    await expect(time(page, 'after')).toHaveText('1.0s');
    await expect(page.getByRole('button', { name: 'Replay' })).toHaveCount(0);
  });
});
