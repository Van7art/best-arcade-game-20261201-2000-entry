// AURORA ANGLER — screenshot scenes. Each one plays the real rules forward
// from a fresh world for a fixed stretch, steered by a simple autopilot, so
// the frame is what a short game really looks like and the same seed always
// gives the same frame. ?shot=start|play|wave|end stages that scene.
import { W } from './config.js';
import { EV_OVER, startGame, stepWorld } from './sea.js';

const STEP = 1 / 60;
const PLAY_SECONDS = 30;
const WAVE_LIMIT_SECONDS = 150;
const END_PLAY_SECONDS = 22;
const END_LIMIT_SECONDS = 240;

/** The fish nearest (x, y); null when the sea is empty. */
function nearestFish(state, x, y) {
  let best = null;
  let bestDistance = Infinity;
  for (const f of state.fish) {
    const d = Math.hypot(f.x - x, f.y - y);
    if (d < bestDistance) {
      bestDistance = d;
      best = f;
    }
  }
  return best;
}

/**
 * The autopilot's input each step: chase the nearest fish, cast when lined
 * up under one, steer the sinking hook onto its target, and lock the reel
 * only while the tension needle sits in the green zone.
 */
function autopilot(world) {
  const s = world.state;
  const hook = s.hook;
  const input = { move: 0, mouseX: null, castPressed: false, lockPressed: false };
  if (hook.mode === 'reeling' && hook.fish) {
    input.mouseX = s.diver.x;
    if (s.tension >= 0.38 && s.tension <= 0.62) input.lockPressed = true;
    return input;
  }
  if (hook.mode === 'sinking') {
    const f = nearestFish(s, hook.x, hook.y);
    if (f) input.mouseX = f.x + f.vx * 0.35;
    return input;
  }
  if (hook.mode === 'reeling') {
    // Junk on the line, or an empty reel: ride it up and wait.
    input.mouseX = s.diver.x;
    return input;
  }
  const f = nearestFish(s, s.diver.x, s.diver.y + 40);
  if (!f) return input;
  input.mouseX = f.x;
  if (Math.abs(f.x - s.diver.x) < 46 && f.y > 150) input.castPressed = true;
  return input;
}

/** Step the world once with the autopilot at the wheel. */
function autoStep(world) {
  if (world.state.screen !== 'play') return EV_OVER;
  return stepWorld(world, STEP, autopilot(world));
}

/** Run the autopilot for `seconds` of play; true when the game ended. */
function playForward(world, seconds) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i++) {
    if (autoStep(world) & EV_OVER) return true;
  }
  return false;
}

/**
 * Set `world` to the named scene (start, play, wave or end; any other name is
 * start) and return the best score to show on the HUD.
 */
export function stageShot(name, world) {
  if (name === 'start') {
    for (let i = 0; i < Math.floor(6 / STEP); i++) {
      stepWorld(world, STEP, { move: 0, mouseX: null, castPressed: false, lockPressed: false });
    }
    return { best: 0 };
  }
  if (name === 'play') {
    startGame(world);
    playForward(world, PLAY_SECONDS);
    if (world.state.score === 0) playForward(world, 30);
    return { best: world.state.score };
  }
  if (name === 'wave') {
    startGame(world);
    // Fish until Depth 3, or the time cap, whichever comes first.
    const limit = Math.floor(WAVE_LIMIT_SECONDS / STEP);
    for (let i = 0; i < limit; i++) {
      if (autoStep(world) & EV_OVER) break;
      if (world.state.depth >= 3) break;
    }
    // Then linger until a golden Aurora Koi and an eel share the frame,
    // with the koi well inside the picture (not half off an edge).
    const linger = Math.floor(40 / STEP);
    for (let i = 0; i < linger; i++) {
      const koi = world.state.fish.find((f) => f.kind === 'koi');
      const eel = world.state.eels.find((e) => e.x > 100 && e.x < W - 100);
      if (koi && koi.x > 200 && koi.x < W - 200 && eel) break;
      if (autoStep(world) & EV_OVER) break;
    }
    return { best: world.state.score };
  }
  // end: play well for a while to earn a score, then stand still and stop
  // casting, so the black tide and the eels catch the diver like they catch
  // a careless player.
  startGame(world);
  playForward(world, END_PLAY_SECONDS);
  const idle = { move: 0, mouseX: null, castPressed: false, lockPressed: false };
  const limit = Math.floor(END_LIMIT_SECONDS / STEP);
  for (let i = 0; i < limit; i++) {
    if (stepWorld(world, STEP, idle) & EV_OVER) break;
  }
  return { best: world.state.score };
}
