# Game menu

Inside a game, the 「<Game> ▾」 button at top centre opens a list: All games, then the five games, with the current one marked.

## Sub-features

- `menu-open` opens the list.
- `menu-escape` closes it with Escape.
- `menu-all` goes back to the hub via All games.
- `menu-switch` opens another game (not driven).

## How to get to it (user POV)

- Click the game title button at the top of a game.

## Driving it with verify.mjs

- Run `node .cursor/skills/verify-pixel-hari-sukan/scripts/verify.mjs drive menu`. On Lari 100m it clicks `#menu-btn` (`aria-expanded` becomes true; list shows All games + 5 games), presses Escape (closed), reopens and clicks `All games`; URL becomes `/index.html`.
- **Proof.** `/tmp/verify-pixel-hari-sukan-evidence/menu-open/` and `/menu/`.

## Gotchas

- All games links to `../index.html`, so the hub URL is `/index.html`, not `/`.
