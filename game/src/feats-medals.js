// Feats: the 24 medals a run can earn, tracked live and toasted the
// moment they unlock. Feats reward the brave lines the scoring already
// pays for - long chains, graze streaks, flawless waves and Wardens,
// risk shards, fever chains, deep campaign waves and million-point
// scores - so a game-over screen reading "FEATS 17/24" is a second
// scoreboard for mastery, and the missing seven are the next run's plan.

import { spawnPopup } from './particles.js';

export const FEATS = [
  { id: 'shards-100', name: 'HUNDRED SHARDS', test: (s) => s.stats.shards >= 100 },
  { id: 'shards-500', name: 'SHARD BARON', test: (s) => s.stats.shards >= 500 },
  { id: 'chain-50', name: 'CHAIN 50', test: (s) => (s.maxChain || 0) >= 50 },
  { id: 'chain-100', name: 'CHAIN 100', test: (s) => (s.maxChain || 0) >= 100 },
  { id: 'chain-150', name: 'CHAIN 150', test: (s) => (s.maxChain || 0) >= 150 },
  { id: 'graze-streak-5', name: 'THREADER x5', test: (s) => (s.maxGrazeStreak || 0) >= 5 },
  { id: 'graze-streak-10', name: 'THREADER x10', test: (s) => (s.maxGrazeStreak || 0) >= 10 },
  { id: 'grazes-50', name: 'GRAZE MASTER', test: (s) => s.stats.nearMisses >= 50 },
  { id: 'perfect-3', name: 'FLAWLESS x3', test: (s) => (s.perfectWaves || 0) >= 3 },
  { id: 'boss-flawless', name: 'WARDEN BREAKER', test: (s) => (s.bossFlawless || 0) >= 1 },
  { id: 'risk-10', name: 'RISK TAKER', test: (s) => (s.stats.riskShards || 0) >= 10 },
  { id: 'risk-25', name: 'RISK ROYALTY', test: (s) => (s.stats.riskShards || 0) >= 25 },
  { id: 'fever-3', name: 'FEVER x3', test: (s) => (s.stats.fevers || 0) >= 3 },
  { id: 'fever-5', name: 'FEVER x5', test: (s) => (s.stats.fevers || 0) >= 5 },
  { id: 'wave-30', name: 'DEEP FORGE', test: (s) => s.wave >= 30 },
  { id: 'wave-60', name: 'STARFORGE HEART', test: (s) => s.wave >= 60 },
  { id: 'score-250k', name: 'QUARTER MILLION', test: (s) => s.score >= 250000 },
  { id: 'score-1m', name: 'MILLIONAIRE', test: (s) => s.score >= 1000000 },
  { id: 'warden-1', name: 'FIRST WARDEN DOWN', test: (s) => (s.stats.wardensDown || 0) >= 1 },
  { id: 'warden-3', name: 'WARDEN SLAYER', test: (s) => (s.stats.wardensDown || 0) >= 3 },
  { id: 'prime-down', name: 'PRIME BREAKER', test: (s) => (s.primeDown || 0) >= 1 },
  { id: 'goals-5', name: 'GOAL HUNTER', test: (s) => (s.stats.objectivesDone || 0) >= 5 },
  { id: 'contracts-3', name: 'CONTRACTOR', test: (s) => (s.contracts || []).length >= 3 },
  { id: 'crown-10', name: 'CROWNED', test: (s) => (s.crownCollected || 0) >= 10 },
];

export function featById(id) {
  return FEATS.find((feat) => feat.id === id) || null;
}

export function unlockedFeats(state) {
  const ids = state.featsUnlocked || [];
  return FEATS.filter((feat) => ids.includes(feat.id));
}

export function featCountLabel(state) {
  return `FEATS ${(state.featsUnlocked || []).length}/${FEATS.length}`;
}

// Checks every locked feat against the live run; each new unlock fires a
// toast and a popup so the medal lands in the moment it was earned.
export function checkFeats(state) {
  if (!Array.isArray(state.featsUnlocked)) state.featsUnlocked = [];
  if (!Array.isArray(state.featToasts)) state.featToasts = [];
  let unlocked = 0;
  for (const feat of FEATS) {
    if (state.featsUnlocked.includes(feat.id)) continue;
    if (!feat.test(state)) continue;
    state.featsUnlocked.push(feat.id);
    state.featToasts.push({ text: `FEAT: ${feat.name}`, timer: 2.6 });
    spawnPopup(state, state.player.x, state.player.y - 56, `FEAT: ${feat.name}`, '#ffd94d', true);
    state.audio.playMilestone();
    unlocked += 1;
  }
  return unlocked;
}

export function updateFeatToasts(state, dt) {
  if (!Array.isArray(state.featToasts)) return;
  for (const toast of state.featToasts) toast.timer -= dt;
  state.featToasts = state.featToasts.filter((toast) => toast.timer > 0);
}

// Toasts stack down the right edge, clear of the score and the wave line.
export function drawFeatToasts(ctx, state) {
  if (!state.featToasts || state.featToasts.length === 0) return;
  ctx.textAlign = 'right';
  state.featToasts.slice(-3).forEach((toast, i) => {
    const y = 250 + i * 44;
    ctx.globalAlpha = Math.min(1, toast.timer / 0.5);
    ctx.fillStyle = 'rgba(26,15,30,0.88)';
    ctx.strokeStyle = 'rgba(255,217,77,0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(972, y - 28, 284, 38, 9);
    ctx.fill();
    ctx.stroke();
    ctx.font = '900 17px "Arial Black", Arial, sans-serif';
    ctx.fillStyle = '#ffd94d';
    ctx.fillText(toast.text, 1242, y - 3);
  });
  ctx.globalAlpha = 1;
}
