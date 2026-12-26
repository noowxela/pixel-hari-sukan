---
name: verify-pixel-hari-sukan
description: "Serve the pixel-hari-sukan static games hub with its own serve.mjs on an isolated port and drive the hub, the five canvas games, the game menu and the rules dialog in a browser. Use after changing pixel-hari-sukan or before opening a PR."
---

# Verify pixel-hari-sukan

Pixel Hari Sukan is a static site with no build step: a hub `index.html` with five game cards, and one folder per game (`bola-keranjang`, `badminton`, `bola-sepak`, `lari-100m`, `lontar-peluru`), each with `index.html` + `game.js`. Games draw on `canvas#c` with the shared `engine.js` and `shell.js`. `shell.js` adds the game menu (`#menu-btn`, list `#list` with 「All games」), the `Rules` button and `dialog#rules`, and the `sound on` / `sound off` toggle. Score and status are HTML text above the canvas. Space or Enter acts as a tap.

Run from the repo root:

```bash
node .cursor/skills/verify-pixel-hari-sukan/scripts/verify.mjs launch
node .cursor/skills/verify-pixel-hari-sukan/scripts/verify.mjs doctor
node .cursor/skills/verify-pixel-hari-sukan/scripts/verify.mjs drive hub
node .cursor/skills/verify-pixel-hari-sukan/scripts/verify.mjs drive badminton
node .cursor/skills/verify-pixel-hari-sukan/scripts/verify.mjs drive menu
node .cursor/skills/verify-pixel-hari-sukan/scripts/verify.mjs drive rules
node .cursor/skills/verify-pixel-hari-sukan/scripts/verify.mjs drive games
node .cursor/skills/verify-pixel-hari-sukan/scripts/verify.mjs cleanup
```

Playwright: set `PLAYWRIGHT=/abs/path/to/playwright/index.mjs`.

## Launch

`launch` starts the repo's `node serve.mjs` with `PORT=4370` (`VERIFY_PORT`), detached. Ready means `GET /` is 200. Pid and port go to `/tmp/verify-pixel-hari-sukan-run/run.json`, logs to `server.log`. The default port 5300 is left for a person playing locally. It refuses a port taken by something else.

## Doctor

`doctor` checks the recorded pid, the port, and 200 for `/`, each game's `index.html`, `engine.js` and `shell.js`.

## Drive

`drive <feature>` uses a 1000×800 browser. Features: `hub`, `badminton`, `menu`, `rules`, `games`. Canvas games have no DOM for the play field; drive them with keyboard Space on the focused canvas and read the score/status text.

## Evidence

`/tmp/verify-pixel-hari-sukan-evidence/<feature>/` gets `page.png`, `aria.txt`, `meta.json`. `badminton` also saves `before.png`; `menu` and `rules` save `menu-open/` and `rules-open/`; `games` saves one screenshot per game.

## Cleanup

`cleanup` stops only the recorded server process group and deletes `/tmp/verify-pixel-hari-sukan-run/`. Evidence stays.

## Helpers

`scripts/verify.mjs` is the only helper.
