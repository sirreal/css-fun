(() => {
  // Capitals mark the elements with the star class.
  const saved = window.scoresFor('guess-the-selector');
  const levels = [
    ['Odd one out', 'bibib', 'b', 'Change the first tag. Does the same position still match?'],
    ['Star chart', 'BiIbB', '.star', 'Toggle a star without changing its tag.'],
    ['Side by side', 'biiBI', 'b + i', 'Compare the two consecutive i elements. What comes just before each one?'],
    ['Alternating current', 'bIiBi', ':nth-child(even)', 'Try five identical tags. Count their positions from 1.'],
    ['After you', 'biBbi', 'i ~ b', 'Which tag must come earlier in the row? It can be several places away.'],
    ['One step ahead', 'iBibI', ':has(+ .star)', 'Toggle the last star. Which neighbor changes? Try + inside :has().'],
    ['Second of a kind', 'bIbii', ':nth-of-type(2)', 'Count the b and i elements separately, starting at 1.'],
    ['Last light', 'BiIIb', '.star:not(:has(~ .star))', 'Which star has no other star after it? Try combining :not(), :has() and ~.'],
  ].map(([title, start, secret, clue], i) => ({
    title, start, secret, clue, row: start, input: '', guesses: 0, solved: saved[i] != null, best: saved[i],
  }));

  const game = document.getElementById('game');
  game.innerHTML = `
    <div class="mystery">
      <p class="intro">Find the secret CSS selector. Change the tags and stars to see which elements it matches.</p>
      <section class="panel">
        <div class="line">
          <div><span class="label" id="round"></span><h2 id="case-title"></h2></div>
          <div class="pair">
            <button id="back" aria-label="Previous puzzle">←</button>
            <button id="forward" aria-label="Next puzzle">→</button>
          </div>
        </div>
        <div class="line row-tools">
          <div><code>&lt;div&gt;</code> <span id="count"></span></div>
          <div class="pair">
            <button id="less" aria-label="Remove last element">−</button>
            <button id="more" aria-label="Add element">+</button>
            <button id="reset">Reset row</button>
          </div>
        </div>
        <div id="samples" aria-label="Children of the div"></div>
        <div class="line below"><code>&lt;/div&gt;</code><span>Tap a face to swap <code>b</code> and <code>i</code>. Tap ☆ to toggle <code>.star</code>.</span></div>
        <form>
          <div class="line"><label for="guess">Your selector</label><span id="guesses"></span></div>
          <div class="entry">
            <input type="text" id="guess" spellcheck="false" autocapitalize="off" autocorrect="off" autocomplete="off" maxlength="128" placeholder="Try b+i">
            <button class="primary" type="submit" id="check">Check guess</button>
          </div>
        </form>
        <div class="line result">
          <p id="report" role="status"></p>
          <button id="undo" hidden>Restore row</button>
          <button id="advance" class="primary" hidden>Next puzzle →</button>
        </div>
        <div class="line help">
          <span>Each row has 1 to 5 empty siblings. Match all 1,364 possible rows to win.</span>
          <button id="hint" aria-expanded="false" aria-controls="clue">Hint</button>
        </div>
        <div id="clue" hidden>
          <p></p>
          <button id="reveal">Show solution</button>
          <code hidden></code>
        </div>
      </section>
    </div>`;
  const el = id => game.querySelector('#' + id);
  let index, puzzle, previous;
  const alphabet = ['b', 'i', 'B', 'I'];
  const rows = new Map();

  function rowFor(key) {
    if (!rows.has(key)) {
      const div = document.createElement('div');
      for (const c of key) {
        const child = document.createElement(c.toLowerCase());
        if (c !== child.localName) child.className = 'star';
        div.append(child);
      }
      rows.set(key, div);
    }
    return rows.get(key);
  }

  function matches(row, selector) {
    const nodes = new Set(row.querySelectorAll(selector));
    return Array.from(row.children, child => nodes.has(child));
  }

  function* possibleRows(prefix = '') {
    if (prefix.length === 5) return;
    for (const c of alphabet) {
      yield prefix + c;
      yield* possibleRows(prefix + c);
    }
  }
  const allRows = Array.from(possibleRows()).sort((a, b) => a.length - b.length);

  function findDifference(selector) {
    for (const key of allRows) {
      const row = rowFor(key);
      const expected = row.querySelectorAll(puzzle.secret);
      const actual = row.querySelectorAll(selector);
      if (expected.length !== actual.length || Array.from(expected).some((node, i) => node !== actual[i])) {
        return key;
      }
    }
  }

  function makeCard(i) {
    const card = document.createElement('div');
    card.className = 'sample';
    card.innerHTML = `
      <button class="face">
        <span class="head" aria-hidden="true"><span></span></span>
        <code></code>
      </button>
      <button class="star" aria-label="Star on element ${i+1}"></button>
      <span class="signal secret"></span>
      <span class="signal yours"></span>`;
    card.querySelector('.face').onclick = () => {
      const c = puzzle.row[i];
      replace(i, { b:'i', i:'b', B:'I', I:'B' }[c]);
    };
    card.querySelector('.star').onclick = () => {
      const c = puzzle.row[i];
      replace(i, c === c.toLowerCase() ? c.toUpperCase() : c.toLowerCase());
    };
    return card;
  }

  function replace(i, c) {
    changeRow(puzzle.row.slice(0, i) + c + puzzle.row.slice(i + 1));
  }

  function changeRow(key) {
    puzzle.row = key;
    previous = null;
    render();
  }

  function render() {
    const key = puzzle.row;
    const board = el('samples');
    while (board.children.length > key.length) board.lastChild.remove();
    while (board.children.length < key.length) board.append(makeCard(board.children.length));
    el('less').disabled = key.length === 1;
    el('more').disabled = key.length === 5;
    el('count').textContent = key.length + (key.length === 1 ? ' child' : ' children');
    el('undo').hidden = !previous;
    el('advance').hidden = !puzzle.solved || index === levels.length - 1;
    el('guesses').textContent = puzzle.guesses + (puzzle.guesses === 1 ? ' guess' : ' guesses') +
      (puzzle.best ? ' · Best ' + puzzle.best : '');
    const row = rowFor(key);
    const target = matches(row, puzzle.secret);
    const input = puzzle.input.trim();
    let current;
    try {
      if (input) current = matches(row, input);
    } catch {
      current = null;
    }
    el('guess').setAttribute('aria-invalid', current === null);
    el('check').disabled = !current;
    let misses = 0;
    Array.from(board.children).forEach((card, i) => {
      const c = key[i];
      const tag = c.toLowerCase();
      const star = c !== tag;
      card.dataset.tag = tag;
      card.querySelector('.face code').textContent = tag;
      card.querySelector('.face').setAttribute('aria-label', 'Element ' + (i+1) + ', ' + tag + '. Swap tag');
      card.querySelector('.star').setAttribute('aria-pressed', star);
      card.querySelector('.star').textContent = star ? '★' : '☆';
      const secret = card.querySelector('.secret');
      secret.textContent = target[i] ? '✓ Secret' : '– Secret';
      secret.classList.toggle('lit', target[i]);
      const yours = card.querySelector('.yours');
      yours.textContent = current ? (current[i] ? '✓ Yours' : '– Yours') : '· Yours';
      yours.classList.toggle('lit', Boolean(current && current[i]));
      const different = Boolean(current && current[i] !== target[i]);
      card.classList.toggle('disagree', different);
      if (different) misses++;
    });
    el('report').textContent = current === null ? 'Invalid selector. Check the syntax.' :
      !current ? 'A check mark means the selector matched that element.' :
      misses ? 'The selectors disagree on ' + misses + (misses === 1 ? ' element.' : ' elements.') :
      'This row matches. Check your guess on all rows.';
    return !misses && Boolean(current);
  }

  game.querySelector('form').onsubmit = event => {
    event.preventDefault();
    puzzle.guesses++;
    if (!render()) return;
    const difference = findDifference(puzzle.input.trim());
    if (difference) {
      previous = puzzle.row;
      puzzle.row = difference;
      render();
      el('report').textContent = 'Your guess matched the old row. Here’s a row where it differs.';
      return;
    }
    puzzle.solved = true;
    puzzle.best = Math.min(puzzle.guesses, puzzle.best ?? Infinity);
    window.recordWin('guess-the-selector', index, puzzle.guesses);
    previous = null;
    render();
    el('round').textContent = label();
    el('report').textContent = 'All 1,364 rows match! The secret was ' + puzzle.secret + '.' +
      (levels.every(level => level.solved) ? ' You solved every puzzle.' : '');
  };
  el('guess').oninput = () => {
    puzzle.input = el('guess').value;
    render();
  };
  el('less').onclick = () => changeRow(puzzle.row.slice(0, -1));
  el('more').onclick = () => changeRow(puzzle.row + 'b');
  el('reset').onclick = () => changeRow(puzzle.start);
  el('undo').onclick = () => changeRow(previous);
  el('hint').onclick = () => {
    el('clue').hidden = !el('clue').hidden;
    el('hint').setAttribute('aria-expanded', !el('clue').hidden);
  };
  el('reveal').onclick = () => {
    el('clue').querySelector('code').hidden = false;
    el('reveal').hidden = true;
  };
  function label() {
    return 'Puzzle ' + (index + 1) + ' / ' + levels.length + (puzzle.solved ? ' · Solved' : '');
  }
  function load(i) {
    index = (i + levels.length) % levels.length;
    puzzle = levels[index];
    previous = null;
    el('round').textContent = label();
    el('case-title').textContent = puzzle.title;
    el('guess').value = puzzle.input;
    el('hint').setAttribute('aria-expanded', false);
    el('clue').hidden = true;
    el('clue').querySelector('p').textContent = puzzle.clue;
    el('clue').querySelector('code').textContent = puzzle.secret;
    el('clue').querySelector('code').hidden = true;
    el('reveal').hidden = false;
    render();
  }
  el('back').onclick = () => load(index - 1);
  el('forward').onclick = el('advance').onclick = () => load(index + 1);
  load(0);
})();
