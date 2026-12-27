import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const PAGE = '/en/episodes/message-queues';

/** Last events and outcomes of each recording, as a reader sees them. */
const EXPERIMENTS = [
  { name: 'One stall', steps: 5, customers: 5 },
  { name: 'Three stalls', steps: 4, customers: 9 },
  { name: 'Prefetch 1', steps: 4, customers: 10 },
  { name: 'Prefetch 5', steps: 4, customers: 10 },
  { name: 'A stall goes dark', steps: 5, customers: 6 },
];

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const eventsOf = (page: Page) => page.getByRole('region', { name: 'Events' }).getByRole('listitem');

/** Opens the page with steps that settle at once, so that tests need not wait for the animation. */
async function openSettled(page: Page) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(PAGE);
  await expect(button(page, 'Next')).toBeVisible();
}

test('replays the recording with scene, events, state and code in step', async ({ page }) => {
  const external: string[] = [];
  page.on('request', (request) => {
    if (new URL(request.url()).hostname !== '127.0.0.1') external.push(request.url());
  });
  await page.goto(PAGE);
  const events = eventsOf(page);
  const highlighted = page.locator('.line[data-active]');

  await expect(events.last()).toContainText('topology.declared');
  await expect(highlighted.filter({ hasText: 'Declaring is idempotent' })).toHaveCount(1);

  await button(page, 'Next').click();
  await expect(page.getByRole('heading', { name: 'A customer walks in' })).toBeVisible();
  await expect(events.last()).toContainText('message.processing.started customer-1');
  await expect(page.getByTestId('customer-1')).toHaveAttribute('data-place', 'checkout');
  // The step is about publishing, so the settled step shows that code.
  await expect(page.getByLabel('File')).toHaveValue('src/producer.ts');

  await button(page, 'Previous').click();
  await expect(page.getByTestId('customer-1')).toHaveCount(0);
  await expect(events.last()).toContainText('topology.declared');

  expect(external).toEqual([]);
});

for (const { name, steps, customers } of EXPERIMENTS) {
  test(`tells "${name}" to its recorded end`, async ({ page }) => {
    await openSettled(page);
    await page.getByRole('radio', { name }).check({ force: true });
    await expect(page.getByText(`Step 1 of ${steps}`)).toBeVisible();
    for (let step = 1; step < steps; step++) await button(page, 'Next').click();

    await expect(button(page, 'Next')).toBeDisabled();
    await expect(page.locator('.customer[data-place=done]')).toHaveCount(customers);
    await expect(page.getByTestId('observed')).toContainText('Ready0Unacknowledged0');
    await expect(page.locator('.narrative')).not.toContainText(/[{}]|undefined|NaN/);

    await button(page, 'Restart').click();
    await expect(page.locator('.customer')).toHaveCount(0);
  });
}

test('shows the crash, the redelivery and the second charge', async ({ page }) => {
  await openSettled(page);
  await page.getByRole('radio', { name: 'A stall goes dark' }).check({ force: true });
  await button(page, 'Next').click();
  await button(page, 'Next').click();
  await expect(page.getByTestId('cashier-1')).toHaveAttribute('data-status', 'crashed');
  await expect(page.locator('[data-sign=alarm]')).toHaveCount(1);

  await button(page, 'Next').click();
  await expect(page.getByTestId('derived')).toContainText('redelivered');

  await button(page, 'Next').click();
  await expect(page.getByTestId('ledger')).toContainText(': 2');
  const chargedTwice = page.locator('.customer').filter({
    has: page.locator('[data-sign=coin]:nth-of-type(2)'),
  });
  await expect(chargedTwice).toHaveCount(1);
});

test('starts a chosen experiment from the beginning', async ({ page }) => {
  await openSettled(page);
  await button(page, 'Next').click();
  await button(page, 'Next').click();
  await expect(page.locator('.customer')).toHaveCount(3);

  await page.getByRole('radio', { name: 'Three stalls' }).check({ force: true });
  await expect(page.getByText('Step 1 of 4')).toBeVisible();
  await expect(page.locator('.stall')).toHaveCount(3);
  await expect(page.locator('.customer')).toHaveCount(0);
});

test('goes to the moment of a selected event, and to a selected step', async ({ page }) => {
  await openSettled(page);
  await page.getByRole('button', { name: /^3\./ }).click();
  await expect(page.getByText('Step 3 of 5')).toBeVisible();

  await eventsOf(page)
    .filter({ hasText: 'message.delivered customer-1' })
    .getByRole('button')
    .click();
  await expect(page.getByText('Step 2 of 5')).toBeVisible();
  await expect(eventsOf(page).last()).toContainText('"redelivered": false');
  await expect(page.locator('.line[data-active]').first()).toBeVisible();
  await expect(page.getByLabel('File')).toHaveValue('src/consumer.ts');
});

test('pauses and resumes', async ({ page }) => {
  await page.goto(PAGE);
  await button(page, 'Pause').click();
  const count = await eventsOf(page).count();
  await page.waitForTimeout(700);
  expect(await eventsOf(page).count()).toBe(count);
  await button(page, 'Play').click();
  await expect(eventsOf(page).last()).toContainText('topology.declared');
});

test('lets readers open other files of the lab', async ({ page }) => {
  await openSettled(page);
  await page.getByLabel('File').selectOption('docker-compose.yml');
  await expect(page.locator('.code pre')).toContainText('rabbitmq:');
});

test('works from the keyboard', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'Safari skips buttons on Tab unless the user turns it on');
  await openSettled(page);
  await page.getByRole('radio', { name: 'One stall' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByText('Step 1 of 4')).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(button(page, 'Next')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByText('Step 2 of 4')).toBeVisible();
});

test('has no accessibility violations that axe can detect', async ({ page }) => {
  await openSettled(page);
  await button(page, 'Next').click();
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(({ id, nodes }) => [id, nodes.map((n) => n.html)])).toEqual([]);
});

test('fits a phone without scrolling sideways', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await openSettled(page);
  await button(page, 'Next').click();
  for (const name of ['Source code', 'Events', 'State']) {
    await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
});

test('draws the scene with images that exist, in whole pixels', async ({ page }) => {
  const art = new Map<string, number>();
  page.on('response', (response) => {
    const { pathname } = new URL(response.url());
    if (pathname.startsWith('/art/')) art.set(pathname, response.status());
  });
  await page.setViewportSize({ width: 800, height: 900 });
  await openSettled(page);
  await button(page, 'Next').click();
  await expect(page.getByTestId('cashier-1')).toHaveAttribute('data-busy');

  await expect.poll(() => art.size).toBeGreaterThanOrEqual(7);
  expect([...new Set(art.values())]).toEqual([200]);
  expect((await page.locator('.stage').boundingBox())?.width).toBe(640);
  await expect(page.getByTestId('customer-1').locator('.adventurer')).toHaveCSS(
    'animation-name',
    'none',
  );
});
