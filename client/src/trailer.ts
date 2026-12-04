// Trailer director (/?trailer, recorded by tools/trailer.ts). Drives the real client and a stepped server room
// through a scripted cut: logo slam, Star Wars recede, a wide battle, zoom to your keep as the console slides in,
// muster/select/attack, then hard cuts through a three-way mine fight, the warlord, the Blight closing in, a
// countdown punch-in, the crowning, and the logo again.
import { MAP, origin, SW, SH } from '../../shared/map';
import { MATCH } from '../../shared/defs';
import { S, W, H, TOP, BOT, VY } from './state';
import { img } from './assets';
import { screenArt, drawWorld, drawn } from './render';
import { drawHud } from './hud';
import { drawEnd } from './menus';
import { drawSkirmish } from './skirmish';
import { setView, tickView, toCanvas } from './view';
import { text, BONE, GOLD, INK, DIM } from './text';

const FPS = 60;
let T = 0, ticks = 0, K = 0, endT = -1, started = false;
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (v: number) => { v = clamp(v); return v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2; };
const easeIn = (v: number) => clamp(v) ** 3, easeOut = (v: number) => 1 - (1 - clamp(v)) ** 3;
const seg = (a: number, b: number) => clamp((T - a) / (b - a));

// ---------- server round trips ----------
let waiting: ((m: any) => void) | null = null;
S.net.on(m => { if (m.t === 'tack' && waiting) { const w = waiting; waiting = null; w(m); } });
const ask = (m: any) => new Promise<any>(res => { waiting = res; S.net.send(m); });
async function stage(k: string, preroll = 0) {
  const r = await ask({ t: 'tscene', k });
  if (preroll) { await ask({ t: 'tstep', n: preroll }); ticks += 0; }
  return r.info ?? {};
}

// ---------- fake cursor ----------
const cur = { x: W / 2, y: VY + 220, on: false, fx: [] as { x: number; y: number; t: number; c: string }[] };
let path: { x0: number; y0: number; x1: number; y1: number; t0: number; t1: number } | null = null;
const moveTo = (x: number, y: number, dur: number) => { path = { x0: cur.x, y0: cur.y, x1: x, y1: y, t0: T, t1: T + dur }; };
function tickCursor() {
  if (path) { const k = ease((T - path.t0) / (path.t1 - path.t0)); cur.x = path.x0 + (path.x1 - path.x0) * k; cur.y = path.y0 + (path.y1 - path.y0) * k; if (k >= 1) path = null; }
  S.mouse.x = cur.x; S.mouse.y = cur.y;
}
const click = (c = GOLD) => cur.fx.push({ x: cur.x, y: cur.y, t: T, c });
const ARROW = ['X.........', 'XX........', 'XOX.......', 'XOOX......', 'XOOOX.....', 'XOOOOX....', 'XOOOOOX...', 'XOOOOOOX..', 'XOOOOXXXX.', 'XOOXOX....', 'XOX.XOX...', 'XX..XOX...', 'X....XOX..', '.....XX...'];
function drawCursor(ctx: CanvasRenderingContext2D) {
  for (const f of cur.fx) { const a = (T - f.t) / 0.35; if (a > 1) continue; ctx.strokeStyle = f.c; ctx.globalAlpha = 1 - a; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(Math.round(f.x) + 0.5, Math.round(f.y) + 0.5, 3 + a * 12, 2 + a * 7, 0, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
  if (!cur.on) return;
  const x0 = Math.round(cur.x), y0 = Math.round(cur.y);
  ARROW.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === '.') return; ctx.fillStyle = ch === 'X' ? INK : BONE; ctx.fillRect(x0 + x, y0 + y, 1, 1); }));
}

// ---------- shots ----------
type Cue = { t: number; fn: () => void | Promise<void>; done?: boolean };
const own = () => S.net.view(0.1).squads.filter(s => s.owner === S.you);
const bust = (i: number) => ({ x: 92 + i * 44 + 24, y: H - BOT + 22 });
let hudK = 0, flash = 0, flashT = -9, swipeT = -9, zoomT = -9, strikes = 0;
const cues: Cue[] = [
  { t: 0, fn: async () => { const i = await stage('battle'); K = i.camera; setView(3, { camera: K }); S.zoomAnim = null; } },
  { t: 11.4, fn: async () => { await stage('base'); (S as any).zoomDur = 1.7; setView(1, { camera: K }); } },
  { t: 14.0, fn: () => { cur.on = true; cur.x = W / 2 + 60; cur.y = VY + 250; moveTo(bust(2).x, bust(2).y, 0.55); } },
  { t: 14.7, fn: () => { click(); (S as any).muster(2); moveTo(bust(0).x, bust(0).y, 0.4); } },
  { t: 15.3, fn: () => { click(); (S as any).muster(0); moveTo(bust(1).x, bust(1).y, 0.35); } },
  { t: 15.85, fn: () => { click(); (S as any).muster(1); moveTo(W / 2, VY + 200, 0.5); } },
  { t: 17.0, fn: () => { const b = boxOf(); moveTo(b.x0, b.y0, 0.4); } },
  { t: 17.45, fn: () => { S.mouse.drag = { x: cur.x, y: cur.y }; const b = boxOf(); moveTo(b.x1, b.y1, 0.6); } },
  { t: 18.1, fn: () => { S.mouse.drag = null; S.sel.clear(); for (const d of drawn) if (d.owner === S.you) S.sel.add(d.id); } },
  { t: 18.3, fn: () => { const c = camp(); if (c) { const p = toCanvas(c.x, c.y); moveTo(p.x, p.y - 4, 0.45); } } },
  { t: 18.85, fn: () => { const c = camp(); click('#ec6960'); if (c) { S.net.cmd({ k: 'order', ids: [...S.sel], target: c.id }); S.pops.push({ x: c.x, y: c.y, text: 'ATTACK!', color: '#ec6960', t: (performance.now() - S.t0) / 1000 }); } } },
  { t: 20.3, fn: async () => { cur.on = false; S.sel.clear(); const i = await stage('mine', 50); setView(1, { camera: i.camera }); S.zoomAnim = null; for (const id of i.ids ?? []) S.sel.add(id); } },
  { t: 27.3, fn: async () => { S.sel.clear(); const i = await stage('warlord', 50); setView(1, { camera: i.camera }); S.zoomAnim = null; } },
  { t: 33.3, fn: async () => { const i = await stage('blight', 20); setView(1, { camera: i.camera }); S.zoomAnim = null; } },
  { t: 40.5, fn: async () => { await stage('final'); } },
];
function boxOf() {
  const pts = own().map(s => toCanvas(s.x, s.y));
  if (!pts.length) return { x0: W / 2 - 60, y0: VY + 120, x1: W / 2 + 60, y1: VY + 220 };
  return { x0: Math.min(...pts.map(p => p.x)) - 26, y0: Math.min(...pts.map(p => p.y)) - 26, x1: Math.max(...pts.map(p => p.x)) + 26, y1: Math.max(...pts.map(p => p.y)) + 18 };
}
const camp = () => S.net.view(0.1).squads.filter(s => s.bandit).map(s => ({ ...s, d: Math.hypot(s.x - (origin(K).x + SW / 2), s.y - (origin(K).y + SH / 2)) })).filter(s => Math.floor(s.y / SH) * 8 + Math.floor(s.x / SW) === K).sort((a, b) => a.d - b.d)[0];

// ---------- recorder entry points ----------
(window as any).__trailerStart = async () => {
  (S as any).trailer = true; S.opts.colours = 'relative'; S.opts.prompts = false;
  const startP = new Promise<void>(res => S.net.on(m => { if (m.t === 'start') res(); }));
  S.net.send({ t: 'trailer', name: 'THE PALE MARGRAVE' }); await startP;
  await ask({ t: 'tstep', n: 6 }); started = true;
};
(window as any).__trailerFrame = async () => {
  T += 1 / FPS;
  for (const c of cues) if (!c.done && T >= c.t) { c.done = true; await c.fn(); }
  // keep the room's clock in step with the film (it stops once the march ends)
  const want = Math.floor(T * MATCH.tick) - ticks;
  if (want > 0) { ticks += want; if (S.meta?.phase !== 'ended') await ask({ t: 'tstep', n: want }); }
  (window as any).__vframe(1000 / FPS);
  return { png: (window as any).__buf.toDataURL('image/png'), done: T >= END };
};
let END = 70;

// ---------- drawing ----------
const tmp = document.createElement('canvas'); tmp.width = W; tmp.height = H; const tctx = tmp.getContext('2d')!;
const hudCv = document.createElement('canvas'); hudCv.width = W; hudCv.height = H; const hctx = hudCv.getContext('2d')!;
function stars(ctx: CanvasRenderingContext2D, a: number) {
  if (a <= 0) return; ctx.globalAlpha = a;
  for (let i = 0; i < 90; i++) { const h = (n: number) => ((Math.imul(i * 7919 + n, 2654435761) >>> 0) % 10007) / 10007; const tw = (Math.sin(T * 3 + i) + 1) / 2;
    ctx.fillStyle = h(3) < 0.15 ? GOLD : BONE; ctx.globalAlpha = a * (0.35 + tw * 0.65); ctx.fillRect(Math.floor(h(1) * W), Math.floor(VY + h(2) * SH), 1, 1); }
  ctx.globalAlpha = 1;
}
function logo(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number, a = 1, gleam = -1) {
  const L = img.logo, w = Math.max(1, Math.round(L.width * s)), h = Math.max(1, Math.round(L.height * s));
  tctx.clearRect(0, 0, W, H); tctx.imageSmoothingEnabled = false; tctx.drawImage(L, 0, 0, L.width, L.height, 0, 0, w, h);
  if (gleam >= 0) { tctx.globalCompositeOperation = 'source-atop'; tctx.fillStyle = 'rgba(255,244,210,.55)'; const gx = -40 + gleam * (w + 80); tctx.beginPath(); tctx.moveTo(gx, 0); tctx.lineTo(gx + 14, 0); tctx.lineTo(gx + 14 - h * 0.5, h); tctx.lineTo(gx - h * 0.5, h); tctx.fill(); tctx.globalCompositeOperation = 'source-over'; }
  ctx.globalAlpha = a; ctx.drawImage(tmp, 0, 0, w, h, Math.round(cx - w / 2), Math.round(cy - h / 2), w, h); ctx.globalAlpha = 1;
}
const black = (ctx: CanvasRenderingContext2D, a: number) => { if (a <= 0) return; ctx.fillStyle = `rgba(0,0,0,${clamp(a)})`; ctx.fillRect(0, 0, W, H); };
const white = (ctx: CanvasRenderingContext2D, a: number) => { if (a <= 0) return; ctx.fillStyle = `rgba(255,246,222,${clamp(a)})`; ctx.fillRect(0, 0, W, H); };
function menuBack(ctx: CanvasRenderingContext2D) {
  ctx.drawImage(screenArt(27), 0, VY); ctx.fillStyle = 'rgba(14,11,9,.74)'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, TOP); ctx.fillRect(0, H - BOT, W, BOT); drawSkirmish(ctx);
}
function game(ctx: CanvasRenderingContext2D, dt: number) {
  if (!S.meta) return;
  if (S.flick.t < 1) S.flick.t = Math.min(1, S.flick.t + dt / 0.15);
  tickView(dt);
  const view = S.net.view(0.1);
  { const o = origin(S.camera); (S as any).ownFightHere = view.squads.some(s => s.owner === S.you && s.fighting && s.x >= o.x && s.x < o.x + SW && s.y >= o.y && s.y < o.y + SH); }
  drawWorld(ctx, view.squads, view.time);
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, TOP); ctx.fillRect(0, H - BOT, W, BOT);
  if (hudK > 0) {
    hctx.clearRect(0, 0, W, H); drawHud(hctx, view.squads);
    const k = easeOut(hudK);
    ctx.drawImage(hudCv, 0, 0, W, TOP, 0, Math.round(-(1 - k) * TOP), W, TOP);
    ctx.drawImage(hudCv, 0, H - BOT, W, BOT, 0, H - BOT + Math.round((1 - k) * BOT), W, BOT);
  }
  // strike on the beat when our troops are in the thick of it
  if (T > 21 && T < 33 && strikes < 4) {
    const C = MATCH.strikeCycle, st = S.net.serverNow(), ph = ((st % C) + C) % C;
    if ((ph < 0.03 || ph > C - 0.02) && (S as any).ownFightHere) { (S as any).strikeHit(); strikes++; }
  }
}
function swipe(ctx: CanvasRenderingContext2D, t0: number) {
  // a black blade sweeps across, then pulls away
  const a = (T - t0) / 0.6; if (a < 0 || a > 1) return;
  const x0 = a < 0.5 ? -W * 0.2 : (ease((a - 0.5) * 2)) * W * 1.25 - W * 0.05, x1 = a < 0.5 ? ease(a * 2) * W * 1.25 : W * 1.3;
  ctx.fillStyle = '#000'; ctx.beginPath(); ctx.moveTo(x0, 0); ctx.lineTo(x1, 0); ctx.lineTo(x1 - 60, H); ctx.lineTo(x0 - 60, H); ctx.fill();
  ctx.fillStyle = GOLD; ctx.fillRect(Math.round(x1 - 1), 0, 1, 1); ctx.beginPath(); ctx.moveTo(x1, 0); ctx.lineTo(x1 + 2, 0); ctx.lineTo(x1 - 58, H); ctx.lineTo(x1 - 60, H); ctx.fill();
}
function punch(ctx: CanvasRenderingContext2D, cx: number, cy: number, z: number, ty: number, shake: number) {
  tctx.clearRect(0, 0, W, H); tctx.drawImage(ctx.canvas, 0, 0);
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  const sx = Math.round((Math.random() - .5) * 2 * shake), sy = Math.round((Math.random() - .5) * 2 * shake);
  ctx.save(); ctx.translate(Math.round(W / 2 + sx), Math.round(ty + sy)); ctx.scale(z, z); ctx.translate(-cx, -cy); ctx.drawImage(tmp, 0, 0); ctx.restore();
  // only the console bar comes along; the world below sinks into black
  const bot = Math.round(ty + sy + (TOP - cy) * z); ctx.fillStyle = `rgba(0,0,0,${clamp((z - 1) / 1.5)})`; ctx.fillRect(0, bot, W, H - bot); ctx.fillRect(0, 0, W, Math.max(0, Math.round(ty + sy - cy * z)));
}

export function trailerDraw(ctx: CanvasRenderingContext2D, dt: number) {
  if (!started) return;
  tickCursor();
  if (T < 6.2) {
    // ---- intro: menu painting, logo slams in, gleams, then recedes into the dark
    menuBack(ctx);
    black(ctx, 1 - seg(0, 0.8) + seg(3.6, 5.2));
    stars(ctx, seg(4.0, 5.4) * (1 - seg(5.6, 6.2)));
    const fall = seg(0.8, 1.35), recede = easeIn(seg(3.6, 5.9));
    if (T >= 0.8) {
      const s = (T < 1.35 ? 1 + (1 - fall * fall) * 2.2 : 1) * (1 - recede * 0.985), shake = T > 1.35 && T < 1.7 ? Math.round((Math.random() - .5) * 6 * (1 - seg(1.35, 1.7))) : 0;
      logo(ctx, W / 2 + shake, H / 2 - 10 - recede * 30 + shake, s, T < 1.35 ? fall : 1 - seg(5.5, 5.9), T > 2.2 && T < 3.1 ? seg(2.2, 3.1) : -1);
    }
    white(ctx, 0.7 * (1 - seg(1.35, 1.6)) * (T >= 1.35 ? 1 : 0));
    if (T > 5.6) { game(ctx, dt); black(ctx, 1 - seg(5.6, 6.8)); }
    return;
  }
  if (endT < 0 && S.meta?.phase === 'ended') { endT = T; END = T + 10.6; }
  // ---- the game
  if (T >= 12.6 && T < 14) hudK = seg(12.6, 13.6);
  if (T >= 14) hudK = 1;
  game(ctx, dt);
  if (T < 6.8) black(ctx, 1 - seg(5.6, 6.8));
  // timer punch-in: from the Blight shot into the clock, shaking harder each second
  if (T >= 40.5 && endT < 0) {
    const z = 1 + ease(seg(40.5, 41.3)) * 4, left = (S.meta?.len ?? 900) - (S.meta?.time ?? 0);
    punch(ctx, W / 2, 8, z, 8 + ease(seg(40.5, 41.3)) * (H / 2 - 8), Math.max(0, 7 - left) * 0.9 * seg(40.5, 41.3));
  }
  if (endT >= 0) {
    // the crowning
    if (T - endT < 0.15) { white(ctx, 1); return; }
    drawEnd(ctx); white(ctx, 1 - seg(endT + 0.15, endT + 0.9));
    if (T > endT + 5) { swipe(ctx, endT + 5); }
    if (T > endT + 5.3) {
      // ---- outro: the logo again, and the invitation
      menuBack(ctx);
      logo(ctx, W / 2, H / 2 - 24, 1, seg(endT + 5.3, endT + 5.8), T > endT + 6.2 && T < endT + 7.1 ? seg(endT + 6.2, endT + 7.1) : -1);
      const a = seg(endT + 6.6, endT + 7.3);
      if (a > 0) { ctx.globalAlpha = a; text(ctx, 'READY TO PLAY', W / 2, H / 2 + 22 + Math.round((1 - easeOut(a)) * 6), { align: 'center', color: BONE, outline: INK, scale: 2 }); ctx.globalAlpha = 1; }
      swipe(ctx, endT + 5);
      black(ctx, seg(END - 1, END));
    }
    return;
  }
  // cuts
  for (const c of [20.0, 27.0, 33.0]) swipe(ctx, c);
  if (T >= 40.35 && T < 40.65) white(ctx, 1 - Math.abs(T - 40.5) / 0.15);
  drawCursor(ctx);
  void DIM; void MAP;
}
