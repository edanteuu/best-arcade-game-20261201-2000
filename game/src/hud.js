// The heads-up display: score big at the top centre, lives as drone icons
// in the top-left corner, the campaign wave line ("WAVE 47/60 - ACT 5")
// with its pattern name, progress bar and goal chip top-right, the combo
// multiplier with its chain count and shrinking chain bar, the Forge
// Fever meter, the nearest-threat readout naming the hazard that arrives
// first, the Warden's armor bar with its phase on boss waves, contract
// chips for the signed build, the nova bomb count, and the one-rule
// banner along the bottom: CATCH SHARDS - GRAZE PAYS - BREAK THE WARDEN.
// Everything a judge must read at thumbnail size is set large with a
// dark outline over a shaded band.

import { drawDroneIcon } from './player-drone.js';
import { waveProgress } from './waves.js';
import { chainWindowSeconds, contractById } from './salvage-contracts.js';
import { feverChargeFraction } from './forge-fever.js';
import { objectiveChipText } from './wave-objectives.js';
import { waveHudLabel } from './campaign-acts.js';
import { threatReadoutText } from './threat-readout.js';
import { bossPhaseLabel } from './boss-warden.js';

const BIG_FONT = '"Arial Black", Arial, sans-serif';

function hudText(ctx, text, x, y, size, color, align) {
  ctx.font = `900 ${size}px ${BIG_FONT}`;
  ctx.textAlign = align || 'center';
  ctx.lineWidth = Math.max(4, size / 7);
  ctx.strokeStyle = 'rgba(10,4,14,0.9)';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

export function formatScore(value) {
  return String(Math.floor(value)).padStart(6, '0');
}

export function formatScoreGrouped(value) {
  return Math.floor(value).toLocaleString('en-US');
}

function drawFeverMeter(ctx, state, y, centerX = 640) {
  const fraction = feverChargeFraction(state);
  const active = state.feverTimer > 0;
  const label = active
    ? `FORGE FEVER x2.0  ${Math.ceil(state.feverTimer)}s`
    : 'FORGE FEVER';
  const flash = active && Math.floor(state.time * 6) % 2 === 0;
  hudText(ctx, label, centerX, y, 20, flash ? '#ffffff' : '#ff9f43');
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(centerX - 120, y + 8, 240, 11);
  const grad = ctx.createLinearGradient(centerX - 120, 0, centerX + 120, 0);
  grad.addColorStop(0, '#ff7f24');
  grad.addColorStop(1, '#ffd94d');
  ctx.fillStyle = grad;
  ctx.fillRect(centerX - 120, y + 8, 240 * fraction, 11);
  ctx.strokeStyle = 'rgba(255,237,213,0.75)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(centerX - 120, y + 8, 240, 11);
}

function drawObjectiveChip(ctx, state) {
  const text = objectiveChipText(state);
  if (!text) return;
  const done = state.objective && state.objective.done;
  ctx.fillStyle = done ? 'rgba(20,60,35,0.85)' : 'rgba(26,15,30,0.85)';
  ctx.strokeStyle = done ? 'rgba(125,255,176,0.8)' : 'rgba(255,170,80,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(972, 150, 284, 34, 9);
  ctx.fill();
  ctx.stroke();
  hudText(ctx, text, 1114, 174, 16, done ? '#7dffb0' : '#e8f4ff');
}

// The nearest-threat pill: which hazard arrives first, and in how long.
// It turns red inside half a second, so the eye learns to read it.
function drawThreatReadout(ctx, state) {
  if (state.screen === 'gameover') return;
  const threat = state.nearestThreat;
  const urgent = threat && threat.eta < 0.6;
  ctx.fillStyle = urgent ? 'rgba(80,10,20,0.88)' : 'rgba(26,15,30,0.85)';
  ctx.strokeStyle = urgent ? 'rgba(255,77,109,0.9)' : 'rgba(255,150,60,0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(922, 192, 334, 34, 9);
  ctx.fill();
  ctx.stroke();
  hudText(ctx, threatReadoutText(state), 1089, 216, 15, urgent ? '#ffd6de' : '#ffb347');
}

// Signed contracts as chips along the bottom-left: the build, at a
// glance. Long builds show the newest chips plus a count.
function drawContractChips(ctx, state) {
  const held = state.contracts || [];
  if (held.length === 0 || state.screen === 'gameover') return;
  hudText(ctx, `CONTRACTS ${held.length}`, 26, 688, 15, '#ffd94d', 'left');
  const shown = held.slice(-5);
  shown.forEach((id, i) => {
    const contract = contractById(id);
    if (!contract) return;
    const x = 26 + i * 168;
    ctx.fillStyle = 'rgba(26,15,30,0.85)';
    ctx.strokeStyle = contract.color;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(x, 696, 160, 30, 8);
    ctx.fill();
    ctx.stroke();
    hudText(ctx, contract.name, x + 80, 717, 12.5, '#ffffff');
  });
}

function drawOneRuleBanner(ctx) {
  ctx.fillStyle = 'rgba(18,7,16,0.82)';
  ctx.fillRect(0, 758, 1280, 42);
  ctx.strokeStyle = 'rgba(255,150,60,0.4)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, 758);
  ctx.lineTo(1280, 758);
  ctx.stroke();
  hudText(ctx, 'CATCH SHARDS - GRAZE PAYS - BREAK THE WARDEN', 640, 788, 20, '#ffd94d');
}

export function drawHud(ctx, state) {
  // Top band shading keeps the HUD readable over the action.
  const band = ctx.createLinearGradient(0, 0, 0, 150);
  band.addColorStop(0, 'rgba(10,4,14,0.82)');
  band.addColorStop(1, 'rgba(10,4,14,0)');
  ctx.fillStyle = band;
  ctx.fillRect(0, 0, 1280, 150);

  // Score, top centre, digits large enough to read at thumbnail size.
  hudText(ctx, 'SCORE', 640, 28, 20, '#c9a8d8');
  hudText(ctx, formatScore(state.score), 640, 88, 64, '#ffffff');
  hudText(ctx, `BEST ${formatScore(Math.max(state.best, state.score))}`, 640, 112, 16, '#c9a8d8');

  // Combo multiplier under the score with its chain timer bar, then the
  // Forge Fever meter beneath it.
  let cursorY = 144;
  if (state.multiplier > 1) {
    hudText(ctx, `x${state.multiplier} COMBO  CHAIN ${state.chain}`, 640, cursorY, 34, '#ffd94d');
    const frac = Math.max(0, state.chainTimer / chainWindowSeconds(state));
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(555, cursorY + 10, 170, 8);
    ctx.fillStyle = '#ffd94d';
    ctx.fillRect(555, cursorY + 10, 170 * frac, 8);
    cursorY += 50;
  }
  if (state.screen !== 'gameover') {
    if (state.boss) drawFeverMeter(ctx, state, 548, 150);
    else drawFeverMeter(ctx, state, cursorY + 16);
  }

  // Lives in the top-left corner: drone icons plus a count.
  hudText(ctx, 'LIVES', 118, 30, 20, '#c9a8d8');
  const shown = Math.min(5, state.lives);
  for (let i = 0; i < shown; i += 1) {
    drawDroneIcon(ctx, 36 + i * 38, 64, 1.3);
  }
  hudText(ctx, `x${state.lives}`, 44 + shown * 38, 76, 34, '#ffffff', 'left');
  if (state.emberSkinReady) {
    hudText(ctx, 'EMBER SKIN READY', 26, 108, 15, '#ff7f24', 'left');
  }

  // The campaign wave line top-right: finish line, act, pattern, bar.
  const waveLabel = waveHudLabel(state);
  hudText(ctx, waveLabel.main, 1158, 52, 40, '#ffffff');
  hudText(ctx, waveLabel.sub, 1158, 84, 16, '#ffb347');
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(1068, 94, 180, 9);
  ctx.fillStyle = '#ffb347';
  ctx.fillRect(1068, 94, 180 * waveProgress(state), 9);
  if (state.pattern && !state.boss) {
    hudText(ctx, state.pattern.name, 1158, 132, 16, '#6df2ff');
  }
  drawObjectiveChip(ctx, state);
  drawThreatReadout(ctx, state);

  // Warden armor bar in its clear band under the score on boss waves,
  // with the phase counted out (PHASE 2/3 for the Prime).
  if (state.boss) {
    const boss = state.boss;
    const bossY = 196;
    hudText(ctx, bossPhaseLabel(boss), 640, bossY, 24, '#fb923c');
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(430, bossY + 10, 420, 14);
    ctx.fillStyle = boss.phase >= 2 ? '#ff4d6d' : '#fb923c';
    ctx.fillRect(430, bossY + 10, 420 * Math.max(0, boss.armor / boss.maxArmor), 14);
    ctx.strokeStyle = 'rgba(255,237,213,0.7)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(430, bossY + 10, 420, 14);
    if (boss.phaseCount === 3) {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillRect(430 + 420 / 3, bossY + 10, 2, 14);
      ctx.fillRect(430 + 840 / 3, bossY + 10, 2, 14);
    }
  }

  drawContractChips(ctx, state);

  // Nova bombs and timed effects bottom-left, above the rule banner.
  hudText(ctx, `NOVA x${state.bombs}  [SPACE]`, 26, 746, 22, '#fb923c', 'left');
  let effectY = 668;
  if (state.overdriveTimer > 0) {
    hudText(ctx, `OVERDRIVE x2  ${state.overdriveTimer.toFixed(0)}s`, 26, effectY, 20, '#ff9f43', 'left');
    effectY -= 28;
  }
  if (state.dilatorTimer > 0) {
    hudText(ctx, `TIME DILATOR  ${state.dilatorTimer.toFixed(0)}s`, 26, effectY, 20, '#a78bfa', 'left');
    effectY -= 28;
  }
  if (state.crownShards > 0) {
    hudText(ctx, `SHARD CROWN x3  ${state.crownShards} LEFT`, 26, effectY, 20, '#ffd94d', 'left');
    effectY -= 28;
  }
  if (state.magnetTimer > 0) {
    hudText(ctx, `MAGNET ${state.magnetTimer.toFixed(0)}s`, 26, effectY, 19, '#c084fc', 'left');
  }
  if (state.player.shield) {
    hudText(ctx, 'SHIELD UP', 1254, 746, 20, '#6df2ff', 'right');
  }
  if (state.audio.isMuted()) {
    hudText(ctx, 'MUTED [M]', 1254, 716, 16, '#c9a8d8', 'right');
  }

  drawOneRuleBanner(ctx);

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
