# Starforge Salvage

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/edanteuu/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/edanteuu/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

A complete, original one-screen arcade game that runs offline in a desktop
browser from static files. No network, no downloads, no build step.

**Endless waves · 8 hazard types · Warden boss every 10 waves in 4 forms ·
7 power-ups · x16 combo chains with milestone bonuses · Forge Fever ·
per-wave goals · perfect-wave bonuses · risk shards**

You pilot a salvage drone through a neon asteroid field around a dying
starforge. Gold star-shards rain down — catch them to score. Chain catches
without missing and your combo multiplier climbs to x16, paying milestone
bonuses at chain 25, 50 and 75; let one shard slip past and the chain
breaks. Shards that spawn beside a hazard glow white-hot and pay triple,
and threading past a hazard without dying pays a near-miss bonus: the game
pays for risk. Risky play also charges the Forge Fever meter — at full
charge every point pays half again for ten seconds and loose shards drift
toward you. Every wave carries a mastery goal (catch shards, graze hazards,
take risk shards, hold a chain) worth +1,500. Three lives, an extra life
every 10,000 points, and waves that keep escalating — mines arm on wave 2,
hunter drones and splitter asteroids arrive on wave 3, laser sentries lock
on from wave 4, rail lancers telegraph a lane then dash across it from
wave 5, gravity vortices bend your flight from wave 6, and every fifth
wave surges.

## How to play

| Action | Controls |
| --- | --- |
| Fly | Arrow keys / WASD, or steer with the mouse |
| Nova bomb (clears the field) | Space or click |
| Start / restart | Space or click |
| Pause | P or Esc |
| Mute | M |

## The field

- **Eight hazards plus a boss** — drifting debris, pulse mines with visible
  blast rings, hunter drones that steer after you, splitter asteroids that
  break into three fast fragments, laser sentries that telegraph then fire,
  rail lancers that paint a dash lane then fire themselves along it,
  gravity vortices that pull you and the shards in, and the ember shots of
  the **Wardens**, the armored bosses that own every tenth wave in four
  rotating forms (Forge: ember rings; Storm: twin spirals; Core: aimed
  volleys and hunter launches; Eclipse: burst rings with a safe gap and
  lancer launches). The drone has no gun: catch shards to crack the
  Warden's armor (risk shards crack three, nova bombs crack eight) and
  break it for +5,000 and a shard fountain. Every death names its cause
  on screen.
- **Seven power-ups** — star-shards (100 pts), combo crystals (250 pts and
  a multiplier step), shields that absorb one hit, magnets that bend
  shards toward you for 6 seconds, overdrive cores that double every
  point for 8 seconds, fever cells that ignite Forge Fever at once, and
  nova bombs that clear the field.
- **Scoring that pays for risk** — combo chains up to x16 with milestone
  bonuses at chain 25/50/75, the Forge Fever meter (risk shards, grazes
  and crystals charge it; full charge pays x1.5 for 10 seconds), a
  per-wave mastery goal worth +1,500, graze streaks for chained near
  misses, risk shards worth triple beside hazards, +500 for every wave
  cleared, +1,000 for a perfect wave with no life lost, ten named wave
  patterns (Shard Rain, Hunter Pack, Minefield, Crossfire, Vortex Drift,
  Sentry Line, Lancer Run, Comet Shower, Anvil Fall, Eclipse Drift),
  surge waves every fifth, and an extra life every 10,000 points.
- **Feel** — same-frame controls, particle bursts, screen shake, hit
  flashes, score popups, a parallax starfield, synthesized Web Audio sound
  effects and a looping bass-and-arpeggio track, and instant restarts.

## Screenshots

The cover shows wave 17 (Lancer Run) mid-action: score 248650 and the x16
combo with chain 57 at the top, lives in the corner, Forge Fever burning
with the wave goal just finished, the shielded drone threading between
hunters, mines, a splitting asteroid, a sentry's telegraph line and a
lancer's painted dash lane, risk shards glowing beside the hazards. The
others show the wave-40 Eclipse Warden boss fight in phase 2 with its
armor bar and burst ring, the game-over screen with its run stats and
top-five score table, and the title screen with the full salvage manifest.

## Play it

Open `game/index.html` in a desktop browser, or serve `game/` with any
static server. To build the entry dossier, run `node main.ts` (Node 22);
it copies `game/` and `screenshots/` to the output directory and writes
`dossier.json`.

Entry for the [make.fun bounty](https://make.fun/bounty/best-arcade-game-20261201-2000) — best arcade game.
