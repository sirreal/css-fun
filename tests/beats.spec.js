const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const { test } = require('@playwright/test');
const url = new URL('beat-selector/index.html',
  process.env.CSS_FUN_URL || pathToFileURL(path.resolve(__dirname, '../site/')).href + '/').href;

test('Beat Selector plays and scores every rhythm', async ({ page }) => {
    page.setDefaultTimeout(3500);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('request', r => { if (!r.url().startsWith('file:') && new URL(r.url()).origin !== new URL(url).origin) errors.push(r.url()); });
    await page.goto(url);
    const button = name => page.getByRole('button', { name, exact: true }).click();
    const fill = (i,s) => page.locator('.editor input').nth(i).fill(s);
    assert.equal(await page.locator('.hit').count(), 4);
    await button('Play');
    await page.waitForSelector('#tags .on');
    await button('Target');
    assert.equal(await page.getAttribute('#target', 'aria-pressed'), 'true');
    await page.locator('#tempo').press('ArrowRight');
    assert.equal(await page.innerText('#bpm'), '105');
    await button('Yours');
    await button('Stop');
    await fill(0,'*');
    assert.equal(await page.locator('.extra').count(), 12);
    await fill(0,'[');
    assert.equal(await page.locator('[aria-invalid=true]').count(), 1);
    await button('Reset loop');
    assert.equal(await page.locator('.hit').count(), 4);
    for (let i = 0; i < 3; i++) {
      for (const [j, drum] of ['Kick','Snare','Hi-hat'].entries()) {
        await button(drum + ' hint');
        await button('Show selector');
        const answer = await page.innerText('#body code');
        await button('Close');
        await fill(j, answer);
      }
      assert.match(await page.innerText('#feedback'), /On par/, 'loop ' + (i+1));
      assert.equal(await page.locator('.want:not(.hit),.extra').count(), 0);
      for (const width of [320,360,580,581,768,881,1024,1280]) {
        await page.setViewportSize({ width, height: 780 });
        const fits = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth &&
          Array.from(document.querySelectorAll('.row,.panel,.steps,.editor')).every(el => el.scrollWidth <= el.clientWidth+1));
        assert.ok(fits, 'overflow at ' + width);
      }
      if (i === 0) {
        await fill(0,'s, b');
        assert.match(await page.innerText('#feedback'), /over par/);
        await page.click('#next');
        await page.click('#prev');
        assert.equal(await page.locator('.editor input').first().inputValue(), 's, b');
        await fill(0, 'b,s');
        await fill(2, 'b+i+i,s+i+i');
        assert.match(await page.innerText('#feedback'), /5 bytes under par/);
      }
      await page.click('#advance');
    }
    assert.match(await page.innerText('#body'), /Total /);
    if (await page.evaluate(() => {try{return !!localStorage.length}catch{return false}})) {
      await page.reload();
      assert.match(await page.innerText('#best'), /Solved 3\/3/);
    }
    assert.deepEqual(errors, []);
});
