// Boot: size the canvas to the window (the field is a fixed 1280x800,
// letterboxed), wire input, audio and the fixed-step loop, and handle the
// title / play / pause / game-over transitions. SPACE or a click launches,
// fires the nova bomb during play, and restarts instantly after game over.

import { createSeededRandom } from './random.js';
import { createInput, FIELD_WIDTH, FIELD_HEIGHT } from './input.js';
import { createAudioSynth } from './audio-synth.js';
import {
  createGameState, resetRun, stepGame, drawGame, fireNovaBomb,
  STEP, SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSE, SCREEN_OVER,
} from './game-loop.js';
import { stageShotScene } from './shot-scenes.js';
import { GAME_MODES, dailySeedForDate } from './campaign-acts.js';
import { pickContractDraft } from './salvage-contracts.js';
import { finishContractDraft } from './waves.js';

const BEST_KEY = 'starforge-salvage-best';
const SCORES_KEY = 'starforge-salvage-scores';
const DEFAULT_SCORES = [
  { initials: 'ACE', score: 1240000, wave: 34 },
  { initials: 'NEO', score: 860000, wave: 27 },
  { initials: 'PIP', score: 520000, wave: 21 },
  { initials: 'ORB', score: 310000, wave: 16 },
  { initials: 'JET', score: 150000, wave: 11 },
];
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');
const view = { scale: 1, offsetX: 0, offsetY: 0 };

function fitCanvasToWindow() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  view.scale = Math.min(canvas.width / FIELD_WIDTH, canvas.height / FIELD_HEIGHT);
  view.offsetX = (canvas.width - FIELD_WIDTH * view.scale) / 2;
  view.offsetY = (canvas.height - FIELD_HEIGHT * view.scale) / 2;
}
window.addEventListener('resize', fitCanvasToWindow);
fitCanvasToWindow();

const audio = createAudioSynth();
const state = createGameState(createSeededRandom(seed), audio);

function readBestScore() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function readScoreTable() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(SCORES_KEY) ?? 'null');
    if (Array.isArray(parsed) && parsed.length > 0) return parsed.slice(0, 5);
  } catch {
    // Storage may be unavailable; the seeded table then lasts this visit only.
  }
  return DEFAULT_SCORES.map((row) => ({ ...row }));
}

function saveScoreTable(table) {
  try {
    window.localStorage.setItem(SCORES_KEY, JSON.stringify(table));
  } catch {
    // Storage may be unavailable; the table then lasts this visit only.
  }
}

function saveBestScore(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage may be unavailable; the best score then lasts this visit only.
  }
}

function announce(message) {
  if (status) status.textContent = message;
}

function paintFrame() {
  ctx.fillStyle = '#05060f';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.translate(view.offsetX, view.offsetY);
  ctx.scale(view.scale, view.scale);
  ctx.beginPath();
  ctx.rect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);
  ctx.clip();
  drawGame(ctx, state);
  ctx.restore();
}

function runShotMode(name) {
  state.best = readBestScore();
  state.scoreTable = readScoreTable();
  stageShotScene(state, name);
  let painted = 0;
  function paint() {
    paintFrame();
    painted += 1;
    if (painted < 3) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, view);
  state.best = readBestScore();
  state.scoreTable = readScoreTable();
  // Exposed for automated play-smoke checks; harmless in normal play.
  window.__starforge = state;
  let accumulator = 0;
  let last = performance.now();

  function startRun() {
    audio.ensureStarted();
    // The Daily Forge replays today's date-seeded field for every pilot.
    if (state.mode === 'daily') {
      state.rng = createSeededRandom(dailySeedForDate(new Date()));
    }
    resetRun(state, state.mode);
    state.screen = SCREEN_PLAY;
    announce('Playing. Catch the star-shards.');
  }

  function signDraftContract(index) {
    if (pickContractDraft(state, index)) {
      finishContractDraft(state);
      announce('Contract signed.');
    }
  }

  function finishRun() {
    if (state.score > state.best) {
      state.best = state.score;
      saveBestScore(state.best);
    }
    const table = state.scoreTable;
    if (state.score > 0 && (table.length < 5 || state.score > table[table.length - 1].score)) {
      state.initialsEntry = { letters: '' };
    }
    announce(`Game over. Score ${state.score}. Best ${state.best}.`);
  }

  function commitInitials() {
    const entry = state.initialsEntry;
    if (!entry) return;
    const initials = (entry.letters || 'YOU').padEnd(3, '·').slice(0, 3);
    state.scoreTable.push({ initials, score: state.score, wave: state.wave });
    state.scoreTable.sort((a, b) => b.score - a.score);
    state.scoreTable = state.scoreTable.slice(0, 5);
    saveScoreTable(state.scoreTable);
    state.initialsEntry = null;
    announce(`High score saved for ${initials}.`);
  }

  document.addEventListener('keydown', (event) => {
    if (!state.initialsEntry || state.screen !== SCREEN_OVER) return;
    if (/^[a-zA-Z]$/.test(event.key) && state.initialsEntry.letters.length < 3) {
      state.initialsEntry.letters += event.key.toUpperCase();
    } else if (event.key === 'Backspace') {
      state.initialsEntry.letters = state.initialsEntry.letters.slice(0, -1);
    } else if (event.key === 'Enter') {
      commitInitials();
    }
  });

  function handleActions() {
    for (const action of input.takeActions()) {
      audio.ensureStarted();
      if (action === 'mute') {
        const muted = audio.toggleMute();
        announce(muted ? 'Muted.' : 'Sound on.');
      } else if (action === 'pause') {
        if (state.screen === SCREEN_PLAY && state.wavePhase !== 'draft') {
          state.screen = SCREEN_PAUSE;
          announce('Paused.');
        } else if (state.screen === SCREEN_PAUSE) {
          state.screen = SCREEN_PLAY;
          announce('Playing.');
        }
      } else if (action.startsWith('pick')) {
        const index = Number(action.slice(4)) - 1;
        if (state.screen === SCREEN_PLAY && state.wavePhase === 'draft') {
          signDraftContract(index);
        } else if (state.screen === SCREEN_TITLE) {
          state.mode = GAME_MODES[index].id;
          announce(`Mode: ${GAME_MODES[index].label}.`);
        }
      } else if (action === 'confirm') {
        if (state.screen === SCREEN_PLAY && state.wavePhase === 'draft') {
          // A click signs the card under the pointer.
          const slot = Math.max(0, Math.min(2, Math.floor((input.mouse.x - 140) / 350)));
          signDraftContract(slot);
        } else if (state.screen === SCREEN_OVER && state.initialsEntry) commitInitials();
        else if (state.screen === SCREEN_TITLE || state.screen === SCREEN_OVER) startRun();
        else if (state.screen === SCREEN_PAUSE) state.screen = SCREEN_PLAY;
        else if (state.screen === SCREEN_PLAY) fireNovaBomb(state);
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    const wasOver = state.screen === SCREEN_OVER;
    if (state.screen === SCREEN_TITLE || state.screen === SCREEN_PLAY) {
      while (accumulator >= STEP) {
        stepGame(state, input, now / 1000);
        accumulator -= STEP;
        if (state.screen === SCREEN_OVER) break;
      }
    } else {
      accumulator = 0;
      state.time += STEP;
    }
    if (!wasOver && state.screen === SCREEN_OVER) finishRun();
    audio.updateMusic(STEP, state.screen === SCREEN_PLAY);
    paintFrame();
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state.screen === SCREEN_PLAY) {
      state.screen = SCREEN_PAUSE;
      announce('Paused.');
    }
  });

  announce('Starforge Salvage. Press Space or click to launch.');
  requestAnimationFrame(frame);
}

if (shotName) runShotMode(shotName);
else runGame();
