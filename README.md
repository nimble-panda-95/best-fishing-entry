# Embermere — a dusk-lake fishing day

[![make.fun competition](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/c/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/nimble-panda-95/best-fishing-entry/rank.svg)](https://make.fun/c/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/nimble-panda-95/best-fishing-entry/reward.svg)](https://make.fun/c/best-fishing-game-20261213-1200)

An original fishing game built for the make.fun
[best fishing game](https://make.fun/c/best-fishing-game-20261213-1200) bounty.
Static files, no build step, no network: open `game/index.html` in a desktop
browser (or serve `game/` with any static server) and fish.

## How to play

- **Hold** mouse or Space to charge the cast, **release** to let it fly.
  Landing in the gold zone is soft and far.
- Watch the bobber. Nibbles tease with small dips; the true bite plunges
  with a splash and a **!** — click or press Space inside the window to set
  the hook. Striking at a nibble usually scares the fish off.
- **Hold** to reel while the fish rests. **Let go** while it surges and
  runs: reeling into a run spikes the line tension until it snaps, and too
  much slack lets the fish slip away. Read the fish, don't mash.
- Four spots (Old Dock, Reed Beds, The Deep Hole, Falls Pool) and a turning
  day (dawn, day, dusk, night) decide what bites. Twelve species fill the
  logbook; golden variants pay triple.
- Fish sell the moment they land. Spend coins in the tackle shop on rod,
  line and lure upgrades, and unlock the deeper spots from the spot tabs.

Keys: `1`-`4` spots · `L` logbook · `B` shop · `M` mute · `Esc` back.
Progress (coins, gear, logbook) persists in localStorage.
Add `?seed=<number>` to the URL for a reproducible lake.

## Layout

- `game/` — the game itself: `index.html` plus ES modules under `game/src/`,
  one job each (species, gear, fight logic, fish art, scene, screens, audio,
  save, rng, main loop). Canvas 2D, WebAudio-synthesized sound, no assets.
- `screenshots/` — four renders of the game running.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` via `vendor/makefun-game.ts`.
- `vendor/makefun-game.ts` — the make.fun kit library, unchanged.

MIT licensed; see `LICENSE`.
