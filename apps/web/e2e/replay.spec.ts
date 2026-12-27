import { expect, test } from '@playwright/test';

test('replays the recording with scene, events, state and code in step', async ({ page }) => {
  const external: string[] = [];
  page.on('request', (request) => {
    if (new URL(request.url()).hostname !== '127.0.0.1') external.push(request.url());
  });
  await page.goto('/en/episodes/message-queues');
  const events = page.getByRole('region', { name: 'Events' }).getByRole('listitem');
  const highlighted = page.locator('.line[data-active]');

  await expect(events.last()).toContainText('topology.declared');
  await expect(highlighted.filter({ hasText: 'Declaring is idempotent' })).toHaveCount(1);

  await page.getByRole('button', { name: 'Next' }).click();
  await expect(events.last()).toContainText('message.processing.started customer-1');
  await expect(page.getByTestId('customer-1')).toHaveAttribute('data-place', 'checkout');
  await expect(page.getByLabel('File')).toHaveValue('src/consumer.ts');
  await expect(highlighted.filter({ hasText: 'async function checkOut' })).toHaveCount(1);

  await page.getByRole('button', { name: 'Previous' }).click();
  await expect(page.getByTestId('customer-1')).toHaveCount(0);
  await expect(events.last()).toContainText('topology.declared');

  expect(external).toEqual([]);
});

test('reaches the recorded outcome and can restart', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/en/episodes/message-queues');
  for (let step = 1; step < 5; step++) await page.getByRole('button', { name: 'Next' }).click();

  await expect(page.locator('.customer[data-place=done]')).toHaveCount(5);
  await expect(page.getByTestId('observed')).toContainText('0 ready, 0 unacknowledged');

  await page.getByRole('button', { name: 'Restart' }).click();
  await expect(page.locator('.customer')).toHaveCount(0);
});

test('draws the scene with images that exist, in whole pixels', async ({ page }) => {
  const art = new Map<string, number>();
  page.on('response', (response) => {
    const { pathname } = new URL(response.url());
    if (pathname.startsWith('/art/')) art.set(pathname, response.status());
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 800, height: 900 });
  await page.goto('/en/episodes/message-queues');
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.getByTestId('cashier-1')).toHaveAttribute('data-busy');

  await expect.poll(() => art.size).toBeGreaterThanOrEqual(7);
  expect([...new Set(art.values())]).toEqual([200]);
  expect((await page.locator('.stage').boundingBox())?.width).toBe(640);
  await expect(page.getByTestId('customer-1').locator('.adventurer')).toHaveCSS(
    'animation-name',
    'none',
  );
});
