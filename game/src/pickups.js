// Pickups that fall through the field: gold star-shards (the score), combo
// crystals, shield rings, magnets, nova bombs and overdrive cores that
// double every point for eight seconds. A shard that spawns close to a
// hazard is a white-hot risk shard worth triple. The magnet bends nearby
// shards toward the drone; vortices drag shards too.

import { FIELD_WIDTH, FIELD_HEIGHT } from './input.js';

export const PICKUP_KINDS = ['shard', 'crystal', 'shield', 'magnet', 'bomb', 'overdrive', 'fevercell'];

export function spawnShard(state, speedScale, forceRisk) {
  const rng = state.rng;
  let x = rng.range(40, FIELD_WIDTH - 40);
  let y = -24;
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
    r: 14,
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
    y: -26,
    vx: rng.range(-12, 12),
    vy: rng.range(95, 130) * speedScale,
    r: 14,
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
        if (dist > 1 && dist < 240) {
          item.x += (dx / dist) * 320 * dt;
          item.y += (dy / dist) * 320 * dt;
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
  return Math.hypot(p.x - item.x, p.y - item.y) < item.r + p.r + 6;
}

function drawShard(ctx, item, time) {
  const glow = ctx.createRadialGradient(item.x, item.y, 2, item.x, item.y, 30);
  glow.addColorStop(0, item.risk ? 'rgba(255,255,255,0.5)' : 'rgba(255,217,77,0.45)');
  glow.addColorStop(1, 'rgba(255,217,77,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(item.x, item.y, 30, 0, Math.PI * 2);
  ctx.fill();
  const pulse = 1 + Math.sin(item.sparkle) * 0.12;
  ctx.save();
  ctx.translate(item.x, item.y);
  ctx.scale(pulse, pulse);
  ctx.rotate(Math.sin(item.sparkle * 0.5) * 0.25);
  ctx.fillStyle = item.risk ? '#ffffff' : '#ffd94d';
  ctx.strokeStyle = item.risk ? '#ffb84d' : '#fff3b0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -19);
  ctx.lineTo(6, -6);
  ctx.lineTo(19, 0);
  ctx.lineTo(6, 6);
  ctx.lineTo(0, 19);
  ctx.lineTo(-6, 6);
  ctx.lineTo(-19, 0);
  ctx.lineTo(-6, -6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = item.risk ? '#ffd94d' : '#fff8d6';
  ctx.beginPath();
  ctx.arc(0, 0, 3.4, 0, Math.PI * 2);
  ctx.fill();
  // Facet lines make the shard read as a cut gem, not a flat star.
  ctx.strokeStyle = 'rgba(146,90,0,0.55)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, -19);
  ctx.lineTo(0, 19);
  ctx.moveTo(-19, 0);
  ctx.lineTo(19, 0);
  ctx.stroke();
  ctx.restore();
  // Sparkle cross twinkling beside the gem.
  const tw = 0.5 + Math.sin(item.sparkle * 2.2) * 0.5;
  if (tw > 0.55) {
    ctx.strokeStyle = `rgba(255,255,255,${tw})`;
    ctx.lineWidth = 2;
    const sx = item.x + 13;
    const sy = item.y - 13;
    const len = 6 * tw;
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
    ctx.arc(item.x, item.y, 26, 0, Math.PI * 2);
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
      ctx.moveTo(0, -17);
      ctx.lineTo(11, 0);
      ctx.lineTo(0, 17);
      ctx.lineTo(-11, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(8,51,68,0.6)';
      ctx.beginPath();
      ctx.moveTo(-11, 0);
      ctx.lineTo(11, 0);
      ctx.stroke();
      ctx.restore();
    } else if (item.kind === 'shield') {
      ctx.strokeStyle = '#6df2ff';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(item.x, item.y, 14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(109,242,255,0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(item.x, item.y, 19, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#e0fbff';
      ctx.beginPath();
      ctx.arc(item.x, item.y, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (item.kind === 'magnet') {
      ctx.save();
      ctx.translate(item.x, item.y);
      ctx.rotate(Math.sin(item.sparkle * 0.5) * 0.2);
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(0, 2, 10, Math.PI, 0);
      ctx.stroke();
      ctx.strokeStyle = '#e9d5ff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-10, 2);
      ctx.lineTo(-10, 11);
      ctx.moveTo(10, 2);
      ctx.lineTo(10, 11);
      ctx.stroke();
      ctx.restore();
    } else if (item.kind === 'bomb') {
      ctx.fillStyle = '#fb923c';
      ctx.strokeStyle = '#ffedd5';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(item.x, item.y + 2, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#ffd94d';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(item.x, item.y - 10);
      ctx.quadraticCurveTo(item.x + 6, item.y - 18, item.x + 11, item.y - 15);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(item.x + 12, item.y - 15, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (item.kind === 'overdrive') {
      const glow = ctx.createRadialGradient(item.x, item.y, 2, item.x, item.y, 30);
      glow.addColorStop(0, 'rgba(255,159,67,0.55)');
      glow.addColorStop(1, 'rgba(255,159,67,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(item.x, item.y, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.translate(item.x, item.y);
      ctx.rotate(Math.sin(item.sparkle * 0.8) * 0.25);
      ctx.fillStyle = '#ff9f43';
      ctx.strokeStyle = '#fff3e0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(2, -17);
      ctx.lineTo(-8, 2);
      ctx.lineTo(-1, 2);
      ctx.lineTo(-3, 17);
      ctx.lineTo(9, -3);
      ctx.lineTo(2, -3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (item.kind === 'fevercell') {
      // The fever cell: a caged flame that ignites Forge Fever on touch.
      const glow = ctx.createRadialGradient(item.x, item.y, 2, item.x, item.y, 32);
      glow.addColorStop(0, 'rgba(255,127,36,0.6)');
      glow.addColorStop(1, 'rgba(255,127,36,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(item.x, item.y, 32, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffb347';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(item.x, item.y, 16, 0, Math.PI * 2);
      ctx.stroke();
      const flicker = 1 + Math.sin(item.sparkle * 2.4) * 0.15;
      ctx.save();
      ctx.translate(item.x, item.y);
      ctx.scale(flicker, flicker);
      ctx.fillStyle = '#ff7f24';
      ctx.beginPath();
      ctx.moveTo(0, -13);
      ctx.quadraticCurveTo(8, -2, 6, 6);
      ctx.quadraticCurveTo(4, 12, 0, 12);
      ctx.quadraticCurveTo(-4, 12, -6, 6);
      ctx.quadraticCurveTo(-8, -2, 0, -13);
      ctx.fill();
      ctx.fillStyle = '#ffd94d';
      ctx.beginPath();
      ctx.moveTo(0, -5);
      ctx.quadraticCurveTo(4, 1, 3, 6);
      ctx.quadraticCurveTo(1.5, 9, 0, 9);
      ctx.quadraticCurveTo(-1.5, 9, -3, 6);
      ctx.quadraticCurveTo(-4, 1, 0, -5);
      ctx.fill();
      ctx.restore();
    }
  }
}
