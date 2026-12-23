# Pixel Hari Sukan

Pixel sports in a Malaysian park. Five small browser games, each shown as an isometric pixel diorama of a taman: plain JavaScript with its own software rasteriser, no build step and no dependencies. The hub cards use stills captured from the games.

The look and the renderer come from [Pixel Plays](https://github.com/amirmushichge/pixel-plays) by AmirMushich (concept by abhi), used under the MIT License. The scenes, games and sounds here are new.

## Games

| Game | Folder | What you do | Input |
|------|--------|-------------|-------|
| Bola Keranjang | [bola-keranjang/](bola-keranjang/) | Ten shots around the arc, five 2-pointers then five 3-pointers; an adik fetches the ball | Hold and release inside the yellow notches |
| Badminton | [badminton/](badminton/) | Rally-point game against Uncle, first to 11 | Tap while the ring on his court is yellow |
| Bola Sepak | [bola-sepak/](bola-sepak/) | Five penalties against a keeper who reads you better each kick | Tap to lock the side, tap again to lock the height |
| Lari 100m | [lari-100m/](lari-100m/) | Hari Sukan 100 metres for Kuning in lane 3; two false starts and you are out | Tap as fast as you can after the gun (or ← →) |
| Lontar Peluru | [lontar-peluru/](lontar-peluru/) | Three shot put throws against the other rumah sukan | Hold to spin up, release when the arrow is yellow (about 40°) |

Space or Enter works as the tap on a keyboard. Personal bests are kept in the browser's localStorage.

## Run

Open `index.html` straight from disk to see the games hub, or serve the folder (needs [Node.js](https://nodejs.org/), nothing to install):

```bash
node serve.mjs
```

Then open http://127.0.0.1:5300/. Any static host works too (GitHub Pages, Vercel, Netlify): the site is plain files.

## Files

- `index.html`: games hub, with a card for each game.
- `img/`: stills of each game scene, used on the hub cards.
- `engine.js`: renderer (camera, depth buffer, colour ramps, shadows, edges, figures, wind), scenery (rain trees, coconut palms, wakaf, khemah, Jalur Gemilang, kapcai, lamps, benches), people with tudung or songkok, the power meter and target ring, HUD text and synthesised sound. Everything is a global, as in Pixel Plays.
- `shell.js`: game menu (including All games, back to the hub), rules popup, credits, sound toggle, input, theme changes and the frame loop. `SukanTaman.start(game)` boots a game.
- `style.css`: shared page style, light and dark.
- `<game>/index.html` + `<game>/game.js`: one folder per game. A game object supplies `id`, `title`, `rules`, `label`, `scene`, `bake`, `reset`, `update`, `draw`, `down` and `up`.

## Add a game

1. Copy a game folder, rename it, and change the game object in `game.js` (keep `SukanTaman.start(yourGame)` at the end).
2. Add `{ id, title }` to `GAMES` in `shell.js` so it shows in the menu.
3. Add a card on the hub in `index.html`, with a still in `img/`.
4. Ideas waiting: sepak takraw, congkak, gasing, wau.

## Visual rules (kept from Pixel Plays)

- One small place floating on the page, with no UI chrome around it.
- 360×280 canvas, nearest-neighbour upscale, integer device-pixel scale, fixed 30° orthographic camera.
- Four shade levels with Bayer dither; hue-shifted ramps (shadows to violet, lights to warm yellow).
- Long hard shadows falling screen-right; characters stay sharp, with flat bands and no dither.
- Only plants move on their own, in whole pixels at 8 fps, and they stop under `prefers-reduced-motion`.

## License

MIT, see [LICENSE](LICENSE). The renderer is adapted from Pixel Plays (MIT, © 2026 Amir Mushich). The Pixel Plays music is not MIT and is not included.
