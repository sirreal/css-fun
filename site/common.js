'use strict';
window.scoresFor = function (game) {
  try { return JSON.parse(localStorage.getItem('css-fun-1/' + game)) || {}; }
  catch { return {}; }
};
window.recordWin = function (game, index, score) {
  const scores = scoresFor(game);
  scores[index] = Math.min(scores[index] ?? Infinity, score);
  try { localStorage.setItem('css-fun-1/' + game, JSON.stringify(scores)); }
  catch { /* Storage may be disabled. */ }
};
