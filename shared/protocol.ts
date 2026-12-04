// Wire format. Squads + combat fx go as a compact binary frame at 20 Hz; everything else is JSON at 4 Hz.
import { CARDS } from './defs';

export const CARD_INDEX: Record<string, number> = Object.fromEntries(CARDS.map((c, i) => [c.id, i]));
const STANCE = ['march', 'hold', 'raid'];

export interface SquadView { id: number; owner: number; card: number; count: number; x: number; y: number; face: number; fighting: boolean; fervour: number; stance: number; bandit: boolean; routed?: boolean }
export interface HitView { x: number; y: number; kind: number }

// frame: u8 type(1) | f32 time | u16 nSquads | u16 nHits | squads(11 B) | hits(5 B)
export function encodeFrame(time: number, squads: SquadView[], hits: HitView[]): Uint8Array {
  const buf = new ArrayBuffer(9 + squads.length * 11 + hits.length * 5), v = new DataView(buf);
  v.setUint8(0, 1); v.setFloat32(1, time); v.setUint16(5, squads.length); v.setUint16(7, hits.length);
  let o = 9;
  for (const s of squads) {
    v.setUint16(o, s.id & 0xffff); v.setInt8(o + 2, s.owner); v.setUint8(o + 3, s.card); v.setUint8(o + 4, Math.min(255, s.count));
    v.setUint8(o + 5, (s.face > 0 ? 1 : 0) | (s.fighting ? 2 : 0) | (s.stance << 2) | (Math.min(3, Math.floor(s.fervour)) << 4) | (s.bandit ? 64 : 0) | (s.routed ? 128 : 0));
    v.setUint16(o + 6, Math.floor(s.x) & 0xffff);
    v.setUint16(o + 8, Math.round(s.y) & 0xffff);
    v.setUint8(o + 10, Math.round((s.x % 1) * 255));
    o += 11;
  }
  for (const h of hits) { v.setUint16(o, Math.round(h.x)); v.setUint16(o + 2, Math.round(h.y)); v.setUint8(o + 4, h.kind); o += 5; }
  return new Uint8Array(buf);
}
export function decodeFrame(buf: ArrayBuffer): { time: number; squads: SquadView[]; hits: HitView[] } | null {
  const v = new DataView(buf); if (v.getUint8(0) !== 1) return null;
  const time = v.getFloat32(1), n = v.getUint16(5), nh = v.getUint16(7); const squads: SquadView[] = [], hits: HitView[] = [];
  let o = 9;
  for (let i = 0; i < n; i++) {
    const f = v.getUint8(o + 5);
    squads.push({ id: v.getUint16(o), owner: v.getInt8(o + 2), card: v.getUint8(o + 3), count: v.getUint8(o + 4), face: f & 1 ? 1 : -1, fighting: !!(f & 2), stance: (f >> 2) & 3, fervour: (f >> 4) & 3, bandit: !!(f & 64), routed: !!(f & 128),
      x: v.getUint16(o + 6) + v.getUint8(o + 10) / 255, y: v.getUint16(o + 8) });
    o += 11;
  }
  for (let i = 0; i < nh; i++) { hits.push({ x: v.getUint16(o), y: v.getUint16(o + 2), kind: v.getUint8(o + 4) }); o += 5; }
  return { time, squads, hits };
}
export const stanceIndex = (s: string) => Math.max(0, STANCE.indexOf(s));
export const STANCES = STANCE;
