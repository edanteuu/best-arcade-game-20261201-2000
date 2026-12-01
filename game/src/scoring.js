// Scoring: star-shard catches build a combo chain that raises the multiplier
// up to x8; a missed shard or an expired chain drops it back to x1. Risk
// shards (spawned beside a hazard) pay triple, near misses pay a bonus, and
// every 10,000 points earns an extra life.

import { spawnPopup } from './particles.js';

export const SHARD_POINTS = 100;
export const CRYSTAL_POINTS = 250;
export const NEAR_MISS_POINTS = 25;
export const BOMB_KILL_POINTS = 10;
export const WAVE_CLEAR_POINTS = 500;
export const EXTRA_LIFE_EVERY = 10000;
export const MAX_MULTIPLIER = 8;
export const CHAIN_WINDOW = 4;

export function multiplierForChain(chain) {
  return Math.min(MAX_MULTIPLIER, 1 + Math.floor(chain / 3));
}

export function addScore(state, points) {
  state.score += points;
  while (state.score >= state.nextExtraLifeAt) {
    state.nextExtraLifeAt += EXTRA_LIFE_EVERY;
    state.lives += 1;
    spawnPopup(state, state.player.x, state.player.y - 46, 'EXTRA LIFE', '#7dffb0', true);
    state.audio.playExtraLife();
  }
}

export function awardShardCatch(state, shard) {
  state.chain += 1;
  state.multiplier = multiplierForChain(state.chain);
  state.chainTimer = CHAIN_WINDOW;
  state.stats.shards += 1;
  if (shard.risk) state.stats.riskShards = (state.stats.riskShards || 0) + 1;
  state.stats.bestCombo = Math.max(state.stats.bestCombo, state.multiplier);
  const base = shard.risk ? SHARD_POINTS * 3 : SHARD_POINTS;
  const points = base * state.multiplier;
  addScore(state, points);
  const label = shard.risk ? `RISK SHARD +${points}` : `+${points}`;
  spawnPopup(state, shard.x, shard.y - 14, label, shard.risk ? '#ffffff' : '#ffd94d', shard.risk);
  state.audio.playCatch(state.multiplier);
}

export function awardCrystal(state, crystal) {
  state.chain += 3;
  state.multiplier = multiplierForChain(state.chain);
  state.chainTimer = CHAIN_WINDOW;
  state.stats.bestCombo = Math.max(state.stats.bestCombo, state.multiplier);
  const points = CRYSTAL_POINTS * state.multiplier;
  addScore(state, points);
  spawnPopup(state, crystal.x, crystal.y - 14, `COMBO UP +${points}`, '#6df2ff', true);
  state.audio.playCrystal();
}

export function awardNearMiss(state, x, y) {
  const points = NEAR_MISS_POINTS * state.multiplier;
  state.stats.nearMisses += 1;
  addScore(state, points);
  spawnPopup(state, x, y - 20, `NEAR MISS +${points}`, '#ff9df5', false);
  state.audio.playNearMiss();
}

export function breakComboChain(state, x, y) {
  if (state.multiplier > 1) spawnPopup(state, x, y, 'CHAIN LOST', '#8fa3c7', false);
  state.chain = 0;
  state.multiplier = 1;
  state.chainTimer = 0;
}

export function updateComboTimer(state, dt) {
  if (state.chainTimer <= 0) return;
  state.chainTimer -= dt;
  if (state.chainTimer <= 0) breakComboChain(state, state.player.x, state.player.y - 34);
}

export function awardWaveClear(state) {
  addScore(state, WAVE_CLEAR_POINTS);
  spawnPopup(state, 640, 300, `WAVE CLEAR +${WAVE_CLEAR_POINTS}`, '#7dffb0', true);
  state.audio.playWaveClear();
}
