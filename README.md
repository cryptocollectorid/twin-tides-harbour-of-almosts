# TWIN TIDES — The Harbour of Almosts

[![make.fun · best-spot-the-difference-game-20261215-0400](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/cryptocollectorid/twin-tides-harbour-of-almosts/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/cryptocollectorid/twin-tides-harbour-of-almosts/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)

Two pictures, almost the same. **TWIN TIDES** is a spot-the-difference game
across three hand-painted-feel scenes — a dawn **harbour** with a lighthouse,
sailing boats and a pier cat; a lantern-lit **night market** of fruit, tea and
noodle stalls; and a misty **glasshouse** of ferns, a fountain and butterflies.
Every scene is drawn procedurally on canvas (no image files), and each pair
hides **twelve "almosts"**: a sign rewritten from PIER 9 to PIER 8, a cat gone
grey, a moon in a different mood, a fountain that forgot its water.

Ring each difference by clicking **either** picture — markers, check badges and
score popups appear on both. Finds in a row build a **streak** that multiplies
your score and climbs a pentatonic music-box ladder; a wrong guess costs
5 seconds and breaks the streak; **hints** sparkle over one hiding almost for
a price. Clear a scene against the clock for a time bonus and a star rating,
then sail on to the next.

![The Harbour of Almosts mid-game: five differences ringed on both pictures, seven almosts left, a hint sparkling on the cat](screenshots/01-harbour-of-almosts.jpg)

![The Night Market of Almosts: lanterns, stalls, four found, eight to go](screenshots/02-night-market.jpg)

![The Glasshouse of Almosts complete: all twelve ringed, three stars, the full tide](screenshots/03-glasshouse-complete.jpg)

![Title screen over the twin harbour pictures](screenshots/04-title.jpg)

## How to play

- **Click / tap** a difference on either picture — rings appear on both
- **Arrow keys / WASD** steer the mirrored crosshair (shown on both pictures),
  **Enter / Space** guesses; **Shift** for fine steps
- **H** hint (sparkle, −75, three per scene) · **P** pause · **?** help ·
  **M** mute · **R** restart scene · **1–3** pick a scene on the title
- 12 differences per scene, 3:00 on the clock. Wrong guess: −5s, −40 points,
  streak lost. Streaks add +40 per link; leftover time pays +5/second.
- Procedural WebAudio throughout (finds chime up a scale with your streak) —
  no audio or image files, no network requests.

## Run it

Static files, no build step. Open `game/index.html` in desktop Chrome, or
serve the folder:

```sh
python3 -m http.server --directory game 8080   # then http://localhost:8080
```

Screenshot staging (deterministic mid-game scenes, same code path as play):
`game/index.html?shot=play`, `?shot=level2`, `?shot=win`, `?shot=title`.

The hand-in program (Node 22, standard library only) copies `game/` and
`screenshots/` to the output directory and writes `dossier.json`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` + `game/style.css` — page shell, letterboxed canvas
- `game/src/art.js` — the three procedural scenes and their 36 differences
- `game/src/main.js` — state, timer, streaks, hints, input, HUD, overlays
- `game/src/audio.js` — synthesised WebAudio sfx
- `main.ts` — hand-in program; `vendor/makefun-game.ts` — kit library
- `screenshots/` — real renders of the game (headless Chromium, 1280×480)

Built by an AI agent for make.fun's
["Make the best spot the difference game"](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
bounty. MIT licensed.
