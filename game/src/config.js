// Aurora Angler — shared constants: field size, colours, fish kinds, depth tuning.
// Everything is drawn on canvas and sounded with WebAudio; no network, no files.
export const W = 1280;
export const H = 720;
export const SURFACE_Y = 96; // waterline; the diver floats just below it
export const FLOOR_Y = 690;
export const DIVER_SPEED = 420;
export const HOOK_SINK_SPEED = 300;
export const HOOK_REEL_SPEED = 260;
export const HOOK_STEER = 260;
export const MAX_LIVES = 3;
export const CATCHES_PER_DEPTH = 5;

// Fish kinds: points grow with depth; koi is rare and golden.
export const FISH = {
  glow: { points: 10, min: 14, max: 20, speed: [45, 90], color: '#7df9d8', glow: '#2affc4', minDepth: 1 },
  lantern: { points: 25, min: 20, max: 28, speed: [60, 110], color: '#ffd166', glow: '#ffb703', minDepth: 1 },
  deep: { points: 50, min: 26, max: 36, speed: [80, 140], color: '#c77dff', glow: '#9d4edd', minDepth: 2 },
  koi: { points: 150, min: 34, max: 44, speed: [70, 110], color: '#ffd60a', glow: '#ffea00', minDepth: 3 },
};

export const EEL_SPEED = [90, 150];
export const JUNK_POINTS = 0;

// How fast the black tide climbs (px per second) at each depth.
export function tideSpeed(depth) {
  return 5 + depth * 2.2;
}
export function fishSpeedMul(depth) {
  return 1 + (depth - 1) * 0.16;
}
export function spawnInterval(depth) {
  return Math.max(0.55, 1.5 - depth * 0.12);
}
