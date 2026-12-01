# Aurora Angler

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Van7art/best-arcade-game-20261201-2000-entry/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Van7art/best-arcade-game-20261201-2000-entry/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

Dive the glowing sea. Hook the light. Dodge the dark.

An original arcade fishing game that runs entirely from static files in a
desktop browser — no network, no build step, no libraries. Open `game/index.html`
from any static server (or run `node serve.ts` and visit
http://localhost:8082) and play.

## How to play

You are a diver floating just under the surface of a luminous sea. Fish
swim past in glowing schools; cast your line, steer the hook onto one, and
reel it up before the black tide swallows the shallows.

- **← → or A / D** — swim left and right (the mouse steers the diver too)
- **SPACE or CLICK** — cast the line, steer the hook while it sinks, and
  lock the reel while reeling
- **ENTER** — start the game
- **R** — restart instantly after game over

## The reel

While a fish is on the line, the tension needle swings. Press SPACE (or
click) while it is in the **green zone** for a **PERFECT REEL** worth 1.5×
points. Lock it in the red zone and the line snaps — the fish escapes and
your combo resets. Reel a fish all the way to the surface to bank it.

## Scoring

| Catch | Points |
| --- | --- |
| Glowfish | 10 |
| Lanternfish | 25 |
| Deepfish (Depth 2+) | 50 |
| **Golden Aurora Koi (Depth 3+)** | **150** |

Perfect reels pay 1.5×, and every catch in a row without a miss adds a combo
bonus of +5 per step (up to +40). Rusted junk is worth 0 — reel it in and
you lose a life.

## Depths

Every 5 catches the sea takes you one **DEPTH** deeper: the fish get faster
and richer, eels multiply, and the black tide climbs faster. The tide rises
from the sea floor the whole time; let it reach the shallows and you lose a
life. Spike eels bite the hook or the diver — each one costs a life.

You have 3 lives (♥♥♥, top-left). The **SCORE** sits top-centre, the
**DEPTH** top-right, and your best score is remembered between visits.

## Files

- `game/index.html` — the page; `game/src/` holds the whole game:
  `main.js` (boot + loop), `sea.js` (simulation), `render.js` (drawing),
  `input.js` (keyboard + mouse), `audio.js` (synthesised WebAudio SFX),
  `config.js` (constants), `shots.js` (screenshot scenes)
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to
  `/output` (or `$MAKEFUN_OUTPUT_DIR`) and writes `dossier.json`
- `serve.ts` — tiny static server for `game/` on port 8082
- `shots.json` — the four screenshot scenes and their `?shot=` queries
- `screenshots/` — real renders of the game in a browser
