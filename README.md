# Gobble Dash — A Turkey's Great Escape

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/jakiww/turkey-run-game/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/jakiww/turkey-run-game/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

A turkey escape game for the [make.fun bounty **turkey-run-game-01**](https://make.fun/bounty/turkey-run-game-01): Thanksgiving
is coming, and one turkey is not waiting around to be dinner. Outrun the farmer
3000 metres — farmyard, barn, kitchen, then the woods — jumping fences and hay
bales, ducking low beams, dodging falling carving knives and oven flames, hiding
in haystacks, and grabbing corn on the way.

## How to play

Open `game/index.html` in a desktop browser (or serve the folder: `node serve.ts`,
then http://localhost:8080).

- **Space / ↑ / W / click / tap** — jump (hold for a higher leap, tap for a hop)
- **↓ / S** — duck, and hide inside a haystack when the farmer is close
- **← / → or A / D** — shuffle back and forward
- **P** — pause, **M** — sound on/off, **R** — restart

## The chase

- The farmer is always behind you. The **FARMER** bar is your real health: every
  stumble, knife and oven blast pulls him closer; clean running wins the gap back.
- **3 lives.** Corn is +10, golden corn +25, a feather is an extra life (max 3).
  Mud slows you down, so jump it or slog through it while the farmer gains.
- The farmer lunges in a sprint every so often — a red **SPRINT!** warning gives
  you a moment to get ahead. Duck into a haystack and he searches the wrong place
  while you slip away.
- Escape at 3000 m to win. Your best score is saved in the browser.

## Screenshots

- `screenshots/1-start.jpg` — title screen
- `screenshots/2-play.jpg` — the barn, mid-chase
- `screenshots/3-kitchen.jpg` — the kitchen, knives and ovens
- `screenshots/4-end.jpg` — escaped!

## Tech

Plain HTML, CSS and ES modules — no libraries, no network requests, no external
assets. The art is drawn on a `<canvas>`, the sound is synthesized with WebAudio.
`main.ts` hands the game in: it copies `game/` and `screenshots/` to `/output` and
writes `/output/dossier.json` with the vendored make.fun library.

## Play code

makefun-glove-pony-raven
