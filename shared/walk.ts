// Walkable masks from the paintings (screens.json RLE) -> per-screen 8 px grids, line-of-sight and A* inside a screen.
import { MAP, SW, SH, origin, screenAt } from './map';

export const CELL = 8, GW = SW / CELL, GH = Math.ceil(SH / CELL);
let grids: (Uint8Array | null)[] = new Array(MAP.length).fill(null);
export const hasMasks = () => grids.some(Boolean);

function decode(rle: number[]): Uint8Array {
  const px = new Uint8Array(SW * SH); let i = 0, walk = 0;
  for (const run of rle) { if (walk) px.fill(1, i, i + run); i += run; walk ^= 1; }
  return px;
}
function toGrid(px: Uint8Array, flip: boolean): Uint8Array {
  const g = new Uint8Array(GW * GH);
  for (let gy = 0; gy < GH; gy++) for (let gx = 0; gx < GW; gx++) {
    let n = 0, t = 0;
    for (let y = gy * CELL; y < Math.min(SH, gy * CELL + CELL); y++) for (let x = gx * CELL; x < gx * CELL + CELL; x++) { t++; n += px[y * SW + (flip ? SW - 1 - x : x)]; }
    g[gy * GW + gx] = n * 2 >= t ? 1 : 0;
  }
  return g;
}
// screens: screens.json "screens" object; slotArt(i) -> { art, flip } (from the manifest or the map defaults)
export function loadMasks(screens: Record<string, any>, slotArt: (i: number) => { art: string; flip: boolean } = i => ({ art: MAP[i].art, flip: MAP[i].flip })) {
  const cache = new Map<string, Uint8Array>();
  grids = MAP.map(s => {
    const { art, flip } = slotArt(s.i); const meta = screens[art]; const rle = meta?.walkableMask?.rle;
    if (!rle) return null;
    const key = art + flip; if (!cache.has(key)) cache.set(key, toGrid(decode(rle), flip));
    const g = cache.get(key)!.slice();
    // exits are always walkable a few cells deep so sockets connect
    for (const e of Object.values(s.exits)) if (e) {
      // carve from the socket toward the screen centre until we reach open ground (guards art/exit mismatches)
      let cx = Math.floor(e.x / CELL), cy = Math.floor(e.y / CELL); const tx = GW >> 1, ty = GH >> 1; let open = 0;
      for (let step = 0; step < 60 && open < 3; step++) {
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const x = cx + dx, y = cy + dy; if (x >= 0 && y >= 0 && x < GW && y < GH) g[y * GW + x] = 1; }
        const nx = cx + Math.sign(tx - cx) * (Math.abs(tx - cx) > Math.abs(ty - cy) ? 1 : 0), ny = cy + Math.sign(ty - cy) * (Math.abs(tx - cx) > Math.abs(ty - cy) ? 0 : 1);
        cx = nx; cy = ny; const base = cache.get(key)!; open = base[cy * GW + cx] ? open + 1 : 0;
      }
    }
    return g;
  });
}
export function walkable(x: number, y: number): boolean {
  const s = screenAt(x, y), g = grids[s]; if (!g) return true;
  const o = origin(s), gx = Math.floor((x - o.x) / CELL), gy = Math.floor((y - o.y) / CELL);
  if (gx < 0 || gy < 0 || gx >= GW || gy >= GH) return false;
  return g[gy * GW + gx] === 1;
}
// nearest walkable point on the same screen (for clicks on trees, keep sites, etc.)
export function nearestWalkable(x: number, y: number): { x: number; y: number } {
  if (walkable(x, y)) return { x, y };
  for (let r = 1; r < 30; r++) for (let a = 0; a < 16; a++) {
    const px = x + DIRS[a][0] * r * CELL, py = y + DIRS[a][1] * r * CELL;
    if (screenAt(px, py) === screenAt(x, y) && walkable(px, py)) return { x: px, y: py };
  }
  return { x, y };
}
const DIRS: [number, number][] = [[1, 0], [0.92, 0.38], [0.71, 0.71], [0.38, 0.92], [0, 1], [-0.38, 0.92], [-0.71, 0.71], [-0.92, 0.38], [-1, 0], [-0.92, -0.38], [-0.71, -0.71], [-0.38, -0.92], [0, -1], [0.38, -0.92], [0.71, -0.71], [0.92, -0.38]];
function los(x0: number, y0: number, x1: number, y1: number) {
  const dx = x1 - x0, dy = y1 - y0, n = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / (CELL / 2));
  for (let i = 1; i < n; i++) if (!walkable(x0 + dx * i / n, y0 + dy * i / n)) return false;
  return true;
}
// A* inside one screen, smoothed by line of sight. Returns intermediate waypoints (excluding start, including end).
export function localPath(x0: number, y0: number, x1: number, y1: number): { x: number; y: number }[] {
  const s = screenAt(x0, y0), g = grids[s];
  if (!g || s !== screenAt(x1, y1) || los(x0, y0, x1, y1)) return [{ x: x1, y: y1 }];
  const o = origin(s), sx = clampI(Math.floor((x0 - o.x) / CELL), GW), sy = clampI(Math.floor((y0 - o.y) / CELL), GH);
  const tx = clampI(Math.floor((x1 - o.x) / CELL), GW), ty = clampI(Math.floor((y1 - o.y) / CELL), GH);
  const start = sy * GW + sx, goal = ty * GW + tx, key = s * 1e7 + start * 4000 + goal;
  const hit = cache.get(key);
  if (hit) return [...hit.slice(0, -1), { x: x1, y: y1 }];
  const N = GW * GH, gs = new Float32Array(N).fill(1e9), came = new Int32Array(N).fill(-1), closed = new Uint8Array(N);
  const h = (i: number) => { const ax = i % GW, ay = (i / GW) | 0, ddx = Math.abs(ax - tx), ddy = Math.abs(ay - ty); return Math.max(ddx, ddy) + 0.414 * Math.min(ddx, ddy); };
  // binary heap of [f, node]
  const hf: number[] = [], hn: number[] = [];
  const push = (fv: number, n: number) => { let i = hf.length; hf.push(fv); hn.push(n); while (i > 0) { const p = (i - 1) >> 1; if (hf[p] <= hf[i]) break; [hf[p], hf[i]] = [hf[i], hf[p]]; [hn[p], hn[i]] = [hn[i], hn[p]]; i = p; } };
  const pop = () => { const n = hn[0]; const lf = hf.pop()!, ln = hn.pop()!; if (hf.length) { hf[0] = lf; hn[0] = ln; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < hf.length && hf[l] < hf[m]) m = l; if (r < hf.length && hf[r] < hf[m]) m = r; if (m === i) break; [hf[m], hf[i]] = [hf[i], hf[m]]; [hn[m], hn[i]] = [hn[i], hn[m]]; i = m; } } return n; };
  gs[start] = 0; push(h(start), start);
  while (hf.length) {
    const u = pop(); if (u === goal) break; if (closed[u]) continue; closed[u] = 1;
    const ux = u % GW, uy = (u / GW) | 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue; const vx = ux + dx, vy = uy + dy; if (vx < 0 || vy < 0 || vx >= GW || vy >= GH) continue;
      // water and woods aren't walls, just expensive: paths go round when they can and wade when they must
      const v = vy * GW + vx, cost = (dx && dy ? 1.414 : 1) * (g[v] || v === goal ? 1 : ROUGH);
      const ng = gs[u] + cost; if (ng < gs[v]) { gs[v] = ng; came[v] = u; push(ng + h(v), v); }
    }
  }
  if (came[goal] < 0) return [{ x: x1, y: y1 }];
  const cells: { x: number; y: number }[] = []; for (let c = goal; c !== start && c >= 0; c = came[c]) cells.unshift({ x: o.x + (c % GW) * CELL + CELL / 2, y: o.y + ((c / GW) | 0) * CELL + CELL / 2 });
  cells[cells.length - 1] = { x: x1, y: y1 };
  // string-pull
  const out: { x: number; y: number }[] = []; let cx = x0, cy = y0, k = 0;
  while (k < cells.length) { let far = k; for (let j = cells.length - 1; j > k; j--) if (los(cx, cy, cells[j].x, cells[j].y)) { far = j; break; } out.push(cells[far]); cx = cells[far].x; cy = cells[far].y; k = far + 1; }
  if (cache.size > 20000) cache.clear();
  cache.set(key, out);
  return out;
}
const ROUGH = 6;
const cache = new Map<number, { x: number; y: number }[]>();
const clampI = (v: number, n: number) => Math.max(0, Math.min(n - 1, v));

// per-slot masks already baked post-flip (art/tools/bake_walk.py -> walk.json)
export function loadSlotMasks(walk: Record<string, number[]>) {
  loadMasks(Object.fromEntries(Object.entries(walk).map(([k, v]) => ['slot' + k, { walkableMask: { rle: v } }])), i => ({ art: 'slot' + MAP[i].src, flip: false }));
}
