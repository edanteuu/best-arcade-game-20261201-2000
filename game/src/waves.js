// The wave director: each wave runs about 25 seconds of spawning, pays a
// wave-clear bonus, then banners the next wave. Spawn rates and speeds rise
// every wave, new hazard types unlock with a warning banner, and every
// fifth wave is a surge with doubled spawns.

import {
  spawnDebris, spawnMine, spawnHunter, spawnSplitter, spawnSentry, spawnVortex,
} from './hazards.js';
import { spawnShard, spawnSpecialPickup } from './pickups.js';
import { awardWaveClear } from './scoring.js';

export const WAVE_SPAWN_SECONDS = 25;
export const WAVE_CLEAR_SECONDS = 2.2;

const UNLOCKS = [
  { wave: 2, kind: 'mine', banner: 'WARNING: PULSE MINES ARMED' },
  { wave: 3, kind: 'hunter', banner: 'WARNING: HUNTER DRONES INBOUND' },
  { wave: 3, kind: 'splitter', banner: 'WARNING: SPLITTER ASTEROIDS' },
  { wave: 4, kind: 'sentry', banner: 'WARNING: LASER SENTRIES ONLINE' },
  { wave: 6, kind: 'vortex', banner: 'WARNING: GRAVITY VORTICES DETECTED' },
];

export function isSurgeWave(wave) {
  return wave % 5 === 0;
}

export function waveSpeedScale(wave) {
  return 1 + (wave - 1) * 0.09;
}

export function showBanner(state, text, subtext) {
  state.banner = { text, subtext: subtext || '', timer: 2.4 };
}

export function startWave(state, wave) {
  state.wave = wave;
  state.waveTimer = 0;
  state.wavePhase = 'spawn';
  state.shardTimer = 0.2;
  state.hazardTimer = 0.5;
  state.specialTimer = state.rng.range(7, 12);
  const unlock = UNLOCKS.find((u) => u.wave === wave);
  if (isSurgeWave(wave)) {
    showBanner(state, `WAVE ${wave} — SURGE`, 'DOUBLE SPAWNS. HOLD THE LINE.');
    state.audio.playWarning();
  } else if (unlock) {
    showBanner(state, unlock.banner, `WAVE ${wave}`);
    state.audio.playWarning();
  } else {
    showBanner(state, `WAVE ${wave}`, wave === 1 ? 'CATCH THE STAR-SHARDS' : '');
  }
}

function hazardKindForWave(state) {
  const wave = state.wave;
  const pool = ['debris', 'debris', 'debris'];
  if (wave >= 2) pool.push('mine', 'mine');
  if (wave >= 3) pool.push('hunter', 'hunter', 'splitter');
  if (wave >= 4) pool.push('sentry');
  if (wave >= 6) pool.push('vortex');
  return state.rng.pick(pool);
}

function spawnHazardOfKind(state, kind, speedScale) {
  if (kind === 'debris') spawnDebris(state, speedScale);
  else if (kind === 'mine') spawnMine(state, speedScale);
  else if (kind === 'hunter') spawnHunter(state, speedScale);
  else if (kind === 'splitter') spawnSplitter(state, speedScale);
  else if (kind === 'sentry') spawnSentry(state);
  else if (kind === 'vortex') spawnVortex(state);
}

export function updateWaves(state, dt) {
  if (state.banner.timer > 0) state.banner.timer -= dt;
  const speedScale = waveSpeedScale(state.wave);
  state.waveTimer += dt;
  if (state.wavePhase === 'spawn') {
    state.shardTimer -= dt;
    if (state.shardTimer <= 0) {
      spawnShard(state, speedScale);
      const base = Math.max(0.55, 1.25 - state.wave * 0.06);
      state.shardTimer = state.rng.range(base * 0.7, base * 1.25);
    }
    state.hazardTimer -= dt;
    if (state.hazardTimer <= 0) {
      const kind = hazardKindForWave(state);
      spawnHazardOfKind(state, kind, speedScale);
      if (isSurgeWave(state.wave) && state.rng.chance(0.6)) {
        spawnHazardOfKind(state, hazardKindForWave(state), speedScale);
      }
      const base = Math.max(0.5, 1.7 - state.wave * 0.13);
      state.hazardTimer = state.rng.range(base * 0.65, base * 1.2);
    }
    state.specialTimer -= dt;
    if (state.specialTimer <= 0) {
      const kind = state.rng.pick(['crystal', 'shield', 'magnet', 'bomb', 'crystal']);
      spawnSpecialPickup(state, kind, speedScale);
      state.specialTimer = state.rng.range(9, 15);
    }
    if (state.waveTimer >= WAVE_SPAWN_SECONDS) {
      state.wavePhase = 'clear';
      state.waveTimer = 0;
      awardWaveClear(state);
    }
  } else if (state.waveTimer >= WAVE_CLEAR_SECONDS) {
    startWave(state, state.wave + 1);
  }
}

export function waveProgress(state) {
  if (state.wavePhase === 'clear') return 1;
  return Math.min(1, state.waveTimer / WAVE_SPAWN_SECONDS);
}
