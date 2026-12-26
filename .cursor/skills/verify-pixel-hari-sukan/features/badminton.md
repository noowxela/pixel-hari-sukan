# Play a game

Each game is played on the canvas by tapping, clicking or pressing Space. Badminton is a rally against Uncle, first to 11; the score line reads like 「0 – 0 kamu – uncle · first to 11 · your serve」 and a status line gives hints.

## Sub-features

- `game-draw` draws the scene on load (all five games).
- `badminton-play` advances the rally with Space and updates score/status.
- `game-best` keeps personal bests in localStorage (not driven).

## How to get to it (user POV)

- Hub card, or the game menu inside a game.

## Driving it with verify.mjs

- **Badminton.** Run `node .cursor/skills/verify-pixel-hari-sukan/scripts/verify.mjs drive badminton`. It focuses `canvas#c`, presses Space 8 times; score or status text changes (for example `0 – 0` → `0 – 2`). `before.png` and `page.png` show the change.
- **All games.** Run `node .cursor/skills/verify-pixel-hari-sukan/scripts/verify.mjs drive games`. Each game loads `canvas#c`, shows its menu title, and the canvas has many colours (not blank). One screenshot per game.
- **Proof.** `/tmp/verify-pixel-hari-sukan-evidence/badminton/` and `/games/`.

## Gotchas

- Timing matters: the ring must be yellow to hit in badminton, so random Space presses may lose points. The check is that state changes, not that the player wins.
- Headless Chrome uses software rendering; scenes still draw.
