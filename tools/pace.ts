// Player's-eye pacing playtest: full bot matches headless (far faster than real time), measured the way a
// human lord would feel them. `bun run tools/pace.ts [matches] [players] [seed]`
// A "beat" is anything that asks for or rewards your attention: your troops fighting, an alert about your stuff,
// a new purchase becoming affordable, a big map event. Dead air = time between beats.
import { Game } from '../shared/sim';
import { botThink, mind } from '../shared/bots';
import { CARD, MATCH } from '../shared/defs';
import { MAP, screenAt } from '../shared/map';
import { loadSlotMasks } from '../shared/walk';
loadSlotMasks(await Bun.file(new URL('../client/public/art/screens/walk.json', import.meta.url).pathname).json());

const [M = 4, P = 20, SEED = 11] = process.argv.slice(2).map(Number);
const BIG = new Set(['shrine', 'warlord', 'crown', 'blight', 'coronation', 'bounty', 'start']);
const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const pct = (a: number, b: number) => `${Math.round(100 * a / Math.max(1, b))}%`;
const med = (a: number[]) => { const b = [...a].sort((x, y) => x - y); return b[Math.floor(b.length / 2)] ?? 0; };

type Min = { fight: number; ready: number; gold: number; squads: number; mines: number; guarded: number; dead: number; alerts: number; big: number; n: number; routs: number; charges: number; strikes: number };
const minutes: Min[] = [];
const deadAll: number[] = [], deadP90: number[] = [], firstFightAll: number[] = [], firstMineAll: number[] = [];
let story: string[] = [];
const wall0 = performance.now(); let simSeconds = 0;

for (let m = 0; m < M; m++) {
  const g = new Game(SEED + m * 131);
  for (let i = 0; i < P; i++) g.addPlayer(`LORD ${i + 1}`, true);
  g.start();
  const L = g.players.map(() => ({ lastBeat: 0, gaps: [] as number[], firstFight: -1, firstMine: -1, wasReady: false, routs: 0, mines: 0 }));
  let evSeen = 0, focal = -1; const focalLog: string[] = [];
  const routSeen = new Set<number>();
  while (g.phase !== 'ended') {
    for (const p of g.players) botThink(g, p, { drum: true });
    g.step();
    if (g.phase !== 'play') continue;
    // new events
    const fresh = g.events.slice(evSeen); evSeen = g.events.length;
    for (const e of fresh) {
      if (BIG.has(e.kind)) for (const [i, l] of L.entries()) if (!e.who || e.who.includes(i)) l.lastBeat = g.t;
      for (const w of e.who ?? []) if (['alarm', 'raze', 'aid', 'mine', 'refound'].includes(e.kind)) L[w].lastBeat = g.t;
      if (focal >= 0 && (BIG.has(e.kind) && !e.who || e.who?.includes(focal))) focalLog.push(`${fmt(g.t)}  ${e.text}`);
    }
    const sec = Math.floor(g.t * MATCH.tick) % MATCH.tick === 0;
    for (const s of g.squads.values()) if (s.routUntil > g.t && !routSeen.has(s.id * 100000 + Math.floor(s.routUntil))) { routSeen.add(s.id * 100000 + Math.floor(s.routUntil)); if (s.owner >= 0) L[s.owner].routs++; }
    if (!sec) continue;
    const mi = Math.floor(g.t / 60), row = (minutes[mi] ??= { fight: 0, ready: 0, gold: 0, squads: 0, mines: 0, guarded: 0, dead: 0, alerts: 0, big: 0, n: 0, routs: 0, charges: 0, strikes: 0 });
    for (const h of g.hits) if (!(h as any).c) { (h as any).c = 1; if (h.kind === 7) row.charges++; if (h.kind === 9) row.routs++; if (h.kind === 5 || h.kind === 6) row.strikes++; }
    for (const e of fresh) { if (BIG.has(e.kind) && !e.who) row.big++; if (e.kind === 'alarm') row.alerts++; }
    for (const p of g.players) {
      const l = L[p.id], own = [...g.squads.values()].filter(s => s.owner === p.id);
      const fighting = own.some(s => g.t - s.fighting < 1.2);
      const cheapest = Math.min(...p.hand.map(c => g.cost(p, c)));
      const ready = p.gold >= cheapest && own.length < p.cap && p.keep.alive;
      const owned = g.mines.filter(x => x.owner === p.id);
      if (fighting || (ready && !l.wasReady)) l.lastBeat = g.t;
      if (fighting && l.firstFight < 0) l.firstFight = g.t;
      if (owned.length && l.firstMine < 0) l.firstMine = g.t;
      l.wasReady = ready;
      const beat = g.t - l.lastBeat < 1.01;
      if (beat) { if ((l as any).open > 0) l.gaps.push((l as any).open); (l as any).open = 0; } else (l as any).open = ((l as any).open || 0) + 1;
      const gap = (l as any).open;
      row.fight += fighting ? 1 : 0; row.ready += ready ? 1 : 0; row.gold += p.gold; row.squads += own.length; row.mines += owned.length;
      row.guarded += owned.filter(x => x.guarded).length; row.dead += gap > 20 ? 1 : 0; row.n++;
    }
    if (focal < 0 && g.t >= 1) focal = Math.floor(g.rnd() * P), focalLog.push(`0:00  You are ${g.players[focal].name} (${g.players[focal].doctrine}, ${mind(g, g.players[focal]).style}) at ${MAP[g.players[focal].keep.screen].name}`);
    if (focal >= 0 && Math.floor(g.t) % 60 === 0) {
      const p = g.players[focal], own = [...g.squads.values()].filter(s => s.owner === p.id);
      focalLog.push(`${fmt(g.t)}  ~ gold ${Math.floor(p.gold)} (+${g.income(p).toFixed(1)}/s), ${own.length} armies [${own.map(s => s.card).join(' ')}], ${g.mines.filter(x => x.owner === p.id).length} mines, glory ${Math.floor(p.glory)} rank #${g.rank(p) + 1}`);
    }
  }
  simSeconds += g.t;
  for (const l of L) { if ((l as any).open) l.gaps.push((l as any).open); const tot = l.gaps.reduce((a, b) => a + b, 0); deadAll.push(tot / g.t); deadP90.push(Math.max(0, ...l.gaps)); firstFightAll.push(l.firstFight); firstMineAll.push(l.firstMine < 0 ? 999 : l.firstMine); }
  const r = g.rankList(), fp = g.players[focal];
  focalLog.push(`${fmt(g.t)}  END: ${r[0].name} wins (${Math.floor(r[0].glory)} glory). You finish #${g.rank(fp) + 1} with ${Math.floor(fp.glory)}; killed ${fp.stats.kills.toFixed(0)}, lost ${fp.stats.lost}, routed ${L[focal].routs}x, ${fp.stats.drummed} strikes.`);
  if (m === 0) story = focalLog;
  console.log(`match ${m + 1}/${M}: ${fmt(g.t)} winner ${r[0].name} (${r[0].doctrine}) ${Math.floor(r[0].glory)}/${Math.floor(r[1].glory)}`);
}
const wall = (performance.now() - wall0) / 1000;
console.log(`\nsimulated ${fmt(simSeconds)} of play × ${P} lords in ${wall.toFixed(1)} s wall clock (${Math.round(simSeconds / wall)}× real time)\n`);
console.log('min | in fight | can buy | gold | armies | mines (guarded) | >20s dead air | alarms | map events | charges | routs | strikes');
minutes.forEach((r, i) => console.log(`${String(i).padStart(3)} | ${pct(r.fight, r.n).padStart(8)} | ${pct(r.ready, r.n).padStart(7)} | ${String(Math.round(r.gold / r.n)).padStart(4)} | ${(r.squads / r.n).toFixed(1).padStart(8)} | ${(r.mines / r.n).toFixed(1).padStart(5)} (${(r.guarded / r.n).toFixed(1)})${' '.repeat(5)} | ${pct(r.dead, r.n).padStart(13)} | ${String(Math.round(r.alerts / M)).padStart(6)} | ${String(Math.round(r.big / M)).padStart(10)} | ${String(Math.round(r.charges / M)).padStart(7)} | ${String(Math.round(r.routs / M)).padStart(5)} | ${String(Math.round(r.strikes / M)).padStart(7)}`));
console.log(`\nper lord: dead air ${Math.round(100 * med(deadAll))}% of the match (median), longest dead stretch median ${Math.round(med(deadP90))}s / worst ${Math.round(Math.max(...deadP90))}s`);
console.log(`first own fight median ${med(firstFightAll).toFixed(0)}s, first mine median ${med(firstMineAll).toFixed(0)}s, never took a mine: ${pct(firstMineAll.filter(x => x === 999).length, firstMineAll.length)}`);
console.log('\n== one lord\'s match (match 1) ==\n' + story.join('\n'));
void CARD; void screenAt;
