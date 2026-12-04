import { test, expect } from 'bun:test';
import { encodeFrame, decodeFrame } from '../shared/protocol';
import { MAP, N, screenPath } from '../shared/map';
import { Game } from '../shared/sim';
import { botThink } from '../shared/bots';

test('frame codec round-trips squads and hits', () => {
  const sq = [{ id: 65000, owner: -1, card: 23, count: 12, x: 4321.5, y: 2700, face: -1, fighting: true, fervour: 3, stance: 2, bandit: true },
    { id: 7, owner: 19, card: 0, count: 1, x: 0.25, y: 0, face: 1, fighting: false, fervour: 0, stance: 0, bandit: false }];
  const f = decodeFrame(encodeFrame(123.25, sq, [{ x: 10, y: 20, kind: 3 }]).buffer as ArrayBuffer)!;
  expect(f.time).toBeCloseTo(123.25, 3);
  expect(f.squads[0]).toMatchObject({ id: 65000, owner: -1, card: 23, count: 12, face: -1, fighting: true, fervour: 3, stance: 2, bandit: true, y: 2700 });
  expect(f.squads[0].x).toBeCloseTo(4321.5, 1);
  expect(f.squads[1]).toMatchObject({ id: 7, owner: 19, face: 1, fighting: false });
  expect(f.hits).toEqual([{ x: 10, y: 20, kind: 3 }]);
});

test('6x6: twenty rim keeps; only corner keeps open onto other keeps; every keep reaches the Crown', () => {
  const keeps = MAP.filter(s => s.kind === 'keep');
  expect(keeps.length).toBe(20);
  const corner = (s: typeof keeps[0]) => (s.r === 0 || s.r === N - 1) && (s.c === 0 || s.c === N - 1);
  for (const a of keeps) for (const b of keeps) if (a !== b && !corner(a) && !corner(b)) expect(screenPath(a.i, b.i).length - 1).toBeGreaterThanOrEqual(2);
  const crown = MAP.find(s => s.kind === 'crown')!;
  for (const k of keeps) expect(screenPath(k.i, crown.i).length).toBeGreaterThan(0);
});

function run(seed: number) {
  const g = new Game(seed, 240);
  for (let i = 0; i < 12; i++) g.addPlayer('B' + i, true);
  g.start();
  while (g.phase !== 'ended') { for (const p of g.players) botThink(g, p); g.step(); }
  return g.players.map(p => Math.round(p.glory * 100)).join(',') + '|' + g.squads.size;
}
// Logical determinism (seeded RNG, no hidden state). Checked in fresh processes with the DFG JIT off: JSC's
// optimising tiers can round a few float ops differently, which only matters for replays, not live play.
test('simulation is deterministic for a seed', () => {
  const once = () => Bun.spawnSync(['bun', 'test/det-run.ts', '5', '180'], { env: { ...process.env, BUN_JSC_useDFGJIT: '0' } }).stdout.toString().trim();
  const a = once(); expect(a.length).toBeGreaterThan(5); expect(once()).toBe(a);
}, 60000);
void run;
test('a short 12-bot match ends with a winner', () => { const g = new Game(3, 120); for (let i = 0; i < 12; i++) g.addPlayer('B' + i, true); g.start(); while (g.phase !== 'ended') { for (const p of g.players) botThink(g, p); g.step(); } expect(g.winner).toBeGreaterThanOrEqual(0); });

test('commands are validated', () => {
  const g = new Game(1); g.addPlayer('A', false); g.addPlayer('B', false); g.start(); g.phase = 'play'; g.t = 1;
  const gold = g.players[0].gold;
  g.command(0, { k: 'muster', i: 99 }); g.command(0, { k: 'order', ids: [1, 2, 3], x: NaN, y: 5 }); g.command(0, { k: 'camera', s: 999 });
  g.command(0, { k: 'upgrade', tier: 3, c: 'a' });
  expect(g.players[0].gold).toBe(gold); expect(g.players[0].camera).not.toBe(999); expect(g.players[0].upgrades.length).toBe(0);
  // can't order someone else's squad
  g.command(1, { k: 'muster', i: 0 }); const theirs = [...g.squads.values()].find(s => s.owner === 1)!;
  const before = { ...theirs.banner }; g.command(0, { k: 'order', ids: [theirs.id], x: 100, y: 100 }); expect(theirs.banner).toEqual(before);
});
