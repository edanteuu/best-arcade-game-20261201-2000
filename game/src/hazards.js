// The eight hazard types and how each one moves, threatens and is drawn:
// drifting debris, pulse mines, hunter drones, splitter asteroids, laser
// sentries, rail lancers that telegraph a lane then dash across it,
// gravity vortices and the Forge Warden's ember shots. Every hazard
// carries the death-cause label shown when it kills the player, so every
// death has a clear reason. Rocks are drawn as filled, faceted bodies
// with craters and rim light so the nearest threat reads at a glance.

import { FIELD_WIDTH, FIELD_HEIGHT } from './input.js';
import { spawnBurst } from './particles.js';

export const DEATH_CAUSES = {
  debris: 'DEBRIS IMPACT',
  mine: 'MINE BLAST',
  hunter: 'HUNTER DRONE',
  splitter: 'DEBRIS IMPACT',
  sentry: 'LASER BURN',
  lancer: 'LANCER DASH',
  vortex: 'VORTEX CRUSH',
  ember: 'WARDEN EMBER',
  warden: 'WARDEN CORE',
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
  const r = small ? rng.range(11, 15) : rng.range(20, 31);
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
    r: 19,
    speed: rng.range(128, 158) * Math.min(1.5, speedScale),
    age: 0,
    nearMissed: false,
  });
}

export function spawnSplitter(state, speedScale) {
  const rng = state.rng;
  const r = rng.range(34, 44);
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
    r: 21,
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

// The rail lancer: it slides in at one edge, paints its dash lane across
// the field for just under a second, then fires itself along the lane.
// The telegraph is the fairness: the lane is always shown before the
// dash, so a lancer death is a positioning mistake, never a surprise.
export function spawnLancer(state, speedScale) {
  const rng = state.rng;
  const fromLeft = rng.chance(0.5);
  state.hazards.push({
    kind: 'lancer',
    x: fromLeft ? 26 : FIELD_WIDTH - 26,
    y: rng.range(190, 620),
    vx: 0,
    vy: 0,
    r: 16,
    dir: fromLeft ? 1 : -1,
    phase: 'telegraph',
    phaseTimer: 0.9,
    dashSpeed: Math.min(760, 600 * speedScale),
    age: 0,
    nearMissed: false,
  });
}

export function spawnEmber(state, x, y, vx, vy) {
  state.hazards.push({
    kind: 'ember',
    x, y, vx, vy,
    r: 8,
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
    } else if (h.kind === 'lancer') {
      if (h.phase === 'telegraph') {
        h.x += h.dir * 34 * dt;
        h.phaseTimer -= dt;
        if (h.phaseTimer <= 0) {
          h.phase = 'dash';
          h.vx = h.dir * h.dashSpeed;
          state.audio.playLancerDash();
        }
      } else {
        h.x += h.vx * dt;
      }
    } else if (h.kind === 'ember') {
      h.x += h.vx * dt;
      h.y += h.vy * dt;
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
  if (h.kind === 'lancer' && h.phase === 'telegraph') return false;
  const dist = Math.hypot(p.x - h.x, p.y - h.y);
  const touch = h.r * 0.82 + p.r * 0.72;
  if (dist > touch && dist < touch + 20) {
    h.nearMissed = true;
    return true;
  }
  return false;
}

function traceRockPath(ctx, h) {
  ctx.beginPath();
  h.shape.forEach((pt, i) => {
    const px = Math.cos(pt.angle) * pt.dist;
    const py = Math.sin(pt.angle) * pt.dist;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
}

function drawRock(ctx, h, fill, stroke) {
  ctx.save();
  ctx.translate(h.x, h.y);
  ctx.rotate(h.rot);
  // Filled body: a lit gradient, not an outline, so the rock reads as a
  // solid threat at thumbnail size.
  const grad = ctx.createRadialGradient(-h.r * 0.35, -h.r * 0.4, h.r * 0.15, 0, 0, h.r * 1.15);
  grad.addColorStop(0, '#b45a8e');
  grad.addColorStop(0.55, fill);
  grad.addColorStop(1, '#2a0f22');
  traceRockPath(ctx, h);
  ctx.fillStyle = grad;
  ctx.fill();
  // Facet shading: dark wedges from the core to alternating rim points.
  ctx.fillStyle = 'rgba(20,4,16,0.35)';
  h.shape.forEach((pt, i) => {
    if (i % 2 !== 0) return;
    const next = h.shape[(i + 1) % h.shape.length];
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(pt.angle) * pt.dist, Math.sin(pt.angle) * pt.dist);
    ctx.lineTo(Math.cos(next.angle) * next.dist, Math.sin(next.angle) * next.dist);
    ctx.closePath();
    ctx.fill();
  });
  // Craters with a lit lower rim.
  for (const [cx, cy, cr] of [[-0.3, -0.15, 0.22], [0.28, 0.2, 0.17], [0.05, -0.42, 0.13]]) {
    ctx.fillStyle = 'rgba(16,3,12,0.55)';
    ctx.beginPath();
    ctx.arc(cx * h.r, cy * h.r, cr * h.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,190,225,0.5)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cx * h.r, cy * h.r, cr * h.r, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
  }
  // Bright rim light on the upper-left edge plus the magenta outline.
  traceRockPath(ctx, h);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,225,245,0.75)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  h.shape.forEach((pt, i) => {
    const px = Math.cos(pt.angle) * pt.dist;
    const py = Math.sin(pt.angle) * pt.dist;
    if (i === 0) ctx.moveTo(px, py);
    else if (i <= 3) ctx.lineTo(px, py);
  });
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
      ctx.moveTo(24, 0);
      ctx.lineTo(-15, -14);
      ctx.lineTo(-7, 0);
      ctx.lineTo(-15, 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(6, 0, 4.2, 0, Math.PI * 2);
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
    } else if (h.kind === 'lancer') {
      if (h.phase === 'telegraph') {
        // The painted lane: a dashed warning band with chevrons pointing
        // along the coming dash, brightening as the launch nears.
        const urgency = 1 - Math.max(0, h.phaseTimer) / 0.9;
        ctx.fillStyle = `rgba(255,127,36,${0.1 + urgency * 0.14})`;
        ctx.fillRect(0, h.y - 17, FIELD_WIDTH, 34);
        ctx.strokeStyle = `rgba(255,179,71,${0.55 + urgency * 0.4})`;
        ctx.lineWidth = 2.5;
        ctx.setLineDash([14, 10]);
        ctx.beginPath();
        ctx.moveTo(0, h.y);
        ctx.lineTo(FIELD_WIDTH, h.y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = `rgba(255,201,71,${0.6 + urgency * 0.4})`;
        for (let i = 0; i < 5; i += 1) {
          const cx = h.x + h.dir * (44 + i * 52);
          ctx.beginPath();
          ctx.moveTo(cx + h.dir * 11, h.y);
          ctx.lineTo(cx - h.dir * 8, h.y - 9);
          ctx.lineTo(cx - h.dir * 8, h.y + 9);
          ctx.closePath();
          ctx.fill();
        }
      } else {
        // Speed streaks trailing the dash.
        ctx.strokeStyle = 'rgba(255,179,71,0.55)';
        ctx.lineWidth = 4;
        for (const off of [-9, 0, 9]) {
          ctx.beginPath();
          ctx.moveTo(h.x - h.dir * 18, h.y + off);
          ctx.lineTo(h.x - h.dir * (86 - Math.abs(off) * 3), h.y + off);
          ctx.stroke();
        }
      }
      // The lance itself: a long orange spear with a white-hot tip.
      ctx.save();
      ctx.translate(h.x, h.y);
      ctx.scale(h.dir, 1);
      ctx.fillStyle = '#f97316';
      ctx.strokeStyle = '#ffedd5';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(30, 0);
      ctx.lineTo(2, -9);
      ctx.lineTo(-22, -13);
      ctx.lineTo(-13, 0);
      ctx.lineTo(-22, 13);
      ctx.lineTo(2, 9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(16, 0, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (h.kind === 'ember') {
      const glow = ctx.createRadialGradient(h.x, h.y, 1, h.x, h.y, 17);
      glow.addColorStop(0, 'rgba(255,255,255,0.95)');
      glow.addColorStop(0.35, 'rgba(255,201,71,0.9)');
      glow.addColorStop(0.7, 'rgba(251,146,60,0.55)');
      glow.addColorStop(1, 'rgba(251,146,60,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(h.x, h.y, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff7e0';
      ctx.beginPath();
      ctx.arc(h.x, h.y, 4.6, 0, Math.PI * 2);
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
