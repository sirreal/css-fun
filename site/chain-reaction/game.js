(() => {
  'use strict';

  // Uppercase marks a shield on the board. All tags in the selector's DOM are lowercase.
  const levels = [
    ['First spark', 'BiiiS', 3, 'b+i',
      'The first i follows b. After you remove it, the next i follows b. Try the + combinator.'],
    ['Back to front', 'IISiiiB', 3, 'i:has(+b)',
      'Select the i just before b. Use :has() with + to look at the next sibling.'],
    ['Half life', 'Pbipsbip', 3, ':nth-child(2n)',
      'Remove the even positions. After each round the browser numbers the remaining elements from 1 again.'],
    ['Leapfrog', 'BIBiSiBi', 3, 'i:nth-of-type(2)',
      'Keep the first i. Remove the second i each time. Count only siblings of the same type.'],
    ['Two tracks', 'IBssBiisB', 3, 'b+:not(b)',
      'Start a reaction after each b. Both i and s can go, but the next b must stay.'],
    ['Meet in the middle', 'IbbbiiiB', 3, 'b:has(+i),b+i',
      'Use a comma to match both elements in each b followed by i pair. Both disappear together.'],
    ['The bookends', 'SbisbisB', 6, ':nth-child(2):has(+*)',
      'Remove the second element as long as it has another sibling after it. Try :has() with + and *.'],
  ];
  const $ = id => document.getElementById(id);
  const symbols = {
    shield: '<path d="M12 2 21 5V12Q21 18 12 22Q3 18 3 12V5Z" fill="#b1f3df"/><path d="m8 12 3 3 5-6" fill="none"/>',
    spark: '<path d="M14 1 3 14H10L9 23 21 9H14Z" fill="#ffdb5a"/>',
    back: '<path d="m15 5-7 7 7 7"/>',
    next: '<path d="m9 5 7 7-7 7"/>',
    run: '<path d="M6 4 20 12 6 20Z" fill="currentColor"/>',
    pause: '<path d="M8 5v14M16 5v14" stroke-width="5"/>',
    reset: '<path d="M4 5v6h6M4 11a8 8 0 1 1 2 7"/>',
    step: '<path d="m5 5 10 7-10 7Z" fill="currentColor"/><path d="M19 5v14"/>',
  };
  const icon = name => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${symbols[name]}</svg>`;
  const game = $('game');
  game.innerHTML = `
    <p class="cr-intro">Write one selector. Each round removes all its matches at once. Clear the bolts, keep every shield and reach the round goal.</p>
    <section class="panel cr" aria-labelledby="cr-title">
      <div class="cr-line">
        <div><div id="cr-level"></div><h2 id="cr-title"></h2></div>
        <div class="cr-group">
          <button id="cr-prev" aria-label="Previous level">${icon('back')}</button>
          <button id="cr-next" aria-label="Next level">${icon('next')}</button>
        </div>
      </div>
      <div class="cr-field">
        <div class="cr-line cr-labels">
          <span>${icon('spark')} Clear <b id="cr-left"></b></span>
          <span>${icon('shield')} Keep <b id="cr-keep"></b></span>
        </div>
        <div id="cr-board"></div>
        <div class="cr-line cr-ruler"><span id="cr-round"></span><div id="cr-meter"></div></div>
      </div>
      <div class="cr-line cr-help">
        <label for="cr-input">CSS selector</label>
        <button id="cr-hint" aria-expanded="false" aria-controls="cr-clue">Hint</button>
      </div>
      <div id="cr-clue" hidden><span></span> <button id="cr-show">Show a solution</button> <code hidden></code></div>
      <div class="cr-editor">
        <input id="cr-input" type="text" maxlength="160" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="Type a selector" aria-describedby="cr-description">
        <div class="cr-group">
          <button id="cr-run" class="primary"></button>
          <button id="cr-step">${icon('step')} Step</button>
          <button id="cr-reset" aria-label="Restart reaction" title="Restart reaction">${icon('reset')}</button>
        </div>
      </div>
      <div class="cr-line cr-result">
        <span id="cr-status" role="status"></span>
        <button id="cr-advance" hidden></button>
      </div>
      <div class="cr-line cr-score"><span id="cr-bytes"></span><span id="cr-best"></span></div>
    </section>
    <p id="cr-description">The tiles are empty sibling elements in a div. The letters are tag names. Arrows or outlines show the next matches. Changing the selector restarts the reaction. Shorter solutions score better.</p>`;

  const size = value => new TextEncoder().encode(value).length;
  const drafts = levels.map((_, i) => i ? '' : 'i');
  const scores = window.scoresFor('chain-reaction');
  const best = levels.map((_, i) => scores[i]);
  const root = document.createElement('div');
  const data = new WeakMap();
  let index, round, timer, matches, finished;

  function stop() {
    clearTimeout(timer);
    timer = null;
  }

  function load(n) {
    index = (n + levels.length) % levels.length;
    const [name, , , , hint] = levels[index];
    $('cr-level').textContent = `Level ${index + 1} / ${levels.length}`;
    $('cr-title').textContent = name;
    $('cr-input').value = drafts[index];
    $('cr-hint').setAttribute('aria-expanded', 'false');
    $('cr-clue').hidden = true;
    $('cr-clue').querySelector('span').textContent = hint;
    $('cr-clue').querySelector('code').hidden = true;
    $('cr-show').hidden = false;
    reset();
  }

  function reset() {
    stop();
    round = 0;
    root.replaceChildren();
    for (const tag of levels[index][1]) {
      const node = root.appendChild(document.createElement(tag.toLowerCase()));
      data.set(node, { safe: tag === tag.toUpperCase(), tile: document.createElement('span') });
    }
    render();
  }

  function render() {
    const [, , minimum, answer] = levels[index];
    const selector = drafts[index];
    const nodes = [...root.children];
    const left = nodes.filter(n => !data.get(n).safe).length;
    const bytes = size(selector);
    let invalid = false;
    matches = [];
    if (selector.trim()) {
      try { matches = [...root.querySelectorAll(selector)]; }
      catch { invalid = true; }
    }
    const unsafe = matches.some(n => data.get(n).safe);
    const won = left === 0 && !unsafe && round >= minimum;
    finished = unsafe || !left || (round > 0 && !matches.length);
    if (finished) stop();

    const board = $('cr-board');
    const motion = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    const positions = nodes.map(node => data.get(node).tile.getBoundingClientRect().x);
    board.replaceChildren();
    for (const [i, node] of nodes.entries()) {
      const { safe, tile } = data.get(node);
      const marked = matches.includes(node);
      tile.className = 'cr-tile' + (safe ? ' safe' : '') + (marked ? ' marked' : '');
      tile.setAttribute('role', 'img');
      tile.setAttribute('aria-label', `${i + 1}. ${node.localName}, ${safe ? 'shield' : 'bolt'}${marked ? ', selected' : ''}`);
      tile.innerHTML = icon(safe ? 'shield' : 'spark') + '<code>' + node.localName + '</code>';
      board.append(tile);
    }
    if (motion && round) {
      nodes.forEach((node, i) => {
        const { tile } = data.get(node);
        const dx = positions[i] - tile.getBoundingClientRect().x;
        if (dx) tile.animate([{ transform: `translateX(${dx}px)` }, { transform: 'none' }], { duration: 260, easing: 'ease-out' });
      });
    }
    $('cr-left').textContent = left;
    $('cr-keep').textContent = nodes.length - left;
    $('cr-round').textContent = `Round ${round} · Goal ${minimum}+`;
    $('cr-meter').innerHTML = '<i class="done"></i>'.repeat(round) + '<i></i>'.repeat(Math.max(0, minimum - round));
    $('cr-input').setAttribute('aria-invalid', invalid);
    $('cr-run').disabled = !round && (!matches.length || unsafe);
    $('cr-step').disabled = !!timer || !matches.length || unsafe;
    $('cr-run').innerHTML = timer ? icon('pause') + 'Pause' : finished && round ? icon('reset') + 'Replay' : icon('run') + (round ? 'Resume' : 'Run');
    $('cr-advance').hidden = !won;
    $('cr-advance').textContent = index === levels.length - 1 ? 'First level →' : 'Next level →';

    let message;
    if (won) {
      if (!best[index] || bytes < best[index]) {
        best[index] = bytes;
      }
      window.recordWin('chain-reaction', index, bytes);
      message = `Cleared in ${round} rounds! ${bytes === size(answer) ? 'On par.' : bytes < size(answer) ? 'Under par!' : 'Try a shorter selector.'}`;
      if (best.every(Boolean)) message += ' All seven levels solved!';
    } else if (unsafe) {
      message = `Stopped before round ${round + 1}. The selector would remove a shield.`;
    } else if (!left) {
      message = `Too fast! You need at least ${minimum} rounds. Match fewer bolts at once.`;
    } else if (invalid) {
      message = 'Invalid selector. Check the syntax.';
    } else if (!selector.trim()) {
      message = 'Type a selector to preview the first round.';
    } else if (!matches.length) {
      message = round ? 'Reaction stopped. No matches left, but bolts remain.' : 'No matches. Try another selector.';
    } else {
      message = `Round ${round + 1} will remove ${matches.length} ${matches.length === 1 ? 'bolt' : 'bolts'}.`;
    }
    $('cr-status').textContent = message;
    $('cr-bytes').textContent = `${bytes} B · Par ${size(answer)} B`;
    $('cr-best').textContent = (best[index] ? `Best ${best[index]} B · ` : '') + `${best.filter(Boolean).length}/${levels.length} solved`;
  }

  function step() {
    if (finished || !matches.length) return;
    for (const node of matches) node.remove();
    round++;
    render();
  }

  function play() {
    if (timer) {
      stop();
      render();
      return;
    }
    if (finished) reset();
    if (finished || !matches.length) return;
    function advance() {
      step();
      if (!finished) timer = setTimeout(advance, 720);
    }
    timer = setTimeout(advance, 400);
    render();
  }

  $('cr-input').oninput = e => {
    drafts[index] = e.target.value;
    reset();
  };
  $('cr-input').onkeydown = e => {
    if (e.key === 'Enter' && !e.isComposing && !$('cr-run').disabled) play();
  };
  $('cr-prev').onclick = () => load(index - 1);
  $('cr-next').onclick = $('cr-advance').onclick = () => load(index + 1);
  $('cr-step').onclick = step;
  $('cr-run').onclick = play;
  $('cr-reset').onclick = reset;
  $('cr-hint').onclick = () => {
    $('cr-clue').hidden = !$('cr-clue').hidden;
    $('cr-hint').setAttribute('aria-expanded', !$('cr-clue').hidden);
  };
  $('cr-show').onclick = () => {
    $('cr-show').hidden = true;
    const code = $('cr-clue').querySelector('code');
    code.textContent = levels[index][3];
    code.hidden = false;
  };
  load(0);
})();
