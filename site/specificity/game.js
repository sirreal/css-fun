'use strict';
const tiles = {
  'b': [0,0,1], 'i': [0,0,1], '.pink': [0,1,0], '.hat': [0,1,0],
  '#ace': [1,0,0], ':first-child': [0,1,0], ':last-child': [0,1,0],
  ':nth-child(odd)': [0,1,0], ':not(.hat)': [0,1,0], ':not(.pink)': [0,1,0],
  ':where(.hat)': [0,0,0], ':where(#ace)': [0,0,0], ':where(.pink)': [0,0,0],
  ':is(i,.pink)': [0,1,0], ':is(b,#ace)': [1,0,0], ':has(+i)': [0,0,1],
  ':not(i)': [0,0,1], ':has(+.hat)': [0,1,0],
};
const levels = [
  ['First pick','b#ace i.pink b.hat i',[1,3], '*',[0,0,0],false,['i','.hat','b','.pink','#ace'],['b'],'Use the tag name. The universal selector has zero specificity.'],
  ['Tie break','i b.hat#ace i.hat b',[2,3],'.hat',[0,1,0],true,['#ace','b','.hat','.pink',':first-child'],['.hat'],'The later rule wins a tie. Both targets wear hats.'],
  ['By a whisker','b.hat b.hat.pink i.hat.pink b.pink',[2],'.hat',[0,1,0],false,['.pink','i','.hat','b',':where(.hat)',':last-child'],['b','.pink',':where(.hat)'],'Use :where() to require a hat without adding specificity.'],
  ['Free choice','i.pink b.hat.pink#ace i.hat b.pink',[2], '*',[0,0,0],true,['.hat','#ace',':where(.hat)',':where(#ace)',':where(.pink)','b'],[':where(#ace)'],'The whole :where() contributes zero, even with an ID inside.'],
  ['Odd couple','b.pink i.pink i b i.pink',[1,3,5], 'i',[0,0,1],false,['i',':is(i,.pink)',':nth-child(odd)',':not(.pink)','b'],[':nth-child(odd)'],'Count from one. A pseudo-class beats a type selector.'],
  ['Next in line','b.hat i i.hat b b.hat i.pink',[1,5], 'b',[0,0,1],false,['b','.hat',':has(+i)',':has(+.hat)',':not(.pink)'],['b',':has(+i)'],'Look for a b just before an i. Only the i contributes inside :has(+i).'],
  ['Borrow an ID','b.pink b.hat i#ace i.pink b',[1,2,3,5], '.pink.pink',[0,2,0],false,['#ace',':is(i,.pink)',':is(b,#ace)',':not(.hat)','b'],[':is(b,#ace)'],'The highest specificity inside :is() counts on every match.'],
  ['Photo finish','b#ace.hat.pink i.hat b.hat i.pink b.pink',[1,3], '#ace',[1,0,0],false,['#ace',':is(b,#ace)',':where(.hat)','.hat','b',':not(.pink)',':where(.pink)'],['b',':is(b,#ace)',':where(.hat)'],'Beat the ID by one type. Filter by hat without spending a class.']
].map(([name,line,goal,rival,power,later,options,solution,hint])=>({
  name,line,goal,rival,power,later,options,answer:solution.join(''),limit:weight(solution),hint
}));

function weight(parts) {
  return parts.reduce((sum,part) => sum.map((n,i)=>n+tiles[part][i]), [0,0,0]);
}
const rank = ([ids,classes,tags]) => ids*10000 + classes*100 + tags;

const board = `
  <div class="panel">
    <div class="split"><strong>Give only the starred players your pink jersey.</strong><span class="kicker" id="order"></span></div>
    <div id="players"></div>
    <div class="duo">
      <div class="opponent">Rival <code id="rival"></code><b id="power"></b></div>
      <div class="you">You <code id="selector"></code><b id="weight"></b></div>
    </div>
  </div>
  <div class="panel">
    <div class="split"><strong>Choose parts of your selector</strong><b id="budget"></b></div>
    <div id="tiles"></div>
    <p>Compare IDs, then classes, then types. The first higher number wins. Click a part again to remove it.</p>
  </div>`;

puzzle('specificity','Beat the rival rule within the specificity limit. If the rules tie, the later one wins.',levels,board,(level,index,status,get) => {
  const group = document.createElement('div');
  get('players').replaceChildren();
  get('tiles').replaceChildren();
  const picks = level.draft ??= new Set();
  const players = level.line.split(' ').map((label,i)=>{
    const node = document.createElement(label[0]);
    node.className = Array.from(label.matchAll(/\.([a-z]+)/g), m=>m[1]).join(' ');
    if (label.includes('#')) node.id='ace';
    group.append(node);
    const card = document.createElement('div');
    card.className='player';
    const target = level.goal.includes(i+1);
    card.innerHTML=`<span aria-label="${target?'Target':'Other'}">${target?'★':'·'}</span>
      <svg viewBox="0 0 84 78" aria-hidden="true" stroke="currentColor" stroke-width="3" stroke-linejoin="round">
        <path d="M27 73V60m30 13V60M21 74h9m24 0h10" stroke-width="5"/>
        <path d="M22 38L7 50l8 10 7-5v11h40V55l7 5 8-10-15-12Z" class="jersey"/>
        <rect x="16" y="10" width="52" height="36" rx="${node.localName==='i'?18:8}" fill="${node.classList.contains('pink')?'#ffabd1':'#ffd75f'}"/>
        <path d="M32 24v5m20-5v5m-14 6q4 4 8 0" fill="none" stroke-linecap="round"/>
        ${node.classList.contains('hat')?'<path d="M20 15Q20 2 42 2T64 15h10v4H20Z" fill="#8cdc78"/>':''}
      </svg><code>${label}</code><small></small>`;
    get('players').append(card);
    return {node,card,target};
  });
  get('rival').textContent=level.rival;
  get('power').textContent=level.power.join(' ');
  get('budget').textContent='Limit  '+level.limit.join(' ');
  get('order').textContent=level.later?'You play last':'Rival plays last';
  for (const part of level.options) {
    const button=document.createElement('button');
    button.innerHTML='<code>'+part+'</code><small>'+tiles[part].join(' ')+'</small>';
    button.onclick=()=>{
      if (picks.has(part)) picks.delete(part);
      else {
        if (part==='b'||part==='i') { picks.delete('b'); picks.delete('i'); }
        picks.add(part);
      }
      update();
    };
    get('tiles').append(button);
  }
  function update() {
    const parts = [...picks].sort((a,b)=>Number(b.length===1)-Number(a.length===1));
    const selector=parts.join('');
    const value = weight(parts);
    get('selector').textContent=selector||'Pick a tile';
    get('weight').textContent=value.join(' ');
    Array.from(get('tiles').children).forEach((button,i)=>button.setAttribute('aria-pressed',picks.has(level.options[i])));
    const winsTie=rank(value)>rank(level.power)||level.later&&rank(value)===rank(level.power);
    let blocked=false,miss=0,extra=0;
    for (const {node,card,target} of players) {
      const match=!!selector && node.matches(selector);
      const rival=node.matches(level.rival);
      const ours=match&&(!rival||winsTie);
      if (target&&!ours) miss++;
      if (!target&&ours) extra++;
      if (target&&match&&!ours) blocked=true;
      card.dataset.owner=ours?'you':rival?'rival':'none';
      card.querySelector('small').textContent=ours?'Yours':rival?'Rival':'Neutral';
    }
    const message=rank(value)>rank(level.limit)?'Over the limit. Try a lighter selector.':
      blocked?'The rival wins on a target. Check the order and specificity.':
      extra?'You also dressed an unstarred player.':miss?'Players left to dress · '+miss+'.':'';
    status(!message,message||'You won every target within the limit!',rank(value));
  }
  update();
});
