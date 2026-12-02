// The wave director: each wave runs about 25 seconds of spawning under a
// named pattern that biases what falls, pays a wave-clear bonus plus a
// perfect-wave bonus when no life was lost, then banners the next wave.
// Sixteen patterns escalate across the 60-wave Forge Campaign (six acts
// of ten) and on into endless waves. Spawn rates and speeds rise every
// wave, new hazard types unlock with a warning banner, every fifth wave
// is a surge with doubled spawns, every fifth cleared wave opens the
// Salvage Contract draft, and boss waves belong to the Wardens, who must
// be broken by catching shards before the wave can clear.

import {
  spawnDebris, spawnMine, spawnHunter, spawnSplitter, spawnSentry, spawnVortex, spawnLancer,
  spawnWisp, spawnAnvil, spawnMimic,
} from './hazards.js';
import { spawnShard, spawnSpecialPickup } from './pickups.js';
import { awardWaveClear } from './scoring.js';
import { startWaveObjective } from './wave-objectives.js';
import { isBossWave, createBossWarden } from './boss-warden.js';
import { openContractDraft, hasContract } from './salvage-contracts.js';
import { CAMPAIGN_WAVES, actForWave, isActStartWave, modeHasCampaignCap } from './campaign-acts.js';

export const WAVE_SPAWN_SECONDS = 25;
export const WAVE_CLEAR_SECONDS = 2.2;

const UNLOCKS = [
  { wave: 2, kind: 'mine', banner: 'WARNING: PULSE MINES ARMED' },
  { wave: 3, kind: 'hunter', banner: 'WARNING: HUNTER DRONES INBOUND' },
  { wave: 3, kind: 'splitter', banner: 'WARNING: SPLITTER ASTEROIDS' },
  { wave: 4, kind: 'sentry', banner: 'WARNING: LASER SENTRIES ONLINE' },
  { wave: 5, kind: 'lancer', banner: 'WARNING: RAIL LANCERS INBOUND' },
  { wave: 6, kind: 'vortex', banner: 'WARNING: GRAVITY VORTICES DETECTED' },
  { wave: 7, kind: 'wisp', banner: 'WARNING: EMBER WISPS CIRCLING' },
  { wave: 8, kind: 'anvil', banner: 'WARNING: ANVIL DROPPERS OVERHEAD' },
  { wave: 9, kind: 'mimic', banner: 'WARNING: SHARD MIMICS - TRUST NOTHING GOLD' },
];

// Named patterns cycle by wave; each biases the hazard pool and the shard
// rate so escalation reads as a new problem, not just more of the same.
export const WAVE_PATTERNS = [
  { name: 'SHARD RAIN', shardBoost: 0.62, bias: ['debris', 'debris'] },
  { name: 'HUNTER PACK', shardBoost: 1, bias: ['hunter', 'hunter', 'hunter'] },
  { name: 'MINEFIELD', shardBoost: 0.85, bias: ['mine', 'mine', 'mine'] },
  { name: 'CROSSFIRE', shardBoost: 0.8, bias: ['sentry', 'hunter', 'mine'] },
  { name: 'VORTEX DRIFT', shardBoost: 0.9, bias: ['vortex', 'debris', 'splitter'] },
  { name: 'SENTRY LINE', shardBoost: 0.85, bias: ['sentry', 'sentry', 'debris'] },
  { name: 'LANCER RUN', shardBoost: 0.9, bias: ['lancer', 'lancer', 'lancer'] },
  { name: 'COMET SHOWER', shardBoost: 0.7, bias: ['splitter', 'debris', 'debris'] },
  { name: 'ANVIL FALL', shardBoost: 0.85, bias: ['anvil', 'mine', 'lancer'] },
  { name: 'ECLIPSE DRIFT', shardBoost: 0.9, bias: ['vortex', 'lancer', 'hunter'] },
  { name: 'WISP SWARM', shardBoost: 0.85, bias: ['wisp', 'wisp', 'wisp'] },
  { name: 'ANVIL RAIN', shardBoost: 0.8, bias: ['anvil', 'anvil', 'debris'] },
  { name: 'MIMIC TRAP', shardBoost: 0.65, bias: ['mimic', 'mimic', 'debris'] },
  { name: 'FEVER RUSH', shardBoost: 0.55, bias: ['hunter', 'mimic', 'wisp'] },
  { name: 'PRIME MARCH', shardBoost: 0.85, bias: ['anvil', 'lancer', 'hunter'] },
  { name: 'STARFORGE HEART', shardBoost: 0.75, bias: ['wisp', 'mimic', 'anvil', 'vortex'] },
];

export function patternForWave(wave) {
  return WAVE_PATTERNS[(wave - 1) % WAVE_PATTERNS.length];
}

export function isSurgeWave(wave) {
  return wave % 5 === 0 && !isBossWave(wave);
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
  state.waveDamaged = false;
  state.shardTimer = 0.2;
  state.hazardTimer = 0.5;
  state.specialTimer = state.rng.range(7, 12);
  state.pattern = patternForWave(wave);
  startWaveObjective(state);
  // Contract upkeep at the wave line: Ember Skin re-arms, Fever Starter
  // tops the meter back to half charge.
  state.emberSkinReady = hasContract(state, 'ember-skin');
  if (hasContract(state, 'fever-starter') && state.feverTimer <= 0) {
    state.feverCharge = Math.max(state.feverCharge || 0, 50);
  }
  const unlock = UNLOCKS.find((u) => u.wave === wave);
  if (isBossWave(wave)) {
    state.boss = createBossWarden(state);
    state.wavePhase = 'boss';
    showBanner(state, `WARNING: ${state.boss.name}`, `WAVE ${wave} - ${state.boss.form.trait} - CATCH SHARDS TO CRACK ITS ARMOR`);
    state.audio.playWarning();
  } else if (wave === CAMPAIGN_WAVES + 1 && modeHasCampaignCap(state.mode) && state.campaignComplete) {
    showBanner(state, 'CAMPAIGN COMPLETE', 'THE FORGE IS YOURS - ENDLESS BEYOND');
    state.audio.playWaveClear();
  } else if (isActStartWave(wave) && modeHasCampaignCap(state.mode)) {
    const act = actForWave(wave);
    showBanner(state, `ACT ${act.act} - ${act.name}`, `WAVE ${wave}/${CAMPAIGN_WAVES} - ${state.pattern.name}`);
    state.audio.playWarning();
  } else if (isSurgeWave(wave)) {
    showBanner(state, `WAVE ${wave} - SURGE`, 'DOUBLE SPAWNS. HOLD THE LINE.');
    state.audio.playWarning();
  } else if (unlock) {
    showBanner(state, unlock.banner, `WAVE ${wave} - ${state.pattern.name}`);
    state.audio.playWarning();
  } else {
    showBanner(state, `WAVE ${wave}`, wave === 1 ? 'CATCH THE STAR-SHARDS' : state.pattern.name);
  }
}

function hazardKindForWave(state) {
  const wave = state.wave;
  const pool = ['debris', 'debris', 'debris'];
  if (wave >= 2) pool.push('mine', 'mine');
  if (wave >= 3) pool.push('hunter', 'hunter', 'splitter');
  if (wave >= 4) pool.push('sentry');
  if (wave >= 5) pool.push('lancer', 'lancer');
  if (wave >= 6) pool.push('vortex');
  if (wave >= 7) pool.push('wisp', 'wisp');
  if (wave >= 8) pool.push('anvil', 'anvil');
  if (wave >= 9) pool.push('mimic', 'mimic');
  for (const kind of state.pattern.bias) {
    if (pool.includes(kind)) pool.push(kind, kind);
  }
  return state.rng.pick(pool);
}

function spawnHazardOfKind(state, kind, speedScale) {
  if (kind === 'debris') spawnDebris(state, speedScale);
  else if (kind === 'mine') spawnMine(state, speedScale);
  else if (kind === 'hunter') spawnHunter(state, speedScale);
  else if (kind === 'splitter') spawnSplitter(state, speedScale);
  else if (kind === 'sentry') spawnSentry(state);
  else if (kind === 'lancer') spawnLancer(state, speedScale);
  else if (kind === 'vortex') spawnVortex(state);
  else if (kind === 'wisp') spawnWisp(state, speedScale);
  else if (kind === 'anvil') spawnAnvil(state, speedScale);
  else if (kind === 'mimic') spawnMimic(state, speedScale);
}

function spawnWaveShardsAndSpecials(state, dt, speedScale) {
  state.shardTimer -= dt;
  if (state.shardTimer <= 0) {
    spawnShard(state, speedScale);
    const base = Math.max(0.5, (1.25 - state.wave * 0.06) * state.pattern.shardBoost);
    state.shardTimer = state.rng.range(base * 0.7, base * 1.25);
  }
  state.specialTimer -= dt;
  if (state.specialTimer <= 0) {
    const kind = state.rng.pick([
      'crystal', 'shield', 'magnet', 'bomb', 'overdrive', 'fevercell',
      'dilator', 'crown', 'crystal',
    ]);
    spawnSpecialPickup(state, kind, speedScale);
    state.specialTimer = state.rng.range(9, 15);
  }
}

// Advances from a cleared wave: every fifth cleared wave opens the
// contract draft first, and clearing wave 60 completes the campaign
// before the endless waves begin.
function advanceToNextWave(state) {
  if (state.wave === CAMPAIGN_WAVES && modeHasCampaignCap(state.mode)) {
    state.campaignComplete = true;
  }
  if (state.wave % 5 === 0 && openContractDraft(state)) {
    state.wavePhase = 'draft';
    state.waveTimer = 0;
    return;
  }
  startWave(state, state.wave + 1);
}

export function finishContractDraft(state) {
  startWave(state, state.wave + 1);
}

export function updateWaves(state, dt) {
  if (state.banner.timer > 0) state.banner.timer -= dt;
  if (state.wavePhase === 'draft') return;
  const speedScale = waveSpeedScale(state.wave);
  state.waveTimer += dt;
  if (state.wavePhase === 'boss') {
    // The Warden owns the wave: shards keep falling so the player can
    // crack its armor, light hazards trickle in, and the wave clears
    // only when the Warden breaks.
    spawnWaveShardsAndSpecials(state, dt, speedScale);
    state.hazardTimer -= dt;
    if (state.hazardTimer <= 0) {
      spawnHazardOfKind(state, state.rng.pick(['debris', 'debris', 'mine']), speedScale);
      state.hazardTimer = state.rng.range(1.6, 2.6);
    }
    if (!state.boss) {
      state.wavePhase = 'clear';
      state.waveTimer = 0;
      awardWaveClear(state);
    }
  } else if (state.wavePhase === 'spawn') {
    spawnWaveShardsAndSpecials(state, dt, speedScale);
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
    if (state.waveTimer >= WAVE_SPAWN_SECONDS) {
      state.wavePhase = 'clear';
      state.waveTimer = 0;
      awardWaveClear(state);
    }
  } else if (state.waveTimer >= WAVE_CLEAR_SECONDS) {
    advanceToNextWave(state);
  }
}

export function waveProgress(state) {
  if (state.wavePhase === 'clear' || state.wavePhase === 'draft') return 1;
  if (state.wavePhase === 'boss' && state.boss) {
    return 1 - state.boss.armor / state.boss.maxArmor;
  }
  return Math.min(1, state.waveTimer / WAVE_SPAWN_SECONDS);
}
