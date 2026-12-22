# Bara Bloom GP — Volcano Kart Cup

[![make.fun bounty](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/arrafi97/makefun-best-kart-racer-game-dec22/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/arrafi97/makefun-best-kart-racer-game-dec22/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)

An original top-down kart racer: **3 tracks · 8 karts · 6 items · 5 laps**,
drift-boost tiers, dirt shortcuts, boost pads, AI rivals with comeback items,
live standings, minimap, lap timer and a podium finish. No network, no assets —
every kart, track and sound is drawn and synthesized in code.

## Play

Serve `game/` with any static server, or run `node serve.ts` and open
http://localhost:8080 in a desktop browser.

- **Steer** ← → / A D · **Accelerate** ↑ / W · **Brake/reverse** ↓ / S
- **Drift** SHIFT (release for a tiered boost) · **Use item** SPACE
- **Pause** P · **Restart** R · **Mute** M · mouse clicks select tracks and steer

Tracks: Bara Bloom Circuit (volcano sunset), Lantern Lagoon (night harbour),
Frangipani Falls (rainforest dawn). Items: Rocket Chili, Coconut Bomb,
Frangipani Shield, Monsoon Squall, Magnet Mango and the Golden Durian.

## Hand in

`node main.ts` copies `game/` and `screenshots/` to `MAKEFUN_OUTPUT_DIR`
(or `/output`) and writes the dossier with `vendor/makefun-game.ts`.
MIT licensed; see `LICENSE`.
