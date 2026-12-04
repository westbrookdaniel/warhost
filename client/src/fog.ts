// Fog of war for screens you have no eyes on: the painting fades to a cold, dim memory, pixel clouds drift
// across it, and the enemy armies you last saw here stand as faded ghosts with how long ago you saw them.
import { CARDS } from '../../shared/defs';
import { MAP, origin, SW, SH } from '../../shared/map';
import { S, VY } from './state';
import { unitSprite, unitRects } from './assets';
import { screenArt, teamHex, seenMemory, FOG_FILTER } from './render';
import { text, BONE, DIM, INK } from './text';

const faded = new Map<HTMLCanvasElement, HTMLCanvasElement>();
export function memoryOf(src: HTMLCanvasElement) {
  let c = faded.get(src); if (c) return c;
  c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
  const x = c.getContext('2d')!; x.drawImage(src, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height), p = d.data;
  // luminance onto a 4-step cold ink ramp: keeps the shapes, loses the colour
  const R = [[22, 20, 24], [42, 41, 46], [66, 65, 70], [100, 98, 100]];
  for (let i = 0; i < p.length; i += 4) {
    const l = (p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11) / 255, j = Math.min(3, Math.floor(l * 4.2));
    p[i] = R[j][0]; p[i + 1] = R[j][1]; p[i + 2] = R[j][2];
  }
  x.putImageData(d, 0, 0); faded.set(src, c); return c;
}

// tileable value-noise clouds, quantised into two dithered tones
let clouds: HTMLCanvasElement[] | null = null;
function makeClouds() {
  const out: HTMLCanvasElement[] = [];
  for (const [seed, cut] of [[7, 0.52], [31, 0.6]] as [number, number][]) {
    const c = document.createElement('canvas'); c.width = SW; c.height = SH; const x = c.getContext('2d')!;
    const d = x.createImageData(SW, SH), p = d.data;
    const hash = (a: number, b: number, k: number) => { let n = (a * 374761393 + b * 668265263 + seed * 982451653 + k * 1442695041) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
    const noise = (u: number, v: number, cells: number, k: number) => {
      const fx = u * cells, fy = v * cells, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
      const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty), w = (a: number) => ((a % cells) + cells) % cells;
      const a = hash(w(x0), w(y0), k), b = hash(w(x0 + 1), w(y0), k), cc = hash(w(x0), w(y0 + 1), k), dd = hash(w(x0 + 1), w(y0 + 1), k);
      return (a + (b - a) * sx) + ((cc + (dd - cc) * sx) - (a + (b - a) * sx)) * sy;
    };
    const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    for (let y = 0; y < SH; y++) for (let x2 = 0; x2 < SW; x2++) {
      const u = x2 / SW, v = y / SH;
      const n = noise(u, v, 6, 1) * 0.55 + noise(u, v, 12, 2) * 0.3 + noise(u, v, 24, 3) * 0.15;
      const dith = (B[(y & 3) * 4 + (x2 & 3)] / 16 - 0.5) * 0.06, val = n + dith, i = (y * SW + x2) * 4;
      if (val > cut + 0.08) { p[i] = 128; p[i + 1] = 124; p[i + 2] = 122; p[i + 3] = 96; }
      else if (val > cut) { p[i] = 96; p[i + 1] = 92; p[i + 2] = 92; p[i + 3] = 64; }
    }
    x.putImageData(d, 0, 0); out.push(c);
  }
  return out;
}

const ago = (s: number) => s < 60 ? `${s}S` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const atlas = (i: number) => { const c = CARDS[i]; const n = c?.id === 'palisade' ? 'Palisade & Bolt-thrower' : c?.name; return n && unitRects[n] ? n : null; };

// drawn over the faded painting and the dimmed structures: drifting clouds, last-seen ghosts, a label
export function drawFog(ctx: CanvasRenderingContext2D, cam: number, t: number, zoomed = false) {
  clouds ??= makeClouds();
  if (!zoomed) clouds.forEach((c, k) => {
    const off = Math.floor((t * (k ? 6 : 3.5)) % SW);
    ctx.drawImage(c, off, VY + k * 3); ctx.drawImage(c, off - SW, VY + k * 3);
  });
  const mem = seenMemory.get(cam), sg = S.meta?.ghosts, o = origin(cam), flags = S.meta?.mm?.[cam * 2 + 1] ?? 0;
  const g = mem ? { screen: cam, age: Math.max(0, Math.round((S.meta?.time ?? 0) - mem.t)), g: mem.g } : sg && sg.screen === cam ? sg : null;
  if (g && g.screen === cam) {
    ctx.save(); ctx.globalAlpha = 0.85; ctx.filter = FOG_FILTER;
    for (const [owner, card, count, x, y] of g.g as number[][]) {
      const n = atlas(card); if (!n) continue;
      const px = x - o.x, py = y - o.y + VY;
      unitSprite(ctx, n, px, py, 'bandit');
      if (zoomed) continue;
      ctx.filter = 'none'; ctx.globalAlpha = 0.8; text(ctx, `×${count}`, px, py + 2, { align: 'center', color: owner < 0 ? DIM : teamHex(owner, 3), outline: INK }); ctx.globalAlpha = 0.85; ctx.filter = FOG_FILTER;
    }
    ctx.restore();
    if (zoomed) return;
    text(ctx, `FOG · LAST SCOUTED ${ago(g.age)} AGO`, SW / 2, VY + SH - 18, { align: 'center', color: BONE, outline: INK });
  } else if (!zoomed) text(ctx, flags & 32 ? 'FOG · SEND AN ARMY TO SEE' : 'UNSCOUTED · SEND AN ARMY TO SEE', SW / 2, VY + SH - 18, { align: 'center', color: DIM, outline: INK });
  void MAP;
}
