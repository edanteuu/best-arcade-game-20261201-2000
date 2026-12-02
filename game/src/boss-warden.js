// The Wardens: the bosses that own every tenth wave, in four rotating
// forms. The Forge Warden fires ember rings and aimed spreads, the Storm
// Warden winds twin spiral streams, the Core Warden bursts aimed
// volleys and launches hunter drones, and the Eclipse Warden throws
// eclipse bursts with a safe gap and launches rail lancers. The drone
// has no gun, so a Warden
// is broken by salvage: every star-shard caught cracks its armor (risk
// shards crack three), combo crystals crack two, and a nova bomb cracks
// eight. When the armor breaks the Warden pays 5,000 points and bursts
// into a fountain of shards.

import { FIELD_WIDTH } from './input.js';
import { spawnEmber, spawnHunter, spawnLancer } from './hazards.js';
import { spawnBurst, spawnPopup, addScreenShake } from './particles.js';

export const WARDEN_KILL_POINTS = 5000;
export const WARDEN_NOVA_DAMAGE = 8;

export function isBossWave(wave) {
  return wave % 10 === 0;
}

export const WARDEN_FORMS = [
  { name: 'FORGE WARDEN', trait: 'EMBER RINGS + AIMED SPREADS', ring: '#fb923c', plate: '#9a3412', core: '#ffd94d' },
  { name: 'STORM WARDEN', trait: 'TWIN SPIRAL STREAMS', ring: '#22d3ee', plate: '#155e75', core: '#a5f3fc' },
  { name: 'CORE WARDEN', trait: 'AIMED VOLLEYS + HUNTER LAUNCHES', ring: '#ff4fd8', plate: '#701a4e', core: '#ffd6f5' },
  { name: 'ECLIPSE WARDEN', trait: 'ECLIPSE BURSTS + LANCER LAUNCHES', ring: '#a78bfa', plate: '#3b0764', core: '#e9d5ff' },
];

export function wardenFormForWave(wave) {
  return WARDEN_FORMS[(Math.floor(wave / 10) - 1) % WARDEN_FORMS.length];
}

export function createBossWarden(state) {
  const maxArmor = 34 + state.wave * 2;
  const form = wardenFormForWave(state.wave);
  return {
    form,
    name: form.name,
    x: FIELD_WIDTH / 2,
    y: 285,
    vx: 85,
    r: 74,
    armor: maxArmor,
    maxArmor,
    age: 0,
    ringTimer: 2.2,
    spreadTimer: 1.4,
    spiralTimer: 0.1,
    spiralAngle: 0,
    hunterTimer: 5,
    flashTimer: 0,
    phase: 1,
  };
}

export function damageBossWarden(state, amount, x, y) {
  const boss = state.boss;
  if (!boss) return false;
  boss.armor -= amount;
  boss.flashTimer = 0.12;
  spawnBurst(state, boss.x + state.rng.range(-40, 40), boss.y + state.rng.range(-30, 30), '#ffd94d', 6, 160, 3.5);
  if (boss.armor <= boss.maxArmor * 0.5 && boss.phase === 1) {
    boss.phase = 2;
    spawnPopup(state, boss.x, boss.y + 115, 'WARDEN ARMOR CRACKED — PHASE 2', '#ff9df5', true);
    state.audio.playWarning();
  }
  if (boss.armor <= 0) {
    state.boss = null;
    state.stats.wardensDown = (state.stats.wardensDown || 0) + 1;
    spawnBurst(state, boss.x, boss.y, '#fb923c', 46, 340, 5);
    spawnBurst(state, boss.x, boss.y, '#ffd94d', 30, 260, 4);
    addScreenShake(state, 18);
    state.flash = Math.max(state.flash, 0.5);
    state.audio.playBossDown();
    return true;
  }
  return false;
}

function fireEmberRing(state, boss) {
  const count = boss.phase === 2 ? 18 : 14;
  const speed = boss.phase === 2 ? 165 : 145;
  const offset = state.rng.range(0, Math.PI * 2);
  for (let i = 0; i < count; i += 1) {
    const angle = offset + (i / count) * Math.PI * 2;
    spawnEmber(state, boss.x, boss.y, Math.cos(angle) * speed, Math.sin(angle) * speed);
  }
}

// The eclipse burst: a dense ring with one deliberate gap aimed away
// from the drone's safest escape, so reading the gap is the skill.
function fireEclipseBurst(state, boss) {
  const count = boss.phase === 2 ? 22 : 18;
  const speed = boss.phase === 2 ? 175 : 155;
  const p = state.player;
  const gapAngle = Math.atan2(p.y - boss.y, p.x - boss.x);
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2 + boss.age * 0.4;
    let diff = Math.abs(angle - gapAngle) % (Math.PI * 2);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (diff < 0.34) continue;
    spawnEmber(state, boss.x, boss.y, Math.cos(angle) * speed, Math.sin(angle) * speed);
  }
}

function fireAimedSpread(state, boss) {
  const p = state.player;
  const base = Math.atan2(p.y - boss.y, p.x - boss.x);
  const speed = boss.phase === 2 ? 235 : 205;
  const spreads = boss.form.name === 'CORE WARDEN' ? [-0.34, -0.17, 0, 0.17, 0.34] : [-0.22, 0, 0.22];
  for (const spread of spreads) {
    spawnEmber(state, boss.x, boss.y + 30, Math.cos(base + spread) * speed, Math.sin(base + spread) * speed);
  }
}

function fireSpiralStream(state, boss) {
  const speed = boss.phase === 2 ? 185 : 165;
  for (const arm of [0, Math.PI]) {
    const angle = boss.spiralAngle + arm;
    spawnEmber(state, boss.x, boss.y, Math.cos(angle) * speed, Math.sin(angle) * speed);
  }
  boss.spiralAngle += boss.phase === 2 ? 0.52 : 0.42;
}

export function updateBossWarden(state, dt) {
  const boss = state.boss;
  if (!boss) return;
  boss.age += dt;
  boss.flashTimer = Math.max(0, boss.flashTimer - dt);
  boss.x += boss.vx * dt;
  if (boss.x < 150 || boss.x > FIELD_WIDTH - 150) boss.vx *= -1;
  boss.y = 285 + Math.sin(boss.age * 0.7) * 26;
  boss.ringTimer -= dt;
  if (boss.ringTimer <= 0) {
    if (boss.form.name === 'ECLIPSE WARDEN') fireEclipseBurst(state, boss);
    else fireEmberRing(state, boss);
    boss.ringTimer = boss.form.name === 'CORE WARDEN' ? 4.4 : (boss.phase === 2 ? 2.6 : 3.4);
    state.audio.playBossFire();
  }
  if (boss.form.name === 'STORM WARDEN') {
    boss.spiralTimer -= dt;
    if (boss.spiralTimer <= 0) {
      fireSpiralStream(state, boss);
      boss.spiralTimer = 0.13;
    }
  } else {
    boss.spreadTimer -= dt;
    if (boss.spreadTimer <= 0) {
      fireAimedSpread(state, boss);
      boss.spreadTimer = boss.phase === 2 ? 1.5 : 2.1;
    }
  }
  boss.hunterTimer -= dt;
  if (boss.hunterTimer <= 0) {
    if (boss.form.name === 'ECLIPSE WARDEN') spawnLancer(state, 1.3);
    else spawnHunter(state, 1.4);
    boss.hunterTimer = boss.form.name === 'CORE WARDEN' ? 3.6 : (boss.phase === 2 ? 4.5 : 6.5);
  }
}

export function bossWardenHitsPlayer(state) {
  const boss = state.boss;
  const p = state.player;
  if (!boss || !p.alive) return false;
  return Math.hypot(p.x - boss.x, p.y - boss.y) < boss.r * 0.78 + p.r * 0.6;
}

export function drawBossWarden(ctx, state) {
  const boss = state.boss;
  if (!boss) return;
  const cracked = boss.phase === 2;
  ctx.save();
  ctx.translate(boss.x, boss.y);
  // Outer armor ring with rotating plates.
  ctx.strokeStyle = cracked ? '#ff4d6d' : boss.form.ring;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(0, 0, boss.r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#2a1207';
  ctx.beginPath();
  ctx.arc(0, 0, boss.r - 4, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 8; i += 1) {
    const angle = boss.age * 0.45 + (i / 8) * Math.PI * 2;
    const px = Math.cos(angle) * (boss.r - 12);
    const py = Math.sin(angle) * (boss.r - 12);
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(angle + Math.PI / 2);
    ctx.fillStyle = cracked ? '#7f1d2d' : boss.form.plate;
    ctx.strokeStyle = '#ffedd5';
    ctx.lineWidth = 1.6;
    ctx.fillRect(-13, -8, 26, 16);
    ctx.strokeRect(-13, -8, 26, 16);
    ctx.restore();
  }
  // Molten core, brighter as the armor fails.
  const coreGlow = 0.55 + Math.sin(state.time * 6) * 0.18 + (cracked ? 0.25 : 0);
  const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, 46);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.35, boss.form.core);
  grad.addColorStop(0.75, `rgba(251,146,60,${coreGlow})`);
  grad.addColorStop(1, 'rgba(251,146,60,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = boss.flashTimer > 0 ? '#ffffff' : '#ffedd5';
  ctx.beginPath();
  ctx.arc(0, 0, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7c2d12';
  ctx.beginPath();
  ctx.arc(0, 0, 8, 0, Math.PI * 2);
  ctx.fill();
  // The Eclipse Warden wears its name: a black disc eating the core with
  // a white corona flaring around the rim.
  if (boss.form.name === 'ECLIPSE WARDEN') {
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 12; i += 1) {
      const angle = (i / 12) * Math.PI * 2 + state.time * 0.7;
      const inner = 30;
      const outer = 42 + Math.sin(state.time * 4 + i * 1.7) * 7;
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner);
      ctx.lineTo(Math.cos(angle) * outer, Math.sin(angle) * outer);
      ctx.stroke();
    }
    ctx.fillStyle = '#0b0620';
    ctx.beginPath();
    ctx.arc(7, -4, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e9d5ff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(7, -4, 26, Math.PI * 0.7, Math.PI * 1.75);
    ctx.stroke();
  }
  // Crack lines across the armor in phase 2.
  if (cracked) {
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-52, -30);
    ctx.lineTo(-20, -6);
    ctx.lineTo(-34, 22);
    ctx.moveTo(44, -38);
    ctx.lineTo(22, -4);
    ctx.lineTo(48, 26);
    ctx.stroke();
  }
  ctx.restore();
}
