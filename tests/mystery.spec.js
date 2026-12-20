const { expect, test } = require('@playwright/test');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const base = process.env.CSS_FUN_URL || pathToFileURL(path.resolve(__dirname, '../site/')).href + '/';
const url = new URL('guess-the-selector/index.html', base).href;

test('edits the row, rejects syntax errors and finds a counterexample', async ({ page }) => {
  await page.goto(url);
  const cards = page.locator('.sample');
  const lit = page.locator('.secret.lit');
  const guess = page.locator('#guess');
  await expect(lit).toHaveCount(3);
  await page.locator('.face').first().press('Space');
  await expect(lit).toHaveCount(2);
  await page.locator('#less').click();
  await expect(cards).toHaveCount(4);
  await page.locator('#more').click();
  await expect(cards).toHaveCount(5);
  await page.locator('#reset').click();
  await guess.fill(':nth-child(');
  await expect(page.locator('#check')).toBeDisabled();
  await guess.fill(':nth-child(odd)');
  await guess.press('Enter');
  await expect(cards).toHaveCount(1);
  await expect(page.locator('.disagree')).toHaveCount(1);
  await page.locator('#undo').click();
  await expect(cards).toHaveCount(5);
  await guess.fill('div > b');
  await page.locator('#check').click();
  await expect(page.locator('#report')).toContainText('1,364 rows match');
  await page.locator('#advance').click();
  await expect(lit).toHaveCount(3);
  await page.locator('.star').first().click();
  await expect(lit).toHaveCount(2);
  await page.locator('#back').click();
  await expect(guess).toHaveValue('div > b');
});

test('solves all mysteries at phone and desktop widths', async ({ page }) => {
  await page.goto(url);
  const selectors = ['b', '.star', 'b+i', ':nth-child(2n)', 'i~b', ':has(+.star)', ':nth-of-type(2)', ':nth-last-child(1 of .star)'];
  for (const [i, selector] of selectors.entries()) {
    await page.setViewportSize({width:i % 2 ? 320 : 1100, height:780});
    await page.locator('#hint').click();
    await page.locator('#reveal').click();
    await expect(page.locator('#clue code')).toBeVisible();
    await page.locator('#guess').fill(selector);
    await page.locator('#check').click();
    await expect(page.locator('#report')).toContainText('1,364 rows match');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
    if (i < selectors.length - 1) await page.locator('#advance').click();
  }
  await expect(page.locator('#report')).toContainText('solved every puzzle');
});
