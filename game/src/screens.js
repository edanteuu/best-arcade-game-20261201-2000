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
  screenText(ctx, 'CATCH THE STAR-SHARDS. BREAK THE WARDENS. RIDE THE FEVER.', 640, 172, 23, '#e8f4ff');
  drawSalvageManifest(ctx);
  const blink = Math.floor(state.time * 1.6) % 2 === 0;
  if (blink) screenText(ctx, 'SPACE / CLICK TO LAUNCH', 640, 648, 36, '#ffffff');
  screenText(ctx, 'ARROWS / WASD / MOUSE: FLY     SPACE: NOVA BOMB     P: PAUSE     M: MUTE', 640, 692, 21, '#8fa3c7');
  screenText(ctx, `BEST ${formatScore(state.best)}`, 640, 736, 26, '#ffd94d');
}

// Two-column roster on the title screen: the eight hazards to dodge on
// the left (the Warden bosses head the list), the seven pickups and
// their point values on the right.
function drawSalvageManifest(ctx) {
  ctx.fillStyle = 'rgba(10,16,40,0.85)';
  ctx.strokeStyle = 'rgba(109,242,255,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(215, 198, 850, 412, 14);
  ctx.fill();
  ctx.stroke();
  screenText(ctx, 'SALVAGE MANIFEST', 640, 240, 30, '#ffffff');
  ctx.font = '900 21px "Arial Black", Arial, sans-serif';
  ctx.textAlign = 'left';
  const hazards = [
    ['#fb923c', 'WARDENS x4 FORMS', 'BOSS EVERY 10 WAVES'],
    ['#ff7ad9', 'DEBRIS', 'DRIFTS + SPINS'],
    ['#ff4d6d', 'PULSE MINE', 'BLAST RING'],
    ['#ff3355', 'HUNTER DRONE', 'CHASES YOU'],
    ['#ff4fd8', 'SPLITTER', 'BREAKS IN 3'],
    ['#a78bfa', 'LASER SENTRY', 'WAVE 4+'],
    ['#f97316', 'RAIL LANCER', 'DASHES ITS LANE, WAVE 5+'],
    ['#c4b5fd', 'VORTEX + EMBERS', 'PULLS / WARDEN SHOTS'],
  ];
  const pickups = [
    ['#ffd94d', 'STAR-SHARD', '100 PTS, CRACKS WARDEN'],
    ['#ffffff', 'RISK SHARD', '300 PTS, CRACKS 3, FEEDS FEVER'],
    ['#6df2ff', 'COMBO CRYSTAL', '250 PTS'],
    ['#6df2ff', 'SHIELD', 'BLOCKS 1 HIT'],
    ['#c084fc', 'MAGNET', '6 SECONDS'],
    ['#ff9f43', 'OVERDRIVE', 'DOUBLE POINTS 8S'],
    ['#ff7f24', 'FEVER CELL', 'IGNITES FEVER x1.5'],
    ['#fb923c', 'NOVA BOMB', 'CLEARS FIELD, CRACKS 8'],
  ];
  hazards.forEach(([color, name, note], i) => {
    const y = 278 + i * 38;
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
    const y = 278 + i * 38;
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
  screenText(ctx, 'x16 COMBO - CHAIN 25/50/75 PAY - FEVER x1.5 - WAVE GOAL +1,500 - PERFECT +1,000 - WARDEN +5,000', 640, 594, 17, '#ff9df5');
}

export function drawPauseScreen(ctx) {
  dimField(ctx, 0.62);
  screenText(ctx, 'PAUSED', 640, 380, 72, '#ffffff');
  screenText(ctx, 'P / ESC TO RESUME', 640, 440, 26, '#8fa3c7');
}

export function drawGameOverScreen(ctx, state) {
  dimField(ctx, 0.68);
  screenText(ctx, 'GAME OVER', 640, 150, 80, '#ff4d6d');
  if (state.deathCause) screenText(ctx, state.deathCause, 640, 190, 24, '#ff9df5');
  screenText(ctx, 'FINAL SCORE', 640, 248, 26, '#8fa3c7');
  screenText(ctx, formatScore(state.score), 640, 332, 96, '#ffffff');
  const isBest = state.score >= state.best && state.score > 0;
  screenText(ctx, isBest ? 'NEW BEST!' : `BEST ${formatScore(state.best)}`, 640, 376, 28, '#ffd94d');
  screenText(ctx, `WAVE REACHED ${state.wave}`, 640, 420, 28, '#e8f4ff');
  // Stats panel: the run in numbers, so the depth of the game is visible.
  ctx.fillStyle = 'rgba(10,16,40,0.82)';
  ctx.strokeStyle = 'rgba(109,242,255,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(340, 442, 600, 92, 12);
  ctx.fill();
  ctx.stroke();
  screenText(ctx, `SHARDS ${state.stats.shards}      RISK SHARDS ${state.stats.riskShards || 0}      WARDENS DOWN ${state.stats.wardensDown || 0}`, 640, 478, 23, '#ffd94d');
  screenText(ctx, `BEST COMBO x${state.stats.bestCombo}   NEAR MISSES ${state.stats.nearMisses}   GOALS ${state.stats.objectivesDone || 0}   FEVERS ${state.stats.fevers || 0}`, 640, 512, 22, '#ff9df5');
  drawScoreTable(ctx, state);
  const blink = Math.floor(state.time * 1.6) % 2 === 0;
  if (state.initialsEntry) {
    const letters = state.initialsEntry.letters.padEnd(3, '_');
    screenText(ctx, `NEW HIGH SCORE — TYPE INITIALS: ${letters}  [ENTER]`, 640, 748, 26, '#ffd94d');
  } else if (blink) {
    screenText(ctx, 'SPACE TO FLY AGAIN', 640, 748, 34, '#ffffff');
  }
}

// The local top-five table under the stats: rank, initials, score and the
// wave reached, with the new entry lit when it just made the table.
function drawScoreTable(ctx, state) {
  const rows = (state.scoreTable || []).slice(0, 5);
  if (rows.length === 0) return;
  ctx.fillStyle = 'rgba(10,16,40,0.82)';
  ctx.strokeStyle = 'rgba(255,217,77,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(440, 548, 400, 168, 12);
  ctx.fill();
  ctx.stroke();
  screenText(ctx, 'TOP SALVAGERS', 640, 578, 22, '#ffd94d');
  rows.forEach((row, i) => {
    const y = 606 + i * 24;
    const isNew = state.score > 0 && row.score === state.score && row.wave === state.wave;
    screenText(ctx, `${i + 1}. ${row.initials}   ${formatScore(row.score)}   WAVE ${row.wave}`, 640, y, 19, isNew ? '#ffffff' : '#8fa3c7');
  });
}
