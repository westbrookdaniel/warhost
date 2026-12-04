// Trailer director (/?trailer, recorded by tools/trailer.ts). Drives the real client and a stepped server room
// through a scripted cut, one screen at a time: close in on your keep (no console) to muster/select/attack, then
// dithered caption wipes into taking the Baron's mine (the camera pulls back and the console slides in as the
// fighting starts), the warlord, a field the Blight swallows, and the last seconds at the Crown; then the logo
// and PLAY NOW. The score darkens and adds a layer at every cut; sound renders offline on the film's clock.
import { MATCH } from '../../shared/defs';
import { N, origin, SW, SH } from '../../shared/map';
import { S, W, H, TOP, BOT, VY } from './state';
import { img } from './assets';
import { screenArt, drawWorld, drawn } from './render';
import { drawHud } from './hud';
import { drawSkirmish } from './skirmish';
import { setView, tickView, toCanvas } from './view';
import { text, BONE, GOLD, INK } from './text';
import { useOfflineAudio, renderOfflineAudio, trailerScore, sfxDrum, sfxBoom, sfxHorn, sfxOrder, sfxMuster } from './audio';

const FPS = 60, AUDIO_S = 80;
let T = 0, ticks = 0, K = 0, endT = -1, started = false, END = 75;
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (v: number) => { v = clamp(v); return v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2; };
const easeOut = (v: number) => 1 - (1 - clamp(v)) ** 3;
const seg = (a: number, b: number) => clamp((T - a) / (b - a));

// ---------- server round trips ----------
let waiting: ((m: any) => void) | null = null;
S.net.on(m => { if (m.t === 'tack' && waiting) { const w = waiting; waiting = null; w(m); } });
const ask = (m: any) => new Promise<any>(res => { waiting = res; S.net.send(m); });
async function stage(k: string, preroll = 0) {
  const r = await ask({ t: 'tscene', k });
  if (preroll) await ask({ t: 'tstep', n: preroll });
  return r.info ?? {};
}

// ---------- fake cursor ----------
const cur = { x: W / 2, y: VY + 220, on: false, fx: [] as { x: number; y: number; t: number; c: string }[] };
let path: { x0: number; y0: number; x1: number; y1: number; t0: number; t1: number } | null = null;
const moveTo = (x: number, y: number, dur: number) => { path = { x0: cur.x, y0: cur.y, x1: x, y1: y, t0: T, t1: T + dur }; };
function tickCursor() {
  if (path) { const k = ease((T - path.t0) / (path.t1 - path.t0)); cur.x = path.x0 + (path.x1 - path.x0) * k; cur.y = path.y0 + (path.y1 - path.y0) * k; if (k >= 1) path = null; }
  if (cur.on) { S.mouse.x = cur.x; S.mouse.y = cur.y; } else { S.mouse.x = -99; S.mouse.y = -99; }
}
const click = (c = GOLD) => cur.fx.push({ x: cur.x, y: cur.y, t: T, c });
const ARROW = ['X.........', 'XX........', 'XOX.......', 'XOOX......', 'XOOOX.....', 'XOOOOX....', 'XOOOOOX...', 'XOOOOOOX..', 'XOOOOXXXX.', 'XOOXOX....', 'XOX.XOX...', 'XX..XOX...', 'X....XOX..', '.....XX...'];
function drawCursor(ctx: CanvasRenderingContext2D) {
  for (const f0 of cur.fx) { const a = (T - f0.t) / 0.35; if (a > 1) continue; const f = { ...f0, ...Z(f0) }; ctx.strokeStyle = f.c; ctx.globalAlpha = 1 - a; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(Math.round(f.x) + 0.5, Math.round(f.y) + 0.5, 3 + a * 12, 2 + a * 7, 0, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
  if (!cur.on) return;
  const zp = Z(cur), x0 = Math.round(zp.x), y0 = Math.round(zp.y);
  ARROW.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === '.') return; ctx.fillStyle = ch === 'X' ? INK : BONE; ctx.fillRect(x0 + x, y0 + y, 1, 1); }));
}

// ---------- the cut ----------
const own = () => S.net.view(0.1).squads.filter(s => s.owner === S.you);
const bust = (i: number) => ({ x: 92 + i * 44 + 24, y: H - BOT + 22 });
const nowS = () => (performance.now() - S.t0) / 1000;
// cuts are decided by what happens on screen: wipe out at a, caption, wipe in; scenes start when the wipe clears
const CUTS = [{ a: 1e9, text: 'SEIZE THE MINES' }, { a: 1e9, text: 'HUNT THE WARLORD' }, { a: 1e9, text: 'OUTLAST THE BLIGHT' }, { a: 1e9, text: 'EARN THE GLORY' }];
const WIPE = 0.7, HOLD = 1.5, IN = (i: number) => CUTS[i].a + WIPE + HOLD + WIPE;
const cutAt = (i: number, t: number) => { if (CUTS[i].a > 1e8) CUTS[i].a = t; };
let strikePlan: string[] = [], burnT = -1, scene = 'base', pullT = -1, doneT = -1, campGone = -1, capT = -1, wlGone = -1;
// close framing: zoom about a world-canvas point that drifts to keep the action in shot; eased back to 1 in the mine fight
let zoom = 1.32, zc = { x: W / 2, y: VY + SH / 2 };
const Z = (p: { x: number; y: number }) => ({ x: zc.x + (p.x - zc.x) * zoom, y: zc.y + (p.y - zc.y) * zoom });
const unZ = (p: { x: number; y: number }) => ({ x: zc.x + (p.x - zc.x) / zoom, y: zc.y + (p.y - zc.y) / zoom });
function frame(target: { x: number; y: number }[], k = 0.05) {
  if (!target.length || zoom <= 1.001) return;
  const cx = target.reduce((a, p) => a + p.x, 0) / target.length, cy = target.reduce((a, p) => a + p.y, 0) / target.length;
  const lo = VY / (1 - 1 / zoom), hi = (VY + SH - H / zoom) / (1 - 1 / zoom);
  zc.x += (Math.max(W * 0.3, Math.min(W * 0.7, cx)) - zc.x) * k; zc.y += (Math.max(lo, Math.min(hi, cy)) - zc.y) * k;
}
const into = async (k: string, preroll: number, plan: string[]) => {
  S.sel.clear(); cur.on = false; const i = await stage(k, preroll); scene = k;
  setView(1, { camera: i.camera }); S.zoomAnim = null; for (const id of i.ids ?? []) S.sel.add(id); strikePlan = plan;
};
// armies hold their ground for a breath after each cut, then the orders go out
const go = () => stage('go');
type DCue = { t: () => number; fn: () => void | Promise<void>; done?: boolean };
const at = (t: number | (() => number), fn: () => void | Promise<void>): DCue => ({ t: typeof t === 'number' ? () => t : t, fn });
const cues: DCue[] = [
  at(0, async () => { const i = await stage('base'); K = i.camera; setView(1, { camera: K }); S.zoomAnim = null; const k = S.meta?.me?.keep; if (k) { const o = origin(K); zc = { x: k.x - o.x + 110, y: VY + k.y - o.y + 60 }; } }),
  at(1.2, () => { (S as any).muster(2); }),
  at(1.65, () => { (S as any).muster(0); }),
  at(2.1, () => { (S as any).muster(5); }),
  at(3.3, () => { cur.on = true; const p = unZ({ x: W / 2 + 120, y: H - 60 }); cur.x = p.x; cur.y = p.y; const b = boxOf(); moveTo(b.x0, b.y0, 0.5); }),
  at(3.9, () => { S.mouse.drag = { x: cur.x, y: cur.y }; const b = boxOf(); moveTo(b.x1, b.y1, 0.65); }),
  at(4.6, () => { S.mouse.drag = null; S.sel.clear(); for (const d of drawn) if (d.owner === S.you) S.sel.add(d.id); sfxOrder(); }),
  at(4.85, () => { const c = camp(); if (c) { const p = toCanvas(c.x, c.y); moveTo(p.x, p.y - 4, 0.5); } }),
  at(5.45, () => { const c = camp(); click('#ec6960'); if (c) { S.net.cmd({ k: 'order', ids: [...S.sel], target: c.id }); S.pops.push({ x: c.x, y: c.y, text: 'ATTACK!', color: '#ec6960', t: nowS() }); sfxOrder(); } }),
  at(6.6, () => { cur.on = false; }),
  at(() => CUTS[0].a + WIPE, async () => { await into('mine', 4, ['perfect', 'good']); zc = { x: W / 2 + 90, y: VY + SH / 2 - 30 }; }),
  at(() => IN(0) + 1.3, go),
  at(() => CUTS[1].a + WIPE, async () => { await into('warlord', 4, ['miss', 'perfect', 'good', 'perfect']); }),
  at(() => IN(1) + 1.2, go),
  at(() => CUTS[2].a + WIPE, async () => { await into('blight', 4, ['good', 'perfect', 'miss']); }),
  at(() => IN(2) + 1.2, go),
  at(() => IN(2) + 6.0, async () => { burnT = T; await stage('burn'); sfxBoom(0); sfxBoom(0.4); sfxHorn(0); }),
  at(() => CUTS[3].a + WIPE, async () => { await into('crown', 4, ['perfect', 'good', 'perfect', 'miss', 'perfect']); }),
  at(() => IN(3) + 1.0, go),
];
// what ends each scene
function decide() {
  const v = S.net.view(0.1).squads, here = (s: { x: number; y: number }) => Math.floor(s.y / SH) * N + Math.floor(s.x / SW) === S.camera;
  if (scene === 'base') { if (T > 6 && campGone < 0 && !camp()) campGone = T; if (campGone >= 0) cutAt(0, campGone + 1.1); if (T > 17) cutAt(0, T); }
  if (scene === 'mine' && T > IN(0)) {
    if (pullT < 0 && (S as any).ownFightHere) pullT = T;
    if (pullT >= 0 && doneT < 0 && !v.some(s => here(s) && s.owner !== S.you)) doneT = T;
    if (capT < 0 && (S.meta?.mines as number[][] | undefined)?.some(m => m[0] === S.camera)) capT = T;
    if (capT >= 0) cutAt(1, capT + 1.5); if (T > IN(0) + 20) cutAt(1, T);
  }
  if (scene === 'warlord' && T > IN(1) + 2) { if (wlGone < 0 && !(S.meta?.warlords ?? []).length) wlGone = T; if (wlGone >= 0) cutAt(2, wlGone + 1.3); if (T > IN(1) + 14) cutAt(2, T); }
  if (scene === 'blight' && burnT >= 0) cutAt(3, burnT + 3.2);
  if (zoom > 1.001) frame(v.filter(here).filter(s => s.owner === S.you || s.bandit || scene === 'mine').map(s => toCanvas(s.x, s.y)));
}
function boxOf() {
  const pts = own().map(s => toCanvas(s.x, s.y));
  if (!pts.length) return { x0: W / 2 - 60, y0: VY + 120, x1: W / 2 + 60, y1: VY + 220 };
  return { x0: Math.min(...pts.map(p => p.x)) - 26, y0: Math.min(...pts.map(p => p.y)) - 26, x1: Math.max(...pts.map(p => p.x)) + 26, y1: Math.max(...pts.map(p => p.y)) + 18 };
}
const camp = () => S.net.view(0.1).squads.filter(s => s.bandit).map(s => ({ ...s, d: Math.hypot(s.x - (origin(K).x + SW / 2), s.y - (origin(K).y + SH / 2)) })).filter(s => Math.floor(s.y / SH) * N + Math.floor(s.x / SW) === K).sort((a, b) => a.d - b.d)[0];

// ---------- recorder entry points ----------
(window as any).__trailerStart = async () => {
  (S as any).trailer = true; S.opts.colours = 'relative'; S.opts.prompts = false; S.opts.cadence = 'full';
  useOfflineAudio(AUDIO_S, () => T);
  const startP = new Promise<void>(res => S.net.on(m => { if (m.t === 'start') res(); }));
  S.net.send({ t: 'trailer', name: 'THE PALE MARGRAVE' }); await startP;
  await ask({ t: 'tstep', n: 6 }); started = true;
};
(window as any).__trailerFrame = async () => {
  T += 1 / FPS;
  for (const c of cues) if (!c.done && T >= c.t()) { c.done = true; await c.fn(); }
  const want = Math.floor(T * MATCH.tick) - ticks;
  if (want > 0) { ticks += want; if (S.meta?.phase !== 'ended') await ask({ t: 'tstep', n: want }); }
  (window as any).__vframe(1000 / FPS);
  return { png: (window as any).__buf.toDataURL('image/png'), done: T >= END };
};
// the soundtrack, as 16-bit stereo WAV (base64), trimmed to the film
(window as any).__trailerAudio = async () => {
  const b = await renderOfflineAudio(); if (!b) return '';
  const n = Math.min(b.length, Math.ceil(END * b.sampleRate)), ch = [b.getChannelData(0), b.getChannelData(1)];
  const buf = new ArrayBuffer(44 + n * 4), v = new DataView(buf), w = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); v.setUint32(4, 36 + n * 4, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true);
  v.setUint32(24, b.sampleRate, true); v.setUint32(28, b.sampleRate * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 4, true);
  for (let i = 0; i < n; i++) for (let c = 0; c < 2; c++) v.setInt16(44 + i * 4 + c * 2, Math.max(-1, Math.min(1, ch[c][i] * 0.9)) * 32767, true);
  let s = ''; const u = new Uint8Array(buf); for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000));
  return btoa(s);
};

// ---------- drawing ----------
const tmp = document.createElement('canvas'); tmp.width = W; tmp.height = H; const tctx = tmp.getContext('2d')!;
const hudCv = document.createElement('canvas'); hudCv.width = W; hudCv.height = H; const hctx = hudCv.getContext('2d')!;
const black = (ctx: CanvasRenderingContext2D, a: number) => { if (a <= 0) return; ctx.fillStyle = `rgba(0,0,0,${clamp(a)})`; ctx.fillRect(0, 0, W, H); };
const white = (ctx: CanvasRenderingContext2D, a: number) => { if (a <= 0) return; ctx.fillStyle = `rgba(255,246,222,${clamp(a)})`; ctx.fillRect(0, 0, W, H); };
// ordered-dither wipe: a soft, stippled edge sweeps left to right (cover) or uncovers the same way
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function dither(ctx: CanvasRenderingContext2D, p: number, cover: boolean) {
  if (cover ? p <= 0 : p >= 1) return;
  if (cover ? p >= 1 : p <= 0) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); return; }
  ctx.fillStyle = '#000'; const band = 0.35, q = p * (1 + band);
  for (let cy = 0; cy < H / 2; cy++) for (let cx = 0; cx < W / 2; cx++) {
    const v = (cx / (W / 2)) * (1 - 0.05) + ((cy * 7) % 5) * 0.01 + (BAYER[(cy & 3) * 4 + (cx & 3)] / 16) * band;
    if (cover ? v < q : v >= q) ctx.fillRect(cx * 2, cy * 2, 2, 2);
  }
}
function logo(ctx: CanvasRenderingContext2D, cx: number, cy: number, a = 1, gleam = -1) {
  const L = img.logo, w = L.width, h = L.height;
  tctx.clearRect(0, 0, W, H); tctx.drawImage(L, 0, 0);
  if (gleam >= 0) { tctx.globalCompositeOperation = 'source-atop'; tctx.fillStyle = 'rgba(255,244,210,.55)'; const gx = -40 + gleam * (w + 80); tctx.beginPath(); tctx.moveTo(gx, 0); tctx.lineTo(gx + 14, 0); tctx.lineTo(gx + 14 - h * 0.5, h); tctx.lineTo(gx - h * 0.5, h); tctx.fill(); tctx.globalCompositeOperation = 'source-over'; }
  ctx.globalAlpha = a; ctx.drawImage(tmp, 0, 0, w, h, Math.round(cx - w / 2), Math.round(cy - h / 2), w, h); ctx.globalAlpha = 1;
}
function menuBack(ctx: CanvasRenderingContext2D) {
  const burnt = S.meta?.burnt; if (S.meta) S.meta.burnt = []; ctx.drawImage(screenArt(MAPKEEP()), 0, VY); if (S.meta) S.meta.burnt = burnt; ctx.fillStyle = 'rgba(14,11,9,.74)'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, TOP); ctx.fillRect(0, H - BOT, W, BOT); drawSkirmish(ctx);
}
const MAPKEEP = () => K;
function strikeTick() {
  if (!strikePlan.length || !(S as any).ownFightHere) return;
  const C = MATCH.strikeCycle, st = S.net.serverNow(), ph = ((st % C) + C) % C, err = Math.min(ph, C - ph), want = strikePlan[0];
  const hit = want === 'perfect' ? err < 0.03 : want === 'good' ? err > 0.11 && err < 0.15 && ph > C / 2 : err > 0.3 && err < 0.36 && ph > C / 2;
  if (hit && S.strike.cycle !== Math.round(st / C)) { (S as any).strikeHit(); strikePlan.shift(); }
}
function game(ctx: CanvasRenderingContext2D, dt: number, hudK: number, shake: number) {
  if (!S.meta) return;
  if (S.flick.t < 1) S.flick.t = Math.min(1, S.flick.t + dt / 0.15);
  tickView(dt);
  const view = S.net.view(0.1);
  { const o = origin(S.camera); (S as any).ownFightHere = view.squads.some(s => s.owner === S.you && s.fighting && s.x >= o.x && s.x < o.x + SW && s.y >= o.y && s.y < o.y + SH); }
  const sx = shake ? Math.round((Math.random() - .5) * 2 * shake) : 0, sy = shake ? Math.round((Math.random() - .5) * 2 * shake) : 0;
  ctx.save(); ctx.translate(sx, sy); drawWorld(ctx, view.squads, view.time); ctx.restore();
  // close framing: the world fills the whole frame, bars and all, until the camera pulls back
  if (zoom > 1.001) {
    tctx.clearRect(0, 0, W, H); tctx.drawImage(ctx.canvas, 0, VY, W, SH, 0, VY, W, SH);
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.translate(zc.x, zc.y); ctx.scale(zoom, zoom); ctx.translate(-zc.x, -zc.y); ctx.drawImage(tmp, 0, VY, W, SH, 0, VY, W, SH); ctx.restore();
  } else { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, TOP); ctx.fillRect(0, H - BOT, W, BOT); }
  if (hudK > 0) {
    hctx.clearRect(0, 0, W, H); drawHud(hctx, view.squads);
    const k = easeOut(hudK);
    ctx.drawImage(hudCv, 0, 0, W, TOP + 26, 0, Math.round(-(1 - k) * (TOP + 26)), W, TOP + 26);
    ctx.drawImage(hudCv, 0, H - BOT, W, BOT, 0, H - BOT + Math.round((1 - k) * BOT), W, BOT);
  }
  strikeTick();
  return view;
}
const sounded = new Set<string>();
const once = (k: string, fn: () => void) => { if (!sounded.has(k)) { sounded.add(k); fn(); } };

export function trailerDraw(ctx: CanvasRenderingContext2D, dt: number) {
  if (!started) return;
  tickCursor();
  const level = CUTS.filter(c => T >= c.a + WIPE).length;
  // the build: the Blight scene climbs to the burn; the Crown swells all the way to the logo
  const build = scene === 'blight' && burnT < 0 && T > IN(2) ? clamp((T - IN(2)) / 6) * 0.8 : scene === 'crown' && T > IN(3) ? clamp((T - IN(3)) / 12) : 0;
  trailerScore(endT >= 0 ? -1 : level, build);
  if (endT < 0 && (S.meta?.phase === 'ended' || (scene === 'crown' && (S.meta?.len ?? 600) - S.net.serverNow() < 0.45))) { endT = T; END = T + 6.4; }
  if (endT >= 0 && T > endT + WIPE) {
    // ---- the end card: the logo, and the invitation
    once('logo', () => { sfxBoom(0); sfxDrum(3); });
    menuBack(ctx);
    logo(ctx, W / 2, H / 2 - 34, seg(endT + WIPE, endT + WIPE + 0.6), T > endT + 1.6 && T < endT + 2.5 ? seg(endT + 1.6, endT + 2.5) : -1);
    const a = seg(endT + 1.9, endT + 2.5);
    if (a > 0) { ctx.globalAlpha = a; text(ctx, 'PLAY NOW', W / 2, H / 2 + 26 + Math.round((1 - easeOut(a)) * 6), { align: 'center', color: GOLD, outline: INK, scale: 2 }); ctx.globalAlpha = 1; }
    dither(ctx, seg(endT + WIPE, endT + WIPE * 2), false);
    black(ctx, seg(END - 1, END));
    return;
  }
  decide();
  // the pull-back starts with the mine fight; the console waits until it's won
  if (pullT >= 0) zoom = 1 + 0.32 * (1 - ease((T - pullT) / 1.8));
  const hudK = doneT >= 0 ? seg(doneT + 0.1, doneT + 1.0) : 0;
  // the Blight: the ground trembles, then the field dies under them
  let shake = 0;
  if (scene === 'blight' && burnT < 0) { const t0 = IN(2) + 6.0; if (T > t0 - 2.8) shake = (T - (t0 - 2.8)) / 2.8 * 2.5; }
  else if (burnT >= 0 && T - burnT < 0.9) shake = 4.5 * (1 - (T - burnT) / 0.9);
  game(ctx, dt, hudK, shake);
  if (burnT >= 0 && T - burnT < 0.7) { ctx.fillStyle = `rgba(150,60,20,${0.45 * (1 - (T - burnT) / 0.7)})`; ctx.fillRect(0, VY, W, SH); }
  if (T < 0.8) black(ctx, 1 - seg(0, 0.8));
  drawCursor(ctx);
  // captions between scenes
  for (const c of CUTS) {
    if (T < c.a || T > c.a + WIPE * 2 + HOLD) continue;
    once('w' + c.a, () => { sfxDrum(0); });
    if (T < c.a + WIPE) dither(ctx, seg(c.a, c.a + WIPE), true);
    else if (T < c.a + WIPE + HOLD) {
      black(ctx, 1);
      const k = T - c.a - WIPE, a = Math.min(clamp(k / 0.3), clamp((HOLD - k) / 0.3));
      if (k > 0.05) once('c' + c.a, () => sfxDrum(3));
      ctx.globalAlpha = a; text(ctx, c.text, W / 2, H / 2 - 8 + Math.round((1 - easeOut(clamp(k / 0.4))) * 4), { align: 'center', color: BONE, outline: INK, scale: 2 }); ctx.globalAlpha = 1;
    } else dither(ctx, seg(c.a + WIPE + HOLD, c.a + WIPE * 2 + HOLD), false);
  }
  if (endT >= 0) { once('endw', () => sfxHorn(0)); dither(ctx, seg(endT, endT + WIPE), true); }
  void white;
}
