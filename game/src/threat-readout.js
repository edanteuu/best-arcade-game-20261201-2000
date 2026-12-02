// The threat readout: the HUD panel that always names the hazard that
// will reach the drone first and how long the pilot has. Telegraphs
// report their countdown (a lancer lane about to fire, an anvil shadow
// about to drop, a sentry about to burn); everything else reports its
// closing time from relative velocity. The same readout is frozen into
// the WHY YOU DIED panel, so every death explains itself: what killed
// you, what was nearest, and the chain it cost.

export const HAZARD_NAMES = {
  debris: 'DEBRIS',
  mine: 'PULSE MINE',
  hunter: 'HUNTER DRONE',
  splitter: 'SPLITTER',
  sentry: 'LASER SENTRY',
  lancer: 'RAIL LANCER',
  vortex: 'VORTEX',
  ember: 'WARDEN EMBER',
  wisp: 'EMBER WISP',
  anvil: 'ANVIL DROPPER',
  mimic: 'SHARD MIMIC',
  warden: 'WARDEN CORE',
};

function closingEta(state, hazard) {
  const p = state.player;
  const dx = hazard.x - p.x;
  const dy = hazard.y - p.y;
  const dist = Math.max(1, Math.hypot(dx, dy));
  if (hazard.kind === 'lancer' && hazard.phase === 'telegraph') {
    return Math.abs(p.y - hazard.y) < 60 ? Math.max(0.05, hazard.phaseTimer) : 9.9;
  }
  if (hazard.kind === 'anvil' && hazard.phase === 'aim') {
    const shadowDist = Math.hypot(p.x - hazard.targetX, p.y - hazard.targetY);
    return shadowDist < 90 ? Math.max(0.05, hazard.phaseTimer + 0.25) : 9.9;
  }
  if (hazard.kind === 'sentry') {
    if (hazard.phase === 'fire') return Math.abs(p.x - hazard.lockX) < 30 ? 0.05 : 9.9;
    return Math.abs(p.x - hazard.lockX) < 60 ? Math.max(0.05, hazard.phaseTimer) : 9.9;
  }
  if (hazard.kind === 'mimic' && hazard.phase === 'warn') {
    return Math.max(0.05, hazard.warnTimer + dist / 420);
  }
  if (hazard.kind === 'wisp' && hazard.phase === 'orbit') {
    return Math.max(0.05, hazard.orbitTimer + dist / 460);
  }
  const rvx = (hazard.vx || 0) - (p.vx || 0);
  const rvy = (hazard.vy || 0) - (p.vy || 0);
  const closing = -(dx * rvx + dy * rvy) / dist;
  if (closing > 25) return dist / closing;
  const speed = Math.hypot(hazard.vx || 0, hazard.vy || 0);
  return dist / Math.max(70, speed + 40);
}

// Recomputes the nearest threat for this step. Boss cores count too:
// flying into a Warden is a threat with a closing time like any other.
export function computeNearestThreat(state) {
  const p = state.player;
  if (!p.alive) return state.nearestThreat || null;
  let best = null;
  for (const hazard of state.hazards) {
    if (hazard.dead) continue;
    const eta = closingEta(state, hazard);
    if (!best || eta < best.eta) {
      best = { kind: hazard.kind, name: HAZARD_NAMES[hazard.kind] || 'HAZARD', eta: Math.min(9.9, eta) };
    }
  }
  if (state.boss) {
    const dist = Math.hypot(p.x - state.boss.x, p.y - state.boss.y);
    const eta = Math.min(9.9, dist / 160);
    if (!best || eta < best.eta) best = { kind: 'warden', name: state.boss.name, eta };
  }
  state.nearestThreat = best;
  return best;
}

export function threatReadoutText(state) {
  const threat = state.nearestThreat;
  if (!threat) return 'NEAREST THREAT: CLEAR SKIES';
  return `NEAREST THREAT: ${threat.name} - ${threat.eta.toFixed(1)}S`;
}

// Freezes the death explanation at the killing blow: the cause, the
// nearest threat in that instant and the chain that died with the drone.
export function recordDeathExplanation(state, cause) {
  const threat = state.nearestThreat;
  state.deathInfo = {
    cause,
    threatName: threat ? threat.name : 'CLEAR SKIES',
    threatEta: threat ? threat.eta : 0,
    chainLost: state.chain || 0,
    multiplierLost: state.multiplier || 1,
  };
  return state.deathInfo;
}

export function whyYouDiedLines(state) {
  const info = state.deathInfo;
  if (!info) return [`CAUSE: ${state.deathCause || 'UNKNOWN'}`];
  return [
    `CAUSE: ${info.cause}`,
    `NEAREST THREAT: ${info.threatName} - ${info.threatEta.toFixed(1)}S AWAY`,
    `CHAIN LOST: ${info.chainLost} (x${info.multiplierLost})`,
  ];
}
