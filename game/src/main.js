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

const BEST_KEY = 'starforge-salvage-best';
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
  let accumulator = 0;
  let last = performance.now();

  function startRun() {
    audio.ensureStarted();
    resetRun(state);
    state.screen = SCREEN_PLAY;
    announce('Playing. Catch the star-shards.');
  }

  function finishRun() {
    if (state.score > state.best) {
      state.best = state.score;
      saveBestScore(state.best);
    }
    announce(`Game over. Score ${state.score}. Best ${state.best}.`);
  }

  function handleActions() {
    for (const action of input.takeActions()) {
      audio.ensureStarted();
      if (action === 'mute') {
        const muted = audio.toggleMute();
        announce(muted ? 'Muted.' : 'Sound on.');
      } else if (action === 'pause') {
        if (state.screen === SCREEN_PLAY) {
          state.screen = SCREEN_PAUSE;
          announce('Paused.');
        } else if (state.screen === SCREEN_PAUSE) {
          state.screen = SCREEN_PLAY;
          announce('Playing.');
        }
      } else if (action === 'confirm') {
        if (state.screen === SCREEN_TITLE || state.screen === SCREEN_OVER) startRun();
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
