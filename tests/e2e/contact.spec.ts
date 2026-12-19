import { expect, test, type Page, type Route } from '@playwright/test';

// Every test here intercepts FormSubmit. No real message is ever sent.
const FORM = 'https://formsubmit.co/**';
const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
const FAILED =
  "That didn't send. Your message is still here, or email me at sylvesterng9955@gmail.com.";

async function fillForm(page: Page) {
  await page.getByLabel('Your name').fill('Test Person');
  await page.getByLabel('Your email').fill('test@example.com');
  await page.getByLabel('Subject').fill('Hello');
  await page.getByLabel('Message').fill('A test message.');
}
const send = (page: Page) => page.getByRole('button', { name: 'Send message' });

test('about shows the right facts', async ({ page }) => {
  await page.goto('./');
  const about = page.locator('#about');
  for (const text of [
    'CGPA 4.0 so far',
    'CGPA 3.87',
    'Red Hat System Administration',
    'Antah Juta',
  ]) {
    await expect(about).toContainText(text);
  }
  await expect(about).not.toContainText(/3\.86|SPM/);
});

test('phone link dials the number shown', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('link', { name: '+60 10-943 7156' })).toHaveAttribute(
    'href',
    'tel:+60109437156',
  );
});

test('photo is small and described', async ({ page, request }) => {
  await page.goto('./');
  const photo = page.getByRole('img', { name: 'Sylvester Ng Jun Hong' });
  await expect(photo).toHaveAttribute('width', /\d+/);
  await expect(photo).toHaveAttribute('height', /\d+/);
  const sources = await photo.evaluate((img: HTMLImageElement) => [
    img.src,
    ...img.srcset.split(',').map((s) => new URL(s.trim().split(' ')[0], location.href).href),
  ]);
  for (const src of sources) {
    const body = await (await request.get(src)).body();
    expect(body.length, src).toBeLessThanOrEqual(40 * 1024);
  }
});

test('form success clears the fields', async ({ page }) => {
  let sent: Record<string, string> = {};
  await page.route(FORM, (route) => {
    sent = route.request().postDataJSON();
    return route.fulfill({ headers: cors, json: { success: 'true' } });
  });
  await page.goto('./');
  // Screen readers only announce a result if its container was already on the page.
  await expect(page.locator('#contact').getByRole('status')).toHaveCount(1);
  await fillForm(page);
  await send(page).click();
  await expect(page.locator('#contact').getByRole('status')).toHaveText(
    "Message sent. I'll get back to you soon.",
  );
  await expect(page.getByLabel('Message')).toHaveValue('');
  expect(sent).toMatchObject({
    name: 'Test Person',
    email: 'test@example.com',
    _subject: 'Hello',
    message: 'A test message.',
    _honey: '',
    _captcha: 'false',
  });
});

const failures: Record<string, (route: Route) => Promise<void>> = {
  'a 200 that says it failed': (r) => r.fulfill({ headers: cors, json: { success: 'false' } }),
  'a server error': (r) => r.fulfill({ status: 500, headers: cors, body: 'oops' }),
  'a dropped connection': (r) => r.abort(),
};
for (const [name, reply] of Object.entries(failures)) {
  test(`form keeps the text after ${name}`, async ({ page }) => {
    await page.route(FORM, reply);
    await page.goto('./');
    await fillForm(page);
    await send(page).click();
    await expect(page.locator('#contact').getByRole('status')).toHaveText(FAILED);
    await expect(page.getByLabel('Message')).toHaveValue('A test message.');
    await expect(send(page)).toBeEnabled();
  });
}

test('form cannot be sent twice', async ({ page }) => {
  let posts = 0;
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route(FORM, async (route) => {
    if (route.request().method() === 'POST') posts += 1;
    await held;
    await route.fulfill({ headers: cors, json: { success: 'true' } });
  });
  await page.goto('./');
  await fillForm(page);
  await send(page).click();
  await expect(page.getByRole('button', { name: 'Sending' })).toBeDisabled();
  await page.locator('#contact form').evaluate((form: HTMLFormElement) => form.requestSubmit());
  release();
  await expect(page.locator('#contact').getByRole('status')).toContainText('Message sent');
  expect(posts).toBe(1);
});

test('copy email', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('./');
  await page.getByRole('button', { name: 'Copy email' }).click();
  await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    'sylvesterng9955@gmail.com',
  );
});
