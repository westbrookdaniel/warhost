// Headless balance + pacing harness: bot rooms on the real sim. `bun run sim [matches] [players] [seed]`
import { Game } from '../shared/sim';
import { botThink } from '../shared/bots';
import { CARD, MATCH } from '../shared/defs';
import { screenAt } from '../shared/map';
import { loadSlotMasks } from '../shared/walk';
loadSlotMasks(await Bun.file(new URL('../client/public/art/screens/walk.json', import.meta.url).pathname).json());

const avgN = (a: number[]) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
const fxN = new Map<number, number>();
const [M = 6, P = 20, SEED = 1] = process.argv.slice(2).map(Number);
const agg = { firstFight: [] as number[], idle: [] as number[], longestQuiet: [] as number[], idleLate: [] as number[], musters: new Map<string, number>(), wins: new Map<string, number>(), docWins: new Map<string, number>(), docPicks: new Map<string, number>(), raze: [] as number[], gloryLate: [] as number[], bankCapped: [] as number[], comeback: 0, comebackN: 0, coronations: 0, drumWin: [0, 0], ms: [] as number[], cards: new Map<string, { n: number; top: number }>() };
for (let m = 0; m < M; m++) {
  const t0 = performance.now();
  const g = new Game(SEED + m * 977);
  for (let i = 0; i < P; i++) g.addPlayer(`BOT ${i + 1}`, true);
  g.start();
  let first = -1, idle = 0, idleLate = 0, quietRun = 0, longest = 0, capped = 0, razes = 0, gloryAt10 = 0;
  let mid: { id: number; g: number }[] = [];
  const perPlayerIdle = new Map<number, number>();
  while (g.phase !== 'ended') {
    for (const p of g.players) botThink(g, p, { drum: p.id % 2 === 0 });
    g.step();
    if (g.phase !== 'play') continue;
    for (const h of g.hits) if (!(h as any).n) { (h as any).n = 1; if (true) fxN.set(h.kind, (fxN.get(h.kind) || 0) + 1); }
    if (Math.abs(g.t - 300) < 0.01) { const inc = g.players.map(p => g.income(p) / g.incomeMult()); (agg as any).econ ??= []; (agg as any).econ.push(`5:00: mines owned ${g.mines.filter(mi => mi.owner >= 0).length}/${g.mines.length}, base income avg ${avgN(inc).toFixed(2)} min ${Math.min(...inc).toFixed(2)} max ${Math.max(...inc).toFixed(2)}`); }
    const fighting = [...g.squads.values()].some(s => s.owner >= 0 && g.t - s.fighting < 0.2);
    if (fighting && first < 0) first = g.t;
    // per-player combat-idle: a lord with no squad in a fight
    let idleNow = 0;
    for (const p of g.players) { const f = [...g.squads.values()].some(s => s.owner === p.id && g.t - s.fighting < 1); if (!f) idleNow++; }
    const frac = idleNow / g.players.length; idle += frac; if (g.t > 660) idleLate += frac;
    if (!fighting) { quietRun += 1 / MATCH.tick; longest = Math.max(longest, quietRun); } else quietRun = 0;
    for (const p of g.players) if (p.gold >= 399) capped++;
    if (Math.abs(g.t - 450) < 0.01) mid = g.rankList().map(p => ({ id: p.id, g: p.glory }));
    if (Math.abs(g.t - 660) < 0.01) gloryAt10 = g.players.reduce((a, p) => a + p.glory, 0);
  }
  const ticks = g.t * MATCH.tick;
  agg.firstFight.push(first); agg.idle.push(idle / ticks); agg.idleLate.push(idleLate / Math.max(1, (g.t - 600) * MATCH.tick)); agg.longestQuiet.push(longest);
  agg.bankCapped.push(capped / ticks / P);
  const total = g.players.reduce((a, p) => a + p.glory, 0); agg.gloryLate.push(1 - gloryAt10 / total);
  for (const p of g.players) { agg.docPicks.set(p.doctrine!, (agg.docPicks.get(p.doctrine!) || 0) + 1); }
  const ranks = g.rankList(); const top3 = new Set(ranks.slice(0, 3).map(p => p.id));
  for (const p of ranks.slice(0, 3)) agg.docWins.set(p.doctrine!, (agg.docWins.get(p.doctrine!) || 0) + 1);
  const bottomHalf = mid.slice(Math.floor(mid.length / 2)); agg.comebackN += bottomHalf.length; agg.comeback += bottomHalf.filter(x => top3.has(x.id)).length;
  for (const e of g.events) if (e.kind === 'raze') razes++; if (g.events.some(e => e.kind === 'coronation' && e.text.includes('BEGINS'))) agg.coronations++;
  agg.raze.push(razes);
  for (const p of g.players) { (p.id % 2 === 0 ? agg.drumWin[0] += top3.has(p.id) ? 1 : 0 : agg.drumWin[1] += top3.has(p.id) ? 1 : 0); }
  for (const p of g.players) for (const [k, v] of Object.entries(p.stats)) void k, v;
  for (const p of g.players) for (const [c, n] of Object.entries((p as any).cardCount ?? {})) { const e = agg.cards.get(c) ?? { n: 0, top: 0 }; e.n += n as number; if (top3.has(p.id)) e.top += n as number; agg.cards.set(c, e); }
  agg.ms.push(performance.now() - t0);
  { const inc = g.players.map(p => g.income(p) / g.incomeMult()); const own = g.players.map(p => g.mines.filter(mi => mi.owner === p.id).length); const gu = g.mines.filter(mi => mi.owner >= 0 && mi.guarded).length, ow = g.mines.filter(mi => mi.owner >= 0).length;
    (agg as any).econ ??= []; (agg as any).econ.push(`end: mines owned ${ow}/${g.mines.length} (${gu} guarded) avg ${avgN(own).toFixed(1)}/lord, base income ${avgN(inc).toFixed(2)} min ${Math.min(...inc).toFixed(2)} max ${Math.max(...inc).toFixed(2)}`); }
  { const ev = g.events; (agg as any).fx ??= []; }
  console.log(`match ${m + 1}: winner ${g.players[g.winner].name} (${g.players[g.winner].doctrine}) glory ${ranks[0].glory.toFixed(0)}/${ranks[1].glory.toFixed(0)}/${ranks[2].glory.toFixed(0)}  first fight ${first.toFixed(1)}s  idle ${(100 * idle / ticks).toFixed(0)}%  late idle ${(100 * idleLate / Math.max(1, (g.t - 600) * MATCH.tick)).toFixed(0)}%  longest quiet ${longest.toFixed(0)}s  razes ${razes}  ${(performance.now() - t0).toFixed(0)}ms`);
}
const avg = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
console.log((agg as any).econ.join('\n'));
console.log(`per match: charges ${((fxN.get(7) || 0) / M).toFixed(0)}  braced ${((fxN.get(8) || 0) / M).toFixed(0)}  routs ${((fxN.get(9) || 0) / M).toFixed(0)}  strikes good ${((fxN.get(5) || 0) / M).toFixed(0)} perfect ${((fxN.get(6) || 0) / M).toFixed(0)}  war cries ${((fxN.get(2) || 0) / M).toFixed(0)}`);
console.log('\n== gates ==');
console.log(`first fight median-ish ${avg(agg.firstFight).toFixed(1)}s (gate <40)`);
console.log(`combat-idle ${(100 * avg(agg.idle)).toFixed(0)}% (gate <35)   after 10:00 ${(100 * avg(agg.idleLate)).toFixed(0)}% (gate <20)`);
console.log(`longest quiet (any fight anywhere) ${avg(agg.longestQuiet).toFixed(0)}s (gate <45)`);
console.log(`glory earned after 10:00 ${(100 * avg(agg.gloryLate)).toFixed(0)}% (target ~50)`);
console.log(`time at bank cap ${(100 * avg(agg.bankCapped)).toFixed(1)}% (gate <5)`);
console.log(`comeback: bottom half at 7:30 -> top3 ${(100 * agg.comeback / Math.max(1, agg.comebackN)).toFixed(1)}% (target 5-15)`);
console.log(`razes/match ${avg(agg.raze).toFixed(1)}  coronation attempts ${agg.coronations}/${M}`);
console.log(`drummers top3 ${agg.drumWin[0]} vs non-drummers ${agg.drumWin[1]}`);
console.log('doctrine top3 rate:', [...agg.docPicks].map(([d, n]) => `${d} ${(100 * (agg.docWins.get(d) || 0) / n).toFixed(0)}%`).join('  '));
{ const tot = [...agg.cards.values()].reduce((a, e) => a + e.n, 0); console.log('cards (share of musters, share of those by top3; fair ~15%):', [...agg.cards].sort((a, b) => b[1].top / b[1].n - a[1].top / a[1].n).map(([c, e]) => `${c} ${(100 * e.n / tot).toFixed(0)}%/${(100 * e.top / e.n).toFixed(0)}%`).join('  ')); }
console.log(`sim cost ${avg(agg.ms).toFixed(0)}ms per match`);
