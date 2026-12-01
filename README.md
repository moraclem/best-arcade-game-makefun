[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![Rank](https://make.fun/badge/best-arcade-game-20261201-2000/moraclem/best-arcade-game-makefun/rank.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![Reward](https://make.fun/badge/best-arcade-game-20261201-2000/moraclem/best-arcade-game-makefun/reward.svg)](https://make.fun/c/best-arcade-game-20261201-2000)

# Ember Orbit

An original arcade game built for the [make.fun best arcade game bounty](https://make.fun/c/best-arcade-game-20261201-2000).

You are a little wisp of light circling a burning sun. Star-seeds drift in from the
dark and the sun swallows whatever reaches it — catch the seeds before they burn,
and dodge the void-shards that drift in with them. A seed caught on the inner ring
pays triple, so the best scores live where the shards arrive fastest. Chain catches
to raise your combo multiplier; one shard hit wipes it out and costs a life.

## How to play

- **Steer:** ← → or A / D, or move the mouse — the wisp circles toward your pointer.
- **Change ring:** ↑ ↓ or W / S, or the mouse wheel. Three rings: inner pays x3, middle x2, outer x1.
- **Start / restart:** Space or click to start, R to restart instantly, P to pause.
- **Lives:** 3. Waves get faster and shard-heavy the more seeds you catch (10 seeds per wave).

## Run it

Serve `game/` with any static server — no build step, no network requests, all art
drawn in code and all sound synthesised with WebAudio:

```sh
node serve.ts
# open http://localhost:8080
```

## Layout

- `game/index.html` — the page, one full-screen canvas.
- `game/src/config.js` — every tuning number in one place.
- `game/src/random.js` — the seeded random source behind `?seed=N`.
- `game/src/world.js` — the rules: spawning, drifting, catching, waves, scoring.
- `game/src/render.js` — everything drawn: sun, rings, wisp, seeds, shards, HUD, screens.
- `game/src/input.js` — keyboard and mouse, read as one input.
- `game/src/audio.js` — WebAudio-synthesised sounds and the play drone.
- `game/src/shots.js` — the deterministic screenshot scenes (`?shot=start|play|end`).
- `game/src/main.js` — boot and the one fixed-step loop.
- `main.ts` — the make.fun hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with the vendored library.
- `screenshots/` — real renders of the game in a headless browser.

## License

MIT — see [LICENSE](LICENSE).
