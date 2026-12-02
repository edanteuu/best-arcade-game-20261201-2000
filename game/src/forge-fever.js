// Forge Fever: the risk meter. Risk shards, grazes and combo crystals
// charge the meter; at full charge the forge ignites for ten seconds and
// every point pays double, the drone trails fire and loose shards
// drift toward it. A fever cell pickup ignites the forge at once. The
// meter rewards the riskiest lines through the field, so the fastest
// score route is also the most dangerous one.

import { spawnPopup } from './particles.js';
import { feverDurationSeconds } from './salvage-contracts.js';

export const FEVER_MAX_CHARGE = 100;
export const FEVER_SECONDS = 10;
export const FEVER_SCORE_FACTOR = 2.0;
export const FEVER_CHARGE_RISK_SHARD = 18;
export const FEVER_CHARGE_GRAZE = 8;
export const FEVER_CHARGE_CRYSTAL = 10;

export function feverScoreFactor(state) {
  return state.feverTimer > 0 ? FEVER_SCORE_FACTOR : 1;
}

export function feverChargeFraction(state) {
  if (state.feverTimer > 0) return Math.max(0, state.feverTimer / (state.feverDuration || FEVER_SECONDS));
  return Math.max(0, Math.min(1, (state.feverCharge || 0) / FEVER_MAX_CHARGE));
}

export function igniteForgeFever(state, x, y) {
  state.feverDuration = feverDurationSeconds(state);
  state.feverTimer = state.feverDuration;
  state.feverCharge = FEVER_MAX_CHARGE;
  state.stats.fevers = (state.stats.fevers || 0) + 1;
  spawnPopup(state, x, y - 30, 'FORGE FEVER x2.0', '#ff9f43', true);
  state.audio.playFever();
}

export function chargeForgeFever(state, amount, x, y) {
  if (state.feverTimer > 0) return;
  state.feverCharge = Math.min(FEVER_MAX_CHARGE, (state.feverCharge || 0) + amount);
  if (state.feverCharge >= FEVER_MAX_CHARGE) {
    igniteForgeFever(state, x, y);
  }
}

export function updateForgeFever(state, dt) {
  if (state.feverTimer > 0) {
    state.feverTimer -= dt;
    if (state.feverTimer <= 0) {
      state.feverTimer = 0;
      state.feverCharge = 0;
      spawnPopup(state, state.player.x, state.player.y - 34, 'FEVER SPENT', '#8fa3c7', false);
    }
    return;
  }
  // An idle meter cools slowly, so fever must be earned in one brave run.
  state.feverCharge = Math.max(0, (state.feverCharge || 0) - dt * 1.5);
}

// The burning halo around the drone while fever runs: a pulsing fire ring
// with rising sparks, so the fever state reads across the whole field.
export function drawForgeFeverGlow(ctx, state) {
  if (state.feverTimer <= 0 || !state.player.alive) return;
  const p = state.player;
  const pulse = 1 + Math.sin(state.time * 9) * 0.12;
  const glow = ctx.createRadialGradient(p.x, p.y, 6, p.x, p.y, 58 * pulse);
  glow.addColorStop(0, 'rgba(255,201,71,0.5)');
  glow.addColorStop(0.55, 'rgba(255,127,36,0.28)');
  glow.addColorStop(1, 'rgba(255,127,36,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 58 * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,179,71,0.85)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 34 * pulse, state.time * 3, state.time * 3 + Math.PI * 1.5);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(p.x, p.y, 40 * pulse, -state.time * 2.2, -state.time * 2.2 + Math.PI * 1.2);
  ctx.stroke();
}
