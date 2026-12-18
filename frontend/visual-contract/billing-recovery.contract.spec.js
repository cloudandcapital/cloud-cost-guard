const { test, expect } = require('@playwright/test');
const path = require('node:path');

async function selectExampleFiles(page) {
  for (const period of ['current', 'previous']) {
    const input = page.locator('#' + period + '-files');
    await expect(input).toBeEnabled();
    await input.setInputFiles(path.join(__dirname, '../public/billing', period + '-example.csv'));
  }
}

for (const sample of [true, false]) {
  test((sample ? 'Example' : 'Selected files') + ' can retry a failed engine request without sending a bill', async ({ page }) => {
    const unexpected = [];
    let attempts = 0;
    page.on('request', request => {
      if (request.method() !== 'GET' || /\/api\/|anthropic|posthog/.test(request.url())) unexpected.push(request.method());
    });
    await page.route('**/billing-pipeline/runtime/pyodide.asm.wasm', route => {
      attempts++;
      return attempts === 1 ? route.fulfill({ status: 503, body: 'Unavailable' }) : route.continue();
    });
    await page.goto('/');
    if (!sample) await selectExampleFiles(page);
    const start = page.getByRole('button', { name: sample ? 'Try an example' : 'Review my bill', exact: true });
    await start.click();
    const warning = page.getByRole('alert');
    await expect(warning).toContainText('analysis tools couldn’t load', { timeout: 10000 });
    await expect(warning).not.toContainText(/smaller|fewer CSV|shorter period/);
    if (!sample) await expect(warning).toContainText('files are still selected');
    await expect(page.getByTestId('billing-report')).toHaveCount(0);
    expect(attempts).toBe(1);
    await start.click();
    await expect(page.getByTestId('billing-net-total')).toHaveText('$1,310.13');
    await expect(page.getByTestId('billing-comparison')).toContainText('$313.53');
    expect(attempts).toBe(2);
    expect(unexpected).toEqual([]);
  });
}

test('Long local Lumen replies have a keyboard-accessible conversation and preserve focus', async ({ page }) => {
  await page.goto('/');
  await selectExampleFiles(page);
  await page.getByRole('button', { name: 'Review my bill', exact: true }).click();
  const trigger = page.getByTestId('lumen-trigger');
  await trigger.click();
  const input = page.getByLabel('Ask Lumen about your uploaded report');
  await page.getByRole('button', { name: 'Summarize my spending', exact: true }).click();
  await expect(input).toBeFocused();
  const history = page.getByRole('region', { name: 'Lumen conversation' });
  for (const question of ['What changed?', 'Why did Managed database increase?', 'What changed?']) {
    await input.fill(question);
    await input.press('Enter');
  }
  await expect(history).toContainText('$313.53');
  await expect.poll(() => history.evaluate(el => el.scrollTop)).toBeGreaterThan(0);
  await input.press('Shift+Tab');
  await expect(history).toBeFocused();
  const before = await history.evaluate(el => el.scrollTop);
  await history.press('PageUp');
  await expect.poll(() => history.evaluate(el => el.scrollTop)).toBeLessThan(before);
  await history.press('Tab');
  await expect(input).toBeFocused();
  await page.getByRole('button', { name: 'New chat' }).click();
  await expect(input).toBeFocused();
  await expect(history).not.toContainText('$313.53');
  await input.press('Escape');
  await expect(trigger).toBeFocused();
});
