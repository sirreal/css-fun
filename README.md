# CSS Fun

[Play CSS Fun](https://css-fun.space.fast/) or open `site/index.html` offline. The six games include 43 puzzles. Scores stay in your browser when local storage is available.

- [Selector Golf](https://css-fun.space.fast/selector-golf/) scores a single selector against two different trees.
- [Beat Selector](https://css-fun.space.fast/beat-selector/) turns selectors into drum patterns.
- [Counterexample](https://css-fun.space.fast/counterexample/) asks for the shortest HTML fragment that makes two selectors disagree.
- [Chain Reaction](https://css-fun.space.fast/chain-reaction/) removes matches in rounds until the selector stops matching.
- [Specificity](https://css-fun.space.fast/specificity/) lets you combine selector parts to beat another rule within a specificity limit.
- [Guess the Selector](https://css-fun.space.fast/guess-the-selector/) checks your guess against every possible row of up to five elements.

## Development

Edit the static files in `site/`. Spacefast publishes that directory using `sf.jsonc`. The site needs no build step or external services. Serve the directory over HTTP for shared progress across games. Some browsers give each local file separate storage.

## Tests

Run `npm ci` and `npm test` from `tests/`. The default browser is installed Chrome. Set `BROWSER` to `firefox` or `webkit` for a Playwright browser, or set `BROWSER_PATH` to choose an executable. Set `CSS_FUN_URL` to a site URL ending in a slash to run against a deployment.
