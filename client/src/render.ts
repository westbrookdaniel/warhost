// World rendering for the current screen: painting, keeps, objectives, squads, fx and in-world UI.
import { CARDS, CARD, TEAM, MATCH } from '../../shared/defs';
import { MAP, N, origin, SW, SH, type Side } from '../../shared/map';
import { drawFog, memoryOf } from './fog';
import { toCanvas, cellRect, viewRect, animating } from './view';
import type { SquadView } from '../../shared/protocol';
import { img, unitSprite, diegSprite, unitRects } from './assets';
import { S, VY, ownColour, now } from './state';
import { text, rich, BONE, DIM, GOLD, RED, INK } from './text';
import { text as textFn, rich as richFn } from './text';

const hash = (n: number) => { n = (n ^ 61) ^ (n >>> 16); n += n << 3; n ^= n >>> 4; n = Math.imul(n, 0x27d4eb2d); n ^= n >>> 15; return (n >>> 0) / 4294967296; };
export const teamHex = (pid: number, shade = 2) => { const c = ownColour(pid); return c === 'gold' ? ['#69461a', '#9c691d', '#ce9c3c', '#f0c766'][shade] : c === 'bandit' ? '#77513a' : TEAM[(c as number) % TEAM.length][shade]; };
const atlasName = (id: string) => id === 'palisade' ? 'Palisade & Bolt-thrower' : CARD[id].name;
export const ENTOURAGE: Record<string, string> = { wizard: 'Acolyte', priest: 'Acolyte', necro: 'Undead', hound: 'Handler' };
const POSE: Record<string, string[]> = { line: ['Thrust', 'Low spear'], sword: ['Swing', 'High sword', 'Level sword'], shot: ['Recoil'] };
export const poseFor = (id: string) => ['levy', 'halberd', 'shieldwall'].includes(id) ? POSE.line : ['greatsword', 'flagellant'].includes(id) ? POSE.sword : ['xbow', 'handgun'].includes(id) ? POSE.shot : null;

export interface Drawn { id: number; x: number; y: number; r: number; owner: number; card: string }
export let drawn: Drawn[] = [];
const nearestHover = () => { let b = -1, bd = 1e9; for (const d of drawn) { const dd = Math.hypot(S.mouse.x - d.x, S.mouse.y - d.y); if (dd < d.r && dd < bd) { bd = dd; b = d.id; } } return b; };

export function screenArt(s: number) {
  const sc = MAP[s], burnt = S.meta?.burnt?.includes(s);
  const name = burnt ? 'waste' : sc.art;
  return img[name + (sc.flip ? ':flip' : '')] ?? img[name];
}
export const FOG_FILTER = 'grayscale(1) brightness(0.55) contrast(0.85)';
const visible = (s: number) => { const mm = S.meta?.mm; return !mm || !!(mm[s * 2 + 1] & 8); };

export function drawWorld(ctx: CanvasRenderingContext2D, squads: SquadView[], st: number) {
  drawn = [];
  const cam = S.camera, f = S.flick;
  ctx.save(); ctx.beginPath(); ctx.rect(0, VY, SW, SH); ctx.clip();
  remember(squads);
  if (S.zoom > 1 || animating()) { drawZoomed(ctx, squads); ctx.restore(); return; }
  if (f.t < 1) {
    // slide: old screen out, new in, both fully drawn (troops, keeps, fog) so nothing pops in afterwards
    const e = 1 - Math.pow(1 - f.t, 3), d = f.dir, dx = d === 'e' ? -1 : d === 'w' ? 1 : 0, dy = d === 's' ? -1 : d === 'n' ? 1 : 0;
    ctx.save(); ctx.translate(Math.round(dx * e * SW), Math.round(dy * e * SH)); drawScreen(ctx, f.from, squads, false); ctx.restore();
    ctx.save(); ctx.translate(Math.round(-dx * (1 - e) * SW), Math.round(-dy * (1 - e) * SH)); drawScreen(ctx, cam, squads, true); ctx.restore();
  } else drawScreen(ctx, cam, squads, true);
  // drag box (corner ticks)
  if (S.mouse.drag) { const d = S.mouse.drag, x0 = Math.min(d.x, S.mouse.x), y0 = Math.min(d.y, S.mouse.y), x1 = Math.max(d.x, S.mouse.x), y1 = Math.max(d.y, S.mouse.y); ticks(ctx, x0, y0, x1, y1, teamHex(S.you, 3)); }
  if (f.t >= 1) chevrons(ctx);
  ctx.restore();
  void st;
}
// ---- zoomed out: the 3x3 block or the whole map, paintings shrunk, armies as team-coloured markers
const shrunk = new Map<string, HTMLCanvasElement>();
function small(src: HTMLCanvasElement, w: number, h: number, key: string) {
  const k = key + w + 'x' + h; let c = shrunk.get(k); if (c) return c;
  c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d')!;
  x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, w, h); shrunk.set(k, c); return c;
}
function drawZoomed(ctx: CanvasRenderingContext2D, squads: SquadView[]) {
  const k = viewRect().w / SW;
  ctx.imageSmoothingEnabled = k > 1.05; ctx.imageSmoothingQuality = 'high';
  for (let s = 0; s < MAP.length; s++) {
    const R = cellRect(s); if (!R) continue;
    ctx.save(); ctx.beginPath(); ctx.rect(R.x, R.y, R.w, R.h); ctx.clip();
    ctx.translate(R.x, R.y); ctx.scale(R.w / SW, R.h / SH); ctx.translate(0, -VY);
    ctx.imageSmoothingEnabled = k > 1.05; drawScreen(ctx, s, squads, false, Math.max(1.01, k));
    ctx.restore();
    ctx.fillStyle = 'rgba(14,11,9,.7)'; ctx.fillRect(R.x + R.w - 1, R.y, 1, R.h); ctx.fillRect(R.x, R.y + R.h - 1, R.w, 1);
    if (!animating() && S.zoom === 3 && S.mouse.x >= R.x && S.mouse.x < R.x + R.w && S.mouse.y >= R.y && S.mouse.y < R.y + R.h) text(ctx, MAP[s].name, R.x + 4, R.y + 4, { color: BONE, outline: INK });
  }
  ctx.imageSmoothingEnabled = false;
  // selection + hit areas for armies (drawn above at real sprite scale)
  for (const s of squads) {
    const p = toCanvas(s.x, s.y); if (p.x < 0 || p.x >= SW || p.y < VY || p.y >= VY + SH) continue;
    const r = Math.max(5, 30 / k);
    if (S.sel.has(s.id)) dotEllipse(ctx, p.x, p.y, r, r * 0.45, teamHex(S.you, 3));
    drawn.push({ id: s.id, x: p.x, y: p.y - r * 0.5, r, owner: s.owner, card: CARDS[s.card].id });
  }
  const meta = S.meta, t = now();
  for (const w of meta?.warlords ?? []) { const R = cellRect(w[0]); if (R && Math.floor(t * 2) % 2) text(ctx, 'WARLORD', R.x + R.w / 2, R.y + R.h - 12, { align: 'center', color: GOLD, outline: INK }); }
  if (meta?.me?.own) for (const [id, bx, by, moving] of meta.me.own) {
    if (!S.sel.has(id) || !moving) continue; const sq = squads.find(q => q.id === id); if (!sq) continue;
    const a = toCanvas(sq.x, sq.y), b = toCanvas(bx, by); dotLine(ctx, a.x, a.y, b.x, b.y, teamHex(S.you, 3));
  }
  const R = cellRect(S.camera); if (R && S.zoom === 3 && !animating()) { ctx.strokeStyle = 'rgba(234,223,198,.5)'; ctx.strokeRect(R.x + 0.5, R.y + 0.5, R.w - 1, R.h - 1); }
  if (S.mouse.drag) { const d = S.mouse.drag, x0 = Math.min(d.x, S.mouse.x), y0 = Math.min(d.y, S.mouse.y), x1 = Math.max(d.x, S.mouse.x), y1 = Math.max(d.y, S.mouse.y); ticks(ctx, x0, y0, x1, y1, teamHex(S.you, 3)); }
}
// fog-of-war memory kept on the client: enemy armies last seen on each screen, so fog ghosts show the moment you look
const capShown = new Map<number, number>();
export const seenMemory = new Map<number, { t: number; g: number[][] }>();
function remember(squads: SquadView[]) {
  const mm = S.meta?.mm; if (!mm) return;
  const by = new Map<number, number[][]>();
  for (const s of squads) { const sc = Math.floor(s.y / SH) * N + Math.floor(s.x / SW); if (s.owner === S.you) continue; let a = by.get(sc); if (!a) by.set(sc, a = []); if (a.length < 14) a.push([s.owner, s.card, s.count, Math.round(s.x), Math.round(s.y)]); }
  const t = S.meta.time;
  for (let i = 0; i < MAP.length; i++) if (mm[i * 2 + 1] & 8) seenMemory.set(i, { t, g: by.get(i) ?? [] });
}
// zk > 1: drawn shrunk inside the zoomed-out view (no labels or hover, shrunk painting for speed)
function drawScreen(ctx: CanvasRenderingContext2D, cam: number, squads: SquadView[], main: boolean, zk = 1) {
  const text = zk > 1 ? ((() => 0) as unknown as typeof textFn) : textFn, rich = zk > 1 ? ((() => 0) as unknown as typeof richFn) : richFn;
  // fogged screens show a faded memory of the painting; structures still show, dimmed
  const vis = visible(cam), art = vis ? screenArt(cam) : memoryOf(screenArt(cam));
  if (zk > 1) { const w = Math.ceil(SW / zk), h = Math.ceil(SH / zk); ctx.drawImage(small(art, w, h, (vis ? 'v' : 'f') + cam + (S.meta?.burnt?.includes(cam) ? 'b' : '')), 0, VY, SW, SH); }
  else ctx.drawImage(art, 0, VY);
  // sprites are always sampled hard: smoothing a shrunk atlas bleeds pale edges (the 'white ring' on shrines)
  ctx.imageSmoothingEnabled = false;
  const o = origin(cam), L = (x: number, y: number) => ({ x: x - o.x, y: y - o.y + VY });
  const sprites: { y: number; draw: () => void }[] = [];
  const t = now();
  // corpses + blood under everything
  if (!visible(cam)) { ctx.save(); ctx.filter = FOG_FILTER; }
  for (const c of S.corpses) { if (c.x < o.x || c.x >= o.x + SW || c.y < o.y || c.y >= o.y + SH) continue; const p = L(c.x, c.y); unitSprite(ctx, 'Blood', p.x + 3, p.y + 2, 'bandit'); unitSprite(ctx, 'Fallen', p.x, p.y, c.c as any, c.x % 2 > 1); }
  if (!visible(cam)) ctx.restore();
  // objectives on this screen
  const meta = S.meta;
  if (meta) {
    for (const k of meta.keeps) {
      const [pid, scr, kx, ky, hp, alive, shield] = k; if (scr !== cam) continue;
      const p = L(kx, ky), rank = meta.board.findIndex((b: number[]) => b[0] === pid);
      const finial = rank === 0 ? 'gold' : rank === 1 ? 'silver' : rank === 2 ? 'bronze' : 'plain';
      const state = !alive ? 'ruin' : hp > 0.66 ? 'clean' : hp > 0.33 ? 'cracked-smoking' : 'burning-breached';
      sprites.push({ y: p.y, draw: () => {
        diegSprite(ctx, `keep-${state}-${finial}`, p.x, p.y, ownColour(pid) as any, MAP[cam].flip);
        if (shield) { ctx.strokeStyle = 'rgba(240,199,102,.5)'; ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.ellipse(p.x, p.y - 40, 70, 56, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
        if (alive && (hp < 0.98 || overKeep(p))) bar(ctx, p.x - 20, p.y - 116, 40, hp, teamHex(pid, 3));
        if (overKeep(p)) { const nm = meta.names.find((n: any) => n[0] === pid); if (nm) text(ctx, pid === S.you ? 'YOUR KEEP' : nm[1], p.x, p.y - 128, { align: 'center', color: teamHex(pid, 3), outline: INK }); }
      } });
    }
    for (const sh of meta.shrines) {
      const [scr, owner, awake] = sh; if (scr !== cam) continue;
      const sc = MAP[cam], cx = sc.feature.x, cy = sc.feature.y - 3 + VY;
      for (let i = 0; i < 8; i++) {
        const a = -Math.PI / 2 + i / 8 * Math.PI * 2, anc = sc.extra?.brazierAnchors?.[i], bx = anc ? anc.x : cx + Math.cos(a) * 62, by = anc ? anc.y + VY : cy + Math.sin(a) * 24;
        const lit = awake ? (owner >= 0 ? true : i % 2 === 0) : false;
        sprites.push({ y: by, draw: () => diegSprite(ctx, `brazier-${i + 1}-${lit ? 'lit' : 'unlit'}`, bx, by, owner >= 0 ? ownColour(owner) as any : 'bandit') });
      }
      if (awake) text(ctx, owner >= 0 ? `HELD · 0:${String(awake).padStart(2, '0')}` : `AWAKE · 0:${String(awake).padStart(2, '0')}`, cx, cy - 56, { align: 'center', color: owner >= 0 ? teamHex(owner, 3) : GOLD, outline: INK });
    }
    const mineIdx = meta.mm[cam * 2];
    if ((MAP[cam].kind === 'mine' || MAP[cam].kind === 'outskirt') && mineIdx >= 0) {
      const mf = MAP[cam].extra?.mineFlag ?? { x: MAP[cam].flip ? SW - 506 : 506, y: 87 }; sprites.push({ y: mf.y + VY, draw: () => diegSprite(ctx, 'hoisted-team-flag', mf.x, mf.y + VY, ownColour(mineIdx) as any, MAP[cam].flip) });
    }
    if (MAP[cam].kind === 'mine' || MAP[cam].kind === 'outskirt' || MAP[cam].kind === 'approach') {
      const mf = MAP[cam].extra?.mineFlag ?? MAP[cam].feature, mine = (meta.mines as number[][] | undefined)?.find(x => x[0] === cam);
      const deep = MAP[cam].kind === 'mine', pay = deep ? '1.2' : '0.7';
      const label = mine ? (mine[2] ? 'UNDER ATTACK' : mine[1] ? `YOUR MINE +${pay}/S` : `UNGUARDED: PAYS HALF`) : mineIdx >= 0 ? `${meta.names.find((n: any) => n[0] === mineIdx)?.[1] ?? ''}'S MINE` : `MINE +${pay}/S · CLEAR IT TO TAKE`;
      sprites.push({ y: 9996, draw: () => text(ctx, label, mf.x, mf.y + VY - 48, { align: 'center', color: mine ? (mine[1] && !mine[2] ? GOLD : RED) : mineIdx >= 0 ? teamHex(mineIdx, 3) : DIM, outline: INK }) });
      // taking it over: a bar fills under the name in the taker's colour
      const cp = (meta.caps as number[][] | undefined)?.find(x => x[0] === cam);
      const shown = capShown.get(cam) ?? 0, goal = cp ? cp[2] : 0, f = cp ? (goal < shown ? goal : shown + (goal + 0.05 - shown) * 0.12) : 0; capShown.set(cam, f);
      if (cp && f > 0) sprites.push({ y: 9996, draw: () => bar(ctx, mf.x - 24, mf.y + VY - 36, 48, f, cp[1] >= 0 ? teamHex(cp[1], 3) : '#a0563c') });
    }
  }
  // squads
  const seenFx = !visible(cam);
  for (const s of squads) {
    if (s.x < o.x || s.x >= o.x + SW || s.y < o.y || s.y >= o.y + SH) continue;
    const p = L(s.x, s.y);
    const card = CARDS[s.card], last = S.lastSquads.get(s.id);
    const moving = last ? Math.hypot(last.x - s.x, last.y - s.y) > 0.05 : false;
    if (last && s.count < last.count) {
      S.flash.set(s.id, t);
      for (let k = 0; k < last.count - s.count; k++) if (S.corpses.length < 220) S.corpses.push({ x: s.x + (hash(s.id + k * 7 + Math.floor(t)) - .5) * 20, y: s.y + (hash(s.id * 3 + k) - .5) * 10, t, c: ownColour(s.owner) as any });
    }
    S.lastSquads.set(s.id, { x: s.x, y: s.y, count: s.count });
    const team = s.bandit ? 'bandit' : ownColour(s.owner);
    const big = card.klass === 'large' || card.klass === 'mounted', eng = card.klass === 'engine';
    const n = card.size <= 6 ? Math.min(s.count, card.size) : Math.max(1, Math.round(s.count * 7 / card.size)), cols = eng ? 1 : big ? Math.min(3, n) : Math.max(2, Math.ceil(Math.sqrt(n * 1.3)));
    const dx = big ? 17 : 11, dy = big ? 12 : 9, face = s.face, flip = face < 0;
    const flashT = S.flash.get(s.id) ?? -9;
    const r = Math.max(10, cols * dx * 0.6 + 6);
    if (main) drawn.push({ id: s.id, x: p.x, y: p.y, r, owner: s.owner, card: card.id });
    const sel = S.sel.has(s.id);
    sprites.push({ y: p.y - 30, draw: () => { if (sel) dotEllipse(ctx, p.x, p.y + 4, r + 4, r * 0.45 + 3, teamHex(s.owner, 3)); } });
    const members: { x: number; y: number; name: string; i: number }[] = [];
    if (eng) {
      members.push({ x: p.x, y: p.y + 4, name: atlasName(card.id), i: 0 });
      for (let i = 1; i < n; i++) members.push({ x: p.x - face * (10 + i * 5), y: p.y - 4 + (i % 2) * 9, name: i % 2 ? 'Rammer' : 'Match', i });
    } else {
      for (let i = 0; i < n; i++) {
        const row = Math.floor(i / cols), col = i % cols, rows = Math.ceil(n / cols);
        let x = p.x + (col - (cols - 1) / 2) * dx + (row % 2) * dx * 0.4 + (hash(s.id * 13 + i) - .5) * 3;
        let y = p.y + (row - (rows - 1) / 2) * dy + (hash(s.id * 17 + i) - .5) * 2;
        if (s.fighting) x += face * Math.max(0, Math.sin(t * 9 + i * 1.7)) * (row === 0 || cols < 3 ? 2 : 1);
        if (moving) y -= ((Math.floor(t * 6 + i) % 2) ? 1 : 0);
        const ent = ENTOURAGE[card.id];
        const name = ent && i % 3 !== 1 && card.id !== 'hound' ? ent : (card.id === 'hound' && i === 1 ? ent : atlasName(card.id));
        let nm = name;
        const poses = poseFor(card.id);
        if (s.fighting && poses && (swing(s) ? strikePh() < 0.3 : Math.floor(t * 3 + i * 0.7) % 3 === 0)) nm = poses[(i + Math.floor(t * 2)) % poses.length];
        if (s.routed) { x += (hash(i + Math.floor(t * 8)) - .5) * 2; }
        members.push({ x, y, name: unitRects[nm] ? nm : name, i });
      }
    }
    for (const m of members) sprites.push({ y: m.y, draw: () => {
      ctx.fillStyle = 'rgba(20,17,15,.28)'; ctx.fillRect(Math.round(m.x - 4), Math.round(m.y - 1), 8, 2);
      unitSprite(ctx, m.name, m.x, m.y, team as any, flip, t - flashT < 0.09 && m.i % 3 === 0);
    } });
    // standard-bearer with pennant (stance pose) or fervour pole
    if (!s.bandit) {
      const bx = p.x - face * (cols * dx * 0.5 + 6), by = p.y - 2;
      sprites.push({ y: by, draw: () => {
        if (s.fervour > 0 && s.fighting) diegSprite(ctx, s.fervour >= 3 ? 'war-fever' : `fervour-${s.fervour}`, bx, by, team as any, flip);
        else { unitSprite(ctx, 'Bearer', bx, by, team as any, flip); diegSprite(ctx, `pennant-${['march', 'hold', 'raid'][s.stance]}`, bx + (flip ? 3 : -3), by - 18, team as any, flip); }
      } });
    }
    if (main && swing(s)) sprites.push({ y: 9999, draw: () => strikeRing(ctx, p.x, p.y, r) });
    if (s.routed) sprites.push({ y: 9997, draw: () => text(ctx, 'BROKEN', p.x, p.y - 30, { align: 'center', color: RED, outline: INK }) });
    // hover tag
    if (main) sprites.push({ y: 9998, draw: () => {
      const hv = Math.hypot(S.mouse.x - p.x, S.mouse.y - p.y) < r && nearestHover() === s.id;
      if (hv && !S.mouse.drag && !(S as any).trailer) {
        const nm = s.bandit ? 'BANDITS' : s.owner === S.you ? 'YOURS' : (S.meta?.names.find((q: any) => q[0] === s.owner)?.[1] ?? '');
        rich(ctx, [[nm + ' ', teamHex(s.owner, 3)], [`${card.name} ×${s.count}`, DIM]], p.x, p.y - 32, { align: 'center', outline: INK });
        if (s.owner !== S.you && S.sel.size) {
          const mine = [...S.sel].map(id => squads.find(q => q.id === id)).filter(Boolean) as SquadView[];
          const fear = mine.some(m => counterHint(CARDS[s.card].id, CARDS[m.card].id));
          if (fear) text(ctx, 'COUNTERS YOURS', p.x, p.y - 22, { align: 'center', color: RED, outline: INK });
        }
      }
    } });
    void seenFx;
  }
  // selected squads' banners + paths
  if (meta?.me?.own) for (const [id, bx, by, moving] of meta.me.own) {
    if (!S.sel.has(id)) continue;
    const b = L(bx, by); if (b.x < 0 || b.x > SW || b.y < VY || b.y > VY + SH) continue;
    const sq = squads.find(q => q.id === id);
    if (sq && moving) { const p = L(sq.x, sq.y); if (Math.abs(p.x - b.x) + Math.abs(p.y - b.y) < 900) dotLine(ctx, p.x, p.y, b.x, b.y, teamHex(S.you, 3)); }
    sprites.push({ y: b.y, draw: () => flag(ctx, b.x, b.y, teamHex(S.you, 3)) });
  }
  // default rally banner
  if (meta?.me?.banner && !(S as any).trailer) { const b = L(meta.me.banner.x, meta.me.banner.y); if (b.x >= 0 && b.x < SW && b.y >= VY && b.y < VY + SH) sprites.push({ y: b.y, draw: () => { flag(ctx, b.x, b.y, teamHex(S.you, 1)); text(ctx, 'RALLY', b.x, b.y + 3, { align: 'center', color: DIM, outline: INK }); } }); }
  if (!vis) ctx.filter = FOG_FILTER;
  sprites.sort((a, b) => a.y - b.y).forEach(s => s.draw());
  ctx.filter = 'none';
  // fx
  S.fx = S.fx.filter(e => t - e.t < 0.6);
  for (const e of S.fx) {
    if (e.x < o.x || e.x >= o.x + SW || e.y < o.y || e.y >= o.y + SH) continue;
    const p = L(e.x, e.y), k = (t - e.t) / 0.6;
    if (e.kind === 0 || e.kind === 4) unitSprite(ctx, 'Dust', p.x + (hash(e.t * 1000) - .5) * 8, p.y - k * 6, 'bandit');
    if (e.kind === 1) { ctx.fillStyle = '#eadfc6'; ctx.fillRect(Math.round(p.x - 3 + k * 4), Math.round(p.y - 8 + k * 6), 2, 1); }
    if (e.kind === 2) { ctx.strokeStyle = `rgba(240,199,102,${1 - k})`; ctx.beginPath(); ctx.ellipse(p.x, p.y, 10 + k * 30, 4 + k * 12, 0, 0, 7); ctx.stroke(); }
    if (e.kind === 3) unitSprite(ctx, 'Blood', p.x, p.y + 2, 'bandit');
    if (e.kind === 5 || e.kind === 6) slash(ctx, p.x, p.y, k, e.kind === 6 ? GOLD : BONE);
    if (e.kind === 7 || e.kind === 8 || e.kind === 9) {
      if (e.kind === 7) for (let j = 0; j < 3; j++) unitSprite(ctx, 'Dust', p.x + (j - 1) * 10, p.y - k * 8, 'bandit');
      text(ctx, e.kind === 7 ? 'CHARGE!' : e.kind === 8 ? 'BRACED!' : 'ROUTED', p.x, p.y - 40 - k * 10, { align: 'center', color: e.kind === 9 ? RED : GOLD, outline: INK, alpha: 1 - k * 0.6 });
    }
  }
  // glory / gold pops
  if (main) S.pops = S.pops.filter(p => t - p.t < 1.2);
  if (main) for (const p of S.pops) { const q = L(p.x, p.y); text(ctx, p.text, q.x, q.y - 26 - (t - p.t) * 14, { align: 'center', color: p.color, outline: INK, alpha: 1 - Math.max(0, (t - p.t - 0.8) / 0.4) }); }
  // fog / blight overlays
  if (!vis) drawFog(ctx, cam, t, zk > 1);
  if (S.meta?.burnt?.includes(cam)) { ctx.fillStyle = 'rgba(60,20,10,.18)'; ctx.fillRect(0, VY, SW, SH); for (let i = 0; i < 24; i++) { const x = (hash(i * 7) * SW + t * 8 * (1 + hash(i))) % SW, y = VY + SH - ((t * 20 * (0.5 + hash(i * 3)) + hash(i) * SH) % SH); ctx.fillStyle = i % 3 ? '#e8955a' : '#ec6960'; ctx.fillRect(Math.round(x), Math.round(y), 1, 1); } }
  // first-time tutorial, anchored to your own troops: select, then right-click to move (until you've moved one)
  if (main && !S.seen.order && S.opts.prompts && !S.tut.on && visible(cam)) {
    const own = drawn.filter(d => d.owner === S.you);
    if (own.length) {
      const selHere = own.filter(d => S.sel.has(d.id)), a = selHere[0] ?? own[0], bob = Math.floor(t * 2) % 2;
      const msg = selHere.length ? 'RIGHT-CLICK THE GROUND TO MOVE' : 'CLICK YOUR TROOPS (OR DRAG A BOX) TO SELECT';
      text(ctx, msg, Math.max(90, Math.min(SW - 90, a.x)), a.y - a.r - 30 - bob, { align: 'center', color: GOLD, outline: INK });
      if (selHere.length && S.mouse.y > VY && S.mouse.y < VY + SH) text(ctx, 'RIGHT-CLICK', S.mouse.x + 8, S.mouse.y + 8, { color: GOLD, outline: INK });
    }
  }
}
const overKeep = (p: { x: number; y: number }) => !(S as any).trailer && Math.abs(S.mouse.x - p.x) < 50 && S.mouse.y < p.y && S.mouse.y > p.y - 110;
function counterHint(att: string, def: string) {
  const a = CARD[att], d = CARD[def];
  return (a.traits.includes('brace') && d.klass === 'mounted') || (a.traits.includes('ap') && (d.klass === 'heavy' || d.klass === 'large')) || (a.klass === 'mounted' && (d.range > 40 || d.klass === 'engine')) || (a.traits.includes('cleave') && d.klass === 'light');
}
export function bar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, f: number, c: string) { ctx.fillStyle = INK; ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, w + 2, 3); ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w * Math.max(0, Math.min(1, f))), 1); }
export function dotEllipse(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, c: string) { ctx.fillStyle = c; for (let i = 0; i < 48; i += 2) { const a = i / 48 * Math.PI * 2; ctx.fillRect(Math.round(cx + Math.cos(a) * rx), Math.round(cy + Math.sin(a) * ry), 1, 1); } }
export function dotLine(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, c: string) { const d = Math.hypot(x1 - x0, y1 - y0); ctx.fillStyle = c; for (let s = 6; s < d - 4; s += 5) ctx.fillRect(Math.round(x0 + (x1 - x0) * s / d), Math.round(y0 + (y1 - y0) * s / d), 1, 1); }
export function flag(ctx: CanvasRenderingContext2D, x: number, y: number, c: string) { ctx.fillStyle = INK; ctx.fillRect(x - 1, y - 13, 3, 15); ctx.fillRect(x + 1, y - 14, 8, 7); ctx.fillStyle = BONE; ctx.fillRect(x, y - 12, 1, 13); ctx.fillStyle = c; ctx.fillRect(x + 1, y - 13, 7, 5); }
export function ticks(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, c: string) { ctx.fillStyle = c; const L = 5; for (const [x, y, sx, sy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) { ctx.fillRect(Math.round(sx > 0 ? x : x - L + 1), Math.round(y), L, 1); ctx.fillRect(Math.round(x), Math.round(sy > 0 ? y : y - L + 1), 1, L); } }
// ---- timed strike: a ring closes on each of your fighting squads; tap as it closes
const strikePh = () => { const C = MATCH.strikeCycle, st = S.net.serverNow(); return ((st % C) + C) % C; };
const swing = (s: SquadView) => s.owner === S.you && s.fighting && !s.routed && S.opts.cadence !== 'off';
function strikeRing(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  const C = MATCH.strikeCycle, ph = strikePh(), left = C - ph, res = S.strike, fresh = now() - res.resultT < 0.5;
  if (left < 1.1) { // closing
    const k = left / 1.1, rr = r + 4 + k * 30;
    ring(ctx, x, y - 4, r + 4, '#8a7a5a', 0.6);
    ring(ctx, x, y - 4, rr, k < 0.12 ? GOLD : BONE, 1);
  }
  if (fresh) {
    const q = res.result, c = q === 'perfect' ? GOLD : q === 'good' ? BONE : RED;
    ring(ctx, x, y - 4, r + 4 + (now() - res.resultT) * 24, c, 1 - (now() - res.resultT) * 2);
    text(ctx, q === 'perfect' ? 'PERFECT' : q === 'good' ? 'GOOD' : 'MISS', x, y - r * 0.5 - 22, { align: 'center', color: c, outline: INK });
  }
}
// solid pixel ellipse with an ink shadow, readable over any painting
function ring(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, c: string, alpha: number) {
  const ry = rx * 0.5, n = Math.max(24, Math.round(rx * 3)); ctx.globalAlpha = Math.max(0, alpha);
  for (const [col, oy] of [[INK, 1], [c, 0]] as [string, number][]) { ctx.fillStyle = col; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; ctx.fillRect(Math.round(cx + Math.cos(a) * rx), Math.round(cy + Math.sin(a) * ry) + oy, 1, 1); } }
  ctx.globalAlpha = 1;
}
function slash(ctx: CanvasRenderingContext2D, x: number, y: number, k: number, c: string) {
  ctx.fillStyle = c; ctx.globalAlpha = 1 - k;
  for (let i = -6; i <= 6; i++) ctx.fillRect(Math.round(x + i), Math.round(y - 10 + i * 0.6 + k * 4), 1, 1);
  if (c === GOLD) for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; ctx.fillRect(Math.round(x + Math.cos(a) * (4 + k * 12)), Math.round(y - 10 + Math.sin(a) * (2 + k * 6)), 1, 1); }
  ctx.globalAlpha = 1;
}
// exit chevrons: glow when something matters next door
function chevrons(ctx: CanvasRenderingContext2D) {
  const sc = MAP[S.camera], mm = S.meta?.mm;
  const t = now();
  for (const [side, e] of Object.entries(sc.exits) as [Side, { x: number; y: number }][]) {
    const nb = sc.links.find(j => { const o = MAP[j]; return side === 'n' ? o.r < sc.r : side === 's' ? o.r > sc.r : side === 'e' ? o.c > sc.c : o.c < sc.c; });
    if (nb === undefined) continue;
    const flags = mm ? mm[nb * 2 + 1] : 0, fight = flags & 1, mine = flags & 2;
    const c = fight ? (Math.floor(t * 3) % 2 ? RED : '#842e38') : mine ? GOLD : BONE;
    const x = e.x, y = e.y + VY, dir = side;
    ctx.fillStyle = INK;
    const pts: [number, number][] = [];
    for (let i = 0; i < 4; i++) { const a = i, b = 4 - i; if (dir === 'e') pts.push([x + a - 4, y - b], [x + a - 4, y + b]); if (dir === 'w') pts.push([x - a + 4, y - b], [x - a + 4, y + b]); if (dir === 'n') pts.push([x - b, y - a + 4], [x + b, y - a + 4]); if (dir === 's') pts.push([x - b, y + a - 4], [x + b, y + a - 4]); }
    for (const [px, py] of pts) ctx.fillRect(px - 1, py - 1, 3, 3);
    ctx.fillStyle = c; for (const [px, py] of pts) ctx.fillRect(px, py, 1, 1);
    const nm = MAP[nb].name; const hv = Math.hypot(S.mouse.x - x, S.mouse.y - y) < 14;
    if (hv || fight) text(ctx, fight ? 'FIGHTING' : nm, x + (dir === 'e' ? -8 : dir === 'w' ? 8 : 0), y + (dir === 'n' ? 8 : dir === 's' ? -16 : -4), { align: dir === 'e' ? 'right' : dir === 'w' ? 'left' : 'center', color: c, outline: INK });
  }
}
export function exitAt(x: number, y: number): number {
  const sc = MAP[S.camera];
  for (const [side, e] of Object.entries(sc.exits) as [Side, { x: number; y: number }][]) {
    if (Math.hypot(x - e.x, y - (e.y + VY)) < 14) { const nb = sc.links.find(j => { const o = MAP[j]; return side === 'n' ? o.r < sc.r : side === 's' ? o.r > sc.r : side === 'e' ? o.c > sc.c : o.c < sc.c; }); if (nb !== undefined) return nb; }
  }
  return -1;
}
void MATCH;
