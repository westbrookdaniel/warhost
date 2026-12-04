// Auto-tune: scale each combat card's hp+dps toward a 50% equal-gold duel win rate, then rewrite shared/defs.ts.
import { Game } from '../shared/sim';
import { CARDS, CARD } from '../shared/defs';
import { origin } from '../shared/map';
const ITERS = Number(process.argv[2] || 5), BUDGETS = [200, 400];
const SPECIAL = new Set(['rats', 'ram', 'prospector']); // role cards, kept weak in duels on purpose
const ids = CARDS.filter(c => !SPECIAL.has(c.id)).map(c => c.id);
function duel(a: string, b: string, seed: number, B: number) {
  const g = new Game(seed); g.addPlayer('A', true); g.addPlayer('B', true); g.phase = 'play'; g.t = 30;
  const o = origin(19);
  const mk = (pid: number, id: string, x: number) => {
    const c = CARD[id]; let left = B, i = 0;
    while (left > 0) { const frac = Math.min(1, left / c.cost); const s = g.spawn(pid, id, o.x + x + (i % 2) * 20, o.y + 90 + i * 34); s.count = Math.max(1, Math.round(c.size * frac)); s.hp = s.count * c.hp; g.setBanner(s, o.x + 320, s.y); left -= c.cost; i++; }
  };
  mk(0, a, 120); mk(1, b, 520);
  for (let i = 0; i < 20 * 90; i++) { g.squadsTick(0.05); const own = [...g.squads.values()]; if (!own.some(s => s.owner === 0) || !own.some(s => s.owner === 1)) break; }
  const val = (pid: number) => [...g.squads.values()].filter(s => s.owner === pid).reduce((t, s) => t + CARD[s.card].cost * s.hp / (CARD[s.card].hp * CARD[s.card].size), 0);
  const va = val(0), vb = val(1); return va > vb ? 1 : va < vb ? 0 : 0.5;
}
function matrix() {
  const wins = new Map<string, number>(ids.map(i => [i, 0])); let n = 0;
  for (const a of ids) for (const b of ids) if (a < b) for (const B of BUDGETS) for (let s = 1; s <= 2; s++) { const w = (duel(a, b, s, B) + 1 - duel(b, a, s + 9, B)) / 2; wins.set(a, wins.get(a)! + w); wins.set(b, wins.get(b)! + 1 - w); }
  const per = (ids.length - 1) * BUDGETS.length * 2;
  return new Map([...wins].map(([k, v]) => [k, v / per]));
}
for (let it = 0; it < ITERS; it++) {
  const w = matrix();
  const spread = [...w.values()]; const lo = Math.min(...spread), hi = Math.max(...spread);
  console.log(`iter ${it}: win rates ${(lo * 100).toFixed(0)}..${(hi * 100).toFixed(0)}%`);
  for (const [id, r] of w) { const k = Math.pow(0.5 / Math.max(0.03, Math.min(0.97, r)), 0.35); CARD[id].hp = +(CARD[id].hp * Math.sqrt(k)).toFixed(1); CARD[id].dps = +(CARD[id].dps * Math.sqrt(k)).toFixed(2); }
}
const w = matrix();
for (const id of ids.sort((a, b) => w.get(b)! - w.get(a)!)) console.log(`${id.padEnd(12)} ${(w.get(id)! * 100).toFixed(0).padStart(3)}%  hp ${CARD[id].hp}  dps ${CARD[id].dps}`);
// write back
const path = new URL('../shared/defs.ts', import.meta.url).pathname;
let src = await Bun.file(path).text();
for (const id of ids) {
  const re = new RegExp(`(C\\('${id}', '[^']+', '[a-z]+', \\d+, \\d+, )([\\d.]+), ([\\d.]+),`);
  src = src.replace(re, `$1${CARD[id].hp}, ${CARD[id].dps},`);
}
await Bun.write(path, src); console.log('defs.ts updated');
