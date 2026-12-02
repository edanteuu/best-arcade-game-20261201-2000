// The three full screens drawn over the field: the title screen with the
// game name, the three mode choices and the salvage manifest; the pause
// overlay; and the game-over screen with the final score huge, the WHY
// YOU DIED panel (cause, nearest threat, chain lost), the feats earned,
// the contracts held, the run stats and the top-five table.

import { formatScore } from './hud.js';
import { GAME_MODES, dailySeedLabel } from './campaign-acts.js';
import { FEATS, unlockedFeats, featCountLabel } from './feats-medals.js';
import { contractById } from './salvage-contracts.js';
import { whyYouDiedLines } from './threat-readout.js';

const BIG_FONT = '"Arial Black", Arial, sans-serif';

function screenText(ctx, text, x, y, size, color, align) {
  ctx.font = `900 ${size}px ${BIG_FONT}`;
  ctx.textAlign = align || 'center';
  ctx.lineWidth = Math.max(4, size / 8);
  ctx.strokeStyle = 'rgba(10,4,14,0.9)';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function dimField(ctx, alpha) {
  ctx.fillStyle = `rgba(10,4,14,${alpha})`;
  ctx.fillRect(0, 0, 1280, 800);
}

function drawModeChoices(ctx, state) {
  GAME_MODES.forEach((mode, i) => {
    const x = 215 + i * 290;
    const selected = state.mode === mode.id;
    ctx.fillStyle = selected ? 'rgba(80,40,10,0.92)' : 'rgba(26,15,30,0.88)';
    ctx.strokeStyle = selected ? '#ffd94d' : 'rgba(255,170,80,0.45)';
    ctx.lineWidth = selected ? 3 : 2;
    ctx.beginPath();
    ctx.roundRect(x, 196, 270, 74, 12);
    ctx.fill();
    ctx.stroke();
    screenText(ctx, `[${i + 1}] ${mode.label}`, x + 135, 228, 22, selected ? '#ffd94d' : '#ffffff');
    screenText(ctx, mode.id === 'daily' ? `TODAY ${dailySeedLabel(new Date())}` : mode.desc, x + 135, 254, 12.5, '#ffb347');
  });
}

export function drawTitleScreen(ctx, state) {
  dimField(ctx, 0.5);
  screenText(ctx, 'STARFORGE SALVAGE', 640, 104, 72, '#ffd94d');
  screenText(ctx, 'CATCH THE STAR-SHARDS. GRAZE PAYS. BREAK THE WARDENS.', 640, 142, 22, '#e8f4ff');
  screenText(ctx, '11 HAZARDS - 6 WARDENS - 9 POWER-UPS - 16 PATTERNS - 12 CONTRACTS - 24 FEATS - 3 MODES - 6 ACTS', 640, 172, 17, '#ff9df5');
  drawModeChoices(ctx, state);
  drawSalvageManifest(ctx);
  const blink = Math.floor(state.time * 1.6) % 2 === 0;
  if (blink) screenText(ctx, 'SPACE / CLICK TO LAUNCH', 640, 722, 30, '#ffffff');
  screenText(ctx, 'ARROWS / WASD / MOUSE: FLY     SPACE: NOVA     1/2/3: MODE + CONTRACT     P: PAUSE     M: MUTE', 640, 754, 17, '#c9a8d8');
  screenText(ctx, `BEST ${formatScore(state.best)}`, 640, 782, 20, '#ffd94d');
}

// Two-column roster on the title screen: the eleven hazards to dodge on
// the left (the Warden bosses head the list), the nine pickups and
// their point values on the right.
function drawSalvageManifest(ctx) {
  ctx.fillStyle = 'rgba(26,15,30,0.88)';
  ctx.strokeStyle = 'rgba(255,170,80,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(175, 284, 930, 408, 14);
  ctx.fill();
  ctx.stroke();
  screenText(ctx, 'SALVAGE MANIFEST', 640, 320, 28, '#ffffff');
  const hazards = [
    ['#fb923c', 'WARDENS x6 FORMS', 'BOSS EVERY 10 - PRIME EVERY 25'],
    ['#ff7ad9', 'DEBRIS', 'DRIFTS + SPINS'],
    ['#ff4d6d', 'PULSE MINE', 'BLAST RING'],
    ['#ff3355', 'HUNTER DRONE', 'CHASES YOU'],
    ['#ff4fd8', 'SPLITTER', 'BREAKS IN 3'],
    ['#a78bfa', 'LASER SENTRY', 'WAVE 4+'],
    ['#f97316', 'RAIL LANCER', 'DASHES ITS LANE, WAVE 5+'],
    ['#c4b5fd', 'VORTEX + EMBERS', 'PULLS / WARDEN SHOTS'],
    ['#ff7f24', 'EMBER WISP', 'ORBITS YOU, THEN DIVES, WAVE 7+'],
    ['#fbbf24', 'ANVIL DROPPER', 'SHADOW TELLS THE DROP, WAVE 8+'],
    ['#ff3355', 'SHARD MIMIC', 'FAKE SHARD - LUNGES, WAVE 9+'],
  ];
  const pickups = [
    ['#ffd94d', 'STAR-SHARD', '100 PTS, CRACKS WARDEN'],
    ['#ffffff', 'RISK SHARD', '300 PTS, CRACKS 3, FEEDS FEVER'],
    ['#6df2ff', 'COMBO CRYSTAL', '250 PTS'],
    ['#6df2ff', 'SHIELD', 'BLOCKS 1 HIT'],
    ['#c084fc', 'MAGNET', '6 SECONDS'],
    ['#ff9f43', 'OVERDRIVE', 'DOUBLE POINTS 8S'],
    ['#ff7f24', 'FEVER CELL', 'IGNITES FEVER x2.0'],
    ['#a78bfa', 'TIME DILATOR', 'HAZARDS HALF SPEED 5S'],
    ['#ffd94d', 'SHARD CROWN', 'NEXT 10 SHARDS x3'],
    ['#fb923c', 'NOVA BOMB', 'CLEARS FIELD, CRACKS 8'],
  ];
  ctx.textAlign = 'left';
  hazards.forEach(([color, name, note], i) => {
    const y = 348 + i * 30;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(218, y - 5, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '900 16px "Arial Black", Arial, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(name, 240, y);
    ctx.font = '900 11px "Arial Black", Arial, sans-serif';
    ctx.fillStyle = '#c9a8d8';
    ctx.fillText(note, 240, y + 13);
  });
  pickups.forEach(([color, name, note], i) => {
    const y = 348 + i * 30;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(672, y - 12);
    ctx.lineTo(679, y - 5);
    ctx.lineTo(672, y + 2);
    ctx.lineTo(665, y - 5);
    ctx.closePath();
    ctx.fill();
    ctx.font = '900 16px "Arial Black", Arial, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(name, 694, y);
    ctx.font = '900 11px "Arial Black", Arial, sans-serif';
    ctx.fillStyle = '#ffd94d';
    ctx.fillText(note, 694, y + 13);
  });
  screenText(ctx, 'x32 COMBO - CHAIN 25/50/75/100 PAY - FEVER x2.0 - CONTRACT EVERY 5 WAVES - WARDEN +5,000', 640, 682, 15, '#ff9df5');
}

export function drawPauseScreen(ctx) {
  dimField(ctx, 0.62);
  screenText(ctx, 'PAUSED', 640, 380, 72, '#ffffff');
  screenText(ctx, 'P / ESC TO RESUME', 640, 440, 26, '#c9a8d8');
}

function drawWhyYouDiedPanel(ctx, state) {
  ctx.fillStyle = 'rgba(60,8,18,0.88)';
  ctx.strokeStyle = 'rgba(255,77,109,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(390, 300, 500, 108, 12);
  ctx.fill();
  ctx.stroke();
  screenText(ctx, 'WHY YOU DIED', 640, 330, 22, '#ff4d6d');
  whyYouDiedLines(state).forEach((line, i) => {
    screenText(ctx, line, 640, 358 + i * 24, 17, i === 0 ? '#ffffff' : '#ffd6de');
  });
}

function drawFeatsPanel(ctx, state) {
  const earned = unlockedFeats(state);
  ctx.fillStyle = 'rgba(26,15,30,0.88)';
  ctx.strokeStyle = 'rgba(255,217,77,0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(120, 424, 500, 218, 12);
  ctx.fill();
  ctx.stroke();
  screenText(ctx, featCountLabel(state), 370, 456, 22, '#ffd94d');
  ctx.textAlign = 'left';
  ctx.font = '900 13.5px "Arial Black", Arial, sans-serif';
  if (earned.length === 0) {
    ctx.fillStyle = '#c9a8d8';
    ctx.fillText('NO FEATS YET - THE FORGE REMEMBERS', 150, 486);
  }
  earned.slice(0, 18).forEach((feat, i) => {
    const col = i < 9 ? 0 : 1;
    const row = i % 9;
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(`* ${feat.name}`, 150 + col * 245, 484 + row * 17);
  });
  const missing = FEATS.filter((feat) => !earned.includes(feat)).slice(0, 2);
  if (earned.length > 18) {
    ctx.fillStyle = '#c9a8d8';
    ctx.font = '900 12px "Arial Black", Arial, sans-serif';
    ctx.fillText(`+${earned.length - 18} MORE`, 150, 634);
  } else if (missing.length > 0) {
    ctx.fillStyle = '#8fa3c7';
    ctx.font = '900 12px "Arial Black", Arial, sans-serif';
    ctx.fillText(`NEXT: ${missing.map((feat) => feat.name).join(' - ')}`, 150, 634);
  }
}

function drawContractsPanel(ctx, state) {
  const held = state.contracts || [];
  ctx.fillStyle = 'rgba(26,15,30,0.88)';
  ctx.strokeStyle = 'rgba(255,170,80,0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(660, 424, 500, 218, 12);
  ctx.fill();
  ctx.stroke();
  screenText(ctx, `CONTRACTS HELD ${held.length}`, 910, 456, 22, '#ffb347');
  ctx.textAlign = 'left';
  ctx.font = '900 13.5px "Arial Black", Arial, sans-serif';
  if (held.length === 0) {
    ctx.fillStyle = '#c9a8d8';
    ctx.fillText('NONE SIGNED - DRAFTS OPEN EVERY 5 WAVES', 690, 486);
  }
  held.slice(0, 9).forEach((id, i) => {
    const contract = contractById(id);
    if (!contract) return;
    ctx.fillStyle = contract.color;
    ctx.fillText(`* ${contract.name}`, 690, 484 + i * 17);
  });
  if (held.length > 9) {
    ctx.fillStyle = '#c9a8d8';
    ctx.font = '900 12px "Arial Black", Arial, sans-serif';
    ctx.fillText(`+${held.length - 9} MORE`, 690, 634);
  }
}

export function drawGameOverScreen(ctx, state) {
  dimField(ctx, 0.72);
  screenText(ctx, 'GAME OVER', 640, 96, 68, '#ff4d6d');
  screenText(ctx, 'FINAL SCORE', 640, 138, 22, '#c9a8d8');
  screenText(ctx, formatScore(state.score), 640, 216, 88, '#ffffff');
  const isBest = state.score >= state.best && state.score > 0;
  const waveText = state.campaignComplete
    ? `WAVE REACHED ${state.wave} - CAMPAIGN COMPLETE`
    : `WAVE REACHED ${state.wave}`;
  screenText(ctx, isBest ? `NEW BEST!   ${waveText}` : `BEST ${formatScore(state.best)}   ${waveText}`, 640, 256, 24, '#ffd94d');
  screenText(
    ctx,
    `SHARDS ${state.stats.shards}   RISK ${state.stats.riskShards || 0}   WARDENS ${state.stats.wardensDown || 0}   BEST COMBO x${state.stats.bestCombo}   GRAZES ${state.stats.nearMisses}   FEVERS ${state.stats.fevers || 0}`,
    640, 286, 18, '#ff9df5',
  );
  drawWhyYouDiedPanel(ctx, state);
  drawFeatsPanel(ctx, state);
  drawContractsPanel(ctx, state);
  drawScoreTable(ctx, state);
  const blink = Math.floor(state.time * 1.6) % 2 === 0;
  if (state.initialsEntry) {
    const letters = state.initialsEntry.letters.padEnd(3, '_');
    screenText(ctx, `NEW HIGH SCORE - TYPE INITIALS: ${letters}  [ENTER]`, 640, 772, 24, '#ffd94d');
  } else if (blink) {
    screenText(ctx, 'SPACE TO FLY AGAIN', 640, 772, 30, '#ffffff');
  }
}

// The local top-five table under the panels: rank, initials, score and
// the wave reached, with the new entry lit when it just made the table.
function drawScoreTable(ctx, state) {
  const rows = (state.scoreTable || []).slice(0, 5);
  if (rows.length === 0) return;
  ctx.fillStyle = 'rgba(26,15,30,0.88)';
  ctx.strokeStyle = 'rgba(255,217,77,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(340, 652, 600, 96, 12);
  ctx.fill();
  ctx.stroke();
  screenText(ctx, 'TOP SALVAGERS', 640, 678, 19, '#ffd94d');
  const line = rows
    .map((row, i) => `${i + 1}. ${row.initials} ${formatScore(row.score)} W${row.wave}`)
    .join('    ');
  screenText(ctx, line, 640, 716, 15.5, '#e8f4ff');
  const newRow = rows.findIndex((row) => state.score > 0 && row.score === state.score && row.wave === state.wave);
  if (newRow >= 0) {
    screenText(ctx, `NEW ENTRY: RANK ${newRow + 1}`, 640, 740, 15, '#ffffff');
  }
}
