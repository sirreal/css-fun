const { test, expect } = require('@playwright/test');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const base = process.env.CSS_FUN_URL || pathToFileURL(path.resolve(__dirname,'../site/')).href+'/';

test('Counterexample shows parsed elements, accepts alternatives and measures HTML', async ({page})=>{
  await page.goto(new URL('counterexample/index.html',base).href);
  await page.fill('#source','<p><div></div><p>');
  await expect(page.locator('#status')).toContainText('over par');
  await page.fill('#source','<p><br><p>');
  await expect(page.locator('#next')).toBeHidden();
  await page.click('#reset');
  for(let i=0;i<8;i++){
    await expect(page.locator('#next')).toBeHidden();
    await page.click('#hint');
    await page.click('#tip button');
    await page.fill('#source',await page.innerText('#tip code'));
    await expect(page.locator('#status')).toContainText('On par');
    if(i===6)await expect(page.locator('#nodes')).toContainText('<tbody>');
    if(i<7) await page.click('#next');
  }
  await expect(page.locator('#next')).toHaveText('All games →');
});

test('Specificity checks order, budget, target sets and pseudo-classes',async ({page})=>{
  await page.goto(new URL('specificity/index.html',base).href);
  await page.locator('#tiles button').filter({hasText:'#ace'}).click();
  await expect(page.locator('#status')).toContainText('Over the limit');
  await page.click('#reset');
  const answers = [['b'],['.hat'],['b','.pink',':where(.hat)'],[':where(#ace)'],[':nth-child(odd)'],['b',':has(+i)'],[':is(b,#ace)'],['b',':is(b,#ace)',':where(.hat)']];
  for(let i=0;i<answers.length;i++){
    await expect(page.locator('#next')).toBeHidden();
    for(const part of answers[i])await page.locator('#tiles button').filter({has:page.getByText(part,{exact:true})}).click();
    await expect(page.locator('#status')).toContainText('won');
    if(i<7)await page.click('#next');
  }
  await expect(page.locator('#next')).toHaveText('All games →');
});
