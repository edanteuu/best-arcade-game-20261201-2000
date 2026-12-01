// The salvage drone the player pilots: movement (keyboard velocity or mouse
// steering, answered in the same frame), drawing with engine glow and a
// shield ring, and the respawn blink that grants brief invulnerability.

import { FIELD_WIDTH, FIELD_HEIGHT } from './input.js';

export const PLAYER_RADIUS = 15;
const KEY_SPEED = 430;
const MOUSE_SPEED = 560;

export function createPlayer() {
  return {
    x: FIELD_WIDTH / 2,
    y: FIELD_HEIGHT * 0.72,
    vx: 0,
    vy: 0,
    r: PLAYER_RADIUS,
    alive: true,
    invulnerable: 0,
    shield: false,
    tilt: 0,
    respawnTimer: 0,
  };
}

export function respawnPlayer(state) {
  const p = state.player;
  p.x = FIELD_WIDTH / 2;
  p.y = FIELD_HEIGHT * 0.72;
  p.vx = 0;
  p.vy = 0;
  p.alive = true;
  p.invulnerable = 2;
  p.shield = false;
}

export function updatePlayer(state, input, dt, nowSeconds) {
  const p = state.player;
  if (!p.alive) return;
  p.invulnerable = Math.max(0, p.invulnerable - dt);
  const keys = input.moveVector();
  if (keys.x !== 0 || keys.y !== 0) {
    p.vx = keys.x * KEY_SPEED;
    p.vy = keys.y * KEY_SPEED;
  } else if (input.mouseIsSteering(nowSeconds)) {
    const dx = input.mouse.x - p.x;
    const dy = input.mouse.y - p.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 8) {
      const speed = Math.min(MOUSE_SPEED, dist * 9);
      p.vx = (dx / dist) * speed;
      p.vy = (dy / dist) * speed;
    } else {
      p.vx = 0;
      p.vy = 0;
    }
  } else {
    p.vx = 0;
    p.vy = 0;
  }
  // Gravity vortices tug the drone; the pull is added on top of steering.
  p.vx += state.vortexPullX;
  p.vy += state.vortexPullY;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.x = Math.max(24, Math.min(FIELD_WIDTH - 24, p.x));
  p.y = Math.max(96, Math.min(FIELD_HEIGHT - 24, p.y));
  p.tilt = Math.max(-0.4, Math.min(0.4, p.vx * 0.0007));
}

export function drawPlayerDrone(ctx, state) {
  const p = state.player;
  if (!p.alive) return;
  if (p.invulnerable > 0 && Math.floor(p.invulnerable * 10) % 2 === 0) ctx.globalAlpha = 0.35;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.tilt);
  // Engine glow
  const flicker = 0.8 + Math.sin(state.time * 31) * 0.2;
  ctx.fillStyle = 'rgba(64,224,255,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 16, 9, 15 * flicker, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#bffbff';
  ctx.beginPath();
  ctx.ellipse(0, 13, 4, 8 * flicker, 0, 0, Math.PI * 2);
  ctx.fill();
  // Hull: a bright cyan salvage drone with swept wings
  ctx.fillStyle = '#22d3ee';
  ctx.strokeStyle = '#e0fbff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.lineTo(7, -4);
  ctx.lineTo(20, 10);
  ctx.lineTo(9, 8);
  ctx.lineTo(5, 15);
  ctx.lineTo(-5, 15);
  ctx.lineTo(-9, 8);
  ctx.lineTo(-20, 10);
  ctx.lineTo(-7, -4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Canopy and salvage claw light
  ctx.fillStyle = '#083344';
  ctx.beginPath();
  ctx.ellipse(0, -7, 4.5, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.arc(0, 4, 3.2, 0, Math.PI * 2);
  ctx.fill();
  // Salvage claw arms reaching forward from the hull.
  ctx.strokeStyle = '#a5f3fc';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-6, -12);
  ctx.lineTo(-11, -20);
  ctx.lineTo(-8, -24);
  ctx.moveTo(6, -12);
  ctx.lineTo(11, -20);
  ctx.lineTo(8, -24);
  ctx.stroke();
  ctx.restore();
  if (p.shield) {
    ctx.strokeStyle = 'rgba(109,242,255,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 30 + Math.sin(state.time * 5) * 2, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

export function drawDroneIcon(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#22d3ee';
  ctx.strokeStyle = '#e0fbff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.lineTo(5, -2);
  ctx.lineTo(14, 7);
  ctx.lineTo(6, 5);
  ctx.lineTo(3, 10);
  ctx.lineTo(-3, 10);
  ctx.lineTo(-6, 5);
  ctx.lineTo(-14, 7);
  ctx.lineTo(-5, -2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.arc(0, 2, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
