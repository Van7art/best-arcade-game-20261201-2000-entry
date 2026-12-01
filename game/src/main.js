// AURORA ANGLER — boot and the one loop. Input is read every frame, the
// world advances in fixed 1/60 s steps, and the renderer paints what is
// there. The game moves between three screens: title, play and game over.
//
// ?seed=N fixes the sea's pattern. ?shot=start|play|wave|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import {
  createWorld, startGame, stepWorld,
  EV_CAST, EV_CATCH, EV_DEPTH, EV_HURT, EV_KOI, EV_OVER, EV_PLIP, EV_SNAP,
} from './sea.js';
import { createInput } from './input.js';
import { draw } from './render.js';
import { sfx, unlockAudio } from './audio.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;
const STEP = 1 / 60;
const BEST_KEY = 'aurora-angler-best';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');
const world = createWorld(seed);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  world.state.best = scene.best;
  let painted = 0;
  function paint() {
    draw(ctx, world.state);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let best = readBest();
  world.state.best = best;
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function start() {
    unlockAudio();
    startGame(world);
    world.state.best = best;
    accumulator = 0;
    announce('Playing Aurora Angler. 3 lives. Catch fish, dodge eels, mind the black tide.');
  }

  function handleScreenKeys() {
    const screen = world.state.screen;
    if (screen === 'title' && (input.startPressed || input.castPressed)) {
      start();
      input.clearEdges();
    } else if (screen === 'over' && (input.startPressed || input.restartPressed || input.castPressed)) {
      start();
      input.clearEdges();
    }
  }

  function playEvents(events) {
    if (events & EV_CAST) sfx.cast();
    if (events & EV_PLIP) sfx.plip();
    if (events & EV_CATCH) sfx.chime();
    if (events & EV_KOI) sfx.koiChime();
    if (events & EV_SNAP) sfx.snap();
    if (events & EV_HURT) sfx.hurt();
    if (events & EV_DEPTH) sfx.depthUp();
    if (events & EV_OVER) {
      sfx.over();
      const score = world.state.score;
      if (score > best) {
        best = score;
        saveBest(best);
      }
      world.state.best = best;
      announce(`Game over. Final score ${score}. Best ${best}. Press R to restart.`);
    }
  }

  function step() {
    const events = stepWorld(world, STEP, {
      move: input.move,
      mouseX: input.mouseX,
      castPressed: input.castPressed,
      lockPressed: input.lockPressed,
    });
    input.clearEdges();
    playEvents(events);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    input.poll();
    handleScreenKeys();
    const screen = world.state.screen;
    if (screen === 'title' || screen === 'play') {
      while (accumulator >= STEP && (world.state.screen === 'title' || world.state.screen === 'play')) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
      input.clearEdges();
    }
    draw(ctx, world.state);
  }

  announce('Aurora Angler. Press Enter or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
