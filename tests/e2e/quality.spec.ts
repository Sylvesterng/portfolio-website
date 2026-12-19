import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const NOT_FOUND = './no-such-page/';
const pages = {
  home: './',
  softwell: './work/softwell/',
  propbot: './projects/propbot/',
  unisphere: './projects/unisphere/',
  mathmind: './projects/mathmind/',
  'not found': NOT_FOUND,
};

test.beforeEach(({ page }) => page.emulateMedia({ reducedMotion: 'reduce' }));

for (const [name, path] of Object.entries(pages)) {
  for (const colorScheme of ['light', 'dark'] as const) {
    test(`accessibility: ${name}, ${colorScheme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
      await page.goto(path);
      const { violations } = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze();
      expect(violations.map((v) => ({ id: v.id, at: v.nodes.map((n) => n.target) }))).toEqual([]);
    });

    test(`keyboard focus: ${name}, ${colorScheme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
      await page.goto(path);
      const total = await page.evaluate(
        () =>
          [...document.querySelectorAll('a[href], button, input, textarea, summary')].filter((e) =>
            e.checkVisibility(),
          ).length,
      );
      const seen = new Set<string>();
      for (let i = 0; i < total; i += 1) {
        await page.keyboard.press('Tab');
        const focus = await page.evaluate(() => {
          const rgb = (c: string) => c.match(/[\d.]+/g)!.map(Number);
          const luminance = (c: number[]) => {
            const [r, g, b] = c.slice(0, 3).map((v) => {
              const s = v / 255;
              return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
            });
            return 0.2126 * r + 0.7152 * g + 0.0722 * b;
          };
          const el = document.activeElement!;
          // The outline sits outside the element, so compare it with what is behind the parent.
          let behind = el.parentElement;
          while (behind && (rgb(getComputedStyle(behind).backgroundColor)[3] ?? 1) < 1) {
            behind = behind.parentElement;
          }
          const style = getComputedStyle(el);
          const a = luminance(rgb(style.outlineColor));
          const b = luminance(rgb(getComputedStyle(behind ?? document.body).backgroundColor));
          const all = [...document.querySelectorAll('*')];
          return {
            id: `${all.indexOf(el)} ${el.textContent?.trim().slice(0, 30) || el.getAttribute('name')}`,
            visible: style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) >= 2,
            contrast: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05),
          };
        });
        expect(focus.visible, `${focus.id} has an outline`).toBe(true);
        expect(focus.contrast, `${focus.id} outline contrast`).toBeGreaterThanOrEqual(3);
        seen.add(focus.id);
      }
      expect(seen.size, 'every control can be reached').toBe(total);
    });
  }

  test(`layout: ${name}`, async ({ page }) => {
    await page.goto(path);
    for (const width of [320, 375, 768, 1024, 1366]) {
      await page.setViewportSize({ width, height: 800 });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        `no sideways scroll at ${width}px`,
      ).toBeLessThanOrEqual(width);
    }
    await page.setViewportSize({ width: 375, height: 800 });
    await page.locator('header summary').click();
    const small = await page.evaluate(() =>
      [...document.querySelectorAll('a, button, summary, input, textarea')]
        .filter((e) => e.checkVisibility() && !e.closest('p'))
        .map((e) => ({
          text: e.textContent?.trim() || e.getAttribute('name'),
          height: e.getBoundingClientRect().height,
        }))
        .filter((e) => e.height < 43.5),
    );
    expect(small, 'everything tappable is at least 44px tall').toEqual([]);
  });

  test(`links, console and wording: ${name}`, async ({ page, request }) => {
    const errors: string[] = [];
    const fonts: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      const expected = path === NOT_FOUND && m.text().includes('404');
      if (m.type() === 'error' && !expected) errors.push(m.text());
    });
    page.on('request', (r) => {
      if (/fonts\.(googleapis|gstatic)\.com/.test(r.url())) fonts.push(r.url());
    });
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    expect(errors).toEqual([]);
    expect(fonts).toEqual([]);

    const html = (await page.content()).toLowerCase();
    for (const word of ['seeking', '60123456789', 'passionate']) expect(html).not.toContain(word);

    await expect(page).toHaveTitle(/.+/);
    expect(
      await page.locator('meta[name="description"]').getAttribute('content'),
    ).toBeTruthy();

    const links = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLAnchorElement>('a[href]')]
        .map((a) => a.href)
        .filter((href) => href.startsWith(location.origin)),
    );
    for (const href of new Set(links)) {
      const url = new URL(href);
      expect(url.pathname).toMatch(/^\/portfolio-website\//);
      if (url.hash === '#main') continue;
      const reply = await request.get(url.origin + url.pathname);
      expect(reply.status(), href).toBe(200);
      if (url.hash) expect(await reply.text(), href).toContain(`id="${url.hash.slice(1)}"`);
    }
  });
}

test('link preview image exists', async ({ request }) => {
  expect((await request.get('./og.png')).status()).toBe(200);
});
