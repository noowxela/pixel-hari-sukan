# Rules and sound

The `Rules` button at top right opens a dialog with the game's rules. The sound button toggles between 「sound on」 and 「sound off」.

## Sub-features

- `rules-open` opens the dialog titled with the game name.
- `rules-close` closes it with Close.
- `sound-toggle` switches sound on/off.

## How to get to it (user POV)

- Click `Rules` in a game; click the sound button in the credits line.

## Driving it with verify.mjs

- Run `node .cursor/skills/verify-pixel-hari-sukan/scripts/verify.mjs drive rules`. On Bola Sepak it clicks `Rules`; `dialog#rules` is visible, titled `Bola Sepak`, with rule steps (`rules-open/`). It clicks `Close`; dialog hides. It clicks the sound button; label changes `sound on` → `sound off`.
- **Proof.** `/tmp/verify-pixel-hari-sukan-evidence/rules/`.

## Gotchas

- Sound preference persists in localStorage; fresh contexts start with sound on.
