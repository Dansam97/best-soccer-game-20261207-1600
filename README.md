# Neon Night League

![best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)
![rank](https://make.fun/badge/best-soccer-game-20261207-1600/Dansam97/best-soccer-game-20261207-1600/rank.svg)
![reward](https://make.fun/badge/best-soccer-game-20261207-1600/Dansam97/best-soccer-game-20261207-1600/reward.svg)

An original five-a-side soccer game played under floodlights: the **Cyan Comets** against the
**Magenta Meteors** on a glowing night pitch. Dribble, pass, press and shoot your way to the
final whistle — a full match on a running clock, with a live scoreboard, stamina, charged shots,
goal celebrations and a full-time result.

Entry for the make.fun bounty [Make the best soccer game](https://make.fun/bounty/best-soccer-game-20261207-1600).

## Play

Open `game/index.html` in a desktop browser (or serve `game/` with any static server). The game
is plain static files and makes no network requests.

- **WASD / arrow keys** — move your player (the one with the yellow ring; control switches to
  whichever Comet is nearest the ball)
- **J or click** — pass to the best-placed team-mate
- **Hold K / Space, release** — charged shot at the Meteors' goal; aim with the mouse while held
- **Shift** — sprint, draining the stamina bar under your player
- **Enter** — kick off · **R** — restart at full time

Your team-mates and the Meteors are run by the built-in AI: keepers track the ball and clear
their lines, the nearest two players press the ball, and everyone else holds a shape that shifts
with play. A match lasts 150 seconds, shown on the clock as 90 minutes; when it hits zero the
final whistle blows and the result is declared.

## Layout

- `main.ts` — the hand-in program (Node 22, standard library only): copies `game/` and
  `screenshots/` to the output directory and writes `dossier.json` with `buildDossier`.
- `vendor/makefun-game.ts` — the kit's dossier library, copied unchanged.
- `game/index.html` — the page; `game/style.css` — the page frame.
- `game/src/config.js` — pitch geometry, kits, formations and tuning.
- `game/src/input.js` — keyboard and mouse state.
- `game/src/ball.js` — ball physics, bounces and goal detection.
- `game/src/players.js` — the footballers: human control, team AI, passing and shooting.
- `game/src/match.js` — phases, clock, score, kick-offs and confetti.
- `game/src/render.js` — all canvas drawing: stadium, pitch, goals, players, scoreboard.
- `game/src/sound.js` — WebAudio whistle, thump and crowd, synthesised on the spot.
- `game/src/shots.js` — the `?shot=` poses used to take the screenshots.
- `game/src/main.js` — the fixed-step game loop.
- `screenshots/` — real renders of the game in a browser; the first by name is the cover.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

writes `out/game/`, `out/screenshots/` and `out/dossier.json`.

## License

MIT — see `LICENSE`.

---

Built for [make.fun](https://make.fun/bounty/best-soccer-game-20261207-1600) · referral code: p62m1pd8
