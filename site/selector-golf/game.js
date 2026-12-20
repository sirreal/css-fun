(() => {
  'use strict';

  // Each row starts with a parent, followed by its children. A flag marks a target.
  const course = [
    {
      name: 'First tee',
      shot: 'b',
      hint: 'All flags share a tag name. Type that one letter.',
      greens: [
        ['p ⚑b i i', 'p i ⚑b ⚑b'],
        ['p i i ⚑b', 'p ⚑b i i']
      ]
    },
    {
      name: 'Club members',
      shot: '.pro',
      hint: 'A dot followed by a class name matches that class on any tag.',
      greens: [
        ['p ⚑b.pro i b', 'p b i ⚑i.pro'],
        ['p i ⚑b.pro i', 'p ⚑i.pro ⚑i.pro b']
      ]
    },
    {
      name: 'Split fairway',
      shot: 'p i',
      hint: 'Put a space between an ancestor and the element you want inside it.',
      greens: [
        ['p b ⚑i ⚑i', 'div i b i'],
        ['div b i i', 'p ⚑i b ⚑i']
      ]
    },
    {
      name: 'Follow through',
      shot: 'b+i',
      hint: 'Look one step to the left of each flag. Use + for adjacent siblings.',
      greens: [
        ['p b ⚑i i b', 'p i b ⚑i b'],
        ['p b b ⚑i i', 'p b ⚑i b ⚑i']
      ]
    },
    {
      name: 'Every other shot',
      shot: 'i:nth-child(even)',
      hint: 'Try :nth-child(even) on the i elements. Can you write even in two characters?',
      greens: [
        ['p i ⚑i i ⚑i', 'p i ⚑i i'],
        ['div i ⚑i', 'p i ⚑i i ⚑i i']
      ]
    },
    {
      name: 'Out of bounds',
      shot: 'i:not(.x)',
      hint: 'Start with the right tag, then use :not() to exclude a class.',
      greens: [
        ['p ⚑i b i.x', 'p i.x ⚑i ⚑i'],
        ['p b.x ⚑i b', 'p ⚑i i.x b']
      ]
    },
    {
      name: 'Backspin',
      shot: ':has(+b)',
      hint: 'Select the element before each b. The selector inside :has() can start with +.',
      greens: [
        ['p ⚑i b i i', 'p i ⚑i ⚑b b'],
        ['div b i ⚑i b', 'p ⚑b b i i']
      ]
    },
    {
      name: 'The clubhouse',
      shot: 'p:has(.x)',
      hint: 'This time the parent has the flag. Test for a descendant with :has().',
      greens: [
        ['⚑p b.x i i', 'p i b i'],
        ['div b i.x i', '⚑p i i.x b']
      ]
    },
    {
      name: 'Two bunkers',
      shot: 'b~i:has(~b)',
      hint: 'Each flag has a b somewhere to the left and another to the right. Use ~ in both directions with :has().',
      greens: [
        ['p i b ⚑i b i', 'p b ⚑i ⚑i b i'],
        ['p b i i i i', 'p b ⚑i b ⚑i b']
      ]
    }
  ];

  const bytes = text => new TextEncoder().encode(text).length;
  const game = document.getElementById('game');
  game.classList.add('sg');
  game.innerHTML = `
    <p class="sg-intro">Match only the flagged elements on both greens with one CSS selector. Fewer bytes win.</p>
    <div class="sg-nav">
      <button id="sg-prev" aria-label="Previous hole">←</button>
      <select id="sg-hole" aria-label="Choose a hole"></select>
      <button id="sg-next" aria-label="Next hole">→</button>
      <div class="sg-par">Par <strong id="sg-par"></strong> · Best <strong id="sg-best"></strong></div>
    </div>
    <div class="sg-boards"></div>
    <div class="sg-key">
      <span><b>⚑</b> Target</span><span><b>✓</b> Match</span><span><b>×</b> Extra</span>
      <span class="sg-guide">Parent → children in DOM order</span>
    </div>
    <section class="panel sg-editor">
      <div class="sg-line">
        <label for="sg-shot">Your selector</label>
        <span id="sg-bytes"></span>
      </div>
      <div class="sg-line sg-entry">
        <input id="sg-shot" type="text" maxlength="180" autocapitalize="off" autocorrect="off" autocomplete="off" spellcheck="false" aria-describedby="sg-result" placeholder="Type CSS here">
        <button id="sg-hint" aria-expanded="false" aria-controls="sg-tip">Hint</button>
      </div>
      <div class="sg-line sg-report">
        <span id="sg-result" role="status"></span>
        <button class="primary" id="sg-forward" hidden>Next hole →</button>
      </div>
      <div id="sg-tip" hidden>
        <p></p><button id="sg-reveal">Show a solution</button> <code hidden></code>
      </div>
    </section>
    <details id="sg-card">
      <summary>Scorecard · <span id="sg-progress"></span></summary>
      <table>
        <thead><tr><th>Hole</th><th>Par</th><th>Best</th></tr></thead>
        <tbody></tbody>
      </table>
    </details>
  `;
  const find = selector => game.querySelector(selector);
  const input = find('#sg-shot');
  const picker = find('#sg-hole');
  const forward = find('#sg-forward');
  const tip = find('#sg-tip');
  const hint = find('#sg-hint');
  const reveal = find('#sg-reveal');
  const card = find('#sg-card');
  const scores = window.scoresFor('selector-golf');
  const best = course.map((_, i) => Number.isSafeInteger(scores[i]) ? scores[i] : null);
  const drafts = course.map(() => '');
  let index = 0;
  let boards;

  function scorecard() {
    const body = find('tbody');
    body.replaceChildren();
    const solved = best.filter(Boolean).length;
    const total = best.reduce((sum, n) => sum + n, 0);
    find('#sg-progress').textContent = solved + '/' + course.length +
      (solved === course.length ? ' · ' + total + ' bytes' : '');
    find('#sg-best').textContent = best[index] ? best[index] + ' B' : '–';
    course.forEach((hole, i) => {
      const row = body.insertRow();
      row.insertCell().textContent = (i + 1) + '. ' + hole.name;
      row.insertCell().textContent = bytes(hole.shot);
      row.insertCell().textContent = best[i] || '–';
    });
  }

  function makeGreen(rows, i) {
    const root = document.createDocumentFragment();
    const nodes = [];
    const view = document.createElement('section');
    view.className = 'sg-green';
    view.innerHTML = '<h2>Green ' + (i ? 'B' : 'A') + '</h2>';

    for (const row of rows) {
      const line = document.createElement('div');
      line.className = 'sg-row';
      let parent;
      for (const word of row.split(' ')) {
        const target = word.startsWith('⚑');
        const name = word.replace('⚑', '');
        const [tag, cls] = name.split('.');
        const node = document.createElement(tag);
        if (cls) node.className = cls;
        (parent || root).append(node);
        const tile = document.createElement('code');
        tile.textContent = name;
        tile.className = target ? 'sg-target' : '';
        line.append(tile);
        nodes.push({ node, tile, name, target });
        if (!parent) {
          parent = node;
          const arrow = document.createElement('span');
          arrow.textContent = '→';
          line.append(arrow);
        }
      }
      view.append(line);
    }
    find('.sg-boards').append(view);
    return { root, nodes };
  }

  function check() {
    const shot = input.value;
    drafts[index] = shot;
    const size = bytes(shot);
    const active = Boolean(shot.trim());
    let invalid = false;
    let remaining = 0;
    let extra = 0;
    for (const { root, nodes } of boards) {
      let selected = new Set();
      if (active) {
        try {
          selected = new Set(root.querySelectorAll(shot));
        } catch {
          invalid = true;
        }
      }
      for (const { node, tile, name, target } of nodes) {
        const hit = selected.has(node);
        if (target && !hit) remaining++;
        if (!target && hit) extra++;
        tile.classList.toggle('sg-hit', hit && target);
        tile.classList.toggle('sg-extra', hit && !target);
        tile.setAttribute('aria-label', name + (target ? ', target' : '') + (hit ? ', selected' : ''));
      }
    }
    input.setAttribute('aria-invalid', invalid);
    find('#sg-bytes').textContent = size + (size === 1 ? ' byte' : ' bytes');
    forward.hidden = true;
    const result = find('#sg-result');
    if (invalid) result.textContent = 'Invalid selector.';
    else if (!active) result.textContent = 'Find all ' + remaining + ' flags.';
    else if (remaining || extra) result.textContent = remaining + ' missed · ' + extra + ' extra';
    else {
      const delta = size - bytes(course[index].shot);
      result.textContent = 'Both greens! ' + (delta === 0 ? 'On par.' :
        Math.abs(delta) + (delta < 0 ? ' under par.' : ' over par.'));
      forward.hidden = false;
      forward.textContent = index === course.length - 1 ? 'Scorecard' : 'Next hole →';
      if (!best[index] || size < best[index]) {
        best[index] = size;
        window.recordWin('selector-golf', index, size);
        scorecard();
      }
    }
  }

  function load(i) {
    index = (i + course.length) % course.length;
    picker.selectedIndex = index;
    const hole = course[index];
    find('#sg-par').textContent = bytes(hole.shot) + ' B';
    find('.sg-boards').replaceChildren();
    boards = hole.greens.map(makeGreen);
    input.value = drafts[index];
    tip.hidden = true;
    tip.querySelector('code').hidden = true;
    reveal.hidden = false;
    hint.setAttribute('aria-expanded', false);
    tip.querySelector('p').textContent = hole.hint;
    tip.querySelector('code').textContent = hole.shot;
    scorecard();
    check();
  }

  course.forEach((hole, i) => picker.add(new Option((i + 1) + '. ' + hole.name)));
  picker.onchange = () => load(picker.selectedIndex);
  find('#sg-prev').onclick = () => load(index - 1);
  find('#sg-next').onclick = () => load(index + 1);
  input.oninput = check;
  input.onkeydown = event => {
    if (!event.isComposing && event.key === 'Enter' && !forward.hidden) forward.click();
  };
  hint.onclick = () => {
    tip.hidden = !tip.hidden;
    hint.setAttribute('aria-expanded', !tip.hidden);
  };
  reveal.onclick = () => {
    reveal.hidden = true;
    tip.querySelector('code').hidden = false;
  };
  forward.onclick = () => {
    if (index === course.length - 1) {
      card.open = true;
      card.querySelector('summary').focus();
      card.scrollIntoView({ block: 'nearest' });
    } else {
      load(index + 1);
      input.focus();
    }
  };
  load(0);
})();
