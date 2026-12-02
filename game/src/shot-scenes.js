// Deterministic screenshot scenes (?shot=cover|surge|gameover|title with
// &seed=N). Each scene hand-stages a dense, legible moment of the real
// game: the wave-47 campaign cover in Act 5 with the x32 combo, Forge
// Fever burning, the wave goal just finished, contract chips and the
// nearest-threat readout live, and every hazard type on screen; the
// wave-50 Warden Prime boss fight in phase 2 of 3; the game-over screen
// with its WHY YOU DIED panel, feats and contracts; and the title
// screen with the three modes and the full manifest.

import {
  spawnDebris, spawnMine, spawnHunter, spawnSplitter, spawnSentry, spawnVortex, spawnEmber,
  spawnLancer, spawnWisp, spawnAnvil, spawnMimic,
} from './hazards.js';
import { spawnShard, spawnSpecialPickup } from './pickups.js';
import { spawnBurst, spawnPopup } from './particles.js';
import { createBossWarden } from './boss-warden.js';
import { patternForWave } from './waves.js';
import { SCREEN_PLAY, SCREEN_OVER, SCREEN_TITLE } from './game-loop.js';

function placeShard(state, x, y, risk) {
  state.pickups.push({
    kind: 'shard', x, y, vx: 0, vy: 60, r: 17, risk: Boolean(risk), age: 0, sparkle: x * 0.01 + y * 0.013,
  });
}

function placePickup(state, kind, x, y) {
  state.pickups.push({
    kind, x, y, vx: 0, vy: 50, r: 17, risk: false, age: 0, sparkle: y * 0.01,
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

function placeTelegraphLancer(state, x, y, dir, timer = 0.45) {
  spawnLancer(state, 1.5);
  const lancer = lastHazard(state);
  lancer.x = x;
  lancer.y = y;
  lancer.dir = dir;
  lancer.phase = 'telegraph';
  lancer.phaseTimer = timer;
}

function placeOrbitingWisp(state, x, y) {
  spawnWisp(state, 1.6);
  const wisp = lastHazard(state);
  wisp.x = x;
  wisp.y = y;
  wisp.phase = 'orbit';
  wisp.orbitTimer = 1.1;
  wisp.orbitAngle = Math.atan2(y - state.player.y, x - state.player.x);
}

function placeDivingWisp(state, x, y, vx, vy) {
  spawnWisp(state, 1.6);
  const wisp = lastHazard(state);
  wisp.x = x;
  wisp.y = y;
  wisp.phase = 'dive';
  wisp.vx = vx;
  wisp.vy = vy;
  wisp.diveLife = 2;
}

function placeAimingAnvil(state, targetX, targetY, timer) {
  spawnAnvil(state, 1.6, targetX, targetY);
  const anvil = lastHazard(state);
  anvil.phase = 'aim';
  anvil.phaseTimer = timer;
  anvil.x = targetX;
  anvil.y = 118;
}

function placeMimic(state, x, y, phase) {
  spawnMimic(state, 1.6);
  const mimic = lastHazard(state);
  mimic.x = x;
  mimic.y = y;
  mimic.phase = phase;
  if (phase === 'warn') mimic.warnTimer = 0.2;
  if (phase === 'lunge') {
    mimic.vx = -260;
    mimic.vy = 300;
    mimic.lungeLife = 2.2;
  }
}

const COVER_CONTRACTS = [
  'greedy-magnet', 'wide-net', 'ember-skin', 'chain-keeper', 'fever-starter',
  'risk-broker', 'graze-engine', 'swift-thrusters', 'crown-polish',
];

function stageCoverScene(state) {
  state.screen = SCREEN_PLAY;
  state.mode = 'campaign';
  state.wave = 47;
  state.waveTimer = 19;
  state.pattern = patternForWave(47);
  state.score = 2486500;
  state.best = 2614000;
  state.lives = 5;
  state.bombs = 3;
  state.chain = 128;
  state.multiplier = 32;
  state.chainTimer = 3.2;
  state.milestoneTier = 4;
  state.maxChain = 128;
  state.magnetTimer = 3.5;
  state.overdriveTimer = 5.2;
  state.dilatorTimer = 0;
  state.crownShards = 6;
  state.feverTimer = 6.5;
  state.feverDuration = 13;
  state.feverCharge = 100;
  state.contracts = [...COVER_CONTRACTS];
  state.emberSkinReady = true;
  state.objective = { kind: 'grazes', target: 3, label: 'GRAZE 3 HAZARDS', progress: 3, done: true };
  state.stats = { shards: 1890, bestCombo: 32, nearMisses: 212, riskShards: 164, wardensDown: 5, objectivesDone: 31, fevers: 14 };
  state.featsUnlocked = [
    'shards-100', 'shards-500', 'chain-50', 'chain-100', 'graze-streak-5', 'graze-streak-10',
    'grazes-50', 'perfect-3', 'boss-flawless', 'risk-10', 'risk-25', 'fever-3', 'fever-5',
    'wave-30', 'score-250k', 'score-1m', 'warden-1',
  ];
  state.player.x = 640;
  state.player.y = 590;
  state.player.shield = true;
  state.banner = { text: '', subtext: '', timer: 0 };
  state.nearestThreat = { kind: 'lancer', name: 'RAIL LANCER', eta: 0.4 };
  // Debris field, dense but clear of the HUD band.
  spawnDebris(state, 1.6, 180, 300, false);
  spawnDebris(state, 1.6, 1090, 240, false);
  spawnDebris(state, 1.6, 930, 500, true);
  spawnDebris(state, 1.6, 330, 560, false);
  spawnDebris(state, 1.6, 110, 630, true);
  spawnDebris(state, 1.6, 1170, 660, false);
  spawnDebris(state, 1.6, 150, 410, false);
  spawnDebris(state, 1.6, 500, 205, true);
  spawnDebris(state, 1.6, 770, 330, false);
  spawnDebris(state, 1.6, 420, 700, true);
  spawnDebris(state, 1.6, 235, 475, false);
  spawnDebris(state, 1.6, 95, 255, true);
  spawnDebris(state, 1.6, 860, 700, false);
  spawnDebris(state, 1.6, 1180, 300, true);
  spawnDebris(state, 1.6, 60, 520, false);
  spawnDebris(state, 1.6, 700, 720, true);
  placeMineAt(state, 880, 320, 2.1);
  placeMineAt(state, 280, 670, 4.4);
  placeMineAt(state, 1120, 470, 1.2);
  placeMineAt(state, 120, 180, 3.3);
  placeHunterAt(state, 470, 430, 105, 80);
  placeHunterAt(state, 1010, 440, -120, 60);
  placeHunterAt(state, 760, 660, -60, -95);
  placeHunterAt(state, 200, 350, 90, 70);
  spawnSplitter(state, 1.6);
  const splitter = lastHazard(state);
  splitter.x = 1030;
  splitter.y = 590;
  spawnDebris(state, 1.8, 985, 555, true);
  spawnDebris(state, 1.8, 1075, 545, true);
  spawnDebris(state, 1.8, 1035, 645, true);
  spawnBurst(state, 1030, 590, '#ff7ad9', 14, 160, 3.5);
  spawnSplitter(state, 1.6);
  const splitter2 = lastHazard(state);
  splitter2.x = 150;
  splitter2.y = 720;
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
  placeTelegraphLancer(state, 1240, 590, -1, 0.4);
  placeOrbitingWisp(state, 545, 505);
  placeDivingWisp(state, 905, 225, -180, 300);
  placeAimingAnvil(state, 790, 640, 0.55);
  placeMimic(state, 515, 300, 'warn');
  placeMimic(state, 980, 640, 'drift');
  spawnEmber(state, 560, 300, 60, 120);
  spawnEmber(state, 700, 260, -40, 130);
  spawnEmber(state, 820, 560, -90, -40);
  spawnEmber(state, 390, 330, 80, 110);
  spawnEmber(state, 980, 380, -70, 90);
  spawnEmber(state, 300, 250, 50, 140);
  spawnEmber(state, 1150, 560, -80, 60);
  spawnEmber(state, 640, 360, 20, 150);
  // Shard rain and specials.
  placeShard(state, 640, 500, false);
  placeShard(state, 555, 350, false);
  placeShard(state, 725, 265, false);
  placeShard(state, 815, 280, true);
  placeShard(state, 445, 195, false);
  placeShard(state, 995, 175, false);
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
  placeShard(state, 900, 195, true);
  placeShard(state, 620, 215, false);
  placeShard(state, 150, 700, false);
  placeShard(state, 700, 450, true);
  placeShard(state, 420, 380, false);
  placeShard(state, 1050, 420, false);
  placeShard(state, 265, 600, false);
  placeShard(state, 850, 460, false);
  placePickup(state, 'crystal', 770, 450);
  placePickup(state, 'magnet', 185, 225);
  placePickup(state, 'bomb', 1140, 540);
  placePickup(state, 'shield', 490, 260);
  placePickup(state, 'overdrive', 660, 410);
  placePickup(state, 'fevercell', 1060, 640);
  placePickup(state, 'dilator', 380, 480);
  placePickup(state, 'crown', 920, 520);
  spawnBurst(state, 640, 525, '#ffd94d', 18, 180, 3.5);
  spawnBurst(state, 612, 618, '#ff7f24', 10, 100, 3);
  spawnBurst(state, 585, 642, '#ff7f24', 8, 80, 2.5);
  spawnBurst(state, 555, 395, '#ffd94d', 12, 140, 3);
  spawnPopup(state, 640, 490, 'CROWN SHARD +38400', '#ffffff', true);
  spawnPopup(state, 500, 555, 'GRAZE x6 +4800', '#ff9df5', true);
  spawnPopup(state, 880, 310, 'RISK SHARD +57600', '#ffffff', true);
  spawnPopup(state, 640, 250, 'GOAL DONE +1500', '#7dffb0', true);
  spawnPopup(state, 660, 375, 'CHAIN 100 +20000', '#ffd94d', true);
}

function stageBossScene(state) {
  state.screen = SCREEN_PLAY;
  state.mode = 'campaign';
  state.wave = 50;
  state.waveTimer = 40;
  state.wavePhase = 'boss';
  state.pattern = patternForWave(50);
  state.score = 2987500;
  state.best = 2987500;
  state.lives = 4;
  state.bombs = 2;
  state.chain = 141;
  state.multiplier = 32;
  state.chainTimer = 3.0;
  state.milestoneTier = 4;
  state.maxChain = 141;
  state.magnetTimer = 4;
  state.overdriveTimer = 0;
  state.dilatorTimer = 3.4;
  state.crownShards = 0;
  state.feverTimer = 0;
  state.feverCharge = 72;
  state.contracts = [...COVER_CONTRACTS];
  state.emberSkinReady = true;
  state.objective = { kind: 'risk', target: 2, label: 'CATCH 2 RISK SHARDS', progress: 1, done: false };
  state.stats = { shards: 2140, bestCombo: 32, nearMisses: 268, riskShards: 198, wardensDown: 6, objectivesDone: 36, fevers: 17 };
  state.player.x = 430;
  state.player.y = 630;
  state.player.shield = false;
  state.banner = { text: '', subtext: '', timer: 0 };
  state.nearestThreat = { kind: 'anvil', name: 'ANVIL DROPPER', eta: 0.8 };
  state.boss = createBossWarden(state);
  state.boss.x = 700;
  state.boss.y = 285;
  state.boss.armor = Math.round(state.boss.maxArmor * 0.45);
  state.boss.phase = 2;
  state.boss.age = 12;
  // The Prime's phase-2 pressure: an ember ring with its gap open toward
  // the drone, spiral embers winding out, anvil shadows painted.
  for (let i = 0; i < 20; i += 1) {
    const angle = (i / 20) * Math.PI * 2 + 0.3;
    let diff = Math.abs(angle - 2.35) % (Math.PI * 2);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (diff < 0.4) continue;
    spawnEmber(state, 700 + Math.cos(angle) * 175, 285 + Math.sin(angle) * 175, Math.cos(angle) * 155, Math.sin(angle) * 155);
  }
  for (let i = 0; i < 8; i += 1) {
    const angle = i * 0.9;
    spawnEmber(state, 700 + Math.cos(angle) * (60 + i * 22), 285 + Math.sin(angle) * (60 + i * 22), Math.cos(angle) * 170, Math.sin(angle) * 170);
    spawnEmber(state, 700 - Math.cos(angle) * (60 + i * 22), 285 - Math.sin(angle) * (60 + i * 22), -Math.cos(angle) * 170, -Math.sin(angle) * 170);
  }
  spawnEmber(state, 520, 420, -30, 190);
  spawnEmber(state, 470, 450, -55, 180);
  spawnEmber(state, 575, 445, 5, 185);
  placeAimingAnvil(state, 470, 615, 0.8);
  placeAimingAnvil(state, 980, 560, 0.5);
  placeDashingLancer(state, 960, 470, -1);
  placeOrbitingWisp(state, 330, 545);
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
  placeShard(state, 1045, 175, false);
  placeShard(state, 590, 250, false);
  placeShard(state, 930, 620, false);
  placeShard(state, 700, 560, false);
  placePickup(state, 'shield', 985, 660);
  placePickup(state, 'crystal', 165, 485);
  placePickup(state, 'overdrive', 760, 640);
  placePickup(state, 'fevercell', 240, 210);
  placePickup(state, 'crown', 1120, 640);
  spawnBurst(state, 430, 575, '#fb923c', 18, 200, 4);
  spawnBurst(state, 700, 285, '#ffd6de', 16, 220, 4);
  spawnPopup(state, 560, 525, '+9600 x32', '#ffd94d', false);
  spawnPopup(state, 665, 475, 'RISK SHARD +28800', '#ffffff', true);
  spawnPopup(state, 700, 420, 'WARDEN PRIME - PHASE 2/3', '#ff9df5', true);
}

function stageGameOverScene(state) {
  stageCoverScene(state);
  state.screen = SCREEN_OVER;
  state.score = 2614000;
  state.best = 2614000;
  state.lives = 0;
  state.wave = 48;
  state.deathCause = 'ANVIL DROP';
  state.deathInfo = {
    cause: 'ANVIL DROP',
    threatName: 'EMBER WISP',
    threatEta: 0.3,
    chainLost: 132,
    multiplierLost: 32,
  };
  state.stats = { shards: 1932, bestCombo: 32, nearMisses: 224, riskShards: 171, wardensDown: 5, objectivesDone: 32, fevers: 15 };
  state.scoreTable = [
    { initials: 'YOU', score: 2614000, wave: 48 },
    { initials: 'ACE', score: 1240000, wave: 34 },
    { initials: 'NEO', score: 860000, wave: 27 },
    { initials: 'PIP', score: 520000, wave: 21 },
    { initials: 'ORB', score: 310000, wave: 16 },
  ];
  state.player.alive = false;
  state.player.shield = false;
  state.pattern = patternForWave(48);
  state.multiplier = 1;
  state.chainTimer = 0;
  state.magnetTimer = 0;
  state.overdriveTimer = 0;
  state.dilatorTimer = 0;
  state.crownShards = 0;
  state.feverTimer = 0;
  state.feverCharge = 0;
  state.popups = [];
  state.featToasts = [];
  state.novaRing = null;
  state.boss = null;
  state.banner = { text: '', subtext: '', timer: 0 };
}

function stageTitleScene(state) {
  state.screen = SCREEN_TITLE;
  state.mode = 'campaign';
  state.best = 2614000;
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
  placeOrbitingWisp(state, 1080, 480);
  placeMimic(state, 300, 620, 'drift');
  spawnShard(state, 0.7);
  spawnSpecialPickup(state, 'crystal', 0.7);
  placeShard(state, 420, 300, false);
  placeShard(state, 840, 420, true);
  placeShard(state, 640, 540, false);
  placePickup(state, 'bomb', 1120, 180);
  placePickup(state, 'overdrive', 1080, 560);
  placePickup(state, 'fevercell', 300, 660);
  placePickup(state, 'crown', 960, 240);
  placePickup(state, 'dilator', 180, 300);
}

export function stageShotScene(state, name) {
  if (name === 'cover') stageCoverScene(state);
  else if (name === 'surge') stageBossScene(state);
  else if (name === 'gameover') stageGameOverScene(state);
  else stageTitleScene(state);
  state.time = Math.max(state.time, 0.4);
}
