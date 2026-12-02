// Deterministic screenshot scenes (?shot=cover|surge|gameover|title with
// &seed=N). Each scene hand-stages a dense, legible moment of the real
// game: a wave-17 Lancer Run cover with the x16 combo, Forge Fever
// burning, the wave goal just finished and every hazard type on screen,
// the wave-40 Eclipse Warden boss fight in phase 2 under its warning
// banner, the game-over screen with its stats panel, and the title
// screen.

import {
  spawnDebris, spawnMine, spawnHunter, spawnSplitter, spawnSentry, spawnVortex, spawnEmber, spawnLancer,
} from './hazards.js';
import { spawnShard, spawnSpecialPickup } from './pickups.js';
import { spawnBurst, spawnPopup } from './particles.js';
import { createBossWarden } from './boss-warden.js';
import { patternForWave } from './waves.js';
import { SCREEN_PLAY, SCREEN_OVER, SCREEN_TITLE } from './game-loop.js';

function placeShard(state, x, y, risk) {
  state.pickups.push({
    kind: 'shard', x, y, vx: 0, vy: 60, r: 14, risk: Boolean(risk), age: 0, sparkle: x * 0.01 + y * 0.013,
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

function placeMineAt(state, x, y, pulse) {
  spawnMine(state, 1.6);
  lastHazard(state).x = x;
  lastHazard(state).y = y;
  lastHazard(state).pulse = pulse;
}

function placeHunterAt(state, x, y, vx, vy) {
  spawnHunter(state, 1.6);
  const hunter = lastHazard(state);
  hunter.x = x;
  hunter.y = y;
  hunter.vx = vx;
  hunter.vy = vy;
}

function placeDashingLancer(state, x, y, dir) {
  spawnLancer(state, 1.5);
  const lancer = lastHazard(state);
  lancer.x = x;
  lancer.y = y;
  lancer.dir = dir;
  lancer.phase = 'dash';
  lancer.vx = dir * lancer.dashSpeed;
}

function placeTelegraphLancer(state, x, y, dir) {
  spawnLancer(state, 1.5);
  const lancer = lastHazard(state);
  lancer.x = x;
  lancer.y = y;
  lancer.dir = dir;
  lancer.phase = 'telegraph';
  lancer.phaseTimer = 0.45;
}

function stageCoverScene(state) {
  state.screen = SCREEN_PLAY;
  state.wave = 17;
  state.waveTimer = 18;
  state.pattern = patternForWave(17);
  state.score = 248650;
  state.best = 261400;
  state.lives = 4;
  state.bombs = 2;
  state.chain = 57;
  state.multiplier = 16;
  state.chainTimer = 3.4;
  state.milestoneTier = 2;
  state.magnetTimer = 3.5;
  state.overdriveTimer = 5.2;
  state.feverTimer = 6.5;
  state.feverCharge = 100;
  state.objective = { kind: 'grazes', target: 3, label: 'GRAZE 3 HAZARDS', progress: 3, done: true };
  state.stats = { shards: 486, bestCombo: 16, nearMisses: 88, riskShards: 41, wardensDown: 1, objectivesDone: 9, fevers: 4 };
  state.player.x = 640;
  state.player.y = 590;
  state.player.shield = true;
  state.banner = { text: '', subtext: '', timer: 0 };
  spawnDebris(state, 1.6, 180, 300, false);
  spawnDebris(state, 1.6, 1090, 220, false);
  spawnDebris(state, 1.6, 930, 500, true);
  spawnDebris(state, 1.6, 330, 560, false);
  spawnDebris(state, 1.6, 110, 630, true);
  spawnDebris(state, 1.6, 1170, 660, false);
  spawnDebris(state, 1.6, 150, 410, false);
  spawnDebris(state, 1.6, 500, 190, true);
  spawnDebris(state, 1.6, 770, 330, false);
  spawnDebris(state, 1.6, 420, 700, true);
  spawnDebris(state, 1.6, 235, 475, false);
  spawnDebris(state, 1.6, 95, 255, true);
  spawnDebris(state, 1.6, 860, 700, false);
  placeMineAt(state, 880, 320, 2.1);
  placeMineAt(state, 280, 670, 4.4);
  placeMineAt(state, 1120, 470, 1.2);
  placeHunterAt(state, 470, 430, 105, 80);
  placeHunterAt(state, 1010, 440, -120, 60);
  placeHunterAt(state, 760, 660, -60, -95);
  spawnSplitter(state, 1.6);
  const splitter = lastHazard(state);
  splitter.x = 1030;
  splitter.y = 590;
  spawnDebris(state, 1.8, 985, 555, true);
  spawnDebris(state, 1.8, 1075, 545, true);
  spawnDebris(state, 1.8, 1035, 645, true);
  spawnBurst(state, 1030, 590, '#ff7ad9', 14, 160, 3.5);
  spawnSentry(state);
  const sentry = lastHazard(state);
  sentry.x = 340;
  sentry.phase = 'aim';
  sentry.lockX = 615;
  spawnVortex(state);
  const vortex = lastHazard(state);
  vortex.x = 1160;
  vortex.y = 350;
  vortex.spin = 1.2;
  placeDashingLancer(state, 430, 250, 1);
  placeTelegraphLancer(state, 1240, 520, -1);
  spawnEmber(state, 560, 300, 60, 120);
  spawnEmber(state, 700, 260, -40, 130);
  spawnEmber(state, 820, 560, -90, -40);
  spawnEmber(state, 390, 330, 80, 110);
  spawnEmber(state, 980, 380, -70, 90);
  placeShard(state, 640, 500, false);
  placeShard(state, 555, 350, false);
  placeShard(state, 725, 265, false);
  placeShard(state, 815, 280, true);
  placeShard(state, 445, 195, false);
  placeShard(state, 995, 160, false);
  placeShard(state, 250, 450, false);
  placeShard(state, 565, 675, false);
  placeShard(state, 735, 635, false);
  placeShard(state, 310, 260, false);
  placeShard(state, 160, 530, false);
  placeShard(state, 905, 640, false);
  placeShard(state, 480, 470, false);
  placeShard(state, 1080, 300, false);
  placeShard(state, 205, 385, false);
  placeShard(state, 355, 625, false);
  placeShard(state, 900, 180, true);
  placeShard(state, 620, 210, false);
  placeShard(state, 150, 700, false);
  placePickup(state, 'crystal', 770, 450);
  placePickup(state, 'magnet', 185, 225);
  placePickup(state, 'bomb', 1140, 540);
  placePickup(state, 'shield', 490, 260);
  placePickup(state, 'overdrive', 660, 410);
  placePickup(state, 'fevercell', 1060, 640);
  spawnBurst(state, 640, 525, '#ffd94d', 18, 180, 3.5);
  spawnBurst(state, 612, 618, '#ff7f24', 10, 100, 3);
  spawnBurst(state, 585, 642, '#ff7f24', 8, 80, 2.5);
  spawnBurst(state, 555, 395, '#ffd94d', 12, 140, 3);
  spawnPopup(state, 640, 490, '+4800 x16', '#ffd94d', false);
  spawnPopup(state, 500, 555, 'GRAZE x4 +600', '#ff9df5', true);
  spawnPopup(state, 880, 310, 'RISK SHARD +14400', '#ffffff', true);
  spawnPopup(state, 640, 250, 'GOAL DONE +1500', '#7dffb0', true);
  spawnPopup(state, 660, 375, 'CHAIN 50 +5000', '#ffd94d', true);
}

function stageBossScene(state) {
  state.screen = SCREEN_PLAY;
  state.wave = 40;
  state.waveTimer = 40;
  state.wavePhase = 'boss';
  state.pattern = patternForWave(40);
  state.score = 498750;
  state.best = 498750;
  state.lives = 3;
  state.bombs = 1;
  state.chain = 63;
  state.multiplier = 16;
  state.chainTimer = 3.0;
  state.milestoneTier = 2;
  state.magnetTimer = 4;
  state.overdriveTimer = 0;
  state.feverTimer = 0;
  state.feverCharge = 72;
  state.objective = { kind: 'risk', target: 2, label: 'CATCH 2 RISK SHARDS', progress: 1, done: false };
  state.stats = { shards: 912, bestCombo: 16, nearMisses: 164, riskShards: 77, wardensDown: 3, objectivesDone: 21, fevers: 11 };
  state.player.x = 430;
  state.player.y = 630;
  state.player.shield = false;
  state.banner = { text: 'WARNING: ECLIPSE WARDEN', subtext: 'WAVE 40 - ECLIPSE BURSTS + LANCER LAUNCHES', timer: 0.35 };
  state.boss = createBossWarden(state);
  state.boss.x = 700;
  state.boss.y = 285;
  state.boss.armor = Math.round(state.boss.maxArmor * 0.38);
  state.boss.phase = 2;
  state.boss.age = 12;
  // The eclipse burst mid-flight: a dense ring with its safe gap open
  // toward the lower-left, where the drone is threading through.
  for (let i = 0; i < 20; i += 1) {
    const angle = (i / 20) * Math.PI * 2 + 0.3;
    let diff = Math.abs(angle - 2.35) % (Math.PI * 2);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (diff < 0.4) continue;
    spawnEmber(state, 700 + Math.cos(angle) * 165, 285 + Math.sin(angle) * 165, Math.cos(angle) * 155, Math.sin(angle) * 155);
  }
  spawnEmber(state, 520, 420, -30, 190);
  spawnEmber(state, 470, 450, -55, 180);
  spawnEmber(state, 575, 445, 5, 185);
  placeDashingLancer(state, 960, 470, -1);
  placeHunterAt(state, 300, 480, 80, 90);
  placeHunterAt(state, 1090, 330, -95, 60);
  placeMineAt(state, 620, 580, 3.0);
  spawnDebris(state, 1.7, 180, 280, false);
  spawnDebris(state, 1.7, 1140, 540, false);
  spawnDebris(state, 1.7, 540, 690, true);
  placeShard(state, 505, 545, false);
  placeShard(state, 385, 425, false);
  placeShard(state, 665, 505, true);
  placeShard(state, 800, 470, false);
  placeShard(state, 245, 605, false);
  placeShard(state, 1045, 165, false);
  placeShard(state, 590, 250, false);
  placeShard(state, 930, 620, false);
  placePickup(state, 'shield', 985, 660);
  placePickup(state, 'crystal', 165, 485);
  placePickup(state, 'overdrive', 760, 640);
  placePickup(state, 'fevercell', 240, 210);
  spawnBurst(state, 430, 575, '#fb923c', 18, 200, 4);
  spawnBurst(state, 700, 285, '#e9d5ff', 16, 220, 4);
  spawnPopup(state, 560, 525, '+2400 x16', '#ffd94d', false);
  spawnPopup(state, 665, 475, 'RISK SHARD +7200', '#ffffff', true);
  spawnPopup(state, 700, 408, 'ECLIPSE BURST - PHASE 2', '#ff9df5', true);
}

function stageGameOverScene(state) {
  stageCoverScene(state);
  state.screen = SCREEN_OVER;
  state.score = 261400;
  state.best = 261400;
  state.lives = 0;
  state.wave = 18;
  state.deathCause = 'LANCER DASH';
  state.stats = { shards: 512, bestCombo: 16, nearMisses: 94, riskShards: 44, wardensDown: 1, objectivesDone: 10, fevers: 4 };
  state.scoreTable = [
    { initials: 'YOU', score: 261400, wave: 18 },
    { initials: 'ACE', score: 168000, wave: 14 },
    { initials: 'NEO', score: 121500, wave: 11 },
    { initials: 'PIP', score: 84000, wave: 9 },
    { initials: 'ORB', score: 52000, wave: 7 },
  ];
  state.player.alive = false;
  state.player.shield = false;
  state.pattern = patternForWave(18);
  state.multiplier = 1;
  state.chainTimer = 0;
  state.magnetTimer = 0;
  state.overdriveTimer = 0;
  state.feverTimer = 0;
  state.feverCharge = 0;
  state.popups = [];
  state.novaRing = null;
  state.boss = null;
  state.banner = { text: '', subtext: '', timer: 0 };
}

function stageTitleScene(state) {
  state.screen = SCREEN_TITLE;
  state.best = 261400;
  state.time = 0.4;
  state.player.x = 120;
  state.player.y = 705;
  spawnDebris(state, 0.7, 240, 200, false);
  spawnDebris(state, 0.7, 1060, 300, false);
  spawnDebris(state, 0.7, 880, 620, true);
  spawnMine(state, 0.7);
  lastHazard(state).x = 180;
  lastHazard(state).y = 520;
  placeTelegraphLancer(state, 36, 430, 1);
  spawnShard(state, 0.7);
  spawnSpecialPickup(state, 'crystal', 0.7);
  placeShard(state, 420, 300, false);
  placeShard(state, 840, 420, true);
  placeShard(state, 640, 540, false);
  placePickup(state, 'bomb', 1120, 180);
  placePickup(state, 'overdrive', 1080, 560);
  placePickup(state, 'fevercell', 300, 660);
}

export function stageShotScene(state, name) {
  if (name === 'cover') stageCoverScene(state);
  else if (name === 'surge') stageBossScene(state);
  else if (name === 'gameover') stageGameOverScene(state);
  else stageTitleScene(state);
  state.time = Math.max(state.time, 0.4);
}
