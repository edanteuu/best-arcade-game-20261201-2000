// Scoring: star-shard catches build a combo chain that raises the
// multiplier up to x32; a missed shard or an expired chain drops it back
// to x1 (unless a Chain Keeper contract is signed). Long chains pay
// milestone bonuses at 25, 50, 75 and 100. Risk shards (spawned beside
// a hazard) pay triple, near misses pay a bonus and charge the Forge
// Fever meter, fever doubles every point, an overdrive pickup doubles
// every point for eight seconds, a Shard Crown triples the next ten
// shards, a wave cleared without losing a life pays a perfect-wave
// bonus, and every 50,000 points earns an extra life. At x32 with fever
// burning, a strong campaign run legitimately reaches millions.

import { spawnPopup } from './particles.js';
import { feverScoreFactor, chargeForgeFever, FEVER_CHARGE_GRAZE } from './forge-fever.js';
import {
  hasContract, contractScoreFactor, chainWindowSeconds, riskShardFactor,
  grazePointsFactor, feverChargeFactor, extraLifeEvery,
} from './salvage-contracts.js';

export const SHARD_POINTS = 100;
export const CRYSTAL_POINTS = 250;
export const NEAR_MISS_POINTS = 25;
export const BOMB_KILL_POINTS = 10;
export const WAVE_CLEAR_POINTS = 500;
export const PERFECT_WAVE_POINTS = 1000;
export const OVERDRIVE_SECONDS = 8;
export const EXTRA_LIFE_EVERY = 50000;
export const MAX_LIVES = 9;
export const MAX_MULTIPLIER = 32;
export const CHAIN_WINDOW = 4;
export const CHAIN_MILESTONES = [
  { chain: 25, points: 2000 },
  { chain: 50, points: 5000 },
  { chain: 75, points: 10000 },
  { chain: 100, points: 20000 },
];

export function multiplierForChain(chain) {
  return Math.min(MAX_MULTIPLIER, 1 + Math.floor(chain / 3));
}

export function overdriveFactor(state) {
  return state.overdriveTimer > 0 ? 2 : 1;
}

export function addScore(state, points) {
  state.score += points;
  const every = extraLifeEvery(state);
  while (state.score >= state.nextExtraLifeAt) {
    state.nextExtraLifeAt += every;
    if (state.lives < MAX_LIVES) {
      state.lives += 1;
      spawnPopup(state, state.player.x, state.player.y - 46, 'EXTRA LIFE', '#7dffb0', true);
      state.audio.playExtraLife();
    } else {
      state.score += 5000;
      spawnPopup(state, state.player.x, state.player.y - 46, 'FULL CREW +5000', '#7dffb0', true);
    }
  }
}

// Pays the chain milestone the moment the chain first reaches it. The
// milestone ladder resets whenever the chain breaks, so holding one long
// chain through danger is worth more than many short ones.
function awardChainMilestone(state, x, y) {
  const tier = state.milestoneTier || 0;
  const next = CHAIN_MILESTONES[tier];
  if (!next || state.chain < next.chain) return;
  state.milestoneTier = tier + 1;
  addScore(state, next.points);
  spawnPopup(state, x, y - 40, `CHAIN ${next.chain} +${next.points}`, '#ffd94d', true);
  state.audio.playMilestone();
}

function trackChainPeak(state) {
  state.maxChain = Math.max(state.maxChain || 0, state.chain);
}

export function awardShardCatch(state, shard) {
  state.chain += 1;
  trackChainPeak(state);
  state.multiplier = multiplierForChain(state.chain);
  state.chainTimer = chainWindowSeconds(state);
  state.stats.shards += 1;
  if (shard.risk) state.stats.riskShards = (state.stats.riskShards || 0) + 1;
  state.stats.bestCombo = Math.max(state.stats.bestCombo, state.multiplier);
  const base = shard.risk ? SHARD_POINTS * riskShardFactor(state) : SHARD_POINTS;
  let crownFactor = 1;
  if ((state.crownShards || 0) > 0) {
    crownFactor = 3;
    state.crownShards -= 1;
    state.crownCollected = (state.crownCollected || 0) + 1;
  }
  const points = Math.round(
    base * state.multiplier * overdriveFactor(state) * feverScoreFactor(state)
    * contractScoreFactor(state) * crownFactor,
  );
  addScore(state, points);
  const label = crownFactor > 1
    ? `CROWN SHARD +${points}`
    : (shard.risk ? `RISK SHARD +${points}` : `+${points}`);
  spawnPopup(state, shard.x, shard.y - 14, label, shard.risk || crownFactor > 1 ? '#ffffff' : '#ffd94d', shard.risk || crownFactor > 1);
  state.audio.playCatch(state.multiplier);
  awardChainMilestone(state, shard.x, shard.y);
}

export function awardCrystal(state, crystal) {
  state.chain += 3;
  trackChainPeak(state);
  state.multiplier = multiplierForChain(state.chain);
  state.chainTimer = chainWindowSeconds(state);
  state.stats.bestCombo = Math.max(state.stats.bestCombo, state.multiplier);
  const points = Math.round(
    CRYSTAL_POINTS * state.multiplier * overdriveFactor(state) * feverScoreFactor(state) * contractScoreFactor(state),
  );
  addScore(state, points);
  spawnPopup(state, crystal.x, crystal.y - 14, `COMBO UP +${points}`, '#6df2ff', true);
  state.audio.playCrystal();
  awardChainMilestone(state, crystal.x, crystal.y);
}

export function awardNearMiss(state, x, y) {
  const points = Math.round(
    NEAR_MISS_POINTS * state.multiplier * overdriveFactor(state) * feverScoreFactor(state)
    * contractScoreFactor(state) * grazePointsFactor(state),
  );
  state.stats.nearMisses += 1;
  state.grazeStreak = (state.grazeStreak || 0) + 1;
  state.maxGrazeStreak = Math.max(state.maxGrazeStreak || 0, state.grazeStreak);
  addScore(state, points);
  const label = state.grazeStreak >= 2 ? `GRAZE x${state.grazeStreak} +${points}` : `NEAR MISS +${points}`;
  spawnPopup(state, x, y - 20, label, '#ff9df5', state.grazeStreak >= 4);
  state.audio.playNearMiss();
  chargeForgeFever(state, FEVER_CHARGE_GRAZE * feverChargeFactor(state, 'graze'), x, y);
}

// Breaks the chain. A missed shard passes fromMiss=true, which a Chain
// Keeper contract shrugs off: only the timer can then end the chain.
export function breakComboChain(state, x, y, fromMiss = false) {
  if (fromMiss && hasContract(state, 'chain-keeper')) {
    state.chainTimer = Math.max(state.chainTimer, 1);
    return;
  }
  if (state.multiplier > 1) spawnPopup(state, x, y, 'CHAIN LOST', '#8fa3c7', false);
  state.grazeStreak = 0;
  state.chain = 0;
  state.multiplier = 1;
  state.chainTimer = 0;
  state.milestoneTier = 0;
}

export function updateComboTimer(state, dt) {
  if (state.chainTimer <= 0) return;
  state.chainTimer -= dt;
  if (state.chainTimer <= 0) breakComboChain(state, state.player.x, state.player.y - 34);
}

export function awardWaveClear(state) {
  addScore(state, WAVE_CLEAR_POINTS);
  spawnPopup(state, 640, 300, `WAVE CLEAR +${WAVE_CLEAR_POINTS}`, '#7dffb0', true);
  if (!state.waveDamaged) {
    state.perfectWaves = (state.perfectWaves || 0) + 1;
    addScore(state, PERFECT_WAVE_POINTS);
    spawnPopup(state, 640, 345, `PERFECT WAVE +${PERFECT_WAVE_POINTS}`, '#ffd94d', true);
  }
  state.audio.playWaveClear();
}
