const { test, expect } = require('@playwright/test');
const { pathToFileURL } = require('node:url');
const path = require('node:path');

const url = new URL('selector-golf/index.html',
  process.env.CSS_FUN_URL || pathToFileURL(path.resolve(__dirname, '../site/')).href + '/').href;

test('Selector Golf checks both greens and scores UTF-8 bytes', async ({ page }) => {
  await page.goto(url);
  const shot = page.getByLabel('Your selector');
  const status = page.locator('#sg-result');
  await shot.fill('[');
  await expect(status).toHaveText('Invalid selector.');
  await shot.fill('⛳');
  await expect(page.locator('#sg-bytes')).toHaveText('3 bytes');
  await shot.fill('b, i');
  await expect(status).toHaveText('0 missed · 7 extra');
  await shot.fill('b, p:first-child i:first-child');
  await expect(status).toHaveText('0 missed · 1 extra');
  await expect(page.locator('#sg-forward')).toBeHidden();
  await shot.fill('p b');
  await expect(status).toHaveText('Both greens! 2 over par.');
  await shot.fill('b');
  await expect(page.locator('#sg-best')).toHaveText('1 B');
  await shot.fill('p b');
  await shot.press('Enter');
  await page.getByRole('button', { name: 'Previous hole' }).click();
  await expect(shot).toHaveValue('p b');
  await expect(page.locator('#sg-best')).toHaveText('1 B');
  if (await page.evaluate(() => { try { return !!localStorage.length; } catch { return false; } })) {
    await page.reload();
    await expect(page.locator('#sg-best')).toHaveText('1 B');
  }
});

test('Selector Golf plays all nine holes and fits the narrowest screen', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(url);
  for (let i = 1; i <= 9; i++) {
    await page.getByRole('button', { name: 'Hint' }).click();
    await page.getByRole('button', { name: 'Show a solution' }).click();
    const solution = await page.locator('#sg-tip code').innerText();
    await page.getByLabel('Your selector').fill(solution);
    await expect(page.locator('#sg-result')).toHaveText('Both greens! On par.');
    await expect(page.locator('#sg-progress')).toContainText(i + '/9');
    for (const width of [320, 821, 1280]) {
      await page.setViewportSize({ width, height: 780 });
      const fits = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth &&
        [...document.querySelectorAll('.sg-row')].every(row => row.scrollWidth <= row.clientWidth + 1));
      expect(fits, 'Hole ' + i + ' at ' + width + 'px').toBeTruthy();
    }
    if (i === 5) {
      await page.getByLabel('Your selector').fill('i:nth-child(2n)');
      await expect(page.locator('#sg-result')).toHaveText('Both greens! 2 under par.');
    }
    await page.locator('#sg-forward').click();
  }
  await expect(page.locator('#sg-card tbody')).toBeVisible();
  await expect(page.locator('#sg-progress')).toContainText('bytes');
  expect(errors).toEqual([]);
});
