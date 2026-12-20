'use strict';
function puzzle(slug, rule, levels, board, setup) {
  const game = document.getElementById('game');
  const get = id => document.getElementById(id);
  let index = 0;
  const scores = scoresFor(slug);
  game.innerHTML = `
    <p class="rule">${rule}</p>
    <div class="round-bar"><h2 id="level"></h2><nav class="round-nav" aria-label="Puzzles"></nav></div>
    ${board}
    <div class="controls">
      <div class="actions"><button id="hint" aria-expanded="false">Hint</button><button id="reset">Reset</button></div>
      <p id="status" role="status"></p>
      <button id="next" class="primary" hidden>Next puzzle →</button>
    </div>
    <div id="tip" hidden><p></p><button>Show a solution</button><code hidden></code></div>`;
  const nav = game.querySelector('nav');
  const buttons = levels.map((level, i) => {
    const button = document.createElement('button');
    button.onclick = () => load(i);
    button.textContent = i + 1;
    button.classList.toggle('done', scores[i] != null);
    nav.append(button);
    return button;
  });
  function status(won, message, score) {
    get('next').hidden = !won;
    game.classList.toggle('won', won);
    get('status').textContent = message;
    if (!won) return;
    recordWin(slug, index, score);
    scores[index] = score;
    buttons[index].classList.add('done');
    get('next').textContent = Object.keys(scores).length === levels.length ? 'All games →' : 'Next puzzle →';
  }
  function load(i) {
    index = i;
    const level = levels[i];
    buttons.forEach((b,j) => j === i ? b.setAttribute('aria-current','step') : b.removeAttribute('aria-current'));
    get('level').textContent = (i+1) + '. ' + level.name;
    get('tip').hidden = true;
    get('hint').setAttribute('aria-expanded',false);
    get('tip').querySelector('p').textContent = level.hint;
    get('tip').querySelector('button').hidden = false;
    get('tip').querySelector('code').hidden = true;
    get('tip').querySelector('code').textContent = level.answer;
    setup(level, i, status, get, scores[i]);
  }
  get('hint').onclick = () => {
    get('tip').hidden = !get('tip').hidden;
    get('hint').setAttribute('aria-expanded', !get('tip').hidden);
    if (!get('tip').hidden) get('tip').scrollIntoView({block:'nearest'});
  };
  get('tip').querySelector('button').onclick = event => {
    event.target.hidden = true;
    get('tip').querySelector('code').hidden = false;
  };
  get('reset').onclick = () => { delete levels[index].draft; load(index); };
  get('next').onclick = () => {
    for (let step=1; step<=levels.length; step++) {
      const i = (index + step) % levels.length;
      if (scores[i] == null) {
        load(i);
        get('level').scrollIntoView({block:'center'});
        return;
      }
    }
    location.href='../index.html';
  };
  load(0);
}
