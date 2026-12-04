// The 6x6 grid of screens: twenty keeps round the rim, a ring of eight mines and four shrines inside it, and the
// Crown's four screens at the heart. Paintings (and their walk masks) are borrowed from the painted set by kind.
import MANIFEST from '../client/public/art/screens/manifest.json';
export const N = 6, SW = 640, SH = 360;
export const len2 = (dx: number, dy: number) => Math.sqrt(dx * dx + dy * dy);
export type Kind = 'keep' | 'approach' | 'hold' | 'outskirt' | 'mine' | 'shrine' | 'crown';
export interface Screen {
  i: number; r: number; c: number; ring: number; kind: Kind; name: string;
  exits: Partial<Record<Side, { x: number; y: number }>>; // world-local exit points
  links: number[];        // neighbour screen indices with an open edge
  side: number;           // which side of the map this screen belongs to (0..3), -1 for the Crown
  slot: number;           // keep slot index 0..19 for keeps, -1 otherwise
  outskirtOf: number;     // the keep slot whose home mine this is, -1 otherwise
  feature: { x: number; y: number }; // where the keep/mine/shrine sits on the screen
  art: string; flip: boolean; camp: { x: number; y: number }; extra: Record<string, any>;
  src: number;            // which painted slot (art, exits, walk mask) this screen borrows
}
export type Side = 'n' | 'e' | 's' | 'w';

const ringOf = (r: number, c: number) => Math.min(r, c, N - 1 - r, N - 1 - c);
export const idx = (r: number, c: number) => r * N + c;

const NAMES = ['ASH', 'BRAMBLE', 'CROW', 'DUNMORE', 'ELDER', 'FENN', 'GALLOWS', 'HOLLOW', 'IRONWOOD', 'JUDAS', 'KESTREL',
  'LANTERN', 'MIRE', 'NETTLE', 'OAKEN', 'PALE', 'QUILL', 'RAVEN', 'SORROW', 'THORN', 'UMBER', 'VESPER', 'WOLD', 'YEW'];

export function buildMap(): Screen[] {
  const S: Screen[] = [];
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    const ring = ringOf(r, c), corner1 = ring === 1 && (r === 1 || r === N - 2) && (c === 1 || c === N - 2);
    S.push({ i: idx(r, c), r, c, ring, kind: ring === 0 ? 'keep' : ring === 1 ? (corner1 ? 'shrine' : 'mine') : 'crown', name: '', exits: {}, links: [], side: -1, slot: -1, outskirtOf: -1, feature: { x: 320, y: 170 }, art: 'mine', flip: false, camp: { x: 532, y: 70 }, extra: {}, src: -1 });
  }
  const at = (r: number, c: number) => S[idx(r, c)];
  const link = (a: Screen, b: Screen) => { if (!a.links.includes(b.i)) { a.links.push(b.i); b.links.push(a.i); } };
  // keeps clockwise round the rim from the top-left corner, five to a side
  const rim: [number, number][] = [];
  for (let c = 0; c < N - 1; c++) rim.push([0, c]);
  for (let r = 0; r < N - 1; r++) rim.push([r, N - 1]);
  for (let c = N - 1; c > 0; c--) rim.push([N - 1, c]);
  for (let r = N - 1; r > 0; r--) rim.push([r, 0]);
  rim.forEach(([r, c], k) => {
    const s = at(r, c); s.slot = k; s.side = Math.floor(k / 5);
    const corner = (r === 0 || r === N - 1) && (c === 0 || c === N - 1);
    if (corner) return; // corner keeps open onto their two neighbouring keeps
    const ir = r === 0 ? 1 : r === N - 1 ? N - 2 : r, ic = c === 0 ? 1 : c === N - 1 ? N - 2 : c, inner = at(ir, ic);
    link(s, inner); if (inner.kind === 'mine') { inner.outskirtOf = k; inner.side = s.side; } else if (inner.side < 0) inner.side = s.side;
  });
  for (const [r, c] of [[0, 0], [0, N - 1], [N - 1, N - 1], [N - 1, 0]]) {
    const s = at(r, c);
    link(s, at(r, c === 0 ? 1 : N - 2)); link(s, at(r === 0 ? 1 : N - 2, c));
  }
  // the inner ring runs all the way round and opens onto the Crown
  for (const s of S) if (s.ring >= 1) for (const [dr, dc] of [[0, 1], [1, 0]]) {
    const r = s.r + dr, c = s.c + dc; if (r >= N || c >= N) continue;
    const t = at(r, c); if (t.ring >= 1 && (t.ring === s.ring || true)) link(s, t);
  }
  // exits at edge midpoints toward each linked neighbour
  for (const s of S) for (const j of s.links) {
    const t = S[j];
    const side: Side = t.r < s.r ? 'n' : t.r > s.r ? 's' : t.c > s.c ? 'e' : 'w';
    s.exits[side] = side === 'n' ? { x: 320, y: 6 } : side === 's' ? { x: 320, y: 354 } : side === 'e' ? { x: 634, y: 180 } : { x: 6, y: 180 };
  }
  // borrow a painting of the same kind whose roads best match this screen's exits (each used as evenly as possible)
  const slots = (MANIFEST as any).slots as any[], used = new Map<number, number>();
  const prefix: Record<string, string[]> = { keep: ['keep-'], mine: ['mine-', 'outskirt-'], shrine: ['shrine-'], crown: ['crown-'] };
  for (const s of S) {
    const want = Object.keys(s.exits);
    const cands = slots.filter(m => prefix[s.kind].some(p => m.image.startsWith(p)));
    let best = cands[0], bs = -1e9;
    for (const m of cands) {
      const have = Object.keys(m.exits ?? {});
      let sc = want.filter(w => have.includes(w)).length * 3 - have.filter(h => !want.includes(h)).length - (used.get(m.slot) ?? 0) * 2;
      if (s.kind === 'crown') sc += m.image === `crown-${s.r < N / 2 ? 'n' : 's'}${s.c < N / 2 ? 'w' : 'e'}.png` ? 100 : 0;
      if (sc > bs) { bs = sc; best = m; }
    }
    s.src = best.slot; used.set(best.slot, (used.get(best.slot) ?? 0) + 1);
  }
  // drop links the paintings have no road for (no paths cut through rivers and forest), unless that would
  // strand a screen; the few that must stay get a carved track instead
  const roads = (x: Screen) => Object.keys(slots.find(m => m.slot === x.src)?.exits ?? {});
  const sideOf = (a: Screen, b: Screen): Side => b.r < a.r ? 'n' : b.r > a.r ? 's' : b.c > a.c ? 'e' : 'w';
  const connected = () => { const seen = new Set([0]), q = [0]; while (q.length) { const u = q.shift()!; for (const v of S[u].links) if (!seen.has(v)) { seen.add(v); q.push(v); } } return seen.size === S.length; };
  for (const a of S) for (const j of [...a.links]) {
    const b = S[j]; if (b.i < a.i) continue;
    if (roads(a).includes(sideOf(a, b)) && roads(b).includes(sideOf(b, a))) continue;
    a.links = a.links.filter(x => x !== b.i); b.links = b.links.filter(x => x !== a.i);
    if (!connected()) { a.links.push(b.i); b.links.push(a.i); }
  }
  for (const s of S) { s.exits = {}; for (const j of s.links) { const side = sideOf(s, S[j]); s.exits[side] = side === 'n' ? { x: 320, y: 6 } : side === 's' ? { x: 320, y: 354 } : side === 'e' ? { x: 634, y: 180 } : { x: 6, y: 180 }; } }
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
    const m = (MANIFEST as any).slots?.find((x: any) => x.slot === s.src);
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
  const prev = new Int16Array(N * N).fill(-1); prev[a] = a; const q = [a];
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
