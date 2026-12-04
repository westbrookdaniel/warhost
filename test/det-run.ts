// Prints a fingerprint of a seeded bot match. Run with BUN_JSC_useDFGJIT=0 so JIT float tiers can't differ.
import { Game } from '../shared/sim';
import { botThink } from '../shared/bots';
const g = new Game(Number(process.argv[2] || 5), Number(process.argv[3] || 240));
for (let i = 0; i < 12; i++) g.addPlayer('B' + i, true);
g.start();
while (g.phase !== 'ended') { for (const p of g.players) botThink(g, p); g.step(); }
console.log(g.players.map(p => Math.round(p.glory * 100)).join(',') + '|' + g.squads.size + '|' + g.nextId);
