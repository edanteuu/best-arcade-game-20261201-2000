// The six hazard types and how each one moves, threatens and is drawn:
// drifting debris, pulse mines, hunter drones, splitter asteroids, laser
// sentries and gravity vortices. Every hazard carries the death-cause label
// shown when it kills the player, so every death has a clear reason.

import { FIELD_WIDTH, FIELD_HEIGHT } from './input.js';
import { spawnBurst } from './particles.js';

export const DEATH_CAUSES = {
  debris: 'DEBRIS IMPACT',
  mine: 'MINE BLAST',
  hunter: 'HUNTER DRONE',
  splitter: 'DEBRIS IMPACT',
  sentry: 'LASER BURN',
  vortex: 'VORTEX CRUSH',
};

function rockShape(rng, radius) {
  const points = [];
  const count = rng.int(7, 9);
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2;
    points.push({ angle, dist: radius * rng.range(0.68, 1.05) });
  }
  return points;
}

export function spawnDebris(state, speedScale, x, y, small) {
  const rng = state.rng;
  const r = small ? rng.range(9, 13) : rng.range(17, 27);
  state.hazards.push({
    kind: 'debris',
    x: x ?? rng.range(40, FIELD_WIDTH - 40),
    y: y ?? -30,
    vx: rng.range(-36, 36),
    vy: rng.range(95, 165) * speedScale * (small ? 1.5 : 1),
    r,
    rot: rng.range(0, Math.PI * 2),
    vr: rng.range(-1.6, 1.6),
    shape: rockShape(rng, r),
    age: 0,
    nearMissed: false,
  });
}

export function spawnMine(state, speedScale) {
  const rng = state.rng;
  state.hazards.push({
    kind: 'mine',
    x: rng.range(70, FIELD_WIDTH - 70),
    y: rng.range(150, 420),
    vx: rng.range(-14, 14),
    vy: rng.range(10, 26) * speedScale,
    r: 15,
    blastRadius: 74,
    pulse: rng.range(0, Math.PI * 2),
    age: 0,
    nearMissed: false,
  });
}

export function spawnHunter(state, speedScale) {
  const rng = state.rng;
  const fromLeft = rng.chance(0.5);
  state.hazards.push({
    kind: 'hunter',
    x: fromLeft ? -24 : FIELD_WIDTH + 24,
    y: rng.range(140, 420),
    vx: 0,
    vy: 0,
    r: 16,
    speed: rng.range(128, 158) * Math.min(1.5, speedScale),
    age: 0,
    nearMissed: false,
  });
}

export function spawnSplitter(state, speedScale) {
  const rng = state.rng;
  const r = rng.range(30, 38);
  state.hazards.push({
    kind: 'splitter',
    x: rng.range(80, FIELD_WIDTH - 80),
    y: -40,
    vx: rng.range(-22, 22),
    vy: rng.range(70, 100) * speedScale,
    r,
    rot: rng.range(0, Math.PI * 2),
    vr: rng.range(-0.8, 0.8),
    shape: rockShape(rng, r),
    splitAt: 4,
    age: 0,
    nearMissed: false,
  });
}

export function spawnSentry(state) {
  const rng = state.rng;
  state.hazards.push({
    kind: 'sentry',
    x: rng.range(140, FIELD_WIDTH - 140),
    y: 118,
    vx: rng.range(40, 70) * (rng.chance(0.5) ? -1 : 1),
    vy: 0,
    r: 18,
    phase: 'aim',
    phaseTimer: 1.3,
    lockX: 0,
    age: 0,
    nearMissed: false,
  });
}

export function spawnVortex(state) {
  const rng = state.rng;
  state.hazards.push({
    kind: 'vortex',
    x: rng.range(180, FIELD_WIDTH - 180),
    y: rng.range(240, 520),
    vx: rng.range(-12, 12),
    vy: rng.range(4, 10),
    r: 30,
    pullRadius: 280,
    pullStrength: 260,
    spin: 0,
    age: 0,
    nearMissed: false,
  });
}

function splitAsteroid(state, hazard, speedScale) {
  spawnBurst(state, hazard.x, hazard.y, '#ff7ad9', 14, 160, 4);
  for (let i = 0; i < 3; i += 1) {
    spawnDebris(state, speedScale * 1.15, hazard.x + state.rng.range(-14, 14), hazard.y + state.rng.range(-8, 8), true);
  }
}

export function updateHazards(state, dt, speedScale) {
  const p = state.player;
  state.vortexPullX = 0;
  state.vortexPullY = 0;
  const spawned = [];
  for (const h of state.hazards) {
    h.age += dt;
    if (h.kind === 'debris') {
      h.x += h.vx * dt;
      h.y += h.vy * dt;
      h.rot += h.vr * dt;
    } else if (h.kind === 'mine') {
      h.x += h.vx * dt;
      h.y += h.vy * dt;
      h.pulse += dt * 5;
      if (h.x < 40 || h.x > FIELD_WIDTH - 40) h.vx *= -1;
    } else if (h.kind === 'hunter') {
      const dx = p.x - h.x;
      const dy = p.y - h.y;
      const dist = Math.max(1, Math.hypot(dx, dy));
      const turn = 2.6 * dt;
      h.vx += (dx / dist) * h.speed * turn;
      h.vy += (dy / dist) * h.speed * turn;
      const sp = Math.hypot(h.vx, h.vy);
      if (sp > h.speed) {
        h.vx = (h.vx / sp) * h.speed;
        h.vy = (h.vy / sp) * h.speed;
      }
      h.x += h.vx * dt;
      h.y += h.vy * dt;
    } else if (h.kind === 'splitter') {
      h.x += h.vx * dt;
      h.y += h.vy * dt;
      h.rot += h.vr * dt;
      if (h.age >= h.splitAt || h.y > FIELD_HEIGHT - 40) {
        h.dead = true;
        spawned.push(h);
      }
    } else if (h.kind === 'sentry') {
      h.x += h.vx * dt;
      if (h.x < 70 || h.x > FIELD_WIDTH - 70) h.vx *= -1;
      h.phaseTimer -= dt;
      if (h.phase === 'aim') {
        h.lockX = p.x;
        if (h.phaseTimer <= 0) {
          h.phase = 'fire';
          h.phaseTimer = 0.55;
          state.audio.playLaser();
        }
      } else if (h.phase === 'fire') {
        if (h.phaseTimer <= 0) {
          h.phase = 'cool';
          h.phaseTimer = 1.1;
        }
      } else if (h.phaseTimer <= 0) {
        h.phase = 'aim';
        h.phaseTimer = 1.3;
      }
    } else if (h.kind === 'vortex') {
      h.x += h.vx * dt;
      h.y += h.vy * dt;
      h.spin += dt * 4.2;
      const dx = h.x - p.x;
      const dy = h.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 1 && dist < h.pullRadius && p.alive) {
        const pull = h.pullStrength * (1 - dist / h.pullRadius);
        state.vortexPullX += (dx / dist) * pull;
        state.vortexPullY += (dy / dist) * pull;
      }
    }
  }
  for (const h of spawned) splitAsteroid(state, h, speedScale);
  state.hazards = state.hazards.filter((h) => !h.dead && h.y < FIELD_HEIGHT + 60 && h.x > -80 && h.x < FIELD_WIDTH + 80);
}

export function hazardHitsPlayer(state, h) {
  const p = state.player;
  if (!p.alive) return false;
  if (h.kind === 'sentry') {
    if (h.phase !== 'fire') return false;
    return Math.abs(p.x - h.lockX) < 20 && p.y > h.y + 10;
  }
  const dist = Math.hypot(p.x - h.x, p.y - h.y);
  if (h.kind === 'vortex') return dist < h.r * 0.72 + p.r * 0.6;
  return dist < h.r * 0.82 + p.r * 0.72;
}

export function hazardNearMiss(state, h) {
  const p = state.player;
  if (!p.alive || h.nearMissed || h.kind === 'sentry' || h.kind === 'vortex') return false;
  const dist = Math.hypot(p.x - h.x, p.y - h.y);
  const touch = h.r * 0.82 + p.r * 0.72;
  if (dist > touch && dist < touch + 20) {
    h.nearMissed = true;
    return true;
  }
  return false;
}

function drawRock(ctx, h, fill, stroke) {
  ctx.save();
  ctx.translate(h.x, h.y);
  ctx.rotate(h.rot);
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  h.shape.forEach((pt, i) => {
    const px = Math.cos(pt.angle) * pt.dist;
    const py = Math.sin(pt.angle) * pt.dist;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawHazards(ctx, state) {
  for (const h of state.hazards) {
    if (h.kind === 'debris') {
      drawRock(ctx, h, '#4a2545', '#ff7ad9');
    } else if (h.kind === 'splitter') {
      drawRock(ctx, h, '#5b1e4e', '#ff4fd8');
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(h.x - h.r * 0.5, h.y - h.r * 0.3);
      ctx.lineTo(h.x, h.y + h.r * 0.1);
      ctx.lineTo(h.x + h.r * 0.45, h.y - h.r * 0.2);
      ctx.stroke();
    } else if (h.kind === 'mine') {
      const pulse = 0.5 + Math.sin(h.pulse) * 0.5;
      ctx.strokeStyle = `rgba(255,77,109,${0.25 + pulse * 0.3})`;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 7]);
      ctx.beginPath();
      ctx.arc(h.x, h.y, h.blastRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      // Expanding pulse ring rolling out from the orb.
      const ringPhase = (h.pulse * 0.28) % 1;
      ctx.strokeStyle = `rgba(255,143,165,${0.55 * (1 - ringPhase)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(h.x, h.y, h.r + ringPhase * (h.blastRadius - h.r), 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ff4d6d';
      ctx.strokeStyle = '#ffd6de';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(h.x, h.y, h.r + pulse * 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(h.x, h.y, 4.5 + pulse * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ff8fa5';
      ctx.lineWidth = 3;
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2 + h.pulse * 0.15;
        ctx.beginPath();
        ctx.moveTo(h.x + Math.cos(a) * h.r, h.y + Math.sin(a) * h.r);
        ctx.lineTo(h.x + Math.cos(a) * (h.r + 8), h.y + Math.sin(a) * (h.r + 8));
        ctx.stroke();
      }
    } else if (h.kind === 'hunter') {
      const angle = Math.atan2(h.vy, h.vx);
      ctx.save();
      ctx.translate(h.x, h.y);
      ctx.rotate(angle);
      ctx.fillStyle = '#ff3355';
      ctx.strokeStyle = '#ffd6de';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(19, 0);
      ctx.lineTo(-12, -11);
      ctx.lineTo(-6, 0);
      ctx.lineTo(-12, 11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(5, 0, 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (h.kind === 'sentry') {
      if (h.phase === 'aim') {
        ctx.strokeStyle = 'rgba(255,77,109,0.55)';
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 8]);
        ctx.beginPath();
        ctx.moveTo(h.x, h.y + 14);
        ctx.lineTo(h.lockX, FIELD_HEIGHT);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (h.phase === 'fire') {
        ctx.fillStyle = 'rgba(255,51,85,0.35)';
        ctx.fillRect(h.lockX - 13, h.y + 14, 26, FIELD_HEIGHT - h.y);
        ctx.fillStyle = '#ff3355';
        ctx.fillRect(h.lockX - 5, h.y + 14, 10, FIELD_HEIGHT - h.y);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(h.lockX - 2, h.y + 14, 4, FIELD_HEIGHT - h.y);
      }
      ctx.fillStyle = '#7c3aed';
      ctx.strokeStyle = '#ddd6fe';
      ctx.lineWidth = 2;
      // Ringed turret housing around the emitter dome.
      ctx.beginPath();
      ctx.arc(h.x, h.y + 2, h.r + 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(h.x, h.y, h.r, Math.PI, 0);
      ctx.lineTo(h.x + h.r, h.y + 8);
      ctx.lineTo(h.x - h.r, h.y + 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = h.phase === 'fire' ? '#ffffff' : '#ff4d6d';
      ctx.beginPath();
      ctx.arc(h.x, h.y + 6, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (h.kind === 'vortex') {
      ctx.strokeStyle = 'rgba(167,139,250,0.28)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(h.x, h.y, h.pullRadius, 0, Math.PI * 2);
      ctx.stroke();
      for (let ring = 0; ring < 3; ring += 1) {
        ctx.strokeStyle = ring === 0 ? '#c4b5fd' : 'rgba(167,139,250,0.7)';
        ctx.lineWidth = 3 - ring * 0.6;
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.r - ring * 7, h.spin + ring * 1.3, h.spin + ring * 1.3 + Math.PI * 1.45);
        ctx.stroke();
      }
      // Spiral arms winding into the core.
      ctx.strokeStyle = 'rgba(221,214,254,0.85)';
      ctx.lineWidth = 2.5;
      for (let arm = 0; arm < 2; arm += 1) {
        ctx.beginPath();
        for (let t = 0; t <= 1.001; t += 0.08) {
          const angle = h.spin * 1.4 + arm * Math.PI + t * Math.PI * 2.4;
          const radius = 8 + t * (h.r + 16);
          const px = h.x + Math.cos(angle) * radius;
          const py = h.y + Math.sin(angle) * radius;
          if (t === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      ctx.fillStyle = '#1e1033';
      ctx.beginPath();
      ctx.arc(h.x, h.y, 9, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
