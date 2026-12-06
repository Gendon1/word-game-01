# Word Alchemy

[![make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) [![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Gendon1/word-game-01/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) [![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Gendon1/word-game-01/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

Entry for [Build a Word Game People Want to Play](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01).

**Word Alchemy** — fuse two word tiles into one real compound word. Each
round deals a tray of eight tiles with exactly one fusion hiding in it:
SUN + FLOWER makes SUNFLOWER, BUTTER + FLY makes BUTTERFLY, FIRE + WORK
makes FIREWORK. Pick two tiles — a hit scores with a streak bonus and lands
in the alchemy log, a miss is a strike. Fuse all ten words before the
two-minute clock runs out; three strikes ends the game. Hints glow one
correct tile (three per game, 25 points each), and S re-deals the tray.

## How it plays

- **One fusion per tray** — the decoys were chosen by hand so no other pair
  on the tray forms a real word; spotting the one true pair is the game.
- **Feedback you can read** — the two picked tiles fly together, the fused
  word bursts big in the middle with its points, and the log keeps every
  fusion and every miss.
- **Streaks and the clock** — consecutive fusions pay more, and the
  two-minute clock (plus a time bonus for winning) makes every detour cost
  something. Three wrong fusions ends the run.
- **A short game that finishes** — ten rounds, win or lose, with a final
  screen listing every word you fused.

## Files

- `game/src/config.js` — tuning, palette, tray and stage layout.
- `game/src/words.js` — the ten rounds and the fusion rule (exactly one pair per tray).
- `game/src/random.js` — the seeded random source (one seed, one tray order).
- `game/src/input.js` — keyboard picks (1–8), hint, shuffle, pause, mute, mouse clicks.
- `game/src/world.js` — the rules: rounds, score, streak, strikes, timer, hints, win and lose.
- `game/src/render.js` — all drawing: sky, HUD, fusion stage, log, tray, screens.
- `game/src/audio.js` — synthesized WebAudio: clicks, fusion chimes, buzzes, fanfare.
- `game/src/shots.js` — the autopilot that stages the screenshots.
- `game/src/main.js` — boot, the fixed-step loop, the four screens.

## Play it

Serve `game/` with any static server and open `index.html` in a desktop
browser. No network requests, no build step, no files but the ones here.

## Screenshots

Four real renders of the game's own code (`shots.json` lists the scenes):
`1-cover.jpg` is the moment SUN + FLOWER fuses into SUNFLOWER; `2-start.jpg`
the title screen with the how-to-play panel; `3-play.jpg` a round in progress
with one tile picked; `4-end.jpg` the alchemy complete, all ten words fused.
