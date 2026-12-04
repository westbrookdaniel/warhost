// Equal-gold duel matrix: every card vs every card on an open screen. Prints win rate rows + outliers.
import { Game } from '../shared/sim';
import { CARDS, CARD } from '../shared/defs';
import { origin } from '../shared/map';
const BUDGET = Number(process.argv[2] || 240);
const ids = CARDS.filter(c => !c.traits.includes('prospect')).map(c => c.id);
const res = new Map<string, number>();
function duel(a: string, b: string, seed: number) {
  const g = new Game(seed); g.addPlayer('A', true); g.addPlayer('B', true); g.phase = 'play'; g.t = 30;
  const o = origin(19); // a shrine screen in the middle
  const mk = (pid: number, id: string, x: number) => { const n = Math.max(1, Math.round(BUDGET / CARD[id].cost)); for (let i = 0; i < n; i++) { const s = g.spawn(pid, id, o.x + x + (i % 2) * 20, o.y + 120 + i * 30); g.setBanner(s, o.x + 320, o.y + 120 + i * 30); s.stance = 'march'; } };
  mk(0, a, 140); mk(1, b, 500);
  for (let i = 0; i < 20 * 90 && g.squads.size; i++) {
    g.squadsTick(0.05);
    const own = [...g.squads.values()]; if (!own.some(s => s.owner === 0) || !own.some(s => s.owner === 1)) break;
  }
  const val = (pid: number) => [...g.squads.values()].filter(s => s.owner === pid).reduce((t, s) => t + CARD[s.card].cost * s.hp / (CARD[s.card].hp * CARD[s.card].size), 0);
  const va = val(0), vb = val(1); return va > vb ? 1 : va < vb ? 0 : 0.5;
}
const wins = new Map<string, number>();
for (const a of ids) for (const b of ids) if (a < b) { let w = 0; for (let s = 0; s < 3; s++) w += duel(a, b, s + 1); res.set(a + '>' + b, w / 3); wins.set(a, (wins.get(a) || 0) + w / 3); wins.set(b, (wins.get(b) || 0) + 1 - w / 3); }
const n = ids.length - 1;
console.log(`budget ${BUDGET}g. overall duel win rate (target ~40-60%, every card beats >=2 and loses to >=2):`);
for (const a of [...ids].sort((x, y) => wins.get(y)! - wins.get(x)!)) {
  const beats = ids.filter(b => b !== a && (a < b ? res.get(a + '>' + b)! : 1 - res.get(b + '>' + a)!) > 0.5).length;
  console.log(`${a.padEnd(12)} ${(100 * wins.get(a)! / n).toFixed(0).padStart(3)}%  beats ${String(beats).padStart(2)}  loses ${String(n - beats).padStart(2)}`);
}
