// Wave objectives: one mastery goal rides on every wave (catch shards,
// graze hazards, take risk shards, hold a chain). Finishing the goal
// before the wave clears pays 1,500 points and lights the goal chip in
// the HUD. Goals turn survival into a hundred small decisions: the safe
// line clears the wave, the brave line also finishes the goal.

import { addScore } from './scoring.js';
import { spawnPopup } from './particles.js';

export const OBJECTIVE_POINTS = 1500;

export const WAVE_OBJECTIVES = [
  { kind: 'shards', target: 8, label: 'CATCH 8 SHARDS' },
  { kind: 'grazes', target: 3, label: 'GRAZE 3 HAZARDS' },
  { kind: 'risk', target: 2, label: 'CATCH 2 RISK SHARDS' },
  { kind: 'chain', target: 15, label: 'REACH CHAIN 15' },
];

export function objectiveForWave(wave) {
  return WAVE_OBJECTIVES[(wave - 1) % WAVE_OBJECTIVES.length];
}

export function startWaveObjective(state) {
  const base = objectiveForWave(state.wave);
  state.objective = {
    kind: base.kind,
    target: base.target,
    label: base.label,
    progress: 0,
    done: false,
  };
}

// Records one gameplay event against the wave goal. The chain goal tracks
// the highest chain reached; the others count events. Returns true on
// the event that finishes the goal.
export function recordObjectiveEvent(state, kind, amount = 1) {
  const goal = state.objective;
  if (!goal || goal.done || goal.kind !== kind) return false;
  if (kind === 'chain') {
    goal.progress = Math.max(goal.progress, amount);
  } else {
    goal.progress += amount;
  }
  if (goal.progress < goal.target) return false;
  goal.done = true;
  state.stats.objectivesDone = (state.stats.objectivesDone || 0) + 1;
  addScore(state, OBJECTIVE_POINTS);
  spawnPopup(state, 640, 250, `GOAL DONE +${OBJECTIVE_POINTS}`, '#7dffb0', true);
  state.audio.playObjective();
  return true;
}

export function objectiveChipText(state) {
  const goal = state.objective;
  if (!goal) return '';
  if (goal.done) return `GOAL DONE +${OBJECTIVE_POINTS}`;
  return `GOAL: ${goal.label}  ${Math.min(goal.progress, goal.target)}/${goal.target}`;
}
