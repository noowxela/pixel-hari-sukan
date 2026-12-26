# Games hub

The hub introduces 「Pixel sports in a Malaysian park」 and shows five game cards with a still, title and description. Clicking a card opens that game.

## Sub-features

- `hub-cards` lists five cards.
- `hub-stills` loads each card image.
- `hub-open` opens a game from its card.

## How to get to it (user POV)

- Open `/` or `index.html`.

## Driving it with verify.mjs

- **Open.** Run `node .cursor/skills/verify-pixel-hari-sukan/scripts/verify.mjs drive hub`. Heading `Pixel sports in a Malaysian park`; `.card a` has 5 links; all `.card img` are loaded.
- **Open game.** It clicks the Badminton card; URL becomes `/badminton/index.html` and `canvas#c` is present.
- **Proof.** `/tmp/verify-pixel-hari-sukan-evidence/hub/`.

## Gotchas

- Card link names include the description text; match with `/^Badminton:/`.
