# Starforge Salvage

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/edanteuu/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/edanteuu/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

A complete, original one-screen arcade game that runs offline in a desktop
browser from static files. No network, no downloads, no build step.

**Endless waves · 6 hazard types · 5 power-ups · x8 combo chains · near-miss
bonuses · risk shards**

You pilot a salvage drone through a neon asteroid field around a dying
starforge. Gold star-shards rain down — catch them to score. Chain catches
without missing and your combo multiplier climbs to x8; let one shard slip
past and the chain breaks. Shards that spawn beside a hazard glow white-hot
and pay triple, and threading past a hazard without dying pays a near-miss
bonus: the game pays for risk. Three lives, an extra life every 10,000
points, and waves that keep escalating — mines arm on wave 2, hunter drones
and splitter asteroids arrive on wave 3, laser sentries lock on from wave 4,
gravity vortices bend your flight from wave 6, and every fifth wave surges.

## How to play

| Action | Controls |
| --- | --- |
| Fly | Arrow keys / WASD, or steer with the mouse |
| Nova bomb (clears the field) | Space or click |
| Start / restart | Space or click |
| Pause | P or Esc |
| Mute | M |

## The field

- **Six hazards** — drifting debris, pulse mines with visible blast rings,
  hunter drones that steer after you, splitter asteroids that break into
  three fast fragments, laser sentries that telegraph then fire, and
  gravity vortices that pull you and the shards in. Every death names its
  cause on screen.
- **Five power-ups** — star-shards (100 pts), combo crystals (250 pts and a
  multiplier step), shields that absorb one hit, magnets that bend shards
  toward you for 6 seconds, and nova bombs that clear the field.
- **Scoring that pays for risk** — combo chains up to x8, risk shards worth
  triple beside hazards, near-miss bonuses for close calls, +500 for every
  wave cleared, and an extra life every 10,000 points.
- **Feel** — same-frame controls, particle bursts, screen shake, hit
  flashes, score popups, a parallax starfield, synthesized Web Audio sound
  effects and a looping bass-and-arpeggio track, and instant restarts.

## Screenshots

The cover shows wave 8 mid-action: score and x6 combo at the top, lives in
the corner, the shielded drone threading between hunters, mines, a
splitting asteroid and a sentry's telegraph line, risk shards glowing beside
the hazards. The others show a wave-10 surge under a vortex warning with a
nova ring expanding, the game-over screen with its run stats, and the title
screen with the full salvage manifest.

## Play it

Open `game/index.html` in a desktop browser, or serve `game/` with any
static server. To build the entry dossier, run `node main.ts` (Node 22);
it copies `game/` and `screenshots/` to the output directory and writes
`dossier.json`.

Entry for the [make.fun bounty](https://make.fun/bounty/best-arcade-game-20261201-2000) — best arcade game.
