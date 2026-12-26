# Agent notes — pixel-hari-sukan

Static site, no build step. Hub `index.html`, shared `engine.js` / `shell.js` / `style.css`, one folder per game. Serve with `node serve.mjs` (port 5300).

When adding a game: create `<id>/index.html` + `<id>/game.js`, add `{ id, title }` to `GAMES` in `shell.js`, add a hub card in `index.html`, and add the still `img/<id>.png`.

## Rules

| Rule | Enforced by |
| --- | --- |
| Hub cards (`index.html`), menu list (`GAMES` in `shell.js`) and game folders list the same games; each game page loads `../engine.js`, `../shell.js`, `game.js`, `../style.css`; each game has `img/<id>.png`. | `.github/workflows/ci.yml` step `Game lists, pages and script syntax` (`scripts/check-games.mjs`) |
| `serve.mjs` answers malformed request targets (such as `//`) with 400 and keeps running. | `.github/workflows/ci.yml` step `Dev server survives malformed requests` (`scripts/check-serve.mjs`) |
| Game and UI changes are proven by driving the site in a browser with evidence. | `.cursor/skills/verify-pixel-hari-sukan/SKILL.md` |
