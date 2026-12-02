// The game loop and state machine: title, play, pause and game over. The
// world advances in fixed 1/60 s steps so the feel is identical on every
// machine; rendering paints the molten forge, pickups, hazards, drone,
// juice and HUD in that order. The forge itself is the signature: a deep
// charcoal-plum field warmed from below, rising embers, and the great
// anvil-and-ring silhouette of the starforge looming behind the action.

import { FIELD_WIDTH, FIELD_HEIGHT } from './input.js';
import { createPlayer, respawnPlayer, updatePlayer, drawPlayerDrone } from './player-drone.js';
import { updateHazards, drawHazards, hazardHitsPlayer, hazardNearMiss, DEATH_CAUSES } from './hazards.js';
import { updatePickups, drawPickups, pickupTouchesPlayer } from './pickups.js';
import { startWave, updateWaves, waveSpeedScale, finishContractDraft } from './waves.js';
import {
  awardShardCatch, awardCrystal, awardNearMiss, breakComboChain, updateComboTimer,
  addScore, BOMB_KILL_POINTS, EXTRA_LIFE_EVERY,
} from './scoring.js';
import { spawnBurst, spawnPopup, addScreenShake, updateParticles, drawParticles, drawPopups } from './particles.js';
import { drawHud } from './hud.js';
import {
  updateBossWarden, drawBossWarden, damageBossWarden, bossWardenHitsPlayer,
  WARDEN_KILL_POINTS,
} from './boss-warden.js';
import { drawTitleScreen, drawPauseScreen, drawGameOverScreen } from './screens.js';
import {
  chargeForgeFever, updateForgeFever, drawForgeFeverGlow,
  FEVER_CHARGE_RISK_SHARD, FEVER_CHARGE_CRYSTAL,
} from './forge-fever.js';
import { recordObjectiveEvent } from './wave-objectives.js';
import {
  updateContractDraft, drawContractDraft, hasContract, novaBossDamage,
  crownShardCount, dilatorSeconds, feverChargeFactor,
} from './salvage-contracts.js';
import { checkFeats, updateFeatToasts, drawFeatToasts } from './feats-medals.js';
import { computeNearestThreat, recordDeathExplanation } from './threat-readout.js';

export const STEP = 1 / 60;
export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_OVER = 'gameover';

function createForgeEmbers(rng) {
  const embers = [];
  for (let i = 0; i < 130; i += 1) {
    embers.push({
      x: rng.range(0, FIELD_WIDTH),
      y: rng.range(0, FIELD_HEIGHT),
      size: rng.range(1.2, 3.4),
      rise: rng.range(18, 52),
      sway: rng.range(0, Math.PI * 2),
      warm: rng.nextFloat(),
    });
  }
  return embers;
}

export function createGameState(rng, audio) {
  const stars = [];
  for (let i = 0; i < 120; i += 1) {
    stars.push({
      x: rng.range(0, FIELD_WIDTH),
      y: rng.range(0, FIELD_HEIGHT),
      layer: rng.int(0, 2),
      size: rng.range(0.7, 1.8),
    });
  }
  return {
    rng,
    audio,
    time: 0,
    screen: SCREEN_TITLE,
    mode: 'campaign',
    campaignComplete: false,
    player: createPlayer(),
    hazards: [],
    pickups: [],
    particles: [],
    popups: [],
    stars,
    embers: createForgeEmbers(rng),
    score: 0,
    best: 0,
    lives: 3,
    wave: 1,
    waveTimer: 0,
    wavePhase: 'spawn',
    shardTimer: 0.2,
    hazardTimer: 0.5,
    specialTimer: 8,
    chain: 0,
    multiplier: 1,
    chainTimer: 0,
    bombs: 1,
    magnetTimer: 0,
    nextExtraLifeAt: EXTRA_LIFE_EVERY,
    stats: { shards: 0, bestCombo: 1, nearMisses: 0, riskShards: 0, wardensDown: 0, objectivesDone: 0, fevers: 0 },
    boss: null,
    grazeStreak: 0,
    milestoneTier: 0,
    feverCharge: 0,
    feverTimer: 0,
    feverDuration: 10,
    objective: null,
    scoreTable: [],
    initialsEntry: null,
    pattern: null,
    waveDamaged: false,
    overdriveTimer: 0,
    dilatorTimer: 0,
    crownShards: 0,
    contracts: [],
    draft: null,
    emberSkinReady: false,
    featsUnlocked: [],
    featToasts: [],
    maxChain: 0,
    maxGrazeStreak: 0,
    perfectWaves: 0,
    bossFlawless: 0,
    primeDown: 0,
    crownCollected: 0,
    dilatorUses: 0,
    nearestThreat: null,
    deathInfo: null,
    banner: { text: '', subtext: '', timer: 0 },
    deathCause: '',
    deathLabelTimer: 0,
    freezeTimer: 0,
    respawnTimer: 0,
    shake: 0,
    flash: 0,
    vortexPullX: 0,
    vortexPullY: 0,
    novaRing: null,
  };
}

export function resetRun(state, mode = 'campaign') {
  state.mode = mode;
  state.campaignComplete = false;
  state.player = createPlayer();
  state.hazards = [];
  state.pickups = [];
  state.particles = [];
  state.popups = [];
  state.score = 0;
  state.lives = 3;
  state.chain = 0;
  state.multiplier = 1;
  state.chainTimer = 0;
  state.bombs = 1;
  state.magnetTimer = 0;
  state.nextExtraLifeAt = EXTRA_LIFE_EVERY;
  state.stats = { shards: 0, bestCombo: 1, nearMisses: 0, riskShards: 0, wardensDown: 0, objectivesDone: 0, fevers: 0 };
  state.boss = null;
  state.grazeStreak = 0;
  state.milestoneTier = 0;
  state.feverCharge = 0;
  state.feverTimer = 0;
  state.feverDuration = 10;
  state.objective = null;
  state.initialsEntry = null;
  state.waveDamaged = false;
  state.overdriveTimer = 0;
  state.dilatorTimer = 0;
  state.crownShards = 0;
  state.contracts = [];
  state.draft = null;
  state.emberSkinReady = false;
  state.featsUnlocked = [];
  state.featToasts = [];
  state.maxChain = 0;
  state.maxGrazeStreak = 0;
  state.perfectWaves = 0;
  state.bossFlawless = 0;
  state.primeDown = 0;
  state.crownCollected = 0;
  state.dilatorUses = 0;
  state.nearestThreat = null;
  state.deathInfo = null;
  state.deathCause = '';
  state.deathLabelTimer = 0;
  state.freezeTimer = 0;
  state.respawnTimer = 0;
  state.shake = 0;
  state.flash = 0;
  startWave(state, 1);
}

function killPlayer(state, cause) {
  const p = state.player;
  if (p.shield) {
    p.shield = false;
    p.invulnerable = 1.2;
    spawnBurst(state, p.x, p.y, '#6df2ff', 22, 220, 4);
    spawnPopup(state, p.x, p.y - 34, 'SHIELD DOWN', '#6df2ff', true);
    addScreenShake(state, 6);
    state.audio.playShieldHit();
    return;
  }
  if (state.emberSkinReady) {
    state.emberSkinReady = false;
    p.invulnerable = 1.5;
    spawnBurst(state, p.x, p.y, '#ff7f24', 26, 240, 4.5);
    spawnPopup(state, p.x, p.y - 34, 'EMBER SKIN SAVES YOU', '#ff7f24', true);
    addScreenShake(state, 7);
    state.audio.playShieldHit();
    return;
  }
  recordDeathExplanation(state, cause);
  p.alive = false;
  state.deathCause = cause;
  state.deathLabelTimer = 1.6;
  state.freezeTimer = 0.32;
  state.flash = 0.55;
  addScreenShake(state, 16);
  spawnBurst(state, p.x, p.y, '#2dd4bf', 34, 300, 5);
  spawnBurst(state, p.x, p.y, '#ffd94d', 18, 200, 4);
  state.audio.playDeath();
  state.lives -= 1;
  state.waveDamaged = true;
  breakComboChain(state, p.x, p.y - 30);
  if (state.lives > 0) {
    state.respawnTimer = 1.1;
  } else {
    state.screen = SCREEN_OVER;
    if (state.score > state.best) state.best = state.score;
  }
}

export function fireNovaBomb(state) {
  if (state.bombs <= 0 || !state.player.alive) return;
  state.bombs -= 1;
  let cleared = 0;
  for (const h of state.hazards) {
    if (h.kind === 'vortex') continue;
    cleared += 1;
    spawnBurst(state, h.x, h.y, '#fb923c', 10, 190, 4);
  }
  state.hazards = state.hazards.filter((h) => h.kind === 'vortex');
  addScore(state, cleared * BOMB_KILL_POINTS);
  if (state.boss && damageBossWarden(state, novaBossDamage(state), state.player.x, state.player.y)) {
    awardWardenDown(state);
  }
  spawnPopup(state, state.player.x, state.player.y - 44, `NOVA +${cleared * BOMB_KILL_POINTS}`, '#fb923c', true);
  state.flash = Math.max(state.flash, 0.4);
  state.novaRing = { x: state.player.x, y: state.player.y, radius: 30, alpha: 0.9 };
  addScreenShake(state, 12);
  state.audio.playBomb();
}

function awardWardenDown(state) {
  if (!state.waveDamaged) state.bossFlawless = (state.bossFlawless || 0) + 1;
  if (hasContract(state, 'anvil-plating')) state.bombs += 1;
  addScore(state, WARDEN_KILL_POINTS);
  spawnPopup(state, 640, 300, `WARDEN DOWN +${WARDEN_KILL_POINTS}`, '#fb923c', true);
  // Shard fountain: the broken Warden spills its salvage.
  for (let i = 0; i < 8; i += 1) {
    state.pickups.push({
      kind: 'shard',
      x: 640 + state.rng.range(-260, 260),
      y: 240 + state.rng.range(-40, 60),
      vx: state.rng.range(-30, 30),
      vy: state.rng.range(90, 150),
      r: 17,
      risk: i < 2,
      age: 0,
      sparkle: state.rng.range(0, Math.PI * 2),
    });
  }
}

function collectPickup(state, item) {
  if (item.kind === 'shard') {
    awardShardCatch(state, item);
    spawnBurst(state, item.x, item.y, item.risk ? '#ffffff' : '#ffd94d', 12, 170, 3.5);
    if (item.risk) chargeForgeFever(state, FEVER_CHARGE_RISK_SHARD * feverChargeFactor(state, 'risk'), item.x, item.y);
    recordObjectiveEvent(state, 'shards');
    if (item.risk) recordObjectiveEvent(state, 'risk');
    recordObjectiveEvent(state, 'chain', state.chain);
    if (state.boss && damageBossWarden(state, item.risk ? 3 : 1, item.x, item.y)) {
      awardWardenDown(state);
    }
  } else if (item.kind === 'crystal') {
    awardCrystal(state, item);
    spawnBurst(state, item.x, item.y, '#6df2ff', 16, 190, 4);
    chargeForgeFever(state, FEVER_CHARGE_CRYSTAL, item.x, item.y);
    recordObjectiveEvent(state, 'chain', state.chain);
    if (state.boss && damageBossWarden(state, 2, item.x, item.y)) {
      awardWardenDown(state);
    }
  } else if (item.kind === 'fevercell') {
    chargeForgeFever(state, 100, item.x, item.y);
    spawnBurst(state, item.x, item.y, '#ff7f24', 20, 210, 4);
  } else if (item.kind === 'dilator') {
    state.dilatorTimer = dilatorSeconds(state);
    state.dilatorUses = (state.dilatorUses || 0) + 1;
    spawnPopup(state, item.x, item.y - 16, 'TIME DILATOR - HAZARDS SLOW', '#a78bfa', true);
    spawnBurst(state, item.x, item.y, '#a78bfa', 18, 190, 4);
    state.audio.playOverdrive();
  } else if (item.kind === 'crown') {
    state.crownShards = crownShardCount(state);
    spawnPopup(state, item.x, item.y - 16, `SHARD CROWN - NEXT ${state.crownShards} x3`, '#ffd94d', true);
    spawnBurst(state, item.x, item.y, '#ffd94d', 20, 200, 4);
    state.audio.playCrystal();
  } else if (item.kind === 'overdrive') {
    state.overdriveTimer = 8;
    spawnPopup(state, item.x, item.y - 16, 'OVERDRIVE x2', '#ff9f43', true);
    spawnBurst(state, item.x, item.y, '#ff9f43', 18, 200, 4);
    state.audio.playOverdrive();
  } else if (item.kind === 'shield') {
    state.player.shield = true;
    spawnPopup(state, item.x, item.y - 16, 'SHIELD UP', '#6df2ff', true);
    spawnBurst(state, item.x, item.y, '#6df2ff', 14, 160, 3.5);
    state.audio.playCrystal();
  } else if (item.kind === 'magnet') {
    state.magnetTimer = 6;
    spawnPopup(state, item.x, item.y - 16, 'MAGNET ON', '#c084fc', true);
    spawnBurst(state, item.x, item.y, '#c084fc', 14, 160, 3.5);
    state.audio.playCrystal();
  } else if (item.kind === 'bomb') {
    state.bombs += 1;
    spawnPopup(state, item.x, item.y - 16, 'NOVA +1', '#fb923c', true);
    spawnBurst(state, item.x, item.y, '#fb923c', 14, 160, 3.5);
    state.audio.playCrystal();
  }
}

function updateForgeAmbience(state, dt) {
  for (const star of state.stars) {
    star.y += (10 + star.layer * 16) * dt;
    if (star.y > FIELD_HEIGHT) {
      star.y = -2;
      star.x = state.rng.range(0, FIELD_WIDTH);
    }
  }
  for (const ember of state.embers) {
    ember.y -= ember.rise * dt;
    ember.sway += dt * 1.7;
    ember.x += Math.sin(ember.sway) * 14 * dt;
    if (ember.y < -6) {
      ember.y = FIELD_HEIGHT + 6;
      ember.x = state.rng.range(0, FIELD_WIDTH);
    }
  }
}

export function stepGame(state, input, nowSeconds) {
  state.time += STEP;
  state.flash = Math.max(0, state.flash - STEP * 1.8);
  if (state.novaRing) {
    state.novaRing.radius += STEP * 900;
    state.novaRing.alpha -= STEP * 1.6;
    if (state.novaRing.alpha <= 0) state.novaRing = null;
  }
  state.deathLabelTimer = Math.max(0, state.deathLabelTimer - STEP);
  updateForgeAmbience(state, STEP);
  updateFeatToasts(state, STEP);
  if (state.screen === SCREEN_TITLE) {
    // A quiet demo field drifts behind the title.
    updateHazards(state, STEP, 0.7);
    updatePickups(state, STEP);
    updateParticles(state, STEP);
    return;
  }
  if (state.screen !== SCREEN_PLAY) return;

  // The contract draft holds the world still while the pilot signs;
  // the countdown auto-signs so the run never stalls on a menu.
  if (state.wavePhase === 'draft') {
    updateParticles(state, STEP);
    if (updateContractDraft(state, STEP)) finishContractDraft(state);
    return;
  }

  if (state.freezeTimer > 0) {
    state.freezeTimer -= STEP;
    updateParticles(state, STEP * 0.25);
    return;
  }
  if (!state.player.alive && state.respawnTimer > 0) {
    state.respawnTimer -= STEP;
    if (state.respawnTimer <= 0) respawnPlayer(state);
  }

  updateWaves(state, STEP);
  if (state.wavePhase === 'draft') return;
  updateBossWarden(state, STEP);
  updateForgeFever(state, STEP);
  state.overdriveTimer = Math.max(0, state.overdriveTimer - STEP);
  state.dilatorTimer = Math.max(0, state.dilatorTimer - STEP);
  updatePlayer(state, input, STEP, nowSeconds);
  if (state.player.alive && (Math.abs(state.player.vx) > 60 || Math.abs(state.player.vy) > 60)) {
    state.particles.push({
      x: state.player.x, y: state.player.y + 16,
      vx: state.rng.range(-14, 14), vy: state.rng.range(30, 70),
      life: 0.3, maxLife: 0.3,
      color: state.feverTimer > 0 ? '#ff7f24' : (state.overdriveTimer > 0 ? '#ff9f43' : '#2dd4bf'),
      size: state.rng.range(1.6, 3),
    });
  }
  // The time dilator bends the hazards' clock, never the drone's.
  const hazardStep = state.dilatorTimer > 0 ? STEP * 0.5 : STEP;
  updateHazards(state, hazardStep, waveSpeedScale(state.wave));
  const missedShards = updatePickups(state, STEP);
  for (const missed of missedShards) {
    breakComboChain(state, missed.x, FIELD_HEIGHT - 40, true);
  }
  state.magnetTimer = Math.max(0, state.magnetTimer - STEP);
  updateComboTimer(state, STEP);

  for (const item of state.pickups) {
    if (pickupTouchesPlayer(state, item)) {
      item.dead = true;
      collectPickup(state, item);
    }
  }
  state.pickups = state.pickups.filter((item) => !item.dead);

  if (bossWardenHitsPlayer(state) && state.player.invulnerable <= 0) {
    killPlayer(state, DEATH_CAUSES.warden);
  }
  for (const h of state.hazards) {
    if (hazardHitsPlayer(state, h) && state.player.invulnerable <= 0) {
      if (h.kind !== 'sentry' && h.kind !== 'vortex') h.dead = true;
      killPlayer(state, DEATH_CAUSES[h.kind]);
      break;
    }
    if (hazardNearMiss(state, h)) {
      awardNearMiss(state, state.player.x, state.player.y);
      recordObjectiveEvent(state, 'grazes');
    }
  }
  state.hazards = state.hazards.filter((h) => !h.dead);
  computeNearestThreat(state);
  checkFeats(state);
  updateParticles(state, STEP);
}

// The molten-forge backdrop: charcoal-plum depths, a warm forge glow
// breathing from below, the great anvil silhouette with the forge ring
// behind it, and embers rising through the whole field. This is the
// signature sky - a working starforge, not generic space.
function drawForgeBackdrop(ctx, state) {
  const sky = ctx.createLinearGradient(0, 0, 0, FIELD_HEIGHT);
  sky.addColorStop(0, '#170b1f');
  sky.addColorStop(0.45, '#1d0f24');
  sky.addColorStop(0.8, '#241126');
  sky.addColorStop(1, '#2b140f');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);
  // The forge glow: molten light pooling under the field.
  const glow = ctx.createRadialGradient(640, 880, 60, 640, 880, 760);
  glow.addColorStop(0, 'rgba(255,120,30,0.34)');
  glow.addColorStop(0.45, 'rgba(200,70,20,0.16)');
  glow.addColorStop(1, 'rgba(120,30,10,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);
  const heartGlow = ctx.createRadialGradient(640, 430, 30, 640, 430, 420);
  heartGlow.addColorStop(0, 'rgba(255,150,50,0.13)');
  heartGlow.addColorStop(1, 'rgba(255,120,30,0)');
  ctx.fillStyle = heartGlow;
  ctx.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);
  // The forge ring, large behind the anvil, rimmed in ember light.
  ctx.strokeStyle = 'rgba(251,146,60,0.20)';
  ctx.lineWidth = 16;
  ctx.beginPath();
  ctx.arc(640, 400, 262, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,217,77,0.13)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(640, 400, 232, 0, Math.PI * 2);
  ctx.stroke();
  // The great anvil silhouette: dark plum iron with a hot upper rim,
  // the mark of the starforge every pilot flies over.
  ctx.save();
  ctx.translate(640, 452);
  ctx.scale(4.6, 4.6);
  ctx.beginPath();
  ctx.moveTo(-52, -14);
  ctx.lineTo(22, -14);
  ctx.lineTo(52, -4);
  ctx.lineTo(22, 6);
  ctx.lineTo(13, 6);
  ctx.lineTo(16, 26);
  ctx.lineTo(28, 36);
  ctx.lineTo(-28, 36);
  ctx.lineTo(-16, 26);
  ctx.lineTo(-13, 6);
  ctx.lineTo(-52, 6);
  ctx.closePath();
  ctx.fillStyle = 'rgba(18,7,16,0.82)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,150,60,0.30)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-52, -14);
  ctx.lineTo(22, -14);
  ctx.lineTo(52, -4);
  ctx.stroke();
  ctx.restore();
  // Faint high stars above the forge smoke.
  for (const star of state.stars) {
    ctx.globalAlpha = 0.16 + star.layer * 0.14;
    ctx.fillStyle = '#e8d5ff';
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Rising embers: the forge breathing through the field.
  for (const ember of state.embers) {
    const flicker = 0.55 + Math.sin(state.time * 3 + ember.sway * 2) * 0.3;
    ctx.globalAlpha = Math.max(0.12, flicker) * (0.5 + ember.warm * 0.5);
    ctx.fillStyle = ember.warm > 0.6 ? '#ffb347' : '#ff7f24';
    ctx.beginPath();
    ctx.arc(ember.x, ember.y, ember.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(255,170,80,0.28)';
  ctx.lineWidth = 2;
  ctx.strokeRect(6, 6, FIELD_WIDTH - 12, FIELD_HEIGHT - 12);
}

export function drawGame(ctx, state) {
  ctx.save();
  if (state.shake > 0) {
    ctx.translate(state.rng.range(-state.shake, state.shake) * 0.5, state.rng.range(-state.shake, state.shake) * 0.5);
  }
  drawForgeBackdrop(ctx, state);
  drawPickups(ctx, state);
  // Magnet streaks: shards within reach streak toward the drone.
  if (state.magnetTimer > 0 && state.player.alive) {
    ctx.strokeStyle = 'rgba(192,132,252,0.55)';
    ctx.lineWidth = 2;
    for (const item of state.pickups) {
      if (item.kind !== 'shard') continue;
      const dx = state.player.x - item.x;
      const dy = state.player.y - item.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 340 || dist < 1) continue;
      ctx.beginPath();
      ctx.moveTo(item.x, item.y);
      ctx.lineTo(item.x + (dx / dist) * 38, item.y + (dy / dist) * 38);
      ctx.stroke();
    }
  }
  drawHazards(ctx, state);
  drawBossWarden(ctx, state);
  drawForgeFeverGlow(ctx, state);
  drawPlayerDrone(ctx, state);
  if (state.novaRing) {
    ctx.strokeStyle = `rgba(251,146,60,${Math.max(0, state.novaRing.alpha)})`;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(state.novaRing.x, state.novaRing.y, state.novaRing.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = `rgba(255,255,255,${Math.max(0, state.novaRing.alpha) * 0.7})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(state.novaRing.x, state.novaRing.y, state.novaRing.radius * 0.82, 0, Math.PI * 2);
    ctx.stroke();
  }
  drawParticles(ctx, state);
  drawPopups(ctx, state);
  // Dilator tint: the field cools violet while hazard time runs slow.
  if (state.dilatorTimer > 0) {
    ctx.fillStyle = 'rgba(124,58,237,0.10)';
    ctx.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);
  }
  // A soft vignette pulls the eye to the centre of the field.
  const vignette = ctx.createRadialGradient(640, 400, 420, 640, 400, 880);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(8,2,10,0.45)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);
  ctx.restore();
  if (state.flash > 0) {
    ctx.fillStyle = `rgba(255,240,220,${state.flash * 0.55})`;
    ctx.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);
  }
  if (state.screen === SCREEN_TITLE) {
    drawTitleScreen(ctx, state);
  } else if (state.screen === SCREEN_OVER) {
    // The game-over screen carries its own score, wave and panels; the
    // play HUD would only bleed through the dim.
    drawGameOverScreen(ctx, state);
  } else {
    drawHud(ctx, state);
    drawFeatToasts(ctx, state);
    if (state.wavePhase === 'draft') drawContractDraft(ctx, state);
    if (state.screen === SCREEN_PAUSE) drawPauseScreen(ctx);
  }
}
