// The eleven hazard types and how each one moves, threatens and is
// drawn: drifting debris, pulse mines, hunter drones, splitter
// asteroids, laser sentries, rail lancers that telegraph a lane then
// dash across it, gravity vortices, the Forge Warden's ember shots,
// ember wisps that orbit the drone then dive, anvil droppers that paint
// a shadow then drop their anvil, and shard mimics that wear a shard's
// face until they flash red and lunge. Every hazard carries the
// death-cause label shown when it kills the player, so every death has
// a clear reason. Sprites are drawn large and filled - magenta and red
// bodies with white-hot cores over the dark forge - so the nearest
// threat reads at a glance.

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
  wisp: 'EMBER WISP',
  anvil: 'ANVIL DROP',
  mimic: 'SHARD MIMIC',
  warden: 'WARDEN CORE',
};

export const HAZARD_KINDS = [
  'debris', 'mine', 'hunter', 'splitter', 'sentry', 'lancer',
  'vortex', 'ember', 'wisp', 'anvil', 'mimic',
];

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
  const r = small ? rng.range(13, 18) : rng.range(24, 37);
  state.hazards.push({
    kind: 'debris',
    x: x ?? rng.range(40, FIELD_WIDTH - 40),
    y: y ?? -36,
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
    r: 18,
    blastRadius: 88,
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
    x: fromLeft ? -28 : FIELD_WIDTH + 28,
    y: rng.range(140, 420),
    vx: 0,
    vy: 0,
    r: 23,
    speed: rng.range(128, 158) * Math.min(1.5, speedScale),
    age: 0,
    nearMissed: false,
  });
}

export function spawnSplitter(state, speedScale) {
  const rng = state.rng;
  const r = rng.range(41, 53);
  state.hazards.push({
    kind: 'splitter',
    x: rng.range(80, FIELD_WIDTH - 80),
    y: -48,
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
    r: 25,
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
    r: 36,
    pullRadius: 300,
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
    x: fromLeft ? 30 : FIELD_WIDTH - 30,
    y: rng.range(190, 620),
    vx: 0,
    vy: 0,
    r: 19,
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
    r: 10,
    age: 0,
    nearMissed: false,
  });
}

// The ember wisp: a living coal that circles the drone at arm's length
// for two seconds - close enough to tempt a graze - then dives straight
// at where the drone was when the orbit ended. Break the circle early
// or be gone when it dives.
export function spawnWisp(state, speedScale) {
  const rng = state.rng;
  const fromLeft = rng.chance(0.5);
  state.hazards.push({
    kind: 'wisp',
    x: fromLeft ? -24 : FIELD_WIDTH + 24,
    y: rng.range(180, 380),
    vx: 0,
    vy: 0,
    r: 15,
    phase: 'orbit',
    orbitTimer: rng.range(1.9, 2.5),
    orbitAngle: rng.range(0, Math.PI * 2),
    orbitRadius: rng.range(115, 140),
    diveSpeed: Math.min(520, 430 * speedScale),
    diveLife: 0,
    flicker: rng.range(0, Math.PI * 2),
    age: 0,
    nearMissed: false,
  });
}

// The anvil dropper: it hauls an anvil to a point above the drone's
// neighbourhood, paints the anvil's shadow on the field with a shrinking
// warning ring, then lets go. The shadow is the contract: it never
// moves once painted, so standing in it is always a choice.
export function spawnAnvil(state, speedScale, aimX, aimY) {
  const rng = state.rng;
  const p = state.player;
  const targetX = Math.max(60, Math.min(FIELD_WIDTH - 60, aimX ?? (p.x + rng.range(-170, 170))));
  const targetY = Math.max(180, Math.min(FIELD_HEIGHT - 60, aimY ?? (p.y + rng.range(-50, 50))));
  state.hazards.push({
    kind: 'anvil',
    x: targetX,
    y: 118,
    vx: 0,
    vy: 0,
    r: 23,
    phase: 'aim',
    phaseTimer: 1.05,
    targetX,
    targetY,
    dropSpeed: Math.min(880, 740 * speedScale),
    age: 0,
    nearMissed: false,
  });
}

// The shard mimic: it falls wearing a star-shard's copper face, cracked
// just enough to reward a second look. Drift within reach and it stops,
// flashes red for a heartbeat, then lunges. Greed is its hunting call.
export function spawnMimic(state, speedScale) {
  const rng = state.rng;
  state.hazards.push({
    kind: 'mimic',
    x: rng.range(60, FIELD_WIDTH - 60),
    y: -28,
    vx: rng.range(-14, 14),
    vy: rng.range(115, 150) * speedScale,
    r: 17,
    phase: 'drift',
    warnTimer: 0,
    lungeLife: 0,
    sparkle: rng.range(0, Math.PI * 2),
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
    } else if (h.kind === 'wisp') {
      h.flicker += dt * 11;
      if (h.phase === 'orbit') {
        h.orbitAngle += dt * 2.5;
        h.orbitTimer -= dt;
        const orbitX = p.x + Math.cos(h.orbitAngle) * h.orbitRadius;
        const orbitY = p.y + Math.sin(h.orbitAngle) * h.orbitRadius * 0.72;
        const dx = orbitX - h.x;
        const dy = orbitY - h.y;
        const dist = Math.max(1, Math.hypot(dx, dy));
        const speed = Math.min(340, dist * 5.2);
        h.vx = (dx / dist) * speed;
        h.vy = (dy / dist) * speed;
        h.x += h.vx * dt;
        h.y += h.vy * dt;
        if (h.orbitTimer <= 0 && p.alive) {
          h.phase = 'dive';
          h.diveLife = 2.4;
          const aimX = p.x - h.x;
          const aimY = p.y - h.y;
          const aimDist = Math.max(1, Math.hypot(aimX, aimY));
          h.vx = (aimX / aimDist) * h.diveSpeed;
          h.vy = (aimY / aimDist) * h.diveSpeed;
          state.audio.playLancerDash();
        }
      } else {
        h.diveLife -= dt;
        h.x += h.vx * dt;
        h.y += h.vy * dt;
        if (h.diveLife <= 0) h.dead = true;
      }
    } else if (h.kind === 'anvil') {
      if (h.phase === 'aim') {
        h.phaseTimer -= dt;
        h.x += (h.targetX - h.x) * Math.min(1, dt * 6);
        if (h.phaseTimer <= 0) {
          h.phase = 'drop';
          h.vy = h.dropSpeed;
          state.audio.playLancerDash();
        }
      } else {
        h.y += h.vy * dt;
        if (h.y >= h.targetY) {
          h.dead = true;
          spawnBurst(state, h.targetX, h.targetY, '#fbbf24', 20, 240, 4.5);
          spawnBurst(state, h.targetX, h.targetY, '#ff7f24', 12, 150, 3.5);
          state.audio.playBomb();
        }
      }
    } else if (h.kind === 'mimic') {
      h.sparkle += dt * 6;
      if (h.phase === 'drift') {
        h.x += h.vx * dt;
        h.y += h.vy * dt;
        const dist = Math.hypot(p.x - h.x, p.y - h.y);
        if (p.alive && dist < 145) {
          h.phase = 'warn';
          h.warnTimer = 0.35;
          h.vx = 0;
          h.vy = 0;
          state.audio.playWarning();
        }
      } else if (h.phase === 'warn') {
        h.warnTimer -= dt;
        if (h.warnTimer <= 0 && p.alive) {
          h.phase = 'lunge';
          h.lungeLife = 2.6;
          const dx = p.x - h.x;
          const dy = p.y - h.y;
          const dist = Math.max(1, Math.hypot(dx, dy));
          h.vx = (dx / dist) * 405;
          h.vy = (dy / dist) * 405;
          state.audio.playLancerDash();
        }
      } else {
        h.lungeLife -= dt;
        if (h.lungeLife > 1.9 && p.alive) {
          // A short homing bend, then it commits to its line.
          const dx = p.x - h.x;
          const dy = p.y - h.y;
          const dist = Math.max(1, Math.hypot(dx, dy));
          h.vx += (dx / dist) * 260 * dt;
          h.vy += (dy / dist) * 260 * dt;
          const sp = Math.hypot(h.vx, h.vy);
          if (sp > 405) {
            h.vx = (h.vx / sp) * 405;
            h.vy = (h.vy / sp) * 405;
          }
        }
        h.x += h.vx * dt;
        h.y += h.vy * dt;
        if (h.lungeLife <= 0) h.dead = true;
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
  state.hazards = state.hazards.filter((h) => !h.dead && h.y < FIELD_HEIGHT + 60 && h.x > -90 && h.x < FIELD_WIDTH + 90);
}

export function hazardHitsPlayer(state, h) {
  const p = state.player;
  if (!p.alive) return false;
  if (h.kind === 'sentry') {
    if (h.phase !== 'fire') return false;
    return Math.abs(p.x - h.lockX) < 20 && p.y > h.y + 10;
  }
  if (h.kind === 'anvil' && h.phase === 'aim') {
    // Only the falling anvil kills; the shadow is a warning, and the
    // hauled anvil at the top of the field is out of the flight path.
    return Math.hypot(p.x - h.x, p.y - h.y) < h.r * 0.7 + p.r * 0.6;
  }
  const dist = Math.hypot(p.x - h.x, p.y - h.y);
  if (h.kind === 'vortex') return dist < h.r * 0.72 + p.r * 0.6;
  return dist < h.r * 0.82 + p.r * 0.72;
}

export function hazardNearMiss(state, h) {
  const p = state.player;
  if (!p.alive || h.nearMissed || h.kind === 'sentry' || h.kind === 'vortex') return false;
  if (h.kind === 'lancer' && h.phase === 'telegraph') return false;
  if (h.kind === 'anvil' && h.phase === 'aim') return false;
  if (h.kind === 'mimic' && h.phase !== 'lunge') return false;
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

function drawAnvilBody(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#3f2a1e';
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-26, -8);
  ctx.lineTo(10, -8);
  ctx.lineTo(26, -2);
  ctx.lineTo(10, 3);
  ctx.lineTo(6, 3);
  ctx.lineTo(8, 12);
  ctx.lineTo(14, 16);
  ctx.lineTo(-14, 16);
  ctx.lineTo(-8, 12);
  ctx.lineTo(-6, 3);
  ctx.lineTo(-26, 3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(2, 2, 3.4, 0, Math.PI * 2);
  ctx.fill();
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
      ctx.arc(h.x, h.y, 5.4 + pulse * 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ff8fa5';
      ctx.lineWidth = 3;
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2 + h.pulse * 0.15;
        ctx.beginPath();
        ctx.moveTo(h.x + Math.cos(a) * h.r, h.y + Math.sin(a) * h.r);
        ctx.lineTo(h.x + Math.cos(a) * (h.r + 10), h.y + Math.sin(a) * (h.r + 10));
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
      ctx.moveTo(29, 0);
      ctx.lineTo(-18, -17);
      ctx.lineTo(-8, 0);
      ctx.lineTo(-18, 17);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(7, 0, 5, 0, Math.PI * 2);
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
      ctx.beginPath();
      ctx.arc(h.x, h.y + 2, h.r + 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(h.x, h.y, h.r, Math.PI, 0);
      ctx.lineTo(h.x + h.r, h.y + 10);
      ctx.lineTo(h.x - h.r, h.y + 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = h.phase === 'fire' ? '#ffffff' : '#ff4d6d';
      ctx.beginPath();
      ctx.arc(h.x, h.y + 7, 6, 0, Math.PI * 2);
      ctx.fill();
    } else if (h.kind === 'lancer') {
      if (h.phase === 'telegraph') {
        const urgency = 1 - Math.max(0, h.phaseTimer) / 0.9;
        ctx.fillStyle = `rgba(255,127,36,${0.1 + urgency * 0.14})`;
        ctx.fillRect(0, h.y - 20, FIELD_WIDTH, 40);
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
          const cx = h.x + h.dir * (48 + i * 56);
          ctx.beginPath();
          ctx.moveTo(cx + h.dir * 13, h.y);
          ctx.lineTo(cx - h.dir * 9, h.y - 11);
          ctx.lineTo(cx - h.dir * 9, h.y + 11);
          ctx.closePath();
          ctx.fill();
        }
      } else {
        ctx.strokeStyle = 'rgba(255,179,71,0.55)';
        ctx.lineWidth = 4;
        for (const off of [-11, 0, 11]) {
          ctx.beginPath();
          ctx.moveTo(h.x - h.dir * 22, h.y + off);
          ctx.lineTo(h.x - h.dir * (100 - Math.abs(off) * 3), h.y + off);
          ctx.stroke();
        }
      }
      ctx.save();
      ctx.translate(h.x, h.y);
      ctx.scale(h.dir, 1);
      ctx.fillStyle = '#f97316';
      ctx.strokeStyle = '#ffedd5';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(36, 0);
      ctx.lineTo(2, -11);
      ctx.lineTo(-26, -16);
      ctx.lineTo(-16, 0);
      ctx.lineTo(-26, 16);
      ctx.lineTo(2, 11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(19, 0, 5.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (h.kind === 'ember') {
      const glow = ctx.createRadialGradient(h.x, h.y, 1, h.x, h.y, 20);
      glow.addColorStop(0, 'rgba(255,255,255,0.95)');
      glow.addColorStop(0.35, 'rgba(255,201,71,0.9)');
      glow.addColorStop(0.7, 'rgba(251,146,60,0.55)');
      glow.addColorStop(1, 'rgba(251,146,60,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(h.x, h.y, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff7e0';
      ctx.beginPath();
      ctx.arc(h.x, h.y, 5.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (h.kind === 'wisp') {
      // A living coal: flame body, white-hot heart, and in orbit a faint
      // ring showing the circle it is about to break.
      if (h.phase === 'orbit' && state.player.alive) {
        ctx.strokeStyle = 'rgba(255,127,36,0.28)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 8]);
        ctx.beginPath();
        ctx.ellipse(state.player.x, state.player.y, h.orbitRadius, h.orbitRadius * 0.72, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      const flicker = 1 + Math.sin(h.flicker) * 0.16;
      const glow = ctx.createRadialGradient(h.x, h.y, 2, h.x, h.y, 34 * flicker);
      glow.addColorStop(0, 'rgba(255,255,255,0.9)');
      glow.addColorStop(0.3, 'rgba(255,170,60,0.85)');
      glow.addColorStop(0.65, 'rgba(255,80,40,0.5)');
      glow.addColorStop(1, 'rgba(255,80,40,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(h.x, h.y, 34 * flicker, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.translate(h.x, h.y);
      ctx.scale(flicker, flicker);
      ctx.fillStyle = h.phase === 'dive' ? '#ff3355' : '#ff7f24';
      ctx.strokeStyle = '#ffe3b3';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -17);
      ctx.quadraticCurveTo(11, -3, 8, 8);
      ctx.quadraticCurveTo(5, 16, 0, 16);
      ctx.quadraticCurveTo(-5, 16, -8, 8);
      ctx.quadraticCurveTo(-11, -3, 0, -17);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 3, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (h.kind === 'anvil') {
      if (h.phase === 'aim') {
        // The painted shadow: a dark ellipse under the drop point with a
        // warning ring shrinking onto it as the release nears.
        const urgency = 1 - Math.max(0, h.phaseTimer) / 1.05;
        ctx.fillStyle = 'rgba(0,0,0,0.55)';
        ctx.beginPath();
        ctx.ellipse(h.targetX, h.targetY + 10, 34, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = `rgba(251,191,36,${0.55 + urgency * 0.45})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(h.targetX, h.targetY, 58 - urgency * 26, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(251,191,36,0.5)';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 7]);
        ctx.beginPath();
        ctx.moveTo(h.x, h.y + 16);
        ctx.lineTo(h.targetX, h.targetY);
        ctx.stroke();
        ctx.setLineDash([]);
        drawAnvilBody(ctx, h.x, h.y, 1);
      } else {
        ctx.strokeStyle = 'rgba(251,191,36,0.5)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(h.x, h.y - 70);
        ctx.lineTo(h.x, h.y - 14);
        ctx.stroke();
        drawAnvilBody(ctx, h.x, h.y, 1.15);
      }
    } else if (h.kind === 'mimic') {
      // A shard's copper face with a telltale crack; in the warn heartbeat
      // it flashes red and opens its eye.
      const warning = h.phase === 'warn';
      const flash = warning && Math.floor(state.time * 14) % 2 === 0;
      const pulse = 1 + Math.sin(h.sparkle) * 0.1;
      ctx.save();
      ctx.translate(h.x, h.y);
      ctx.scale(pulse, pulse);
      ctx.rotate(Math.sin(h.sparkle * 0.5) * 0.25);
      const grad = ctx.createLinearGradient(0, -22, 0, 22);
      if (flash) {
        grad.addColorStop(0, '#ff3355');
        grad.addColorStop(1, '#7f1d2d');
      } else {
        grad.addColorStop(0, '#ffd94d');
        grad.addColorStop(0.55, '#d97706');
        grad.addColorStop(1, '#92400e');
      }
      ctx.fillStyle = grad;
      ctx.strokeStyle = warning ? '#ffd6de' : '#fff3b0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -22);
      ctx.lineTo(7, -7);
      ctx.lineTo(22, 0);
      ctx.lineTo(7, 7);
      ctx.lineTo(0, 22);
      ctx.lineTo(-7, 7);
      ctx.lineTo(-22, 0);
      ctx.lineTo(-7, -7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(60,20,4,0.8)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-8, -12);
      ctx.lineTo(-2, -2);
      ctx.lineTo(-9, 6);
      ctx.stroke();
      if (warning || h.phase === 'lunge') {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, 5.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ff3355';
        ctx.beginPath();
        ctx.arc(0, 0, 2.6, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#fff8d6';
        ctx.beginPath();
        ctx.arc(0, 0, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      if (warning) {
        ctx.strokeStyle = 'rgba(255,51,85,0.85)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(h.x, h.y, 30, 0, Math.PI * 2);
        ctx.stroke();
      }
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
        ctx.arc(h.x, h.y, h.r - ring * 8, h.spin + ring * 1.3, h.spin + ring * 1.3 + Math.PI * 1.45);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(221,214,254,0.85)';
      ctx.lineWidth = 2.5;
      for (let arm = 0; arm < 2; arm += 1) {
        ctx.beginPath();
        for (let t = 0; t <= 1.001; t += 0.08) {
          const angle = h.spin * 1.4 + arm * Math.PI + t * Math.PI * 2.4;
          const radius = 9 + t * (h.r + 18);
          const px = h.x + Math.cos(angle) * radius;
          const py = h.y + Math.sin(angle) * radius;
          if (t === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      ctx.fillStyle = '#1e1033';
      ctx.beginPath();
      ctx.arc(h.x, h.y, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(h.x, h.y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
