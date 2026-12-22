const { test, expect } = require('@playwright/test');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const base = process.env.CSS_FUN_URL || pathToFileURL(path.resolve(__dirname,'../site/')).href+'/';

test('home page links to six games and tracks progress', async ({page}) => {
  const errors = [];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
  await page.goto(new URL('index.html',base).href);
  await expect(page.locator('#tally')).toHaveText('0 / 43 solved');
  await expect(page.locator('.card')).toHaveCount(6);
  async function checkPage() {
    const home = page.getByRole('link',{name:'sirre.al',exact:true});
    await expect(home).toBeVisible();
    await expect(home).toHaveAttribute('href','https://sirre.al/');
    const github = page.locator('footer').getByRole('link',{name:'GitHub'});
    await expect(github).toBeVisible();
    await expect(github).toHaveAttribute('href','https://github.com/sirreal/css-fun');
    await expect(github).toHaveText('GitHub');
    await expect(github.locator('img[aria-hidden=true]')).toHaveJSProperty('naturalWidth',16);
    await expect(page.getByRole('link',{name:'Made with Spacefast'})).toHaveAttribute('href','https://spacefast.com/');
    for (const width of [320,375,768,958,1280]){
      await page.setViewportSize({width,height:820});
      const fits = await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth);
      expect(fits,page.url()+' at '+width).toBeTruthy();
    }
  }
  await checkPage();
  for(let i=0;i<6;i++){
    const card=page.locator('.card').nth(i);
    const name=await card.locator('h2').innerText();
    await card.click();
    await expect(page.locator('h1')).toHaveText(name);
    await checkPage();
    if(name==='Counterexample')await page.fill('#source','<p><hr><p>');
    await page.getByRole('link',{name:'All games'}).click();
    await expect(page.locator('.card')).toHaveCount(6);
  }
  if (new URL(base).protocol!=='file:') await expect(page.locator('#tally')).toHaveText('1 / 43 solved');
  expect(errors).toEqual([]);
});
