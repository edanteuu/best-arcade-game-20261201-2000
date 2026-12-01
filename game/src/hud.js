// The heads-up display: score big at the top centre, lives as drone icons in
// the top-left corner, the wave number, its pattern name and progress bar
// top-right, the combo multiplier with its chain count and shrinking chain
// bar, the Forge Warden's armor bar on boss waves, the overdrive timer,
// and the nova bomb count.

import { drawDroneIcon } from './player-drone.js';
import { waveProgress } from './waves.js';
import { CHAIN_WINDOW } from './scoring.js';

const BIG_FONT = '"Arial Black", Arial, sans-serif';

function hudText(ctx, text, x, y, size, color, align) {
  ctx.font = `900 ${size}px ${BIG_FONT}`;
  ctx.textAlign = align || 'center';
  ctx.lineWidth = Math.max(4, size / 7);
  ctx.strokeStyle = 'rgba(4,6,20,0.88)';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

export function formatScore(value) {
  return String(Math.floor(value)).padStart(6, '0');
}

export function drawHud(ctx, state) {
  // Top band shading keeps the HUD readable over the action.
  const band = ctx.createLinearGradient(0, 0, 0, 104);
  band.addColorStop(0, 'rgba(4,6,20,0.72)');
  band.addColorStop(1, 'rgba(4,6,20,0)');
  ctx.fillStyle = band;
  ctx.fillRect(0, 0, 1280, 104);

  // Score, top centre, digits large enough to read at thumbnail size.
  hudText(ctx, 'SCORE', 640, 28, 20, '#8fa3c7');
  hudText(ctx, formatScore(state.score), 640, 82, 62, '#ffffff');
  hudText(ctx, `BEST ${formatScore(Math.max(state.best, state.score))}`, 640, 104, 16, '#8fa3c7');

  // Combo multiplier under the score with its chain timer bar.
  if (state.multiplier > 1) {
    hudText(ctx, `x${state.multiplier} COMBO  CHAIN ${state.chain}`, 640, 138, 30, '#ffd94d');
    const frac = Math.max(0, state.chainTimer / CHAIN_WINDOW);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(565, 148, 150, 8);
    ctx.fillStyle = '#ffd94d';
    ctx.fillRect(565, 148, 150 * frac, 8);
  }

  // Lives in the top-left corner: drone icons plus a count.
  hudText(ctx, 'LIVES', 118, 30, 20, '#8fa3c7');
  const shown = Math.min(5, state.lives);
  for (let i = 0; i < shown; i += 1) {
    drawDroneIcon(ctx, 36 + i * 38, 62, 1.25);
  }
  hudText(ctx, `x${state.lives}`, 44 + shown * 38, 74, 34, '#ffffff', 'left');

  // Wave number top-right with its pattern name and a thin progress bar.
  hudText(ctx, `WAVE ${state.wave}`, 1158, 52, 42, '#ffffff');
  if (state.pattern && !state.boss) {
    hudText(ctx, state.pattern.name, 1158, 108, 17, '#6df2ff');
  }
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(1068, 70, 180, 9);
  ctx.fillStyle = '#6df2ff';
  ctx.fillRect(1068, 70, 180 * waveProgress(state), 9);

  // Forge Warden armor bar under the score on boss waves.
  if (state.boss) {
    const boss = state.boss;
    hudText(ctx, boss.phase === 2 ? `${boss.name} — PHASE 2` : boss.name, 640, 176, 22, '#fb923c');
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(440, 186, 400, 13);
    ctx.fillStyle = boss.phase === 2 ? '#ff4d6d' : '#fb923c';
    ctx.fillRect(440, 186, 400 * Math.max(0, boss.armor / boss.maxArmor), 13);
    ctx.strokeStyle = 'rgba(255,237,213,0.7)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(440, 186, 400, 13);
  }

  // Nova bombs bottom-left.
  hudText(ctx, `NOVA x${state.bombs}  [SPACE]`, 26, 772, 24, '#fb923c', 'left');
  if (state.overdriveTimer > 0) {
    hudText(ctx, `OVERDRIVE x2  ${state.overdriveTimer.toFixed(0)}s`, 26, 708, 22, '#ff9f43', 'left');
  }
  if (state.magnetTimer > 0) {
    hudText(ctx, `MAGNET ${state.magnetTimer.toFixed(0)}s`, 26, 740, 20, '#c084fc', 'left');
  }
  if (state.player.shield) {
    hudText(ctx, 'SHIELD UP', 1254, 772, 20, '#6df2ff', 'right');
  }
  if (state.audio.isMuted()) {
    hudText(ctx, 'MUTED [M]', 1254, 740, 16, '#8fa3c7', 'right');
  }

  // Wave banner across the middle of the field.
  if (state.banner.timer > 0) {
    const alpha = Math.min(1, state.banner.timer / 0.5);
    ctx.globalAlpha = alpha;
    const isWarning = state.banner.text.startsWith('WARNING');
    hudText(ctx, state.banner.text, 640, 330, isWarning ? 44 : 56, isWarning ? '#ff4d6d' : '#ffffff');
    if (state.banner.subtext) hudText(ctx, state.banner.subtext, 640, 372, 24, '#ffd94d');
    ctx.globalAlpha = 1;
  }

  // Death-cause label: every death says what killed the drone.
  if (state.deathLabelTimer > 0) {
    hudText(ctx, state.deathCause, 640, 430, 40, '#ff4d6d');
  }
}
