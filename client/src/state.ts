// Shared client state + immediate-mode UI helpers.
import { Net } from './net';
import { text, textWidth, BONE, DIM, GOLD, INK } from './text';
import { sfxClick } from './audio';

export const W = 640, H = 432, TOP = 26, BOT = 46, VIEW_H = 360, VY = TOP;
export type Scene = 'boot' | 'title' | 'options' | 'credits' | 'join' | 'create' | 'lobby' | 'game';
export interface Opts { master: number; music: number; sfx: number; scale: number; colours: 'relative' | 'true'; cadence: 'full' | 'steady' | 'off'; pulse: boolean; prompts: boolean; botLevel: number }
const defaults: Opts = { master: 0.8, music: 0.5, sfx: 0.8, scale: 0, colours: 'relative', cadence: 'full', pulse: false, prompts: true, botLevel: 2 };
const load = <T,>(k: string, d: T): T => { try { const v = localStorage.getItem(k); return v ? { ...d, ...JSON.parse(v) } : d; } catch { return d; } };
const TITLES = ['SIR ODO THE DAMP', 'LADY GRIMSBY', 'THE MILD BARON', 'DAME PUDDLE', 'BROTHER WORT', 'LORD SOGGINGTON', 'OLD MOTHER HEX', 'SIR NETTLES', 'THE PALE MARGRAVE', 'COUNT VELLUM'];

export const S = {
  scene: 'boot' as Scene, back: 'title' as Scene, net: new Net(),
  name: (() => { try { return localStorage.getItem('warhost.name') || TITLES[Math.floor(Math.random() * TITLES.length)]; } catch { return 'SIR ODO THE DAMP'; } })(),
  opts: load<Opts>('warhost.opts', defaults),
  seen: load<Record<string, boolean>>('warhost.seen', {}),
  lobby: null as any, host: false, you: -1, players: [] as any[], meta: null as any, len: 840,
  camera: 0, flick: { from: 0, to: 0, t: 1, dir: 'e' as 'n' | 'e' | 's' | 'w' }, sel: new Set<number>(),
  mouse: { x: 0, y: 0, down: false, right: false, drag: null as null | { x: number; y: number }, dragBust: -1 },
  editing: '' as '' | 'name' | 'code', code: '', err: '', errT: 0, loading: 0,
  pause: false, warTable: false, spaceAt: 0, upgradeOpen: false, alerts: [] as { screen: number; kind: string; t: number }[],
  herald: [] as { text: string; you: boolean; t: number }[], pops: [] as { x: number; y: number; text: string; color: string; t: number }[],
  fx: [] as { x: number; y: number; kind: number; t: number }[], corpses: [] as { x: number; y: number; t: number; c: number }[],
  strike: { cycle: -1, result: '' as string, resultT: -9 },
  tut: { on: false, step: 0, orders: 0, strikes: 0, stance: 0, arrows: 0 },
  zoom: 1, help: false, viewC0: 0, viewR0: 0, zoomAnim: null as null | { from: { x: number; y: number; w: number; h: number }; t: number },
  lastSquads: new Map<number, { x: number; y: number; count: number }>(), flash: new Map<number, number>(),
  t0: performance.now(), frame: 0, ended: false, final: null as any, tab: 0,
  shake: 0, prevGold: 0, lastMeta: 0, netUp: true,
};
export const saveOpts = () => { try { localStorage.setItem('warhost.opts', JSON.stringify(S.opts)); } catch {} };
export const saveSeen = () => { try { localStorage.setItem('warhost.seen', JSON.stringify(S.seen)); } catch {} };
export const saveName = () => { try { localStorage.setItem('warhost.name', S.name); } catch {} };
export const now = () => (performance.now() - S.t0) / 1000;
export function error(msg: string) { S.err = msg; S.errT = now(); }

// ---------- immediate-mode clickables ----------
export interface Hit { x: number; y: number; w: number; h: number; fn: () => void; hover?: () => void; key?: string }
export let hits: Hit[] = [];
export const resetHits = () => { hits = []; };
export const over = (x: number, y: number, w: number, h: number) => S.mouse.x >= x && S.mouse.x < x + w && S.mouse.y >= y && S.mouse.y < y + h;
export function clickAt(x: number, y: number) { for (let i = hits.length - 1; i >= 0; i--) { const h = hits[i]; if (x >= h.x && x < h.x + h.w && y >= h.y && y < h.y + h.h) { h.fn(); return true; } } return false; }
export function region(x: number, y: number, w: number, h: number, fn: () => void) { hits.push({ x, y, w, h, fn }); return over(x, y, w, h); }
// frameless word-button: bone text, hover underline + gold
export function word(ctx: CanvasRenderingContext2D, label: string, x: number, y: number, fn: () => void, o: { align?: 'left' | 'center' | 'right'; scale?: number; color?: string; disabled?: boolean } = {}) {
  const sc = o.scale ?? 1, w = textWidth(label, sc), X = o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w : x;
  const hv = !o.disabled && over(X - 3, y - 3, w + 6, 10 * sc + 6);
  if (!o.disabled) hits.push({ x: X - 3, y: y - 3, w: w + 6, h: 10 * sc + 6, fn: () => { sfxClick(); fn(); } });
  text(ctx, label, X, y, { color: o.disabled ? '#5a5046' : hv ? GOLD : (o.color ?? BONE), outline: INK, scale: sc });
  if (hv) { ctx.fillStyle = GOLD; ctx.fillRect(Math.round(X), Math.round(y + 8 * sc), Math.round(w), sc); }
  return hv;
}
export const dimText = (ctx: CanvasRenderingContext2D, s: string, x: number, y: number, align: 'left' | 'center' | 'right' = 'left') => text(ctx, s, x, y, { color: DIM, outline: INK, align });
export const ownColour = (pid: number) => pid === S.you && S.opts.colours === 'relative' ? 'gold' as const : pid < 0 ? 'bandit' as const : (S.players.find(p => p.id === pid)?.color ?? pid);
