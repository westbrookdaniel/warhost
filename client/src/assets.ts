// Images: screen paintings, the unit atlas, the in-world (diegetic) atlas; team-recoloured on demand.
import { TEAM, GOLD_RAMP, BANDIT_RAMP } from '../../shared/defs';
import { MAP } from '../../shared/map';

export const img: Record<string, HTMLCanvasElement> = {};
export let unitRects: Record<string, [number, number, number, number]> = {};
export let dieg: Record<string, { rect: number[]; pivot: number[] }> = {};
export let screenMeta: any = {};
const KEY = [[0x3d, 0x0f, 0x3d], [0x7a, 0x1f, 0x7a], [0xb8, 0x2e, 0xb8], [0xf2, 0x5e, 0xf2]];

const load = (src: string) => new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
const toCanvas = (i: CanvasImageSource & { width: number; height: number }, flip = false) => {
  const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d')!;
  if (flip) { x.translate(c.width, 0); x.scale(-1, 1); } x.drawImage(i, 0, 0); return c;
};
export async function loadAssets(progress: (f: number) => void) {
  const screens = [...new Set([...MAP.map(s => s.art), 'keep-top', 'shrine', 'mine', 'ruin', 'crown', 'waste'])];
  const jobs: Promise<void>[] = [];
  let done = 0; const total = screens.length + 5;
  const tick = () => progress(++done / total);
  for (const s of screens) jobs.push(load(`art/screens/${s}.png`).then(i => { img[s] = toCanvas(i); img[s + ':flip'] = toCanvas(i, true); tick(); }));
  jobs.push(load('art/logo.png').then(i => { img.logo = toCanvas(i); tick(); }));
  jobs.push(load('art/units.png').then(i => { img.units = toCanvas(i); tick(); }));
  jobs.push(fetch('art/units.json').then(r => r.json()).then(j => { unitRects = j.rects; tick(); }));
  jobs.push(load('art/screens/diegetic.png').then(i => { img.dieg = toCanvas(i); tick(); }));
  jobs.push(fetch('art/screens/diegetic.json').then(r => r.json()).then(j => { dieg = j.frames; tick(); }));
  jobs.push(fetch('art/screens/screens.json').then(r => r.json()).then(j => { screenMeta = j.screens; }));
  await Promise.all(jobs);
}
// recolour the magenta key ramp to a team ramp; 'gold' = you, 'bandit' = neutrals
const recol = new Map<string, HTMLCanvasElement>();
export function teamSheet(sheet: 'units' | 'dieg', team: number | 'gold' | 'bandit', flip = false): HTMLCanvasElement {
  const key = `${sheet}:${team}:${flip}`; let c = recol.get(key); if (c) return c;
  const ramp = team === 'gold' ? GOLD_RAMP : team === 'bandit' ? BANDIT_RAMP : TEAM[team % TEAM.length];
  const rgb = ramp.map(h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
  const src = img[sheet]; c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
  const x = c.getContext('2d')!; x.drawImage(src, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height);
  for (let i = 0; i < d.data.length; i += 4) {
    if (!d.data[i + 3]) continue;
    for (let k = 0; k < 4; k++) { const K = KEY[k]; if (d.data[i] === K[0] && d.data[i + 1] === K[1] && d.data[i + 2] === K[2]) { d.data[i] = rgb[k][0]; d.data[i + 1] = rgb[k][1]; d.data[i + 2] = rgb[k][2]; break; } }
  }
  x.putImageData(d, 0, 0);
  if (flip) { const f = toCanvas(c, true); recol.set(key, f); return f; }
  recol.set(key, c); return c;
}
// silhouette (white) version of a sheet for hit flashes
export function flashSheet(flip: boolean) {
  const key = `flash:${flip}`; let c = recol.get(key); if (c) return c;
  c = toCanvas(img.units, flip); const x = c.getContext('2d')!; x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff3d6'; x.fillRect(0, 0, c.width, c.height);
  recol.set(key, c); return c;
}
export function unitSprite(ctx: CanvasRenderingContext2D, name: string, x: number, y: number, team: number | 'gold' | 'bandit', flip = false, flash = false) {
  const r = unitRects[name]; if (!r) return;
  const [sx, sy, w, h] = r; const W = img.units.width;
  const sheet = flash ? flashSheet(flip) : teamSheet('units', team, flip);
  const fx = flip ? W - sx - w : sx;
  ctx.drawImage(sheet, fx, sy, w, h, Math.round(x - w / 2), Math.round(y - h), w, h);
}
export function diegSprite(ctx: CanvasRenderingContext2D, name: string, x: number, y: number, team: number | 'gold' | 'bandit' = 'bandit', flip = false) {
  const f = dieg[name]; if (!f) return;
  const [sx, sy, w, h] = f.rect, [px, py] = f.pivot; const sheet = teamSheet('dieg', team, flip); const W = img.dieg.width;
  const fx = flip ? W - sx - w : sx;
  ctx.drawImage(sheet, fx, sy, w, h, Math.round(x - (flip ? w - px : px)), Math.round(y - py), w, h);
}
