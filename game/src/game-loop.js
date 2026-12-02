// The game loop and state machine: title, play, pause and game over. The
// world advances in fixed 1/60 s steps so the feel is identical on every
// machine; rendering paints the starfield, pickups, hazards, drone, juice
// and HUD in that order.

import { FIELD_WIDTH, FIELD_HEIGHT } from './input.js';
import { createPlayer, respawnPlayer, updatePlayer, drawPlayerDrone } from './player-drone.js';
import { updateHazards, drawHazards, hazardHitsPlayer, hazardNearMiss, DEATH_CAUSES } from './hazards.js';
import { updatePickups, drawPickups, pickupTouchesPlayer } from './pickups.js';
import { startWave, updateWaves, waveSpeedScale } from './waves.js';
import {
  awardShardCatch, awardCrystal, awardNearMiss, breakComboChain, updateComboTimer,
  addScore, BOMB_KILL_POINTS, EXTRA_LIFE_EVERY,
} from './scoring.js';
import { spawnBurst, spawnPopup, addScreenShake, updateParticles, drawParticles, drawPopups } from './particles.js';
import { drawHud } from './hud.js';
import {
  updateBossWarden, drawBossWarden, damageBossWarden, bossWardenHitsPlayer,
  WARDEN_KILL_POINTS, WARDEN_NOVA_DAMAGE,
} from './boss-warden.js';
import { drawTitleScreen, drawPauseScreen, drawGameOverScreen } from './screens.js';
import {
  chargeForgeFever, updateForgeFever, drawForgeFeverGlow,
  FEVER_CHARGE_RISK_SHARD, FEVER_CHARGE_CRYSTAL,
} from './forge-fever.js';
import { recordObjectiveEvent } from './wave-objectives.js';

export const STEP = 1 / 60;
export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_OVER = 'gameover';

export function createGameState(rng, audio) {
  const stars = [];
  for (let i = 0; i < 340; i += 1) {
    stars.push({
      x: rng.range(0, FIELD_WIDTH),
      y: rng.range(0, FIELD_HEIGHT),
      layer: rng.int(0, 2),
      size: rng.range(0.8, 2.4),
    });
  }
  return {
    rng,
    audio,
    time: 0,
    screen: SCREEN_TITLE,
    player: createPlayer(),
    hazards: [],
    pickups: [],
    particles: [],
    popups: [],
    stars,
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
    objective: null,
    scoreTable: [],
    initialsEntry: null,
    pattern: null,
    waveDamaged: false,
    overdriveTimer: 0,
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

export function resetRun(state) {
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
  state.objective = null;
  state.initialsEntry = null;
  state.waveDamaged = false;
  state.overdriveTimer = 0;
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
  p.alive = false;
  state.deathCause = cause;
  state.deathLabelTimer = 1.6;
  state.freezeTimer = 0.32;
  state.flash = 0.55;
  addScreenShake(state, 16);
  spawnBurst(state, p.x, p.y, '#22d3ee', 34, 300, 5);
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
  if (state.boss && damageBossWarden(state, WARDEN_NOVA_DAMAGE, state.player.x, state.player.y)) {
    awardWardenDown(state);
  }
  spawnPopup(state, state.player.x, state.player.y - 44, `NOVA +${cleared * BOMB_KILL_POINTS}`, '#fb923c', true);
  state.flash = Math.max(state.flash, 0.4);
  state.novaRing = { x: state.player.x, y: state.player.y, radius: 30, alpha: 0.9 };
  addScreenShake(state, 12);
  state.audio.playBomb();
}

function awardWardenDown(state) {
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
      r: 14,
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
    if (item.risk) chargeForgeFever(state, FEVER_CHARGE_RISK_SHARD, item.x, item.y);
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

export function stepGame(state, input, nowSeconds) {
  state.time += STEP;
  state.flash = Math.max(0, state.flash - STEP * 1.8);
  if (state.novaRing) {
    state.novaRing.radius += STEP * 900;
    state.novaRing.alpha -= STEP * 1.6;
    if (state.novaRing.alpha <= 0) state.novaRing = null;
  }
  state.deathLabelTimer = Math.max(0, state.deathLabelTimer - STEP);
  for (const star of state.stars) {
    star.y += (14 + star.layer * 22) * STEP;
    if (star.y > FIELD_HEIGHT) {
      star.y = -2;
      star.x = state.rng.range(0, FIELD_WIDTH);
    }
  }
  if (state.screen === SCREEN_TITLE) {
    // A quiet demo field drifts behind the title.
    updateHazards(state, STEP, 0.7);
    updatePickups(state, STEP);
    updateParticles(state, STEP);
    return;
  }
  if (state.screen !== SCREEN_PLAY) return;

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
  updateBossWarden(state, STEP);
  updateForgeFever(state, STEP);
  state.overdriveTimer = Math.max(0, state.overdriveTimer - STEP);
  updatePlayer(state, input, STEP, nowSeconds);
  if (state.player.alive && (Math.abs(state.player.vx) > 60 || Math.abs(state.player.vy) > 60)) {
    state.particles.push({
      x: state.player.x, y: state.player.y + 14,
      vx: state.rng.range(-14, 14), vy: state.rng.range(30, 70),
      life: 0.3, maxLife: 0.3,
      color: state.feverTimer > 0 ? '#ff7f24' : (state.overdriveTimer > 0 ? '#ff9f43' : '#22d3ee'),
      size: state.rng.range(1.6, 3),
    });
  }
  updateHazards(state, STEP, waveSpeedScale(state.wave));
  const missedShards = updatePickups(state, STEP);
  for (const missed of missedShards) {
    breakComboChain(state, missed.x, FIELD_HEIGHT - 40);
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
  updateParticles(state, STEP);
}

function drawStarfield(ctx, state) {
  ctx.fillStyle = '#05060f';
  ctx.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);
  const nebula = ctx.createRadialGradient(300, 180, 40, 300, 180, 420);
  nebula.addColorStop(0, 'rgba(88,28,135,0.20)');
  nebula.addColorStop(1, 'rgba(88,28,135,0)');
  ctx.fillStyle = nebula;
  ctx.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);
  const nebula2 = ctx.createRadialGradient(1020, 640, 40, 1020, 640, 460);
  nebula2.addColorStop(0, 'rgba(8,145,178,0.16)');
  nebula2.addColorStop(1, 'rgba(8,145,178,0)');
  ctx.fillStyle = nebula2;
  ctx.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);
  const nebula3 = ctx.createRadialGradient(640, 430, 30, 640, 430, 520);
  nebula3.addColorStop(0, 'rgba(190,24,93,0.10)');
  nebula3.addColorStop(1, 'rgba(190,24,93,0)');
  ctx.fillStyle = nebula3;
  ctx.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);
  // Painterly nebula bands sweeping the yard: broad translucent strokes
  // in forge orange, violet and teal give the field a signature sky
  // instead of flat black, while staying dark behind the threats.
  const bands = [
    { y: 210, color: 'rgba(255,127,36,0.07)', width: 90, slope: -0.16 },
    { y: 430, color: 'rgba(139,92,246,0.08)', width: 120, slope: 0.1 },
    { y: 640, color: 'rgba(34,211,238,0.06)', width: 80, slope: -0.08 },
  ];
  for (const band of bands) {
    ctx.save();
    ctx.translate(640, band.y);
    ctx.rotate(band.slope);
    const bandGrad = ctx.createLinearGradient(0, -band.width, 0, band.width);
    bandGrad.addColorStop(0, 'rgba(0,0,0,0)');
    bandGrad.addColorStop(0.5, band.color);
    bandGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = bandGrad;
    ctx.fillRect(-900, -band.width, 1800, band.width * 2);
    ctx.restore();
  }
  // The distant forge ring: the signature silhouette of the salvage yard.
  ctx.strokeStyle = 'rgba(251,146,60,0.14)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(1085, 150, 120, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,217,77,0.10)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(1085, 150, 96, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,217,77,0.12)';
  ctx.beginPath();
  ctx.arc(1085, 150, 7, 0, Math.PI * 2);
  ctx.fill();
  for (const star of state.stars) {
    ctx.globalAlpha = 0.35 + star.layer * 0.3;
    ctx.fillStyle = star.layer === 2 ? '#ffffff' : '#aebfff';
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(109,242,255,0.25)';
  ctx.lineWidth = 2;
  ctx.strokeRect(6, 6, FIELD_WIDTH - 12, FIELD_HEIGHT - 12);
}

export function drawGame(ctx, state) {
  ctx.save();
  if (state.shake > 0) {
    ctx.translate(state.rng.range(-state.shake, state.shake) * 0.5, state.rng.range(-state.shake, state.shake) * 0.5);
  }
  drawStarfield(ctx, state);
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
      if (dist > 240 || dist < 1) continue;
      ctx.beginPath();
      ctx.moveTo(item.x, item.y);
      ctx.lineTo(item.x + (dx / dist) * 34, item.y + (dy / dist) * 34);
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
  // A soft vignette pulls the eye to the centre of the field.
  const vignette = ctx.createRadialGradient(640, 400, 420, 640, 400, 880);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(2,3,12,0.42)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);
  ctx.restore();
  if (state.flash > 0) {
    ctx.fillStyle = `rgba(255,240,220,${state.flash * 0.55})`;
    ctx.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);
  }
  if (state.screen === SCREEN_TITLE) {
    drawTitleScreen(ctx, state);
  } else {
    drawHud(ctx, state);
    if (state.screen === SCREEN_PAUSE) drawPauseScreen(ctx);
    if (state.screen === SCREEN_OVER) drawGameOverScreen(ctx, state);
  }
}
