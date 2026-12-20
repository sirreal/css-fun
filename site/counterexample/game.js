'use strict';
const levels = [
  ['Mind the gap','p + p','p ~ p','<p><p>','<p><hr><p>','Separate the paragraphs with a sibling. A horizontal rule closes a paragraph.'],
  ['Family tree','div b','div > b','<div><b>','<div><i><b>','Put an element between the ancestor and the bold element.'],
  ['First of its kind','i:first-child','i:first-of-type','<i><i>','<b></b><i>','An earlier sibling can have a different tag.'],
  ['Word play','[a~=x]','[a*=x]','<b a=x>','<b a=xx>','One selector looks for a whole word. The other finds a substring.'],
  ['Count me in','b:nth-child(2)','b:nth-of-type(2)','<b></b><b>','<br><b>','Which elements count toward the position?'],
  ['Inherited language','[lang|=en]',':lang(en)','<p lang=en>','<p lang=en><i>','Add a descendant that inherits the language.'],
  ['Implicit rows','table > tr','table tr','<table>','<table><tr>','Try a row and check what the HTML parser inserts.'],
  ['Scope of doubt','div:not(:has(i))','div:has(:not(i))','<div><b>','<div>','What if there are no descendants?']
].map(([name,a,b,start,answer,hint])=>({name,a,b,start,answer,hint}));

const board = `
  <div class="duo">
    <section id="editor" class="panel">
      <div class="split"><label for="source">Your HTML</label><span id="score"></span></div>
      <textarea id="source" spellcheck="false" autocorrect="off" autocapitalize="off" maxlength="512"></textarea>
      <p>Each element on the right shows which selectors match it. A row with just one letter wins.</p>
      <p id="legend"><span class="a">A</span> First selector &nbsp; <span class="b">B</span> Second selector</p>
    </section>
    <section class="panel versus">
      <h3><span class="key a">A</span> <code id="left"></code></h3>
      <h3><span class="key b">B</span> <code id="right"></code></h3>
      <div id="nodes" aria-label="Parsed elements"></div>
    </section>
  </div>`;

puzzle('counterexample','Make the selectors match different sets of elements. Use as few bytes of HTML as you can.', levels, board, (level, i, status, get, best) => {
  const source = get('source');
  const size = s => new TextEncoder().encode(s).length;
  get('left').textContent = level.a;
  get('right').textContent = level.b;
  source.value = level.draft ?? level.start;
  function update() {
    const template = document.createElement('template');
    template.innerHTML = level.draft = source.value;
    const nodes = get('nodes');
    nodes.replaceChildren();
    let count = 0;
    for (const element of template.content.querySelectorAll('*')) {
      const a = element.matches(level.a);
      const b = element.matches(level.b);
      const row = document.createElement('div');
      row.className = a === b ? 'node' : 'node diff';
      if (a !== b) count++;
      const label = document.createElement('code');
      let depth = 0;
      for(let p=element.parentElement;p;p=p.parentElement) depth++;
      label.style.paddingLeft = Math.min(6, depth)*12+'px';
      label.textContent = '<' + element.localName + Array.from(element.attributes, attr => ' '+attr.name+'="'+attr.value+'"').join('') + '>';
      row.append(label);
      for(const key of [a?'A':'', b?'B':'']) {
        const cell = document.createElement('span');
        cell.className = key.toLowerCase();
        cell.textContent = key || '·';
        row.append(cell);
      }
      nodes.append(row);
    }
    if (!nodes.childElementCount) nodes.textContent = 'No elements';
    const bytes = size(source.value);
    const par = size(level.answer);
    if(count) best = Math.min(best ?? Infinity, bytes);
    get('score').textContent = bytes+' B · Par '+par+(best?' · Best '+best:'');
    status(count > 0, count ? 'They disagree! '+(bytes===par?'On par.': Math.abs(bytes-par)+' B '+(bytes<par?'under':'over')+' par.') : 'Both selectors match the same elements.', bytes);
  }
  source.oninput = update;
  update();
});
