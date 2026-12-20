const { test, expect } = require('@playwright/test');
const { pathToFileURL } = require('node:url');
const path = require('node:path');

const url = new URL('chain-reaction/index.html',
  process.env.CSS_FUN_URL || pathToFileURL(path.resolve(__dirname, '../site/')).href + '/').href;

test('Chain Reaction removes matches together and solves seven levels', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(url);
  const input = page.locator('#cr-input');
  const step = page.locator('#cr-step');
  const status = page.locator('#cr-status');
  const boards = [
    [1, 1, 1], [1, 1, 1], [4, 2, 1], [1, 1, 1], [2, 2, 1], [2, 2, 2], [1, 1, 1, 1, 1, 1],
  ];
  for (const [index, rounds] of boards.entries()) {
    await expect(page.locator('#cr-level')).toHaveText('Level ' + (index + 1) + ' / 7');
    await page.click('#cr-hint');
    await page.click('#cr-show');
    await input.fill(await page.innerText('#cr-clue code'));
    const keep = await page.locator('.cr-tile.safe').count();
    for (const hits of rounds) {
      await expect(page.locator('.cr-tile.marked')).toHaveCount(hits);
      await step.click();
    }
    await expect(page.locator('.cr-tile')).toHaveCount(keep);
    await expect(status).toHaveText('Cleared in ' + rounds.length + ' rounds! On par.' + (index === 6 ? ' All seven levels solved!' : ''));
    await expect(step).toBeDisabled();
    await expect(page.locator('#cr-best')).toContainText((index + 1) + '/7 solved');
    await page.click('#cr-advance');
  }
  await expect(input).toHaveValue('b+i');
  await expect(page.locator('#cr-best')).toHaveText('Best 3 B · 7/7 solved');
  for (let i = 0; i < 4; i++) await page.click('#cr-next');
  await input.fill('b+i,b+s');
  for (let i = 0; i < 3; i++) await step.click();
  await expect(status).toContainText('Under par!');
  await expect(page.locator('#cr-best')).toContainText('Best 7 B');
  expect(errors).toEqual([]);
});

test('Chain Reaction stops on hazards, stalled and short reactions, and can replay', async ({ page }) => {
  await page.goto(url);
  const input = page.locator('#cr-input');
  const status = page.locator('#cr-status');
  await input.fill('[');
  await expect(status).toContainText('Invalid selector');
  await input.fill('*');
  await expect(status).toContainText('would remove a shield');
  await expect(page.locator('#cr-step')).toBeDisabled();
  await input.fill('i');
  await page.click('#cr-step');
  await expect(status).toContainText('Too fast');
  await input.fill('i+i');
  await page.click('#cr-step');
  await expect(status).toContainText('bolts remain');
  await input.fill('b+*');
  await page.click('#cr-run');
  await expect(status).toContainText('Stopped before round 4');
  await expect(page.locator('#cr-advance')).toBeHidden();
  await input.fill('b+i');
  await page.click('#cr-run');
  await expect(status).toContainText('Cleared in 3 rounds');
  await page.click('#cr-run');
  await expect(page.locator('#cr-run')).toHaveText('Pause');
  await page.click('#cr-reset');
  await expect(page.locator('.cr-tile')).toHaveCount(5);
  await expect(page.locator('#cr-run')).toHaveText('Run');
});

test('Chain Reaction fits the widest level on a phone', async ({ page }) => {
  await page.goto(url);
  for (let i = 0; i < 4; i++) await page.click('#cr-next');
  await page.click('#cr-hint');
  await page.click('#cr-show');
  for (const width of [320, 390, 660, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect(await page.locator('#cr-board').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  }
});
