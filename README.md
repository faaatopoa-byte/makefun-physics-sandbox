[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/faaatopoa-byte/makefun-physics-sandbox/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/faaatopoa-byte/makefun-physics-sandbox/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

# Runtuh! — Collapse Lab

A 2D physics sandbox game that runs offline in a desktop browser from its
own files. Build structures from beams, planks, wheels, ropes and weights —
then knock them down with a wrecking ball, a quake, or the wind.

## Play

Open `game/index.html` in desktop Chrome (or serve `game/` with any static
server). No network request, no install, no build step.

## Tools (toolbar, keys 1–8)

| Tool | What it does |
| --- | --- |
| Tangan (1) | Grab a piece, drag it, let go |
| Balok (2) | Drag from one point to another to place a wooden beam |
| Papan (3) | Click to place a steel plank |
| Roda (4) | Click to place a rolling wheel |
| Tali (5) | Drag between two points to hang a rope |
| Beban (6) | Click to place a heavy 10t weight |
| Bola Perusak (7) | Click to hang a wrecking ball from a crane |
| Hapus (8) | Click a part to remove it |

Beam ends snap to nearby joints, so beams join into real structures.
`Spasi` triggers the big action button, `Q` quake, `W` wind, `C` clear.

## Challenges

- **Bebas** — free play. Build anything, then wreck it.
- **Jembatan** — build a bridge across the gap, then press **UJI BEBAN**:
  a cart rolls across. If it reaches the far cliff, the bridge holds.
- **Menara** — stack a tower as tall as you can on the pedestal, then press
  **GEMPA!** and see what is left standing. Height is scored in metres.
- **Hancurkan** — a target wall stands on a pedestal. You have 3 wrecking
  balls. Knock every crate off to win.

## How it works

The physics engine is handwritten verlet (`game/src/physics.js`): particles,
rod and rope constraints, circle collisions, ground friction, breakable beams.
Sound is synthesized in code with WebAudio (`game/src/audio.js`) — no audio
files. Screenshots are real renders of the game: `game/src/shots.js` stages
each scene (`?shot=1..4`) and plays the physics forward to the captured
moment.

## Files

- `game/index.html` — the page, toolbar and HUD
- `game/src/config.js` — every tunable number and the palette
- `game/src/rng.js` — seeded random for deterministic scenes
- `game/src/physics.js` — the verlet engine
- `game/src/world.js` — the world, statics and every buildable part
- `game/src/render.js` — the canvas painter
- `game/src/audio.js` — synthesized sound effects
- `game/src/challenges.js` — the three challenges and scoring
- `game/src/input.js` — mouse, touch and keyboard input
- `game/src/ui.js` — toolbar, tabs, score and hints
- `game/src/shots.js` — the four screenshot scenes
- `game/src/main.js` — the controller and game loop
- `main.ts` — hands the game in: copies `game/` + `screenshots/` to
  `/output` and writes `/output/dossier.json`
- `screenshots/` — 4 real renders of the game, the first the cover

## License

MIT — see `LICENSE`.
