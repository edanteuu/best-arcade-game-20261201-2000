// Deterministic screenshot scenes (?shot=cover|surge|gameover|title with
// &seed=N). Each scene hand-stages a dense, legible moment of the real game:
// a wave-8 cover with the combo running and every hazard type on screen, a
// surge wave under warning banners with a nova ring expanding, the
// game-over screen with its stats panel, and the title screen.

import {
  spawnDebris, spawnMine, spawnHunter, spawnSplitter, spawnSentry, spawnVortex,
} from './hazards.js';
import { spawnShard, spawnSpecialPickup } from './pickups.js';
import { spawnBurst, spawnPopup } from './particles.js';
import { SCREEN_PLAY, SCREEN_OVER, SCREEN_TITLE } from './game-loop.js';

function placeShard(state, x, y, risk) {
  state.pickups.push({
    kind: 'shard', x, y, vx: 0, vy: 60, r: 12, risk: Boolean(risk), age: 0, sparkle: x * 0.01 + y * 0.013,
  });
}

function placePickup(state, kind, x, y) {
  state.pickups.push({
    kind, x, y, vx: 0, vy: 50, r: 14, risk: false, age: 0, sparkle: y * 0.01,
  });
}

function lastHazard(state) {
  return state.hazards[state.hazards.length - 1];
}

function stageCoverScene(state) {
  state.screen = SCREEN_PLAY;
  state.wave = 8;
  state.waveTimer = 15;
  state.score = 48250;
  state.best = 51200;
  state.lives = 3;
  state.bombs = 2;
  state.chain = 17;
  state.multiplier = 6;
  state.chainTimer = 2.4;
  state.magnetTimer = 3.5;
  state.stats = { shards: 118, bestCombo: 6, nearMisses: 14, riskShards: 7 };
  state.player.x = 630;
  state.player.y = 580;
  state.player.shield = true;
  state.banner = { text: '', subtext: '', timer: 0 };
  // Debris field, five rocks at varied depths.
  spawnDebris(state, 1.5, 200, 300, false);
  spawnDebris(state, 1.5, 1060, 230, false);
  spawnDebris(state, 1.5, 900, 480, true);
  spawnDebris(state, 1.5, 350, 540, false);
  spawnDebris(state, 1.5, 120, 620, true);
  spawnDebris(state, 1.5, 1140, 640, false);
  spawnDebris(state, 1.5, 140, 390, false);
  spawnDebris(state, 1.5, 520, 180, true);
  // Two pulse mines with their blast rings.
  spawnMine(state, 1.5);
  lastHazard(state).x = 850;
  lastHazard(state).y = 330;
  lastHazard(state).pulse = 2.1;
  spawnMine(state, 1.5);
  lastHazard(state).x = 300;
  lastHazard(state).y = 660;
  lastHazard(state).pulse = 4.4;
  // Two hunters mid-chase, angled at the drone.
  spawnHunter(state, 1.5);
  const h1 = lastHazard(state);
  h1.x = 455;
  h1.y = 415;
  h1.vx = 95;
  h1.vy = 75;
  spawnHunter(state, 1.5);
  const h2 = lastHazard(state);
  h2.x = 980;
  h2.y = 430;
  h2.vx = -110;
  h2.vy = 55;
  // A splitter caught mid-split: the parent plus its three fast fragments.
  spawnSplitter(state, 1.5);
  const splitter = lastHazard(state);
  splitter.x = 1010;
  splitter.y = 575;
  spawnDebris(state, 1.7, 965, 540, true);
  spawnDebris(state, 1.7, 1055, 530, true);
  spawnDebris(state, 1.7, 1015, 625, true);
  spawnBurst(state, 1010, 575, '#ff7ad9', 12, 150, 3.5);
  // Laser sentry overhead-left, telegraph line locked near the drone.
  spawnSentry(state);
  const sentry = lastHazard(state);
  sentry.x = 355;
  sentry.phase = 'aim';
  sentry.lockX = 600;
  // A vortex swirling at the right edge.
  spawnVortex(state);
  const vortex = lastHazard(state);
  vortex.x = 1150;
  vortex.y = 360;
  vortex.spin = 1.2;
  // Falling shards, one white-hot risk shard beside the upper mine.
  placeShard(state, 630, 490, false);
  placeShard(state, 545, 340, false);
  placeShard(state, 715, 255, false);
  placeShard(state, 790, 275, true);
  placeShard(state, 435, 185, false);
  placeShard(state, 985, 150, false);
  placeShard(state, 240, 440, false);
  placeShard(state, 560, 660, false);
  placeShard(state, 720, 620, false);
  placeShard(state, 300, 250, false);
  placeShard(state, 150, 520, false);
  placePickup(state, 'crystal', 760, 440);
  placePickup(state, 'magnet', 175, 215);
  placePickup(state, 'bomb', 1125, 520);
  placePickup(state, 'shield', 480, 250);
  spawnBurst(state, 630, 515, '#ffd94d', 16, 170, 3.5);
  spawnBurst(state, 545, 385, '#ffd94d', 10, 130, 3);
  spawnPopup(state, 630, 480, '+600 x6', '#ffd94d', false);
  spawnPopup(state, 490, 540, 'NEAR MISS +150', '#ff9df5', false);
  spawnPopup(state, 790, 240, 'RISK SHARD +1800', '#ffffff', true);
}

function stageSurgeScene(state) {
  state.screen = SCREEN_PLAY;
  state.wave = 10;
  state.waveTimer = 9;
  state.score = 61740;
  state.best = 61740;
  state.lives = 2;
  state.bombs = 1;
  state.chain = 22;
  state.multiplier = 8;
  state.chainTimer = 3.0;
  state.stats = { shards: 143, bestCombo: 8, nearMisses: 21, riskShards: 9 };
  state.magnetTimer = 4;
  state.player.x = 355;
  state.player.y = 615;
  state.banner = { text: 'WARNING: GRAVITY VORTICES DETECTED', subtext: 'WAVE 10 — SURGE', timer: 2.4 };
  state.novaRing = { x: 355, y: 615, radius: 190, alpha: 0.75 };
  spawnSentry(state);
  const s1 = lastHazard(state);
  s1.x = 430;
  s1.phase = 'fire';
  s1.lockX = 430;
  spawnSentry(state);
  const s2 = lastHazard(state);
  s2.x = 920;
  s2.phase = 'aim';
  s2.lockX = 520;
  spawnVortex(state);
  const vortex = lastHazard(state);
  vortex.x = 830;
  vortex.y = 440;
  vortex.spin = 2.0;
  spawnHunter(state, 1.7);
  const h1 = lastHazard(state);
  h1.x = 300;
  h1.y = 480;
  h1.vx = 70;
  h1.vy = 85;
  spawnHunter(state, 1.7);
  const h2 = lastHazard(state);
  h2.x = 1090;
  h2.y = 300;
  h2.vx = -85;
  h2.vy = 55;
  spawnMine(state, 1.7);
  lastHazard(state).x = 620;
  lastHazard(state).y = 575;
  spawnMine(state, 1.7);
  lastHazard(state).x = 1050;
  lastHazard(state).y = 620;
  spawnSplitter(state, 1.7);
  const sp = lastHazard(state);
  sp.x = 185;
  sp.y = 290;
  spawnDebris(state, 1.7, 720, 205, false);
  spawnDebris(state, 1.7, 1145, 520, false);
  spawnDebris(state, 1.7, 560, 670, true);
  spawnDebris(state, 1.7, 130, 660, false);
  placeShard(state, 505, 545, false);
  placeShard(state, 385, 425, false);
  placeShard(state, 665, 505, true);
  placeShard(state, 775, 335, false);
  placeShard(state, 245, 605, false);
  placeShard(state, 1045, 165, false);
  placeShard(state, 590, 250, false);
  placePickup(state, 'shield', 985, 650);
  placePickup(state, 'crystal', 165, 485);
  placePickup(state, 'bomb', 700, 640);
  spawnBurst(state, 355, 560, '#fb923c', 18, 200, 4);
  spawnBurst(state, 620, 575, '#fb923c', 12, 170, 3.5);
  spawnPopup(state, 560, 525, '+800 x8', '#ffd94d', false);
  spawnPopup(state, 665, 475, 'RISK SHARD +2400', '#ffffff', true);
  spawnPopup(state, 355, 545, 'NOVA +120', '#fb923c', true);
}

function stageGameOverScene(state) {
  stageSurgeScene(state);
  state.screen = SCREEN_OVER;
  state.score = 61740;
  state.best = 61740;
  state.lives = 0;
  state.wave = 10;
  state.deathCause = 'HUNTER DRONE';
  state.stats = { shards: 143, bestCombo: 8, nearMisses: 21, riskShards: 9 };
  state.player.alive = false;
  state.multiplier = 1;
  state.chainTimer = 0;
  state.magnetTimer = 0;
  state.popups = [];
  state.novaRing = null;
  state.banner = { text: '', subtext: '', timer: 0 };
}

function stageTitleScene(state) {
  state.screen = SCREEN_TITLE;
  state.best = 51200;
  state.time = 0.4;
  state.player.x = 120;
  state.player.y = 705;
  spawnDebris(state, 0.7, 240, 200, false);
  spawnDebris(state, 0.7, 1060, 300, false);
  spawnDebris(state, 0.7, 880, 620, true);
  spawnMine(state, 0.7);
  lastHazard(state).x = 180;
  lastHazard(state).y = 520;
  spawnShard(state, 0.7);
  spawnSpecialPickup(state, 'crystal', 0.7);
  placeShard(state, 420, 300, false);
  placeShard(state, 840, 420, true);
  placeShard(state, 640, 540, false);
  placePickup(state, 'bomb', 1120, 180);
}

export function stageShotScene(state, name) {
  if (name === 'cover') stageCoverScene(state);
  else if (name === 'surge') stageSurgeScene(state);
  else if (name === 'gameover') stageGameOverScene(state);
  else stageTitleScene(state);
  state.time = Math.max(state.time, 0.4);
}
