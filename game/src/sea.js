// Aurora Angler — the sea itself: diver, hook, fish, eels, junk, black tide.
// Pure simulation: no drawing, no sound calls here except through the event
// flags the caller turns into sfx. Deterministic from a seed (mulberry32).
import {
  W, H, SURFACE_Y, FLOOR_Y, DIVER_SPEED, HOOK_SINK_SPEED, HOOK_REEL_SPEED,
  HOOK_STEER, MAX_LIVES, CATCHES_PER_DEPTH, FISH, EEL_SPEED,
  tideSpeed, fishSpeedMul, spawnInterval,
} from './config.js';

export const EV_NONE = 0;
export const EV_CATCH = 1;   // a fish reached the surface
export const EV_KOI = 2;     // the catch was a golden Aurora Koi
export const EV_SNAP = 4;    // line snapped on a bad reel lock
export const EV_HURT = 8;    // lost a life (eel, junk, or tide)
export const EV_DEPTH = 16;  // depth increased
export const EV_OVER = 32;   // game over
export const EV_CAST = 64;
export const EV_PLIP = 128;

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickKind(rng, depth) {
  const roll = rng();
  if (depth >= 3 && roll < 0.07) return 'koi';
  if (depth >= 2 && roll < 0.30) return 'deep';
  if (roll < 0.62) return 'glow';
  return 'lantern';
}

function spawnFish(world, kind, y) {
  const rng = world.rng;
  const def = FISH[kind];
  const dir = rng() < 0.5 ? -1 : 1;
  const size = def.min + rng() * (def.max - def.min);
  const speed = (def.speed[0] + rng() * (def.speed[1] - def.speed[0])) * fishSpeedMul(world.state.depth);
  const yy = y ?? (SURFACE_Y + 70 + rng() * (FLOOR_Y - SURFACE_Y - 140));
  world.state.fish.push({
    kind, x: dir > 0 ? -60 : W + 60, y: yy, vx: dir * speed,
    size, points: def.points, phase: rng() * Math.PI * 2, dir,
  });
}

function spawnEel(world) {
  const rng = world.rng;
  const dir = rng() < 0.5 ? -1 : 1;
  const y = SURFACE_Y + 120 + rng() * 380;
  world.state.eels.push({
    x: dir > 0 ? -90 : W + 90, y, vx: dir * (EEL_SPEED[0] + rng() * (EEL_SPEED[1] - EEL_SPEED[0])),
    size: 34 + rng() * 14, phase: rng() * Math.PI * 2, dir,
  });
}

function spawnJunk(world) {
  const rng = world.rng;
  world.state.junk.push({
    x: 80 + rng() * (W - 160), y: SURFACE_Y + 90 + rng() * 420,
    size: 22 + rng() * 16, spin: (rng() - 0.5) * 1.2, angle: rng() * Math.PI,
  });
}

export function createWorld(seed) {
  const world = { rng: mulberry32(seed || 1), seed: seed || 1, state: null, spawnT: 0, eelT: 6, junkT: 9, bubbleT: 0, reelTickT: 0 };
  resetWorld(world);
  return world;
}

export function resetWorld(world) {
  world.rng = mulberry32(world.seed);
  world.state = {
    screen: 'title',
    score: 0, best: 0, lives: MAX_LIVES, depth: 1, deepest: 1,
    combo: 0, catches: 0, casts: 0,
    time: 0, tideY: H + 40, tideWarn: false,
    diver: { x: W / 2, y: SURFACE_Y + 6 },
    hook: { mode: 'idle', x: W / 2, y: SURFACE_Y + 6, fish: null, junk: null },
    tension: 0.5, tensionDir: 1,
    fish: [], eels: [], junk: [], bubbles: [], particles: [],
    message: '', messageT: 0, flash: 0, hurtT: 0,
    started: false,
  };
  world.spawnT = 0.4; world.eelT = 7; world.junkT = 10; world.bubbleT = 0;
  for (let i = 0; i < 5; i++) spawnFish(world, i < 3 ? 'glow' : 'lantern');
}

function loseLife(world) {
  const s = world.state;
  s.lives -= 1;
  s.combo = 0;
  s.hurtT = 1.2;
  s.flash = 0.35;
  s.hook = { mode: 'idle', x: s.diver.x, y: s.diver.y + 10, fish: null, junk: null };
  s.tideY = H + 40;
  s.tideWarn = false;
  if (s.lives <= 0) {
    s.screen = 'over';
    if (s.score > s.best) s.best = s.score;
    return EV_OVER;
  }
  return EV_HURT;
}

function burst(world, x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const a = world.rng() * Math.PI * 2;
    const sp = 60 + world.rng() * 160;
    world.state.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40, life: 0.5 + world.rng() * 0.4, color, size: 3 + world.rng() * 4 });
  }
}

// Advance the world one fixed step. `input` = { move, mouseX, castPressed, lockPressed }.
// Returns an event bitmask for the caller to turn into sound + HUD flashes.
export function stepWorld(world, dt, input) {
  const s = world.state;
  let ev = EV_NONE;
  s.time += dt;
  if (s.messageT > 0) s.messageT -= dt;
  if (s.flash > 0) s.flash -= dt;
  if (s.hurtT > 0) s.hurtT -= dt;

  // Ambient bubbles drifting up, always (even on the title screen).
  world.bubbleT -= dt;
  if (world.bubbleT <= 0) {
    world.bubbleT = 0.25 + world.rng() * 0.5;
    s.bubbles.push({ x: world.rng() * W, y: H + 10, r: 2 + world.rng() * 5, vy: 22 + world.rng() * 30, wob: world.rng() * 6 });
  }
  for (const b of s.bubbles) { b.y -= b.vy * dt; b.x += Math.sin(s.time * 2 + b.wob) * 12 * dt; }
  s.bubbles = s.bubbles.filter((b) => b.y > -12);
  for (const p of s.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 160 * dt; p.life -= dt; }
  s.particles = s.particles.filter((p) => p.life > 0);

  // Title screen: fish drift by as an attract scene; nothing else runs.
  if (s.screen === 'title') {
    for (const f of s.fish) {
      f.x += f.vx * dt; f.phase += dt * 3;
      if (f.x < -80 || f.x > W + 80) { f.x = f.vx > 0 ? -60 : W + 60; f.y = SURFACE_Y + 70 + world.rng() * 420; }
    }
    return ev;
  }
  if (s.screen === 'over') return ev;

  // --- playing ---
  // Diver: keys steer; the mouse pulls the diver toward the pointer.
  if (input.move !== 0) s.diver.x += input.move * DIVER_SPEED * dt;
  else if (input.mouseX !== null && input.mouseX !== undefined) {
    const dx = input.mouseX - s.diver.x;
    if (Math.abs(dx) > 4) s.diver.x += Math.max(-DIVER_SPEED * dt, Math.min(DIVER_SPEED * dt, dx * 6 * dt));
  }
  s.diver.x = Math.max(40, Math.min(W - 40, s.diver.x));

  // Cast: only from idle, at the surface.
  if (input.castPressed && s.hook.mode === 'idle') {
    s.hook = { mode: 'sinking', x: s.diver.x, y: s.diver.y + 14, fish: null, junk: null };
    s.casts += 1;
    ev |= EV_CAST;
  }

  const hook = s.hook;
  if (hook.mode === 'sinking') {
    hook.y += HOOK_SINK_SPEED * dt;
    hook.x += input.move * HOOK_STEER * dt;
    if (input.mouseX !== null && input.mouseX !== undefined) {
      const dx = input.mouseX - hook.x;
      hook.x += Math.max(-HOOK_STEER * dt, Math.min(HOOK_STEER * dt, dx * 4 * dt));
    }
    hook.x = Math.max(30, Math.min(W - 30, hook.x));
    if (hook.y >= FLOOR_Y - 8) { hook.mode = 'reeling'; }
    // Hook a fish?
    for (const f of s.fish) {
      if (Math.abs(f.x - hook.x) < f.size * 0.9 && Math.abs(f.y - hook.y) < f.size * 0.9 + 6) {
        hook.fish = f;
        hook.mode = 'reeling';
        s.fish = s.fish.filter((g) => g !== f);
        ev |= EV_PLIP;
        break;
      }
    }
    // Snag rusted junk instead?
    if (hook.mode === 'sinking') {
      for (const j of s.junk) {
        if (Math.abs(j.x - hook.x) < j.size && Math.abs(j.y - hook.y) < j.size) {
          hook.junk = j;
          hook.mode = 'reeling';
          s.junk = s.junk.filter((g) => g !== j);
          s.message = 'RUSTED JUNK — REEL IT UP AT YOUR PERIL';
          s.messageT = 2.2;
          break;
        }
      }
    }
  } else if (hook.mode === 'reeling') {
    hook.y -= HOOK_REEL_SPEED * dt;
    // The tension meter swings; the player locks the reel with Space/click.
    s.tension += s.tensionDir * dt * 1.9;
    if (s.tension > 1) { s.tension = 1; s.tensionDir = -1; }
    if (s.tension < 0) { s.tension = 0; s.tensionDir = 1; }
    world.reelTickT -= dt;
    if (world.reelTickT <= 0) { world.reelTickT = 0.22; ev |= EV_PLIP; }
    if (input.lockPressed && hook.fish) {
      if (s.tension >= 0.3 && s.tension <= 0.7) {
        // Green zone: perfect reel, bonus catch right now.
        completeCatch(world, true);
        ev |= EV_CATCH;
        if (hook.fish && hook.fish.kind === 'koi') ev |= EV_KOI;
        hook.fish = null;
      } else if (s.tension > 0.88 || s.tension < 0.12) {
        // Red zone: the line snaps, the fish escapes, combo resets.
        burst(world, hook.x, hook.y, '#ff5d5d', 10);
        s.combo = 0;
        s.message = 'LINE SNAPPED!';
        s.messageT = 1.6;
        s.hook = { mode: 'idle', x: s.diver.x, y: s.diver.y + 10, fish: null, junk: null };
        ev |= EV_SNAP;
      }
      // Between the zones: the lock does nothing — keep reeling.
    }
    if (hook.mode === 'reeling' && hook.y <= s.diver.y + 12) {
      if (hook.junk) {
        s.message = 'JUNK REELED IN — A LIFE LOST';
        s.messageT = 2;
        ev |= loseLife(world);
      } else if (hook.fish) {
        completeCatch(world, false);
        ev |= EV_CATCH;
        if (hook.fish.kind === 'koi') ev |= EV_KOI;
      }
      s.hook = { mode: 'idle', x: s.diver.x, y: s.diver.y + 10, fish: null, junk: null };
    }
  } else {
    // Idle hook follows the diver.
    hook.x = s.diver.x;
    hook.y = s.diver.y + 10;
  }

  // Fish swim; eels weave; junk tumbles slowly.
  for (const f of s.fish) {
    f.x += f.vx * dt;
    f.phase += dt * 4;
    f.y += Math.sin(f.phase) * 14 * dt;
    if (f.x < -90) { f.x = W + 70; f.y = SURFACE_Y + 70 + world.rng() * 420; }
    if (f.x > W + 90) { f.x = -70; f.y = SURFACE_Y + 70 + world.rng() * 420; }
  }
  for (const e of s.eels) {
    e.x += e.vx * dt;
    e.phase += dt * 5;
    e.y += Math.sin(e.phase) * 46 * dt;
    if (e.x < -120 || e.x > W + 120) { e.x = e.vx > 0 ? -100 : W + 100; e.y = SURFACE_Y + 120 + world.rng() * 380; }
    // A spike eel touching the hook or the diver costs a life.
    const hx = s.hook.x, hy = s.hook.y;
    if ((Math.abs(e.x - hx) < e.size && Math.abs(e.y - hy) < 26 && s.hook.mode !== 'idle') ||
        (Math.abs(e.x - s.diver.x) < e.size && Math.abs(e.y - s.diver.y) < 30)) {
      s.message = 'SPIKE EEL!';
      s.messageT = 1.8;
      burst(world, e.x, e.y, '#ff5d5d', 12);
      ev |= loseLife(world);
    }
  }
  for (const j of s.junk) j.angle += j.spin * dt;

  // Spawning, paced by depth.
  world.spawnT -= dt;
  if (world.spawnT <= 0) {
    world.spawnT = spawnInterval(s.depth) * (0.7 + world.rng() * 0.6);
    spawnFish(world, pickKind(world.rng, s.depth));
  }
  world.eelT -= dt;
  if (world.eelT <= 0) { world.eelT = 7 + world.rng() * 5; if (s.eels.length < 1 + s.depth) spawnEel(world); }
  world.junkT -= dt;
  if (world.junkT <= 0) { world.junkT = 9 + world.rng() * 6; if (s.junk.length < 3) spawnJunk(world); }

  // The black tide climbs from the floor; reaching the shallows costs a life.
  s.tideY -= tideSpeed(s.depth) * dt;
  s.tideWarn = s.tideY < 600;
  if (s.tideY <= 560) {
    s.message = 'THE BLACK TIDE TOOK YOU';
    s.messageT = 2;
    ev |= loseLife(world);
  }
  return ev;
}

function completeCatch(world, perfect) {
  const s = world.state;
  const f = s.hook.fish;
  if (!f) return;
  s.combo += 1;
  s.catches += 1;
  let pts = f.points;
  if (perfect) pts = Math.round(pts * 1.5);
  pts += Math.min(40, (s.combo - 1) * 5); // combo bonus
  s.score += pts;
  burst(world, s.diver.x, s.diver.y + 20, f.kind === 'koi' ? '#ffd60a' : '#7df9d8', f.kind === 'koi' ? 22 : 12);
  s.message = (perfect ? 'PERFECT REEL! +' : '+') + pts + (f.kind === 'koi' ? '  AURORA KOI!' : '');
  s.messageT = 1.8;
  if (s.catches % CATCHES_PER_DEPTH === 0) {
    s.depth += 1;
    s.deepest = Math.max(s.deepest, s.depth);
    s.message = 'DEPTH ' + s.depth + ' — DEEPER, FASTER, RICHER';
    s.messageT = 2.4;
    s.tideY = H + 40;
  }
}

export function startGame(world) {
  resetWorld(world);
  world.state.screen = 'play';
  world.state.started = true;
}
