// The three full screens drawn over the field: the title screen with the
// game name and launch prompt, the pause overlay, and the game-over screen
// with the final score huge, the best score, the wave reached and run stats.

import { formatScore } from './hud.js';

const BIG_FONT = '"Arial Black", Arial, sans-serif';

function screenText(ctx, text, x, y, size, color) {
  ctx.font = `900 ${size}px ${BIG_FONT}`;
  ctx.textAlign = 'center';
  ctx.lineWidth = Math.max(4, size / 8);
  ctx.strokeStyle = 'rgba(4,6,20,0.9)';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function dimField(ctx, alpha) {
  ctx.fillStyle = `rgba(4,6,20,${alpha})`;
  ctx.fillRect(0, 0, 1280, 800);
}

export function drawTitleScreen(ctx, state) {
  dimField(ctx, 0.5);
  screenText(ctx, 'STARFORGE SALVAGE', 640, 130, 76, '#ffd94d');
  screenText(ctx, 'CATCH THE STAR-SHARDS. DODGE THE FORGE STORM.', 640, 172, 23, '#e8f4ff');
  drawSalvageManifest(ctx);
  const blink = Math.floor(state.time * 1.6) % 2 === 0;
  if (blink) screenText(ctx, 'SPACE / CLICK TO LAUNCH', 640, 648, 36, '#ffffff');
  screenText(ctx, 'ARROWS / WASD / MOUSE: FLY     SPACE: NOVA BOMB     P: PAUSE     M: MUTE', 640, 692, 21, '#8fa3c7');
  screenText(ctx, `BEST ${formatScore(state.best)}`, 640, 736, 26, '#ffd94d');
}

// Two-column roster on the title screen: the six hazards to dodge on the
// left, the five pickups and their point values on the right.
function drawSalvageManifest(ctx) {
  ctx.fillStyle = 'rgba(10,16,40,0.85)';
  ctx.strokeStyle = 'rgba(109,242,255,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(215, 205, 850, 395, 14);
  ctx.fill();
  ctx.stroke();
  screenText(ctx, 'SALVAGE MANIFEST', 640, 248, 30, '#ffffff');
  ctx.font = '900 21px "Arial Black", Arial, sans-serif';
  ctx.textAlign = 'left';
  const hazards = [
    ['#ff7ad9', 'DEBRIS', 'DRIFTS + SPINS'],
    ['#ff4d6d', 'PULSE MINE', 'BLAST RING'],
    ['#ff3355', 'HUNTER DRONE', 'CHASES YOU'],
    ['#ff4fd8', 'SPLITTER', 'BREAKS IN 3'],
    ['#a78bfa', 'LASER SENTRY', 'WAVE 4+'],
    ['#c4b5fd', 'VORTEX', 'WAVE 6+ PULLS'],
  ];
  const pickups = [
    ['#ffd94d', 'STAR-SHARD', '100 PTS'],
    ['#ffffff', 'RISK SHARD', '300 PTS'],
    ['#6df2ff', 'COMBO CRYSTAL', '250 PTS'],
    ['#6df2ff', 'SHIELD', 'BLOCKS 1 HIT'],
    ['#c084fc', 'MAGNET', '6 SECONDS'],
    ['#fb923c', 'NOVA BOMB', 'CLEARS FIELD'],
  ];
  hazards.forEach(([color, name, note], i) => {
    const y = 292 + i * 46;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(268, y - 7, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(name, 292, y);
    ctx.fillStyle = '#8fa3c7';
    ctx.font = '900 16px "Arial Black", Arial, sans-serif';
    ctx.fillText(note, 292, y + 20);
    ctx.font = '900 21px "Arial Black", Arial, sans-serif';
  });
  pickups.forEach(([color, name, note], i) => {
    const y = 292 + i * 46;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(700, y - 16);
    ctx.lineTo(709, y - 7);
    ctx.lineTo(700, y + 2);
    ctx.lineTo(691, y - 7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(name, 724, y);
    ctx.fillStyle = '#ffd94d';
    ctx.font = '900 16px "Arial Black", Arial, sans-serif';
    ctx.fillText(note, 724, y + 20);
    ctx.font = '900 21px "Arial Black", Arial, sans-serif';
  });
  screenText(ctx, 'CHAIN CATCHES FOR x8 COMBO - NEAR MISS +25x - EXTRA LIFE EVERY 10,000', 640, 582, 18, '#ff9df5');
}

export function drawPauseScreen(ctx) {
  dimField(ctx, 0.62);
  screenText(ctx, 'PAUSED', 640, 380, 72, '#ffffff');
  screenText(ctx, 'P / ESC TO RESUME', 640, 440, 26, '#8fa3c7');
}

export function drawGameOverScreen(ctx, state) {
  dimField(ctx, 0.68);
  screenText(ctx, 'GAME OVER', 640, 190, 84, '#ff4d6d');
  if (state.deathCause) screenText(ctx, state.deathCause, 640, 232, 24, '#ff9df5');
  screenText(ctx, 'FINAL SCORE', 640, 300, 28, '#8fa3c7');
  screenText(ctx, formatScore(state.score), 640, 395, 104, '#ffffff');
  const isBest = state.score >= state.best && state.score > 0;
  screenText(ctx, isBest ? 'NEW BEST!' : `BEST ${formatScore(state.best)}`, 640, 445, 30, '#ffd94d');
  screenText(ctx, `WAVE REACHED ${state.wave}`, 640, 500, 30, '#e8f4ff');
  // Stats panel: the run in numbers, so the depth of the game is visible.
  ctx.fillStyle = 'rgba(10,16,40,0.82)';
  ctx.strokeStyle = 'rgba(109,242,255,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(390, 525, 500, 118, 12);
  ctx.fill();
  ctx.stroke();
  screenText(ctx, `SHARDS ${state.stats.shards}      RISK SHARDS ${state.stats.riskShards || 0}`, 640, 562, 24, '#ffd94d');
  screenText(ctx, `BEST COMBO x${state.stats.bestCombo}      NEAR MISSES ${state.stats.nearMisses}`, 640, 600, 24, '#ff9df5');
  const blink = Math.floor(state.time * 1.6) % 2 === 0;
  if (blink) screenText(ctx, 'SPACE TO FLY AGAIN', 640, 700, 36, '#ffffff');
}
