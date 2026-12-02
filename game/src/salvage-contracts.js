// Salvage Contracts: the draft that turns a run into a build. Every five
// waves the forge pauses and offers three contracts from a pool of twelve;
// the pilot signs one (keys 1/2/3 or a click, auto-signed after six
// seconds so the run never stalls). Every contract is a real mechanical
// trade, not a label: score multipliers, catch radius, chain rules,
// fever economics, drone speed, nova strength. Held contracts ride on
// the HUD as chips and are listed on the game-over screen, so two runs
// to wave 47 are never the same run.

import { spawnPopup } from './particles.js';

export const CONTRACT_DRAFT_SECONDS = 6;

export const SALVAGE_CONTRACTS = [
  { id: 'greedy-magnet', name: 'GREEDY MAGNET', desc: 'SHARDS DRIFT TO YOU - MAGNET +80', color: '#c084fc' },
  { id: 'glass-forge', name: 'GLASS FORGE', desc: 'SCORE x1.5 - CHAIN WINDOW HALVED', color: '#ff9df5' },
  { id: 'wide-net', name: 'WIDE NET', desc: 'CATCH RADIUS +14', color: '#7dffb0' },
  { id: 'ember-skin', name: 'EMBER SKIN', desc: 'ABSORB 1 HIT EVERY WAVE', color: '#ff7f24' },
  { id: 'chain-keeper', name: 'CHAIN KEEPER', desc: 'MISSED SHARDS KEEP CHAIN - WINDOW +2S', color: '#ffd94d' },
  { id: 'fever-starter', name: 'FEVER STARTER', desc: 'FEVER STARTS AT 50 - LASTS +3S', color: '#ff9f43' },
  { id: 'risk-broker', name: 'RISK BROKER', desc: 'RISK SHARDS PAY x5 - FEVER CHARGE x2', color: '#ffffff' },
  { id: 'graze-engine', name: 'GRAZE ENGINE', desc: 'GRAZES PAY x3 - FEVER CHARGE x2', color: '#ff9df5' },
  { id: 'anvil-plating', name: 'ANVIL PLATING', desc: 'NOVA CRACKS 16 - +1 NOVA PER WARDEN', color: '#fbbf24' },
  { id: 'swift-thrusters', name: 'SWIFT THRUSTERS', desc: 'DRONE SPEED +25%', color: '#6df2ff' },
  { id: 'crown-polish', name: 'CROWN POLISH', desc: 'CROWN 15 SHARDS - DILATOR 8S', color: '#ffd94d' },
  { id: 'second-wind', name: 'SECOND WIND', desc: '+1 LIFE NOW - EXTRA LIFE EVERY 25K', color: '#7dffb0' },
];

export function contractById(id) {
  return SALVAGE_CONTRACTS.find((contract) => contract.id === id) || null;
}

export function hasContract(state, id) {
  return Array.isArray(state.contracts) && state.contracts.includes(id);
}

export function unheldContracts(state) {
  const held = state.contracts || [];
  return SALVAGE_CONTRACTS.filter((contract) => !held.includes(contract.id));
}

// Opens the draft with three distinct unheld contracts. Returns false
// when the pool is exhausted, so the wave director can flow straight on.
export function openContractDraft(state) {
  const pool = unheldContracts(state);
  if (pool.length === 0) return false;
  const options = [];
  const bag = [...pool];
  while (options.length < Math.min(3, bag.length)) {
    const index = Math.floor(state.rng.nextFloat() * bag.length);
    options.push(bag.splice(index, 1)[0].id);
  }
  state.draft = { options, timer: CONTRACT_DRAFT_SECONDS };
  return true;
}

export function applyContract(state, id) {
  const contract = contractById(id);
  if (!contract || hasContract(state, id)) return false;
  if (!Array.isArray(state.contracts)) state.contracts = [];
  state.contracts.push(id);
  if (id === 'second-wind') state.lives += 1;
  if (id === 'fever-starter' && state.feverTimer <= 0) {
    state.feverCharge = Math.max(state.feverCharge || 0, 50);
  }
  if (id === 'ember-skin') state.emberSkinReady = true;
  spawnPopup(state, 640, 300, `CONTRACT: ${contract.name}`, contract.color, true);
  state.audio.playObjective();
  return true;
}

// Signs the contract in slot `index` (0-2) and closes the draft.
export function pickContractDraft(state, index) {
  if (!state.draft) return false;
  const id = state.draft.options[index] || state.draft.options[0];
  state.draft = null;
  return applyContract(state, id);
}

// Counts the draft down; at zero the first contract auto-signs so a
// distracted pilot never loses the run to a menu.
export function updateContractDraft(state, dt) {
  if (!state.draft) return false;
  state.draft.timer -= dt;
  if (state.draft.timer > 0) return false;
  return pickContractDraft(state, 0);
}

// --- Mechanical effect helpers, read by scoring / pickups / flight ---

export function contractScoreFactor(state) {
  return hasContract(state, 'glass-forge') ? 1.5 : 1;
}

export function chainWindowSeconds(state) {
  let window = 4;
  if (hasContract(state, 'glass-forge')) window *= 0.5;
  if (hasContract(state, 'chain-keeper')) window += 2;
  return window;
}

export function catchRadiusBonus(state) {
  return hasContract(state, 'wide-net') ? 14 : 0;
}

export function magnetRadius(state) {
  return hasContract(state, 'greedy-magnet') ? 320 : 240;
}

export function riskShardFactor(state) {
  return hasContract(state, 'risk-broker') ? 5 : 3;
}

export function grazePointsFactor(state) {
  return hasContract(state, 'graze-engine') ? 3 : 1;
}

export function feverChargeFactor(state, kind) {
  if (kind === 'risk' && hasContract(state, 'risk-broker')) return 2;
  if (kind === 'graze' && hasContract(state, 'graze-engine')) return 2;
  return 1;
}

export function feverDurationSeconds(state) {
  return 10 + (hasContract(state, 'fever-starter') ? 3 : 0);
}

export function extraLifeEvery(state) {
  return hasContract(state, 'second-wind') ? 25000 : 50000;
}

export function novaBossDamage(state) {
  return hasContract(state, 'anvil-plating') ? 16 : 8;
}

export function playerSpeedFactor(state) {
  return hasContract(state, 'swift-thrusters') ? 1.25 : 1;
}

export function crownShardCount(state) {
  return hasContract(state, 'crown-polish') ? 15 : 10;
}

export function dilatorSeconds(state) {
  return hasContract(state, 'crown-polish') ? 8 : 5;
}

// The draft overlay: three contract cards across the middle of the field
// with their keys, effects and the auto-sign countdown.
export function drawContractDraft(ctx, state) {
  if (!state.draft) return;
  ctx.fillStyle = 'rgba(10,6,16,0.72)';
  ctx.fillRect(0, 0, 1280, 800);
  ctx.textAlign = 'center';
  ctx.font = '900 40px "Arial Black", Arial, sans-serif';
  ctx.lineWidth = 6;
  ctx.strokeStyle = 'rgba(4,6,20,0.9)';
  ctx.strokeText('SALVAGE CONTRACT', 640, 215);
  ctx.fillStyle = '#ffd94d';
  ctx.fillText('SALVAGE CONTRACT', 640, 215);
  ctx.font = '900 20px "Arial Black", Arial, sans-serif';
  ctx.fillStyle = '#e8f4ff';
  ctx.fillText(`PICK 1 OF 3 - KEYS 1/2/3 OR CLICK - AUTO-SIGN ${Math.ceil(state.draft.timer)}S`, 640, 250);
  state.draft.options.forEach((id, i) => {
    const contract = contractById(id);
    const x = 140 + i * 350;
    ctx.fillStyle = 'rgba(26,15,30,0.95)';
    ctx.strokeStyle = contract.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(x, 300, 310, 210, 14);
    ctx.fill();
    ctx.stroke();
    ctx.font = '900 30px "Arial Black", Arial, sans-serif';
    ctx.fillStyle = contract.color;
    ctx.fillText(`[${i + 1}]`, x + 155, 355);
    ctx.font = '900 25px "Arial Black", Arial, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(contract.name, x + 155, 400);
    ctx.font = '900 16px "Arial Black", Arial, sans-serif';
    ctx.fillStyle = '#ffd94d';
    const words = contract.desc.split(' - ');
    words.forEach((line, j) => ctx.fillText(line, x + 155, 438 + j * 24));
  });
}
