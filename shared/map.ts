// The 8x8 grid of screens (docs/MAP_SCREENS.md). Every keep is >= 3 exits from every other keep.
import MANIFEST from '../client/public/art/screens/manifest.json';
export const N = 8, SW = 640, SH = 360;
export const len2 = (dx: number, dy: number) => Math.sqrt(dx * dx + dy * dy);
export type Kind = 'keep' | 'approach' | 'hold' | 'outskirt' | 'mine' | 'shrine' | 'crown';
export interface Screen {
  i: number; r: number; c: number; ring: number; kind: Kind; name: string;
  exits: Partial<Record<Side, { x: number; y: number }>>; // world-local exit points
  links: number[];        // neighbour screen indices with an open edge
  side: number;           // which side of the map this outer screen belongs to (0..3), -1 for inner
  slot: number;           // keep slot index 0..19 for keeps, -1 otherwise
  outskirtOf: number;     // keep slot this outskirt/approach belongs to, -1 otherwise
  feature: { x: number; y: number }; // where the keep/mine/shrine sits on the screen
  art: string; flip: boolean; camp: { x: number; y: number }; extra: Record<string, any>;
}
export type Side = 'n' | 'e' | 's' | 'w';

const ringOf = (r: number, c: number) => Math.min(r, c, N - 1 - r, N - 1 - c);
export const idx = (r: number, c: number) => r * N + c;

const NAMES = ['ASH', 'BRAMBLE', 'CROW', 'DUNMORE', 'ELDER', 'FENN', 'GALLOWS', 'HOLLOW', 'IRONWOOD', 'JUDAS', 'KESTREL',
  'LANTERN', 'MIRE', 'NETTLE', 'OAKEN', 'PALE', 'QUILL', 'RAVEN', 'SORROW', 'THORN', 'UMBER', 'VESPER', 'WOLD', 'YEW'];

export function buildMap(): Screen[] {
  const S: Screen[] = [];
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    const ring = ringOf(r, c);
    S.push({ i: idx(r, c), r, c, ring, kind: (['hold', 'outskirt', 'mine', 'crown'] as Kind[])[ring], name: '', exits: {}, links: [], side: -1, slot: -1, outskirtOf: -1, feature: { x: 320, y: 170 }, art: 'mine', flip: c >= 4, camp: { x: 532, y: 70 }, extra: {} });
  }
  const at = (r: number, c: number) => S[idx(r, c)];
  const link = (a: Screen, b: Screen) => { if (!a.links.includes(b.i)) { a.links.push(b.i); b.links.push(a.i); } };
  let slot = 0;
  // side keeps, clockwise: top, right, bottom, left (positions 2..5)
  const sides: [number, number, number, number][] = []; // keep r,c, outskirt r,c
  for (let i = 2; i < 6; i++) sides.push([0, i, 1, i]);
  for (let i = 2; i < 6; i++) sides.push([i, 7, i, 6]);
  for (let i = 5; i > 1; i--) sides.push([7, i, 6, i]);
  for (let i = 5; i > 1; i--) sides.push([i, 0, i, 1]);
  const corners: [number, number, number, number, number, number][] = [
    [0, 0, 0, 1, 1, 1], [0, 7, 1, 7, 1, 6], [7, 7, 7, 6, 6, 6], [7, 0, 6, 0, 6, 1]];
  // interleave corners so slot order runs around the ring
  const order: { keep: [number, number]; via?: [number, number]; out: [number, number]; side: number }[] = [];
  for (let s = 0; s < 4; s++) {
    const [kr, kc, ar, ac, or, oc] = corners[s];
    order.push({ keep: [kr, kc], via: [ar, ac], out: [or, oc], side: s });
    for (let j = 0; j < 4; j++) { const [a, b, c2, d] = sides[s * 4 + j]; order.push({ keep: [a, b], out: [c2, d], side: s }); }
  }
  for (const o of order) {
    const k = at(...o.keep); k.kind = 'keep'; k.slot = slot; k.side = o.side;
    const out = at(...o.out); out.outskirtOf = slot; out.side = o.side;
    if (o.via) { const v = at(...o.via); v.kind = 'approach'; v.outskirtOf = slot; v.side = o.side; link(k, v); link(v, out); }
    else link(k, out);
    slot++;
  }
  for (const [hr, hc, or, oc] of [[0, 6, 1, 6], [6, 7, 6, 6], [7, 1, 6, 1], [1, 0, 1, 1]]) {
    const h = at(hr, hc); h.kind = 'hold'; h.side = hr === 0 ? 0 : hc === 7 ? 1 : hr === 7 ? 2 : 3; link(h, at(or, oc));
  }
  for (const s of S) {
    if (s.ring === 1) for (const [dr, dc] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
      const r = s.r + dr, c = s.c + dc; if (r < 0 || c < 0 || r >= N || c >= N) continue;
      const t = at(r, c); if (t.ring === 1 || t.ring === 2) link(s, t);
    }
    if (s.ring === 2) for (const [dr, dc] of [[0, 1], [1, 0]]) { const t = at(s.r + dr, s.c + dc); if (t.ring === 2) link(s, t); }
  }
  const shrines = [[2, 3, 3, 3], [3, 5, 3, 4], [5, 4, 4, 4], [4, 2, 4, 3]];
  for (const [r, c, r2, c2] of shrines) { at(r, c).kind = 'shrine'; link(at(r, c), at(r2, c2)); }
  for (const [a, b] of [[[3, 3], [3, 4]], [[3, 4], [4, 4]], [[4, 4], [4, 3]], [[4, 3], [3, 3]]]) link(at(a[0], a[1]), at(b[0], b[1]));
  // exits at edge midpoints toward each linked neighbour
  for (const s of S) for (const j of s.links) {
    const t = S[j];
    const side: Side = t.r < s.r ? 'n' : t.r > s.r ? 's' : t.c > s.c ? 'e' : 'w';
    s.exits[side] = side === 'n' ? { x: 320, y: 6 } : side === 's' ? { x: 320, y: 354 } : side === 'e' ? { x: 634, y: 180 } : { x: 6, y: 180 };
  }
  let n = 0;
  for (const s of S) {
    const nm = NAMES[(s.i * 7 + 3) % NAMES.length];
    s.name = s.kind === 'keep' ? `KEEP ${s.slot + 1}` : s.kind === 'crown' ? 'THE CROWN' : s.kind === 'shrine' ? `SHRINE OF ${nm}` :
      s.kind === 'mine' ? `${nm} MINE` : s.kind === 'hold' ? `${nm} HOLD` : s.kind === 'approach' ? `${nm} GATE` : `${nm} FIELDS`;
    const F: Record<Kind, [string, number, number]> = { keep: ['keep-top', 135, 139], shrine: ['shrine', 320, 189], mine: ['mine', 450, 112],
      outskirt: ['mine', 450, 112], hold: ['ruin', 141, 114], approach: ['ruin', 141, 114], crown: ['crown', 320, 140] };
    const [art, fx, fy] = F[s.kind];
    s.art = art; s.feature = { x: s.flip ? SW - fx : fx, y: fy }; s.camp = { x: s.flip ? SW - 532 : 532, y: 70 };
    // painted screen set: art, flip, exits and features come from the paintings (manifest.json, post-flip coords)
    const m = (MANIFEST as any).slots?.find((x: any) => x.slot === s.i);
    if (m) {
      s.art = m.image.replace('.png', ''); s.flip = !!m.flip; s.extra = m.features;
      for (const [side, e] of Object.entries(m.exits as Record<string, { x: number; y: number }>)) if (s.exits[side as Side])
        s.exits[side as Side] = { x: Math.max(6, Math.min(SW - 6, e.x)), y: Math.max(6, Math.min(SH - 6, e.y)) };
      const f = m.features;
      const pick = f.keepSite ?? f.shrineCentre ?? f.mineFlag ?? f.banditFort ?? f.gatehouse ?? f.oldThrone ?? f.crownApproach ?? f.refoundSite;
      if (pick) s.feature = { x: pick.x, y: pick.y };
      if (s.kind === 'mine' || s.kind === 'outskirt') { const mf = f.mineFlag ?? f.pitMine; if (mf) s.feature = { x: mf.x, y: mf.y - 30 }; }
      if (f.banditCamp) s.camp = { x: f.banditCamp.x, y: f.banditCamp.y };
    }
    n++;
  }
  return S;
}

export const MAP = buildMap();
export const screenAt = (x: number, y: number) => {
  const c = Math.max(0, Math.min(N - 1, Math.floor(x / SW))), r = Math.max(0, Math.min(N - 1, Math.floor(y / SH)));
  return idx(r, c);
};
export const origin = (s: number) => ({ x: (s % N) * SW, y: Math.floor(s / N) * SH });

// BFS path over screens; returns list of screen indices from a to b inclusive.
const pathCache = new Map<number, number[]>();
export function screenPath(a: number, b: number, blocked?: (s: number) => boolean): number[] {
  if (a === b) return [a];
  const key = a * 100 + b;
  if (!blocked && pathCache.has(key)) return pathCache.get(key)!;
  const prev = new Int16Array(64).fill(-1); prev[a] = a; const q = [a];
  while (q.length) {
    const u = q.shift()!;
    if (u === b) break;
    for (const v of MAP[u].links) if (prev[v] < 0 && !(blocked && blocked(v) && v !== b)) { prev[v] = u; q.push(v); }
  }
  if (prev[b] < 0) return [];
  const p = [b]; while (p[0] !== a) p.unshift(prev[p[0]]);
  if (!blocked) pathCache.set(key, p);
  return p;
}
export function sideTo(a: number, b: number): Side {
  const A = MAP[a], B = MAP[b];
  return B.r < A.r ? 'n' : B.r > A.r ? 's' : B.c > A.c ? 'e' : 'w';
}
// waypoints (world coords) from a world point to a target point, through exit sockets
export function route(fx: number, fy: number, tx: number, ty: number): { x: number; y: number }[] {
  const a = screenAt(fx, fy), b = screenAt(tx, ty);
  const p = screenPath(a, b);
  if (!p.length) return [];
  const wps: { x: number; y: number }[] = [];
  for (let k = 0; k < p.length - 1; k++) {
    const s = p[k], t = p[k + 1], o = origin(s), ot = origin(t);
    const e = MAP[s].exits[sideTo(s, t)]!, e2 = MAP[t].exits[sideTo(t, s)]!;
    wps.push({ x: o.x + e.x, y: o.y + e.y }, { x: ot.x + e2.x, y: ot.y + e2.y });
  }
  wps.push({ x: tx, y: ty });
  return wps;
}
// keep a point inside a screen's playable interior
export function clampToScreen(s: number, x: number, y: number) {
  const o = origin(s);
  return { x: Math.max(o.x + 56, Math.min(o.x + SW - 56, x)), y: Math.max(o.y + 48, Math.min(o.y + SH - 40, y)) }; // never park in a doorway
}
