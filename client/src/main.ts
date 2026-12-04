import { TRAILER } from './vclock';
import { trailerDraw } from './trailer';
// Warhost client entry: canvas, loop, input, net events, War Cadence.
import { MATCH, CARD } from '../../shared/defs';
import { MAP, N, origin, SW, SH } from '../../shared/map';
import { S, W, H, VY, TOP, resetHits, clickAt, now, error, saveName, saveSeen } from './state';
import { initText, text, GOLD, DIM, INK, BONE } from './text';
import { loadAssets } from './assets';
import { drawWorld, drawn, exitAt } from './render';
import { drawTutorial, tutorialKey } from './tutorial';
import { ZOOMS, toWorld, screenAtCanvas, setView, tickView } from './view';
import { drawHud, MM } from './hud';
import { drawTitle, drawJoin, drawCreate, drawCredits, drawOptions, drawLobby, drawPick, drawUpgrade, drawPause, drawHelp, drawEnd, drawPrompts, applyOpts, go } from './menus';
import { initAudio, sfxDrum, sfxMuster, sfxDeny, sfxHorn, sfxHit, sfxCapture, sfxOrder, sfxCoin, musicTick, startMusic, stopMusic } from './audio';

const cv = document.getElementById('c') as HTMLCanvasElement;
(window as any).__S = S; (window as any).__net = S.net; (window as any).__MAP = MAP;
// The game always draws into a fixed 640x432 buffer. FIT (default) fills the window: the buffer is blown up
// by a whole number with hard pixels, then the browser eases it down to the exact size, so pixels stay sharp
// without uneven widths or letterbox bars. PIXEL PERFECT / fixed scales show it at a whole multiple only.
const buf = document.createElement('canvas'); buf.width = W; buf.height = H; (window as any).__buf = buf;
const ctx = buf.getContext('2d')!; ctx.imageSmoothingEnabled = false;
const out = cv.getContext('2d')!;
function resize() {
  const fit = Math.min(innerWidth / W, innerHeight / H), dpr = devicePixelRatio || 1, o = S.opts.scale;
  if (o === 0) {
    const k = Math.max(1, Math.ceil(fit * dpr - 0.01));
    cv.width = W * k; cv.height = H * k; cv.style.imageRendering = 'auto';
    cv.style.width = `${W * fit}px`; cv.style.height = `${H * fit}px`;
  } else {
    const s = o > 0 ? o : Math.max(1, Math.floor(fit));
    cv.width = W; cv.height = H; cv.style.imageRendering = 'pixelated';
    cv.style.width = `${W * s}px`; cv.style.height = `${H * s}px`;
  }
  present();
}
function present() { out.imageSmoothingEnabled = false; out.drawImage(buf, 0, 0, cv.width, cv.height); }
(S as any).resize = resize; window.addEventListener('resize', resize);

// ---------- boot ----------
(async () => {
  resize();
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  await initText();
  await loadAssets(f => { S.loading = f; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); text(ctx, 'MUSTERING…', W / 2, H / 2 - 10, { align: 'center', color: DIM }); ctx.fillStyle = GOLD; ctx.fillRect(W / 2 - 60, H / 2 + 6, Math.round(120 * f), 1); present(); });
  applyOpts();
  S.net.connect();
  const path = location.pathname.slice(1).toUpperCase();
  let last = ''; try { last = localStorage.getItem('warhost.lastRoom') || ''; } catch {}
  if (/^[A-Z]{4}$/.test(path)) { S.net.want = { t: 'join', code: path, name: S.name, token: tok(path) }; S.scene = 'title'; }
  else if (last) { S.net.want = { t: 'join', code: last, name: S.name, token: tok(last) }; S.scene = 'title'; }
  else S.scene = 'title';
  requestAnimationFrame(loop);
})();
function tok(c: string) { try { return localStorage.getItem("warhost.seat." + c) || ""; } catch { return ""; } }

// ---------- net ----------
S.net.on(m => {
  switch (m.t) {
    case 'net': S.netUp = m.up; break;
    case 'err': error(m.msg); if (m.msg.includes('NO SUCH') || m.msg.includes('BEGUN')) { try { localStorage.removeItem('warhost.lastRoom'); } catch {} } break;
    case 'joined': S.host = m.host; if (S.scene !== 'game') S.scene = 'lobby'; history.replaceState(null, '', '/' + m.code); break;
    case 'lobby': S.lobby = m; S.host = !!m.seats.find((s: any) => s.host && s.name === S.name) || S.host; if (S.scene === 'title' || S.scene === 'join' || S.scene === 'create') S.scene = 'lobby';
      if (S.ended && !m.inGame) { /* stay on end screen until host restarts */ } break;
    case 'start': S.you = m.you; S.players = m.players; S.len = m.len; S.scene = 'game'; S.ended = false; S.sel.clear(); S.net.reset(); S.corpses = []; S.lastSquads.clear();
      { const me = m.players.find((p: any) => p.id === m.you); const ks = MAP.find(s => s.kind === 'keep' && s.slot === me?.slot); if (ks) S.camera = ks.i; }
      initAudio(); startMusic(); break;
    case 'm': {
      const first = !S.meta; const prevGold = S.meta?.me?.gold ?? 0;
      if (!m.names && S.meta?.names) m.names = S.meta.names;
      S.meta = m; S.lastMeta = now();
      if (first && m.me?.camera >= 0) S.camera = m.me.keep.screen;
            // affordability hops
      const aff = (S as any).affordAt ?? ((S as any).affordAt = []);
      m.me?.costs?.forEach((c: number, i: number) => { const was = prevGold >= c, is = m.me.gold >= c; if (is && !was) aff[i] = now(); });
      for (const e of m.ev || []) {
        S.herald.push({ text: e.text, you: e.you, t: now() });
        if (e.kind === 'mine' && e.you && e.text.startsWith(S.meta?.names?.find((n: any) => n[0] === S.you)?.[1] ?? '\u0000')) sfxCapture();
        if (e.you && (e.kind === 'alarm' || (e.kind === 'mine' && !e.text.startsWith(S.meta?.names?.find((n: any) => n[0] === S.you)?.[1] ?? '\u0000')))) { S.alerts.push({ screen: e.screen, kind: 'mine', t: now() }); sfxHorn(0.3); }
        if (e.you && (e.kind === 'raze' || e.kind === 'aid')) { S.alerts.push({ screen: e.screen, kind: e.kind, t: now() }); sfxHorn(); }
        if (e.kind === 'blight' || e.kind === 'warlord' || e.kind === 'crown' || e.kind === 'coronation') { if (e.screen >= 0) S.alerts.push({ screen: e.screen, kind: e.kind, t: now() }); if (!(e.kind === 'warlord' && e.text.includes('WORTH'))) sfxHorn(); }
        if (e.kind === 'shrine' && e.text.includes('AWAKENS')) S.alerts.push({ screen: e.screen, kind: 'shrine', t: now() });
      }
      if (S.herald.length > 30) S.herald.splice(0, 10);
      // glory pops for own gains
      const pg = (S as any).prevGlory ?? m.me.glory; const dg = m.me.glory - pg; (S as any).prevGlory = m.me.glory;
      // keep under attack -> alert
      const k = m.keeps.find((k: number[]) => k[0] === S.you);
      if (k && k[4] < ((S as any).lastKeepHp ?? 1) - 0.02 && now() - ((S as any).keepAlertT ?? -99) > 12) { (S as any).keepAlertT = now(); S.alerts.push({ screen: k[1], kind: 'keep', t: now() }); sfxHorn(-0.3); S.herald.push({ text: 'YOUR KEEP IS UNDER ATTACK', you: true, t: now() }); }
      if (k) (S as any).lastKeepHp = k[4];
      if (m.phase === 'ended' && !S.ended) { S.ended = true; stopMusic(); }
      // prune selection to living squads
      const ownIds = new Set(m.me.own.map((o: number[]) => o[0])); for (const id of S.sel) if (!ownIds.has(id)) S.sel.delete(id);
      break;
    }
    case 'hits': for (const h of m.hits) {
      S.fx.push({ x: h.x, y: h.y, kind: h.kind, t: now() });
      const o = origin(S.camera); if (h.x >= o.x && h.x < o.x + SW && h.y >= o.y && h.y < o.y + SH) {
        const pan = (h.x - o.x) / SW * 2 - 1;
        sfxHit(h.kind, pan * 0.7);
      }
    } break;
  }
});
setInterval(() => S.net.send({ t: 'ping', ct: performance.now() / 1000 }), 2000);

// ---------- commands ----------
(S as any).muster = (i: number, x?: number, y?: number) => {
  const me = S.meta?.me; if (!me || S.meta.phase !== 'play') return;
  if (me.gold < me.costs[i] || me.owned >= me.cap || !me.keep.alive) { sfxDeny(); (S as any).denyT = now(); if (me.owned >= me.cap) S.herald.push({ text: `ARMY LIMIT ${me.cap}: RAISE BARRACKS (U)`, you: true, t: now() }); return; }
  S.net.cmd({ k: 'muster', i, x, y }); sfxMuster(); S.seen.muster = true; saveSeen();
};
(S as any).jump = (s: number) => { if (S.zoom > 1) { setView(1, { camera: s }); S.net.cmd({ k: 'camera', s }); return; } if (s === S.camera) return; const from = S.camera; S.camera = s; S.flick = { from, to: s, t: 0.999, dir: 'e' }; S.net.cmd({ k: 'camera', s }); };
function flick(dir: 'n' | 'e' | 's' | 'w') {
  // zoomed out: slide the whole view one tile
  if (S.zoom > 1) {
    const dc = dir === 'e' ? 1 : dir === 'w' ? -1 : 0, dr = dir === 's' ? 1 : dir === 'n' ? -1 : 0;
    const c0 = Math.max(0, Math.min(N - S.zoom, S.viewC0 + dc)), r0 = Math.max(0, Math.min(N - S.zoom, S.viewR0 + dr));
    if (c0 === S.viewC0 && r0 === S.viewR0) return;
    const half = Math.floor(S.zoom / 2), cam = (r0 + half) * N + (c0 + half);
    setView(S.zoom, { camera: cam, c0, r0 }); S.net.cmd({ k: 'camera', s: cam }); return;
  }
  const c = S.camera % N, r = Math.floor(S.camera / N);
  const nc = c + (dir === 'e' ? 1 : dir === 'w' ? -1 : 0), nr = r + (dir === 's' ? 1 : dir === 'n' ? -1 : 0);
  if (nc < 0 || nr < 0 || nc >= N || nr >= N) return;
  const to = nr * N + nc; S.flick = { from: S.camera, to, t: S.zoom > 1 ? 1 : 0, dir }; S.camera = to; S.net.cmd({ k: 'camera', s: to });
  S.seen.flick = true; saveSeen(); S.tut.arrows++;
}
function worldAt(mx: number, my: number) { return toWorld(mx, my); }
// zoom: 1 screen, 3x3, whole map. Zooming in goes to the screen under the cursor.
function zoom(dir: number, at?: { x: number; y: number }) {
  const i = Math.max(0, Math.min(ZOOMS.length - 1, ZOOMS.indexOf(S.zoom) + dir)); if (ZOOMS[i] === S.zoom) return;
  // zooming in centres on the screen under the cursor (or the middle of the view from the keyboard)
  let cam = S.camera;
  if (dir < 0) { const p = at && at.y >= VY && at.y < VY + SH ? at : (S.mouse.y >= VY && S.mouse.y < VY + SH ? S.mouse : { x: W / 2, y: VY + SH / 2 }); cam = screenAtCanvas(p.x, p.y); }
  setView(ZOOMS[i], { camera: cam }); if (cam !== S.camera || true) S.net.cmd({ k: 'camera', s: S.camera });
}
cv.addEventListener('wheel', e => { if (S.scene !== 'game' || !S.meta) return; e.preventDefault(); const now_ = performance.now(); if (now_ - ((S as any).wheelAt ?? 0) < 180) return; (S as any).wheelAt = now_; const p = toBuf(e); zoom(e.deltaY > 0 ? 1 : -1, p); }, { passive: false });

// ---------- input ----------
const toBuf = (e: MouseEvent) => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; };
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('mousemove', e => { const p = toBuf(e); S.mouse.x = p.x; S.mouse.y = p.y; });
cv.addEventListener('mousedown', e => {
  initAudio(); const p = toBuf(e); S.mouse.x = p.x; S.mouse.y = p.y;
  if (e.button === 2) { rightClick(p.x, p.y); return; }
  S.mouse.down = true;
  if (S.scene !== 'game' || S.pause || S.warTable || S.meta?.phase !== 'play' || S.upgradeOpen) return;
  // start drag from a muster bust, or a box selection in the world
  const bi = bustAt(p.x, p.y); if (bi >= 0) { S.mouse.dragBust = bi; return; }
  if (p.y >= VY && p.y < VY + SH) S.mouse.drag = { x: p.x, y: p.y };
});
window.addEventListener('mouseup', e => {
  if (e.button !== 0) return;
  const p = toBuf(e); S.mouse.down = false;
  if (S.scene === 'game' && S.mouse.dragBust >= 0) {
    const i = S.mouse.dragBust; S.mouse.dragBust = -1;
    if (p.y >= VY && p.y < VY + SH) { const w = worldAt(p.x, p.y); (S as any).muster(i, w.x, w.y); return; }
    (S as any).muster(i); return;
  }
  if (S.mouse.drag) {
    const d = S.mouse.drag; S.mouse.drag = null;
    if (Math.abs(d.x - p.x) + Math.abs(d.y - p.y) > 6) { boxSelect(d.x, d.y, p.x, p.y, e.shiftKey); return; }
  }
  if (clickAt(p.x, p.y)) return;
  if (S.scene === 'game' && !S.pause && !S.warTable && p.y >= VY && p.y < VY + SH) leftClickWorld(p.x, p.y, e.shiftKey);
});
function bustAt(x: number, y: number) { if (y < H - 46) return -1; const i = Math.floor((x - 92) / 44); return i >= 0 && i < (S.meta?.me?.hand?.length ?? 7) ? i : -1; }
function leftClickWorld(x: number, y: number, add: boolean) {
  if (S.zoom > 1) {
    const sq = hitSquad(x, y);
    if (sq && sq.owner === S.you) { if (!add) S.sel.clear(); S.sel.add(sq.id); sfxOrder(); return; }
    // double-click a screen to zoom into it
    const nowT = now(); if (nowT - ((S as any).clickAt ?? -9) < 0.35) { const s = screenAtCanvas(x, y); setView(1, { camera: s }); S.net.cmd({ k: 'camera', s }); } (S as any).clickAt = nowT;
    if (!add) S.sel.clear(); return;
  }
  const ex = exitAt(x, y); if (ex >= 0 && !hitSquad(x, y)) { (S as any).jump(ex); S.seen.flick = true; saveSeen(); return; }
  const sq = hitSquad(x, y);
  if (sq && sq.owner === S.you) { if (!add) S.sel.clear(); S.sel.add(sq.id); sfxOrder(); return; }
  // click own keep -> upgrades
  const k = S.meta?.keeps.find((k: number[]) => k[0] === S.you && k[1] === S.camera);
  if (k) { const o = origin(S.camera); const kx = k[2] - o.x, ky = k[3] - o.y + VY; if (Math.abs(x - kx) < 50 && y < ky && y > ky - 110) { S.upgradeOpen = true; return; } }
  if (!add) S.sel.clear();
}
const hitSquad = (x: number, y: number) => drawn.slice().reverse().find(d => Math.hypot(d.x - x, d.y - y) < d.r);
function boxSelect(x0: number, y0: number, x1: number, y1: number, add: boolean) {
  if (!add) S.sel.clear();
  const [a, b, c, d] = [Math.min(x0, x1), Math.min(y0, y1), Math.max(x0, x1), Math.max(y0, y1)];
  for (const s of drawn) if (s.owner === S.you && s.x >= a - 6 && s.x <= c + 6 && s.y >= b - 6 && s.y <= d + 6) S.sel.add(s.id);
  if (S.sel.size) sfxOrder();
}
function rightClick(x: number, y: number) {
  if (S.scene !== 'game' || !S.meta || S.meta.phase !== 'play' || S.pause) return;
  if (S.warTable) return;
  // right-click a minimap cell = send there
  let target: { x: number; y: number } | null = null;
  const mx = 6, my = H - 46 + 3;
  const c = Math.floor((x - mx) / (MM.cw + MM.g)), r = Math.floor((y - my) / (MM.ch + MM.g));
  if (y >= my && c >= 0 && c < N && r >= 0 && r < N && x < mx + N * (MM.cw + MM.g)) { const o = origin(r * N + c), f = MAP[r * N + c].feature; target = { x: o.x + f.x, y: o.y + f.y + 40 }; }
  else if (y >= VY && y < VY + SH) { const ex = S.zoom > 1 ? -1 : exitAt(x, y); if (ex >= 0) { const o = origin(ex); target = { x: o.x + SW / 2, y: o.y + SH / 2 }; } else target = worldAt(x, y); }
  // right-click an enemy army: attack it (chases across screens)
  const foe = y >= VY && y < VY + SH ? hitSquad(x, y) : undefined;
  if (foe && foe.owner !== S.you && S.sel.size) { S.net.cmd({ k: 'order', ids: [...S.sel], target: foe.id }); S.seen.order = true; saveSeen(); S.tut.orders++; S.pops.push({ ...worldAt(x, y), text: 'ATTACK!', color: '#ec6960', t: now() }); sfxOrder(); return; }
  if (!target) return;
  if (S.sel.size) {
    const ids = [...S.sel]; const n = ids.length;
    ids.forEach((id, i) => { const ang = (i / Math.max(1, n)) * Math.PI * 2, rr = n > 1 ? 18 + n * 3 : 0; S.net.cmd({ k: 'order', ids: [id], x: target!.x + Math.cos(ang) * rr, y: target!.y + Math.sin(ang) * rr * 0.6 }); });
    S.seen.order = true; saveSeen(); S.tut.orders++;
  } else S.net.cmd({ k: 'rally', x: target.x, y: target.y });
  sfxOrder();
}
window.addEventListener('keydown', e => {
  initAudio();
  if (S.editing) {
    const isName = S.editing === 'name';
    if (e.key === 'Enter' || e.key === 'Escape') { S.editing = isName ? (S.scene === 'join' ? 'code' : '') : S.editing; if (isName) saveName(); if (isName && e.key === 'Enter' && S.scene === 'create') { go('create'); return; } if (!isName && e.key === 'Enter' && S.code.length === 4) S.net.send({ t: 'join', code: S.code, name: S.name, token: tok(S.code) }); return; }
    if (e.key === 'Backspace') { if (isName) S.name = S.name.slice(0, -1); else S.code = S.code.slice(0, -1); e.preventDefault(); return; }
    if (e.key.length === 1) {
      const ch = e.key.toUpperCase();
      if (isName && /[A-Z0-9 '\-]/.test(ch) && S.name.length < 18) S.name += ch;
      if (!isName && /[A-Z]/.test(ch) && S.code.length < 4) S.code += ch;
    }
    return;
  }
  if (S.scene !== 'game') { if (e.key === 'Escape') S.scene = S.scene === 'options' && S.back === 'game' ? 'game' : 'title'; return; }
  const m = S.meta; if (!m) return;
  if (S.scene === 'game' && tutorialKey(e.key)) return;
  if (m.phase === 'pick' && /^[1-3]$/.test(e.key)) { (S as any).pickKeys?.[Number(e.key) - 1]?.(); return; }
  if (e.key === '?') { S.help = !S.help; return; }
  if (e.key === 'Escape' && S.help) { S.help = false; return; }
  if (e.key === 'Escape') { if (S.upgradeOpen) S.upgradeOpen = false; else if (S.sel.size) S.sel.clear(); else S.pause = !S.pause; return; }
  if (m.phase !== 'play') return;
  // space: select every army of yours in view
  if (e.key === ' ') { e.preventDefault(); if (e.repeat) return; S.sel.clear(); for (const d of drawn) if (d.owner === S.you) S.sel.add(d.id); if (S.sel.size) sfxOrder(); return; }
  if (e.key === '-' || e.key === '_') { zoom(1); return; }
  if (e.key === '=' || e.key === '+') { zoom(-1); return; }
  if (e.key.startsWith('Arrow')) { e.preventDefault(); flick(({ ArrowUp: 'n', ArrowDown: 's', ArrowLeft: 'w', ArrowRight: 'e' } as any)[e.key]); return; }
  if (/^[1-7]$/.test(e.key)) { (S as any).muster(Number(e.key) - 1); return; }
  const k = e.key.toLowerCase();
  if (k === 'home' || k === 'h') { (S as any).jump(m.me.keep.screen); return; }
  if (k === 'u') { S.upgradeOpen = !S.upgradeOpen; return; }
  if (e.key === 'Tab') { e.preventDefault(); const own = m.me.own as number[][]; if (!own.length) return; S.tab = (S.tab + 1) % own.length; const [id] = own[S.tab]; const sq = S.net.view().squads.find(s => s.id === id); S.sel.clear(); S.sel.add(id); if (sq) (S as any).jump(Math.floor(sq.y / SH) * N + Math.floor(sq.x / SW)); return; }
  if ((e.ctrlKey || e.metaKey) && k === 'a') { e.preventDefault(); S.sel.clear(); for (const o of m.me.own) S.sel.add(o[0]); return; }
  if (k === 'f' && !e.repeat) strikeHit();
  if (k === 'a' && !e.ctrlKey && !e.metaKey) { const a = S.alerts.filter(x => x.screen >= 0).pop(); if (a) { (S as any).jump(a.screen); S.alerts = S.alerts.filter(x => x !== a); } return; }
});
// ---------- Timed strike ----------
// Every strikeCycle seconds (server clock) your fighting troops swing together; a ring closes over them.
// Tap F as it closes. Judged here against the shared clock, applied on the server.
function ownFightOnScreen() {
  const o = origin(S.camera); return S.net.view().squads.some(s => s.owner === S.you && s.fighting && !s.routed && s.x >= o.x && s.x < o.x + SW && s.y >= o.y && s.y < o.y + SH);
}
(S as any).strikeHit = () => strikeHit();
function strikeHit() {
  if (S.opts.cadence === 'off' || !ownFightOnScreen()) return;
  const C = MATCH.strikeCycle, st = S.net.serverNow(), ph = ((st % C) + C) % C, cyc = Math.round(st / C);
  if (S.strike.cycle === cyc) return; // one swing per cycle
  S.strike.cycle = cyc;
  const err = Math.min(ph, C - ph) * 1000, easy = S.opts.cadence === 'steady';
  const q = err <= (easy ? 140 : 80) ? 'perfect' : err <= (easy ? 260 : 170) ? 'good' : 'miss';
  S.net.cmd({ k: 'strike', screen: S.camera, q, easy });
  S.strike.result = q; S.strike.resultT = now(); if (q !== 'miss') S.tut.strikes++;
  sfxDrum(q === 'perfect' ? 3 : q === 'good' ? 0 : 1);
  S.seen.drum = true; saveSeen();
}

// ---------- loop ----------
let lastT = performance.now();
function loop() {
  const tNow = performance.now(), dt = Math.min(0.1, (tNow - lastT) / 1000); lastT = tNow; S.frame++;
  requestAnimationFrame(loop);
  resetHits(); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = 1;
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  try { if (TRAILER) trailerDraw(ctx, dt); else frame(dt); } catch (err) { console.error(err); }
  present();
}
function frame(dt: number) {
  if (S.scene === 'title') drawTitle(ctx);
  else if (S.scene === 'join') drawJoin(ctx);
  else if (S.scene === 'create') drawCreate(ctx);
  else if (S.scene === 'credits') drawCredits(ctx);
  else if (S.scene === 'lobby') drawLobby(ctx);
  else if (S.scene === 'options') { if (S.back === 'game' && S.meta) drawGame(dt); drawOptions(ctx); }
  else if (S.scene === 'game') drawGame(dt);
}
function drawGame(dt: number) {
  if (!S.meta) { text(ctx, 'THE MARCH ASSEMBLES…', W / 2, H / 2, { align: 'center', color: DIM }); return; }
  if (S.flick.t < 1) S.flick.t = Math.min(1, S.flick.t + dt / 0.15);
  tickView(dt);
  const view = S.net.view(Math.max(0.1, Math.min(0.25, S.net.rtt * 0.6 + 0.06)));
  (S as any).ownFightHere = ownFightOnScreen();
  // the ground shakes as the Blight closes in
  let amp = 0; { const st = S.net.serverNow(), k = S.meta.len / MATCH.length;
    for (const b of MATCH.blightSteps) { const d = b * k - st; if (d > 0 && d < 10) amp = Math.max(amp, (1 - d / 10) * 2.5); else if (d <= 0 && d > -0.8) amp = Math.max(amp, 4 * (1 + d / 0.8)); } }
  const rx = amp ? Math.round((Math.random() - .5) * 2 * amp) : 0, ry = amp ? Math.round((Math.random() - .5) * 2 * amp) : 0;
  ctx.save(); ctx.translate(rx, ry);
  drawWorld(ctx, view.squads, view.time);
  ctx.restore();
  (S as any).ownOnScreen = drawn.some(d => d.owner === S.you);
  drawHud(ctx, view.squads);
  if (S.meta.phase === 'play') { drawPrompts(ctx); if (S.upgradeOpen) drawUpgrade(ctx); }
  if (S.opts.pulse && (S as any).ownFightHere) { const st = S.net.serverNow(); if ((st % 2) < 0.08) { ctx.fillStyle = 'rgba(240,199,102,.35)'; ctx.fillRect(0, VY, 2, SH); ctx.fillRect(W - 2, VY, 2, SH); } }
  // bust being dragged
  if (S.mouse.dragBust >= 0 && S.mouse.y < H - 46) text(ctx, 'DROP TO MUSTER HERE', S.mouse.x, S.mouse.y - 12, { align: 'center', color: GOLD, outline: INK });
  if (S.meta.phase === 'pick') drawPick(ctx);
  drawTutorial(ctx, () => { S.net.leave(); S.scene = 'title'; S.meta = null; }, () => { S.net.leave(); S.meta = null; setTimeout(() => go('practice'), 150); });
  if (S.help) drawHelp(ctx);
  if (S.meta.phase === 'ended') drawEnd(ctx);
  if (S.pause) drawPause(ctx);
  musicTick(S.net.serverNow(), Math.min(1, (S.meta.time / S.meta.len) * 0.6 + ((S as any).ownFightHere ? 0.4 : 0)), S.meta.phase === 'play' && S.meta.time >= 0 ? S.meta.len - S.meta.time : 999);
  if (S.meta.crown?.coronation >= 0) text(ctx, `CORONATION · ${Math.max(0, 45 - S.meta.crown.coronationT).toFixed(0)}`, W / 2, VY + 20, { align: 'center', color: GOLD, outline: INK, scale: 2 });
  void BONE; void TOP; void CARD;
}

