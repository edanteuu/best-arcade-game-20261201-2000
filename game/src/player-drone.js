// The salvage drone the player pilots: movement (keyboard velocity or mouse
// steering, answered in the same frame, faster with Swift Thrusters),
// drawing as a teal hull rim-lit in forge orange with engine glow and a
// shield ring, and the respawn blink that grants brief invulnerability.

import { FIELD_WIDTH, FIELD_HEIGHT } from './input.js';
import { playerSpeedFactor } from './salvage-contracts.js';

export const PLAYER_RADIUS = 17;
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
  const speedFactor = playerSpeedFactor(state);
  if (keys.x !== 0 || keys.y !== 0) {
    p.vx = keys.x * KEY_SPEED * speedFactor;
    p.vy = keys.y * KEY_SPEED * speedFactor;
  } else if (input.mouseIsSteering(nowSeconds)) {
    const dx = input.mouse.x - p.x;
    const dy = input.mouse.y - p.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 8) {
      const speed = Math.min(MOUSE_SPEED * speedFactor, dist * 9 * speedFactor);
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
  ctx.scale(1.2, 1.2);
  const fever = state.feverTimer > 0;
  // Engine glow: teal at cruise, forge-orange while fever burns.
  const flicker = 0.8 + Math.sin(state.time * 31) * 0.2;
  ctx.fillStyle = fever ? 'rgba(255,127,36,0.45)' : 'rgba(45,212,191,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 19, 10, 17 * flicker, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = fever ? '#ffe3b3' : '#ccfbf1';
  ctx.beginPath();
  ctx.ellipse(0, 15, 4.5, 9 * flicker, 0, 0, Math.PI * 2);
  ctx.fill();
  // Hull: a teal salvage drone with swept wings, drawn over a dark
  // under-stroke so its silhouette stays bold at thumbnail size, with a
  // forge-orange rim light along the lit edges - the forge's own light
  // on the one machine that is yours.
  const hullPath = () => {
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(8, -5);
    ctx.lineTo(24, 12);
    ctx.lineTo(11, 9);
    ctx.lineTo(6, 18);
    ctx.lineTo(-6, 18);
    ctx.lineTo(-11, 9);
    ctx.lineTo(-24, 12);
    ctx.lineTo(-8, -5);
    ctx.closePath();
  };
  hullPath();
  ctx.strokeStyle = '#04222e';
  ctx.lineWidth = 6;
  ctx.stroke();
  const hullGrad = ctx.createLinearGradient(0, -24, 0, 18);
  hullGrad.addColorStop(0, '#5eead4');
  hullGrad.addColorStop(0.55, '#14b8a6');
  hullGrad.addColorStop(1, '#0f766e');
  ctx.fillStyle = hullGrad;
  ctx.fill();
  ctx.strokeStyle = '#ccfbf1';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Forge-orange rim light on the sunward edges.
  ctx.strokeStyle = 'rgba(255,140,40,0.95)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-24, 12);
  ctx.lineTo(-8, -5);
  ctx.lineTo(0, -24);
  ctx.lineTo(8, -5);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,190,90,0.7)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(8, -5);
  ctx.lineTo(24, 12);
  ctx.stroke();
  // Wing-tip running lights: gold to port, white to starboard.
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.arc(-21, 9, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(21, 9, 3, 0, Math.PI * 2);
  ctx.fill();
  // Canopy and the pulsing forge core the salvage claw feeds.
  ctx.fillStyle = '#042f2e';
  ctx.beginPath();
  ctx.ellipse(0, -8, 5, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  const corePulse = 3.4 + Math.sin(state.time * 7) * 0.8;
  ctx.fillStyle = fever ? '#ff9f43' : '#ffd94d';
  ctx.beginPath();
  ctx.arc(0, 5, corePulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, 5, corePulse + 2.6, 0, Math.PI * 2);
  ctx.stroke();
  // Salvage claw arms reaching forward from the hull.
  ctx.strokeStyle = '#99f6e4';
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
  ctx.fillStyle = '#14b8a6';
  ctx.strokeStyle = '#ff8c28';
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
