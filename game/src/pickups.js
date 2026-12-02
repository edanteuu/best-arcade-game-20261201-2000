// Pickups that fall through the field: copper-gold star-shards (the
// score), combo crystals, shield rings, magnets, nova bombs, overdrive
// cores that double every point for eight seconds, fever cells that
// ignite Forge Fever, time dilators that slow every hazard to half
// speed for five seconds, and shard crowns that triple the next ten
// shards. A shard that spawns close to a hazard is a white-hot risk
// shard worth triple. The magnet bends nearby shards toward the drone;
// vortices drag shards too.

import { FIELD_WIDTH, FIELD_HEIGHT } from './input.js';
import { catchRadiusBonus, magnetRadius, hasContract } from './salvage-contracts.js';

export const PICKUP_KINDS = [
  'shard', 'crystal', 'shield', 'magnet', 'bomb', 'overdrive', 'fevercell', 'dilator', 'crown',
];

export const SPECIAL_PICKUP_KINDS = [
  'crystal', 'shield', 'magnet', 'bomb', 'overdrive', 'fevercell', 'dilator', 'crown',
];

export function spawnShard(state, speedScale, forceRisk) {
  const rng = state.rng;
  let x = rng.range(40, FIELD_WIDTH - 40);
  let y = -28;
  let risk = false;
  if (forceRisk && state.hazards.length > 0) {
    const near = state.hazards[rng.int(0, state.hazards.length - 1)];
    x = Math.max(36, Math.min(FIELD_WIDTH - 36, near.x + rng.range(-64, 64)));
    y = Math.max(120, near.y - rng.range(30, 110));
    risk = true;
  } else if (state.hazards.length > 0 && rng.chance(0.22)) {
    const near = state.hazards[rng.int(0, state.hazards.length - 1)];
    x = Math.max(36, Math.min(FIELD_WIDTH - 36, near.x + rng.range(-70, 70)));
    y = Math.max(110, near.y - rng.range(40, 120));
    risk = true;
  }
  state.pickups.push({
    kind: 'shard',
    x, y,
    vx: rng.range(-16, 16),
    vy: rng.range(120, 175) * speedScale,
    r: 17,
    risk,
    age: 0,
    sparkle: rng.range(0, Math.PI * 2),
  });
}

export function spawnSpecialPickup(state, kind, speedScale) {
  const rng = state.rng;
  state.pickups.push({
    kind,
    x: rng.range(60, FIELD_WIDTH - 60),
    y: -30,
    vx: rng.range(-12, 12),
    vy: rng.range(95, 130) * speedScale,
    r: 17,
    risk: false,
    age: 0,
    sparkle: rng.range(0, Math.PI * 2),
  });
}

export function updatePickups(state, dt) {
  const p = state.player;
  const missed = [];
  for (const item of state.pickups) {
    item.age += dt;
    item.sparkle += dt * 6;
    item.x += item.vx * dt;
    item.y += item.vy * dt;
    if (item.kind === 'shard') {
      // A burning fever pulls loose shards in from further out, so a
      // fever run snowballs exactly when the field is most dangerous.
      if (state.feverTimer > 0 && p.alive) {
        const dx = p.x - item.x;
        const dy = p.y - item.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 1 && dist < 300) {
          item.x += (dx / dist) * 190 * dt;
          item.y += (dy / dist) * 190 * dt;
        }
      }
      if (state.magnetTimer > 0 && p.alive) {
        const dx = p.x - item.x;
        const dy = p.y - item.y;
        const dist = Math.hypot(dx, dy);
        const radius = magnetRadius(state);
        if (dist > 1 && dist < radius) {
          item.x += (dx / dist) * 320 * dt;
          item.y += (dy / dist) * 320 * dt;
        }
      } else if (hasContract(state, 'greedy-magnet') && p.alive) {
        // Greedy Magnet never fully sleeps: shards within reach always
        // lean toward the drone, magnet pickup or not.
        const dx = p.x - item.x;
        const dy = p.y - item.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 1 && dist < 210) {
          item.x += (dx / dist) * 70 * dt;
          item.y += (dy / dist) * 70 * dt;
        }
      }
      for (const h of state.hazards) {
        if (h.kind !== 'vortex') continue;
        const dx = h.x - item.x;
        const dy = h.y - item.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 1 && dist < h.pullRadius) {
          item.x += (dx / dist) * 120 * dt;
          item.y += (dy / dist) * 120 * dt;
        }
      }
    }
    if (item.y > FIELD_HEIGHT + 30) {
      item.dead = true;
      if (item.kind === 'shard') missed.push(item);
    }
  }
  state.pickups = state.pickups.filter((item) => !item.dead);
  return missed;
}

export function pickupTouchesPlayer(state, item) {
  const p = state.player;
  if (!p.alive) return false;
  return Math.hypot(p.x - item.x, p.y - item.y) < item.r + p.r + 6 + catchRadiusBonus(state);
}

function drawShard(ctx, item, time) {
  const glow = ctx.createRadialGradient(item.x, item.y, 2, item.x, item.y, 36);
  glow.addColorStop(0, item.risk ? 'rgba(255,255,255,0.5)' : 'rgba(255,190,80,0.45)');
  glow.addColorStop(1, 'rgba(255,160,60,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(item.x, item.y, 36, 0, Math.PI * 2);
  ctx.fill();
  const pulse = 1 + Math.sin(item.sparkle) * 0.12;
  ctx.save();
  ctx.translate(item.x, item.y);
  ctx.scale(pulse, pulse);
  ctx.rotate(Math.sin(item.sparkle * 0.5) * 0.25);
  // Copper-gold faceted gem: a hot gold crown shading down to deep
  // copper, the forge's own metal, against the charcoal-plum field.
  const grad = ctx.createLinearGradient(0, -23, 0, 23);
  if (item.risk) {
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.55, '#ffe9a8');
    grad.addColorStop(1, '#ffb84d');
  } else {
    grad.addColorStop(0, '#ffe066');
    grad.addColorStop(0.5, '#f59e0b');
    grad.addColorStop(1, '#b45309');
  }
  ctx.fillStyle = grad;
  ctx.strokeStyle = item.risk ? '#ffb84d' : '#fff3b0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -23);
  ctx.lineTo(7, -7);
  ctx.lineTo(23, 0);
  ctx.lineTo(7, 7);
  ctx.lineTo(0, 23);
  ctx.lineTo(-7, 7);
  ctx.lineTo(-23, 0);
  ctx.lineTo(-7, -7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = item.risk ? '#ffd94d' : '#fff8d6';
  ctx.beginPath();
  ctx.arc(0, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,53,4,0.6)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(0, -23);
  ctx.lineTo(0, 23);
  ctx.moveTo(-23, 0);
  ctx.lineTo(23, 0);
  ctx.moveTo(-7, -7);
  ctx.lineTo(7, 7);
  ctx.moveTo(7, -7);
  ctx.lineTo(-7, 7);
  ctx.stroke();
  ctx.restore();
  const tw = 0.5 + Math.sin(item.sparkle * 2.2) * 0.5;
  if (tw > 0.55) {
    ctx.strokeStyle = `rgba(255,255,255,${tw})`;
    ctx.lineWidth = 2;
    const sx = item.x + 16;
    const sy = item.y - 16;
    const len = 7 * tw;
    ctx.beginPath();
    ctx.moveTo(sx - len, sy);
    ctx.lineTo(sx + len, sy);
    ctx.moveTo(sx, sy - len);
    ctx.lineTo(sx, sy + len);
    ctx.stroke();
  }
  if (item.risk) {
    ctx.strokeStyle = `rgba(255,255,255,${0.5 + Math.sin(time * 8) * 0.3})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(item.x, item.y, 31, 0, Math.PI * 2);
    ctx.stroke();
  }
}

export function drawPickups(ctx, state) {
  for (const item of state.pickups) {
    if (item.kind === 'shard') {
      drawShard(ctx, item, state.time);
    } else if (item.kind === 'crystal') {
      ctx.save();
      ctx.translate(item.x, item.y);
      ctx.rotate(Math.sin(item.sparkle * 0.6) * 0.3);
      ctx.fillStyle = '#22d3ee';
      ctx.strokeStyle = '#e0fbff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -20);
      ctx.lineTo(13, 0);
      ctx.lineTo(0, 20);
      ctx.lineTo(-13, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(8,51,68,0.6)';
      ctx.beginPath();
      ctx.moveTo(-13, 0);
      ctx.lineTo(13, 0);
      ctx.stroke();
      ctx.restore();
    } else if (item.kind === 'shield') {
      ctx.strokeStyle = '#6df2ff';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(item.x, item.y, 17, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(109,242,255,0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(item.x, item.y, 23, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#e0fbff';
      ctx.beginPath();
      ctx.arc(item.x, item.y, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (item.kind === 'magnet') {
      ctx.save();
      ctx.translate(item.x, item.y);
      ctx.rotate(Math.sin(item.sparkle * 0.5) * 0.2);
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(0, 2, 12, Math.PI, 0);
      ctx.stroke();
      ctx.strokeStyle = '#e9d5ff';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-12, 2);
      ctx.lineTo(-12, 13);
      ctx.moveTo(12, 2);
      ctx.lineTo(12, 13);
      ctx.stroke();
      ctx.restore();
    } else if (item.kind === 'bomb') {
      ctx.fillStyle = '#fb923c';
      ctx.strokeStyle = '#ffedd5';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(item.x, item.y + 2, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#ffd94d';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(item.x, item.y - 12);
      ctx.quadraticCurveTo(item.x + 7, item.y - 21, item.x + 13, item.y - 18);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(item.x + 14, item.y - 18, 3.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (item.kind === 'overdrive') {
      const glow = ctx.createRadialGradient(item.x, item.y, 2, item.x, item.y, 36);
      glow.addColorStop(0, 'rgba(255,159,67,0.55)');
      glow.addColorStop(1, 'rgba(255,159,67,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(item.x, item.y, 36, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.translate(item.x, item.y);
      ctx.rotate(Math.sin(item.sparkle * 0.8) * 0.25);
      ctx.fillStyle = '#ff9f43';
      ctx.strokeStyle = '#fff3e0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(2, -20);
      ctx.lineTo(-10, 2);
      ctx.lineTo(-1, 2);
      ctx.lineTo(-4, 20);
      ctx.lineTo(11, -4);
      ctx.lineTo(2, -4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (item.kind === 'fevercell') {
      const glow = ctx.createRadialGradient(item.x, item.y, 2, item.x, item.y, 38);
      glow.addColorStop(0, 'rgba(255,127,36,0.6)');
      glow.addColorStop(1, 'rgba(255,127,36,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(item.x, item.y, 38, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffb347';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(item.x, item.y, 19, 0, Math.PI * 2);
      ctx.stroke();
      const flicker = 1 + Math.sin(item.sparkle * 2.4) * 0.15;
      ctx.save();
      ctx.translate(item.x, item.y);
      ctx.scale(flicker, flicker);
      ctx.fillStyle = '#ff7f24';
      ctx.beginPath();
      ctx.moveTo(0, -15);
      ctx.quadraticCurveTo(9, -2, 7, 7);
      ctx.quadraticCurveTo(5, 14, 0, 14);
      ctx.quadraticCurveTo(-5, 14, -7, 7);
      ctx.quadraticCurveTo(-9, -2, 0, -15);
      ctx.fill();
      ctx.fillStyle = '#ffd94d';
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.quadraticCurveTo(5, 1, 3.5, 7);
      ctx.quadraticCurveTo(1.5, 10, 0, 10);
      ctx.quadraticCurveTo(-1.5, 10, -3.5, 7);
      ctx.quadraticCurveTo(-5, 1, 0, -6);
      ctx.fill();
      ctx.restore();
    } else if (item.kind === 'dilator') {
      // The time dilator: a violet hourglass whose falling sand slows
      // every hazard on the field to half speed.
      const glow = ctx.createRadialGradient(item.x, item.y, 2, item.x, item.y, 38);
      glow.addColorStop(0, 'rgba(167,139,250,0.55)');
      glow.addColorStop(1, 'rgba(167,139,250,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(item.x, item.y, 38, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.translate(item.x, item.y);
      ctx.rotate(Math.sin(item.sparkle * 0.5) * 0.18);
      ctx.fillStyle = 'rgba(76,29,149,0.9)';
      ctx.strokeStyle = '#ddd6fe';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-11, -18);
      ctx.lineTo(11, -18);
      ctx.lineTo(3, -2);
      ctx.lineTo(11, 18);
      ctx.lineTo(-11, 18);
      ctx.lineTo(-3, -2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#a78bfa';
      ctx.fillRect(-14, -21, 28, 4);
      ctx.fillRect(-14, 17, 28, 4);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(-6, -14);
      ctx.lineTo(6, -14);
      ctx.lineTo(0, -3);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-5, 13);
      ctx.lineTo(5, 13);
      ctx.lineTo(0, 5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else if (item.kind === 'crown') {
      // The shard crown: a three-point gold crown that triples the next
      // ten shards the drone catches.
      const glow = ctx.createRadialGradient(item.x, item.y, 2, item.x, item.y, 38);
      glow.addColorStop(0, 'rgba(255,217,77,0.55)');
      glow.addColorStop(1, 'rgba(255,217,77,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(item.x, item.y, 38, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.translate(item.x, item.y);
      ctx.rotate(Math.sin(item.sparkle * 0.6) * 0.15);
      const grad = ctx.createLinearGradient(0, -16, 0, 14);
      grad.addColorStop(0, '#ffe066');
      grad.addColorStop(1, '#d97706');
      ctx.fillStyle = grad;
      ctx.strokeStyle = '#fff3b0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-16, 12);
      ctx.lineTo(-16, -8);
      ctx.lineTo(-7, 2);
      ctx.lineTo(0, -15);
      ctx.lineTo(7, 2);
      ctx.lineTo(16, -8);
      ctx.lineTo(16, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ff4d6d';
      ctx.beginPath();
      ctx.arc(0, 6, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6df2ff';
      ctx.beginPath();
      ctx.arc(-9, 7, 2.4, 0, Math.PI * 2);
      ctx.arc(9, 7, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}
