// Aurora Angler — all drawing. Canvas 2D, glowing shapes, no images.
// The HUD is drawn on every screen: SCORE top-centre, lives top-left,
// DEPTH top-right, plus the tension meter while reeling.
import { W, H, SURFACE_Y, FLOOR_Y, FISH } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBackground(ctx, state, time) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#062a4d');
  g.addColorStop(0.35, '#073b5e');
  g.addColorStop(0.7, '#04263f');
  g.addColorStop(1, '#010d1c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Aurora bands drifting across the sky-water.
  ctx.save();
  ctx.globalAlpha = 0.5;
  const bands = ['#2affc4', '#7b2ff7', '#00c2ff'];
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    const baseY = 40 + i * 46;
    ctx.moveTo(0, baseY);
    for (let x = 0; x <= W; x += 64) {
      ctx.lineTo(x, baseY + Math.sin(x * 0.004 + time * 0.7 + i * 2.1) * 16);
    }
    ctx.lineTo(W, baseY + 26);
    ctx.lineTo(0, baseY + 26);
    ctx.closePath();
    ctx.fillStyle = bands[i];
    ctx.globalAlpha = 0.16 + 0.05 * Math.sin(time + i);
    ctx.fill();
  }
  ctx.restore();

  // God rays from the surface.
  ctx.save();
  ctx.globalAlpha = 0.07;
  ctx.fillStyle = '#bfefff';
  for (let i = 0; i < 5; i++) {
    const x = 140 + i * 240 + Math.sin(time * 0.3 + i) * 30;
    ctx.beginPath();
    ctx.moveTo(x, SURFACE_Y);
    ctx.lineTo(x + 70, SURFACE_Y);
    ctx.lineTo(x + 190, H);
    ctx.lineTo(x + 60, H);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Surface line and shimmer.
  ctx.fillStyle = '#9be8ff';
  ctx.fillRect(0, SURFACE_Y - 2, W, 3);
  ctx.fillStyle = 'rgba(155,232,255,0.35)';
  for (let i = 0; i < 24; i++) {
    const x = ((i * 173 + time * 40) % (W + 80)) - 40;
    ctx.fillRect(x, SURFACE_Y + 4 + (i % 3) * 5, 34, 2);
  }

  // Sandy floor with pebbles and glowing kelp.
  ctx.fillStyle = '#0a2f26';
  ctx.fillRect(0, FLOOR_Y - 14, W, H - FLOOR_Y + 14);
  ctx.fillStyle = '#123f31';
  for (let i = 0; i < 30; i++) {
    const x = (i * 97 + 31) % W;
    ctx.beginPath();
    ctx.arc(x, FLOOR_Y - 8, 5 + (i % 4), 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 9; i++) {
    const x = 60 + i * 140;
    const sway = Math.sin(time * 1.1 + i * 1.7) * 10;
    ctx.strokeStyle = i % 2 ? '#1fbf7a' : '#2affc4';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(x, FLOOR_Y - 12);
    ctx.quadraticCurveTo(x + sway, FLOOR_Y - 70, x + sway * 1.6, FLOOR_Y - 120 - (i % 3) * 18);
    ctx.stroke();
  }
}

function drawBubbles(ctx, state) {
  ctx.save();
  ctx.strokeStyle = 'rgba(190,240,255,0.55)';
  ctx.lineWidth = 1.5;
  for (const b of state.bubbles) {
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawFish(ctx, f) {
  const def = FISH[f.kind];
  const s = f.size;
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(f.dir, 1);
  ctx.shadowColor = def.glow;
  ctx.shadowBlur = 18;
  // Tail.
  ctx.fillStyle = def.color;
  ctx.beginPath();
  ctx.moveTo(-s * 0.8, 0);
  ctx.lineTo(-s * 1.5, -s * 0.55);
  ctx.lineTo(-s * 1.5, s * 0.55);
  ctx.closePath();
  ctx.fill();
  // Body.
  ctx.beginPath();
  ctx.ellipse(0, 0, s, s * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  // Belly stripe and eye.
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath();
  ctx.ellipse(0, s * 0.18, s * 0.7, s * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#062a4d';
  ctx.beginPath();
  ctx.arc(s * 0.55, -s * 0.12, Math.max(2.5, s * 0.12), 0, Math.PI * 2);
  ctx.fill();
  if (f.kind === 'koi') {
    ctx.strokeStyle = '#fff3b0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 1.05, s * 0.62, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (f.kind === 'lantern') {
    ctx.fillStyle = '#fff8c9';
    ctx.beginPath();
    ctx.arc(s * 0.95, s * 0.3, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // Name tag for the rare koi so the player notices it.
  if (f.kind === 'koi') {
    ctx.save();
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd60a';
    ctx.fillText('AURORA KOI  ★150', f.x, f.y - f.size - 12);
    ctx.restore();
  }
}

function drawEel(ctx, e, time) {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.strokeStyle = '#ff5d5d';
  ctx.shadowColor = '#ff2222';
  ctx.shadowBlur = 14;
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = -3; i <= 3; i++) {
    const x = i * (e.size / 3);
    const y = Math.sin(e.phase + i * 0.9) * 12;
    if (i === -3) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffd60a';
  const hx = (e.dir > 0 ? 1 : -1) * (e.size / 2 + 6);
  ctx.beginPath();
  ctx.arc(hx, Math.sin(e.phase + 2.7) * 12, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawJunk(ctx, j) {
  ctx.save();
  ctx.translate(j.x, j.y);
  ctx.rotate(j.angle);
  ctx.fillStyle = '#8a6d4b';
  ctx.strokeStyle = '#5d4630';
  ctx.lineWidth = 3;
  const s = j.size;
  ctx.fillRect(-s / 2, -s / 2, s, s * 0.8);
  ctx.strokeRect(-s / 2, -s / 2, s, s * 0.8);
  ctx.strokeStyle = '#ff5d5d';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-s / 2, -s / 2);
  ctx.lineTo(s / 2, s * 0.3);
  ctx.moveTo(s / 2, -s / 2);
  ctx.lineTo(-s / 2, s * 0.3);
  ctx.stroke();
  ctx.restore();
}

function drawDiver(ctx, state, time) {
  const d = state.diver;
  const bob = Math.sin(time * 2.2) * 3;
  const hurt = state.hurtT > 0 && Math.floor(time * 12) % 2 === 0;
  ctx.save();
  ctx.translate(d.x, d.y + bob);
  if (hurt) ctx.globalAlpha = 0.45;
  // Legs kicking.
  ctx.strokeStyle = '#ffb703';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  const kick = Math.sin(time * 9) * 9;
  ctx.beginPath();
  ctx.moveTo(-6, 26);
  ctx.lineTo(-14, 40 + kick);
  ctx.moveTo(6, 26);
  ctx.lineTo(14, 40 - kick);
  ctx.stroke();
  // Body (wetsuit).
  ctx.fillStyle = '#ff8c42';
  roundRect(ctx, -17, 2, 34, 28, 10);
  ctx.fill();
  // Tank.
  ctx.fillStyle = '#c0c8d0';
  roundRect(ctx, -24, 4, 8, 24, 4);
  ctx.fill();
  // Helmet with glowing lamp.
  ctx.fillStyle = '#e8f4ff';
  ctx.beginPath();
  ctx.arc(0, -12, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#062a4d';
  ctx.beginPath();
  ctx.arc(4, -12, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe66d';
  ctx.beginPath();
  ctx.arc(0, -30, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,230,109,0.25)';
  ctx.beginPath();
  ctx.moveTo(-8, -26);
  ctx.lineTo(8, -26);
  ctx.lineTo(34, 60);
  ctx.lineTo(-34, 60);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawHookLine(ctx, state) {
  const d = state.diver;
  const h = state.hook;
  if (h.mode === 'idle') return;
  ctx.save();
  ctx.strokeStyle = '#e8f4ff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(d.x, d.y + 8);
  ctx.lineTo(h.x, h.y);
  ctx.stroke();
  // Hook.
  ctx.strokeStyle = '#ffd60a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(h.x, h.y + 4, 7, 0.3, Math.PI * 0.9);
  ctx.stroke();
  // The catch rides on the hook.
  if (h.fish) {
    const f = h.fish;
    ctx.save();
    ctx.translate(h.x, h.y + 16);
    ctx.rotate(Math.sin(state.time * 6) * 0.25);
    const s = f.size * 0.8;
    ctx.fillStyle = FISH[f.kind].color;
    ctx.beginPath();
    ctx.ellipse(0, 0, s, s * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  if (h.junk) {
    ctx.save();
    ctx.translate(h.x, h.y + 16);
    ctx.fillStyle = '#8a6d4b';
    ctx.fillRect(-10, -8, 20, 16);
    ctx.restore();
  }
  ctx.restore();
}

function drawTide(ctx, state) {
  if (state.tideY > H) return;
  const g = ctx.createLinearGradient(0, state.tideY, 0, H);
  g.addColorStop(0, 'rgba(10,0,20,0)');
  g.addColorStop(0.25, 'rgba(10,0,20,0.82)');
  g.addColorStop(1, 'rgba(5,0,12,0.96)');
  ctx.fillStyle = g;
  ctx.fillRect(0, state.tideY, W, H - state.tideY);
  ctx.fillStyle = state.tideWarn ? '#ff5d5d' : '#b5179e';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.tideWarn ? '▲  BLACK TIDE RISING — REEL UP!  ▲' : 'BLACK TIDE', W / 2, state.tideY + 26);
  // Wavy top edge.
  ctx.strokeStyle = '#b5179e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 32) {
    const y = state.tideY + Math.sin(x * 0.02 + state.time * 3) * 5;
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

function drawParticles(ctx, state) {
  ctx.save();
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life * 1.6);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawHUD(ctx, state) {
  // Top bar backing.
  ctx.fillStyle = 'rgba(1,13,28,0.55)';
  ctx.fillRect(0, 0, W, 52);
  // Lives top-left.
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  let hearts = '';
  for (let i = 0; i < 3; i++) hearts += i < state.lives ? '♥' : '♡';
  ctx.fillStyle = '#ff5d7a';
  ctx.fillText(hearts, 18, 28);
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = '#9be8ff';
  ctx.fillText('LIVES', 18, 46);
  // Score top-centre.
  ctx.textAlign = 'center';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('SCORE ' + state.score, W / 2, 26);
  if (state.combo > 1) {
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillStyle = '#ffd60a';
    ctx.fillText('COMBO ×' + state.combo, W / 2, 46);
  }
  // Depth top-right.
  ctx.textAlign = 'right';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillStyle = '#7df9d8';
  ctx.fillText('DEPTH ' + state.depth, W - 18, 26);
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = '#9be8ff';
  ctx.fillText('BEST ' + Math.max(state.best, state.score), W - 18, 46);
  ctx.textBaseline = 'alphabetic';

  // Tension meter while reeling with a catch.
  if (state.hook.mode === 'reeling' && state.hook.fish) {
    const mw = 420, mh = 26, mx = (W - mw) / 2, my = H - 64;
    ctx.fillStyle = 'rgba(1,13,28,0.7)';
    roundRect(ctx, mx - 10, my - 26, mw + 20, mh + 40, 10);
    ctx.fill();
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('TENSION — press SPACE in the GREEN for a PERFECT REEL', W / 2, my - 8);
    // Zones: red edges, green middle.
    ctx.fillStyle = '#ff3b30';
    ctx.fillRect(mx, my, mw * 0.12, mh);
    ctx.fillRect(mx + mw * 0.88, my, mw * 0.12, mh);
    ctx.fillStyle = '#ffd60a';
    ctx.fillRect(mx + mw * 0.12, my, mw * 0.18, mh);
    ctx.fillRect(mx + mw * 0.7, my, mw * 0.18, mh);
    ctx.fillStyle = '#2affc4';
    ctx.fillRect(mx + mw * 0.3, my, mw * 0.4, mh);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    const nx = mx + state.tension * mw;
    ctx.beginPath();
    ctx.moveTo(nx, my - 5);
    ctx.lineTo(nx, my + mh + 5);
    ctx.stroke();
  }

  // Centre message.
  if (state.messageT > 0 && state.message) {
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd60a';
    ctx.shadowColor = '#000';
    ctx.shadowBlur = 8;
    ctx.fillText(state.message, W / 2, 100);
    ctx.shadowBlur = 0;
  }
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(1,13,28,0.62)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#7df9d8';
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.shadowColor = '#2affc4';
  ctx.shadowBlur = 30;
  ctx.fillText('AURORA ANGLER', W / 2, 210);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffd60a';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('Dive the glowing sea. Hook the light. Dodge the dark.', W / 2, 258);
  ctx.fillStyle = '#ffffff';
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText('← →  or  A / D  — swim      •      Mouse — steer the diver', W / 2, 330);
  ctx.fillText('SPACE or CLICK — cast the line, steer the hook, lock the reel in the GREEN', W / 2, 366);
  ctx.fillText('Golden Aurora Koi ★150  •  Rusted junk costs a life  •  Spike eels bite', W / 2, 402);
  ctx.fillText('The black tide rises every Depth — deeper fish are worth more!', W / 2, 438);
  const blink = Math.floor(state.time * 2) % 2 === 0;
  if (blink) {
    ctx.fillStyle = '#2affc4';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText('PRESS ENTER OR CLICK TO START', W / 2, 520);
  }
}

function drawOver(ctx, state) {
  ctx.fillStyle = 'rgba(1,5,12,0.72)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff5d7a';
  ctx.font = 'bold 80px system-ui, sans-serif';
  ctx.shadowColor = '#ff2222';
  ctx.shadowBlur = 26;
  ctx.fillText('GAME OVER', W / 2, 220);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText('FINAL SCORE  ' + state.score, W / 2, 300);
  ctx.fillStyle = '#ffd60a';
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.fillText('BEST  ' + Math.max(state.best, state.score) + '      DEEPEST DEPTH  ' + state.deepest, W / 2, 356);
  ctx.fillStyle = '#9be8ff';
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText(state.catches + ' fish caught  •  ' + state.casts + ' casts', W / 2, 400);
  const blink = Math.floor(state.time * 2) % 2 === 0;
  if (blink) {
    ctx.fillStyle = '#2affc4';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText('PRESS R TO RESTART', W / 2, 480);
  }
}

export function draw(ctx, state) {
  drawBackground(ctx, state, state.time);
  drawBubbles(ctx, state);
  for (const f of state.fish) drawFish(ctx, f);
  for (const j of state.junk) drawJunk(ctx, j);
  for (const e of state.eels) drawEel(ctx, e, state.time);
  drawTide(ctx, state);
  drawParticles(ctx, state);
  drawDiver(ctx, state, state.time);
  drawHookLine(ctx, state);
  if (state.flash > 0) {
    ctx.fillStyle = 'rgba(255,40,40,' + Math.min(0.35, state.flash) + ')';
    ctx.fillRect(0, 0, W, H);
  }
  drawHUD(ctx, state);
  if (state.screen === 'title') drawTitle(ctx, state);
  if (state.screen === 'over') drawOver(ctx, state);
}
