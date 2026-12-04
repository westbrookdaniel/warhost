// Bot lords: fill rooms and drive the balance harness. Personalities vary so matches differ.
import { BOT_LEVELS, CARD, MATCH, UPGRADES } from './defs';
import { len2, MAP, screenAt, screenPath, origin } from './map';
import type { Game, Player, Squad } from './sim';

export interface BotMind { guards: Map<number, number>; want?: number; wantUntil?: number; style: 'raider' | 'greedy' | 'brawler' | 'turtle'; skill: number; next: number; goal: { x: number; y: number } | null; goalUntil: number; favour: string | null }
const minds = new WeakMap<Player, BotMind>();
const STYLES: BotMind['style'][] = ['raider', 'greedy', 'brawler', 'turtle'];

export function mind(g: Game, p: Player): BotMind {
  let m = minds.get(p);
  if (!m) { const L = BOT_LEVELS[p.level] ?? BOT_LEVELS[2]; m = { guards: new Map(), style: STYLES[Math.floor(g.rnd() * 4)], skill: Math.max(0, Math.min(1, L.skill + (g.rnd() - .5) * 0.2)), next: 0, goal: null, goalUntil: 0, favour: null }; minds.set(p, m); }
  return m;
}

export function botThink(g: Game, p: Player, opts: { drum?: boolean } = {}) {
  const m = mind(g, p), L = BOT_LEVELS[p.level] ?? BOT_LEVELS[2];
  if (g.phase === 'pick') {
    if (!p.doctrine) g.command(p.id, { k: 'doctrine', id: p.offers.doctrines[Math.floor(g.rnd() * p.offers.doctrines.length)] });
    else if (p.wild.length < 1 && p.offers.wild[0]) g.command(p.id, { k: 'wild', id: p.offers.wild[0][Math.floor(g.rnd() * 3)] });
    return;
  }
  if (g.phase !== 'play') return;
  // timed strike: tap as the ring closes, as well as this bot's skill allows (checked every tick)
  const C = MATCH.strikeCycle, ph = ((g.t % C) + C) % C;
  if (opts.drum !== false && L.skill > 0 && g.t - p.lastCadence > C * 0.6 && C - ph < 0.06 && g.on(p.camera).some(s => s.owner === p.id && g.t - s.fighting < 1.5)) {
    const r = g.rnd(), q = r < m.skill * 0.6 ? 'perfect' : r < 0.3 + m.skill * 0.6 ? 'good' : 'miss';
    g.command(p.id, { k: 'strike', screen: p.camera, q });
  }
  if (g.t < m.next) return;
  m.next = g.t + L.think * (0.8 + g.rnd() * 0.5);
  const mine = [...g.squads.values()].filter(s => s.owner === p.id);
  // upgrades
  const tier = p.upgrades.length + 1, up = UPGRADES[tier - 1];
  const saveFor = m.style === 'greedy' || m.style === 'turtle' ? 40 : 120;
  if (up && g.t > 90 * tier && p.gold >= up.cost + saveFor * 0.3 && mine.length >= 3) g.command(p.id, { k: 'upgrade', tier, c: g.rnd() < .5 ? 'a' : 'b' });
  // muster
  if (g.owned(p.id) < Math.min(p.cap, L.armies) && p.keep.alive) {
    const seen = [...new Set(mine.map(o => screenAt(o.x, o.y)))].flatMap(sc => g.on(sc)).filter(s => s.owner !== p.id && s.owner >= 0);
    const scored = p.hand.map((id, i) => {
      const c = CARD[id]; let score = 1 + g.rnd();
      for (const e of seen) score += counterScore(c, CARD[e.card]) * 0.8 * L.counter;
      if (m.style === 'raider' && (c.traits.includes('raid') || c.speed > 40)) score += 1;
      if (m.style === 'brawler' && (c.klass === 'heavy' || c.klass === 'large')) score += 1;
      if (m.style === 'turtle' && (c.range > 40 || c.traits.includes('brace'))) score += 0.8;
      if (c.traits.includes('prospect') && m.style !== 'greedy') score -= 1.5;
      if (c.traits.includes('static') && m.style !== 'turtle') score -= 0.5;
      return { i, c, score: score * (0.8 + g.rnd() * 0.6) };
    }).sort((a, b) => b.score - a.score);
    // commit to a wanted card and save for it; give up after a while and take something affordable
    if (m.want === undefined || g.t > (m.wantUntil ?? 0)) { m.want = scored[0].i; m.wantUntil = g.t + 25; }
    const want = scored.find(x => x.i === m.want) ?? scored[0];
    const affordable = scored.filter(x => p.gold >= g.cost(p, x.c.id));
    const pick = p.gold >= g.cost(p, want.c.id) ? want : (g.t > (m.wantUntil ?? 0) - 8 || mine.length < 2 ? affordable[0] : undefined);
    if (pick && pick.i === m.want) m.want = undefined;
    const reserve = m.style === 'greedy' && g.t < 240 ? 30 : 0;
    if (pick && p.gold >= g.cost(p, pick.c.id) + reserve) g.command(p.id, { k: 'muster', i: pick.i });
  }
  // goals
  const keepThreat = g.on(p.keep.screen).some(s => s.owner !== p.id && s.owner >= 0);
  const field = mine.filter(s => !m.guards.has(s.id));
  const settled = m.goal && field.length > 0 && field.every(s => len2(s.x - m.goal!.x, s.y - m.goal!.y) < 110 && g.t - s.fighting > 4);
  if (settled && g.t < m.goalUntil) m.goalUntil = Math.min(m.goalUntil, g.t + 3);
  if (keepThreat || g.t > m.goalUntil || !m.goal) { m.goal = chooseGoal(g, p, m, mine, keepThreat); m.goalUntil = g.t + 20 + g.rnd() * 15; }
  // garrisons: mines only pay in full with troops on them, so leave a squad on some of them
  for (const [id, sc] of m.guards) if (!g.squads.has(id) || g.mines.find(mi => mi.screen === sc)?.owner !== p.id) m.guards.delete(id);
  const held = g.mines.filter(mi => mi.owner === p.id && !g.burnt.has(mi.screen));
  const want = !L.garrison ? 0 : Math.min(held.length, Math.floor(mine.length / (m.style === 'turtle' || m.style === 'greedy' ? 2.5 : 3.5)));
  for (const mi of held) {
    if (m.guards.size >= want) break;
    if ([...m.guards.values()].includes(mi.screen)) continue;
    const free = mine.filter(s => !m.guards.has(s.id) && g.t - s.fighting > 3).sort((a, b) => len2(a.x - mi.x, a.y - mi.y) - len2(b.x - mi.x, b.y - mi.y))[0];
    if (!free) break;
    m.guards.set(free.id, mi.screen);
    g.command(p.id, { k: 'order', ids: [free.id], x: mi.x - 30 + g.rnd() * 60, y: mi.y + 40 });
  }
  if (m.goal) {
    g.command(p.id, { k: 'rally', x: m.goal.x, y: m.goal.y });
    const guard = m.style === 'turtle' ? 1 : 0;
    mine.filter(s => !m.guards.has(s.id)).forEach((s, k) => {
      if (k < guard && !keepThreat) { if (len2(s.banner.x - p.keep.x, s.banner.y - p.keep.y) > 80) g.command(p.id, { k: 'order', ids: [s.id], x: p.keep.x + 50, y: p.keep.y + 60 }); return; }
      const far = len2(s.banner.x - m.goal!.x, s.banner.y - m.goal!.y) > 50;
      if (far && g.t - s.fighting > 2) {
        g.command(p.id, { k: 'order', ids: [s.id], x: m.goal!.x + (g.rnd() - .5) * 60, y: m.goal!.y + (g.rnd() - .5) * 40 });
      }
    });
  }
  // camera + cadence: watch the biggest fight and drum with this bot's skill
  const fights = mine.filter(s => g.t - s.fighting < 1.5);
  if (fights.length) {
    const sc = screenAt(fights[0].x, fights[0].y);
    if (p.camera !== sc) g.command(p.id, { k: 'camera', s: sc });
  } else if (p.camera !== p.keep.screen && g.rnd() < .1) g.command(p.id, { k: 'camera', s: p.keep.screen });
}

function counterScore(a: any, d: any) {
  let s = 0;
  if (a.traits.includes('brace') && d.klass === 'mounted') s += 1;
  if (a.traits.includes('ap') && (d.klass === 'heavy' || d.klass === 'large')) s += 1;
  if (a.klass === 'mounted' && (d.range > 40 || d.klass === 'engine')) s += 1;
  if (a.traits.includes('cleave') && d.klass === 'light') s += 0.7;
  if (a.traits.includes('pierce') && d.klass === 'light') s += 0.5;
  return s;
}

function strength(sq: Squad[]) { return sq.reduce((a, s) => a + CARD[s.card].cost * s.count / CARD[s.card].size, 0); }

function chooseGoal(g: Game, p: Player, m: BotMind, mine: Squad[], threat: boolean) {
  const k = p.keep, here = k.screen;
  if (threat) return { x: k.x + 60, y: k.y + 50 };
  const dist = (s: number) => Math.pow(screenPath(here, s, x => g.burnt.has(x)).length || 99, 1.6);
  const pt = (s: number, f = MAP[s].feature) => { const o = origin(s); return { x: o.x + f.x + (g.rnd() - .5) * 40, y: o.y + f.y + 40 }; };
  // clear own bandit camp first
  const camp = g.on(here).find(s => s.bandit === 'camp');
  if (camp && mine.length) return { x: camp.x - 20, y: camp.y + 10 };
  const power = strength(mine);
  const opts: { s: number; v: number }[] = [];
  for (const mi of g.mines) {
    if (g.burnt.has(mi.screen)) continue;
    const hostile = g.on(mi.screen).some(q => q.owner !== p.id);
    if (mi.owner === p.id) { if (hostile) opts.push({ s: mi.screen, v: 8 / dist(mi.screen) }); continue; }   // defend
    const guards = g.on(mi.screen).filter(q => q.owner !== p.id).reduce((a, q) => a + CARD[q.card].cost * q.count / CARD[q.card].size, 0);
    if (guards > power * 1.2) continue;
    opts.push({ s: mi.screen, v: (mi.near === p.slot ? 6 : mi.near < 0 ? 4 : 3) / dist(mi.screen) + (m.style === 'greedy' ? 0.6 : 0) });
  }
  for (const sh of g.shrines) if (sh.awakeUntil > g.t || (sh.nextWake > g.t && sh.nextWake - g.t < MATCH_SHRINE_LEAD + 10)) opts.push({ s: sh.screen, v: 6 / dist(sh.screen) + (m.style === 'brawler' ? 1 : 0) });
  if (g.t > g.tm(MATCH.crownOpens) - 10) for (const s of MAP) if (s.kind === 'crown') opts.push({ s: s.i, v: (power > 300 ? 5 : 1.5) / dist(s.i) + (g.t > g.tm(400) ? 2 : 0) });
  if ((BOT_LEVELS[p.level] ?? BOT_LEVELS[2]).raid && (power > 260 || m.style === 'raider')) for (const q of g.players) if (q.id !== p.id && q.keep.alive && g.t > q.keep.shieldUntil) opts.push({ s: q.keep.screen, v: ((m.style === "raider" ? 4 : 2.2) + (q.id === g.leader ? 2 : 0)) / dist(q.keep.screen) });
  for (const s of g.squads.values()) if ((s as any).roam && power > 80) opts.push({ s: screenAt(s.x, s.y), v: 2.5 / dist(screenAt(s.x, s.y)) });
  for (const s of g.squads.values()) if (s.bandit === 'warlord') opts.push({ s: screenAt(s.x, s.y), v: (power > 160 ? 3 + g.warlordGlory(s) / 30 : 0.5) / dist(screenAt(s.x, s.y)) });
  opts.push({ s: MAP.find(s => s.outskirtOf === p.slot && s.kind === 'outskirt')?.i ?? here, v: 0.4 });
  opts.sort((a, b) => b.v - a.v + (g.rnd() - .5) * 0.3);
  const best = opts.find(o => !g.burnt.has(o.s)) ?? opts[0];
  if (MAP[best.s].kind === 'keep') { const q = g.players.find(q => q.keep.screen === best.s); if (q) return { x: q.keep.x + 50, y: q.keep.y + 50 }; }
  return pt(best.s);
}
const MATCH_SHRINE_LEAD = 20;
