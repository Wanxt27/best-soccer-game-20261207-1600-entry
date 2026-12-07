# Sepak Bola Senja — Kampung Cup

[![Best Soccer Game](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![Rank](https://make.fun/badge/best-soccer-game-20261207-1600/Wanxt27/best-soccer-game-20261207-1600-entry/rank.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![Reward](https://make.fun/badge/best-soccer-game-20261207-1600/Wanxt27/best-soccer-game-20261207-1600-entry/reward.svg)](https://make.fun/c/best-soccer-game-20261207-1600)

An original 5-a-side street-soccer game played at dusk on a kampung ground:
**RT 05 vs RT 07**, under string lights, with the neighbourhood crowd
cheering from the stands. Open `game/index.html` in a desktop browser —
it plays offline, no network requests, all art drawn procedurally on canvas.

## How to play

- **Move:** WASD or arrow keys — you control the ringed player (nearest to the ball after a pass).
- **Space:** pass to an open teammate ahead of you, or shoot at goal when nobody is open. Shots rise off the grass.
- **Shift:** sprint (drains stamina; the bar under your player shows it).
- **Mouse:** click a teammate to take control of them; click open grass while you hold the ball to pass toward it.
- **R:** play again after full time.

## The match

- 90-second match with a live clock and scoreboard.
- Goal detection, kickoff resets, a roaring crowd when the ball crosses the line.
- Full-time whistle and a result screen — win, lose or draw.
- Simple AI: RT 07 presses the ball, tackles by crowding the carrier, dribbles, passes and shoots; the keeper tracks the ball along the line.

## Files

| File | Job |
| --- | --- |
| `game/index.html` | Page and canvas |
| `game/src/main.js` | Entry point, game loop, scoreboard and overlays |
| `game/src/state.js` | Match state: clock, score, phase, pitch geometry |
| `game/src/pitch.js` | Dusk sky, string lights, stands, crowd, pitch and goals |
| `game/src/players.js` | Formations, movement, AI, stamina |
| `game/src/ball.js` | Ball physics, dribbling, tackles, kicks, goals |
| `game/src/input.js` | Keyboard and mouse |
| `game/src/shots.js` | `?shot=1..4` presets that stage a screenshot |
| `game/src/sounds.js` | WebAudio whistle, kick and crowd cheer |

`main.ts` (Node 22, stdlib only) copies `game/` and `screenshots/` to
`$MAKEFUN_OUTPUT_DIR` (or `/output`) and writes `dossier.json` with
`buildDossier` from `vendor/makefun-game.ts`. Run it twice: both runs write
the same bytes.

## Screenshots

1. `screenshots/1-opening.jpg` — kickoff, 0–0, 01:30
2. `screenshots/2-play.jpg` — mid-play, 1–0, 00:47
3. `screenshots/3-goal.jpg` — "GOOOL! RT 05!", crowd roaring, 2–1
4. `screenshots/4-fulltime.jpg` — full-time result screen, 2–1

## License

MIT — see `LICENSE`.
