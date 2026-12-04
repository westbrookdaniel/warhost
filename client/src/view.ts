// Zoom: 1 screen (the painted view), a 3x3 block, or the whole 8x8 map. The view is a rectangle in world space
// that eases between levels; zoomed out, the arrow keys slide that rectangle a tile at a time.
import { N, SW, SH } from '../../shared/map';
import { S, VY } from './state';

export const ZOOMS = [1, 3, N];
type Rect = { x: number; y: number; w: number; h: number };
const clampC = (v: number, k: number) => Math.max(0, Math.min(N - k, v));
// the k x k block of screens in view (top-left cell c0, r0)
export function block() {
  const k = S.zoom;
  if (k === 1) return { k, c0: S.camera % N, r0: Math.floor(S.camera / N) };
  return { k, c0: clampC(S.viewC0, k), r0: clampC(S.viewR0, k) };
}
export function targetRect(): Rect { const { k, c0, r0 } = block(); return { x: c0 * SW, y: r0 * SH, w: k * SW, h: k * SH }; }
const ease = (t: number) => 1 - Math.pow(1 - t, 3);
export function viewRect(): Rect {
  const a = S.zoomAnim, to = targetRect(); if (!a || a.t >= 1) return to;
  const e = ease(a.t), f = a.from; return { x: f.x + (to.x - f.x) * e, y: f.y + (to.y - f.y) * e, w: f.w + (to.w - f.w) * e, h: f.h + (to.h - f.h) * e };
}
export const animating = () => !!S.zoomAnim && S.zoomAnim.t < 1;
export function toCanvas(wx: number, wy: number) { const r = viewRect(), sc = SW / r.w; return { x: (wx - r.x) * sc, y: VY + (wy - r.y) * sc }; }
export function toWorld(x: number, y: number) { const r = viewRect(), sc = r.w / SW; return { x: r.x + x * sc, y: r.y + (y - VY) * sc }; }
export function screenAtCanvas(x: number, y: number) { const w = toWorld(x, y); return Math.max(0, Math.min(N - 1, Math.floor(w.y / SH))) * N + Math.max(0, Math.min(N - 1, Math.floor(w.x / SW))); }
// a screen's rectangle on the canvas (null when out of view)
export function cellRect(s: number) {
  const r = viewRect(), sc = SW / r.w, wx = (s % N) * SW, wy = Math.floor(s / N) * SH;
  const x = Math.round((wx - r.x) * sc), y = VY + Math.round((wy - r.y) * sc), x2 = Math.round((wx + SW - r.x) * sc), y2 = VY + Math.round((wy + SH - r.y) * sc);
  if (x2 <= 0 || y2 <= VY || x >= SW || y >= VY + SH) return null;
  return { x, y, w: x2 - x, h: y2 - y };
}
// change zoom (and/or the zoomed-out block, and/or the focused screen) with an eased transition
export function setView(zoom: number, opts: { camera?: number; c0?: number; r0?: number } = {}) {
  const from = viewRect();
  if (opts.camera !== undefined) S.camera = opts.camera;
  S.zoom = zoom;
  if (zoom > 1) { const c = S.camera % N, r = Math.floor(S.camera / N); S.viewC0 = clampC(opts.c0 ?? c - Math.floor(zoom / 2), zoom); S.viewR0 = clampC(opts.r0 ?? r - Math.floor(zoom / 2), zoom); }
  S.zoomAnim = { from, t: 0 }; S.flick.t = 1;
}
export function tickView(dt: number) { if (S.zoomAnim && S.zoomAnim.t < 1) S.zoomAnim.t = Math.min(1, S.zoomAnim.t + dt / ((S as any).zoomDur ?? 0.28)); }
