// Authoritative game simulation. Runs on the server (and headless in tools/sim.ts). Deterministic for a seed.
import { BOT_LEVELS, CARD, CARDS, CORE, DOCTRINE, DOCTRINES, ECON, MATCH, UPGRADES, type Card } from './defs';
import { len2, MAP, SW, SH, origin, route, screenAt, screenPath, clampToScreen, type Screen } from './map';
import { walkable, nearestWalkable, localPath } from './walk';

export type Stance = 'march' | 'hold' | 'raid';
export interface Player {
  id: number; name: string; bot: boolean; level: number; slot: number; color: number;
  gold: number; glory: number; doctrine: string | null; wild: string[]; hand: string[];
  offers: { doctrines: string[]; wild: string[][] }; upgrades: string[]; cap: number;
  keep: { screen: number; x: number; y: number; hp: number; max: number; alive: boolean; refoundAt: number; shieldUntil: number };
  banner: { x: number; y: number }; camera: number; connected: boolean;
  lastCadence: number; streak: number; stats: { kills: number; lost: number; mustered: number; razed: number; bestFight: number; drummed: number };

}
export interface Squad {
  id: number; owner: number; card: string; count: number; hp: number; x: number; y: number;
  path: { x: number; y: number }[]; banner: { x: number; y: number }; stance: Stance;
  target: number; fervour: number; fervourAt: number; run: number; routUntil: number;
  dmgBy: Map<number, number>; face: number; fighting: number; cool: number; bandit?: 'camp' | 'hold' | 'warlord' | 'guard';
  home?: { x: number; y: number }; born?: number;
  roam?: boolean; roamAt?: number;
  forced?: boolean; focus?: number; // forced: a move order (walk there first, fight after); focus: an enemy they were told to attack
}
// near = the keep slot this mine sits beside (outskirts), -1 for the deep mines. Every mine starts neutral and guarded.
export interface Mine { screen: number; x: number; y: number; owner: number; cap: number; capBy: number; near: number; guarded: boolean; alarmT: number }
export interface Shrine { screen: number; x: number; y: number; owner: number; awakeUntil: number; nextWake: number }
export interface GameEvent { t: number; kind: string; text: string; who?: number[]; screen?: number }

const rng = (seed: number) => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// exact-arithmetic direction table (Math.sin/cos/hypot can differ between JIT tiers)
const FAN: [number, number][] = [[1, 0], [-0.737, 0.675], [0.087, -0.996], [0.675, 0.737], [-0.996, -0.087], [0.574, -0.819], [0.423, 0.906], [-0.906, 0.423]];
const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => len2(a.x - b.x, a.y - b.y);

export class Game {
  t = -MATCH.pickTime; phase: 'pick' | 'play' | 'ended' = 'pick';
  players: Player[] = []; squads = new Map<number, Squad>(); mines: Mine[] = []; shrines: Shrine[] = [];
  crown = { owner: -1, coronation: -1, coronationT: 0 }; nextId = 1; rnd: () => number;
  events: GameEvent[] = []; burnt = new Set<number>(); winner = -1; leader = -1; lengthS: number;
  hits: { t: number; x: number; y: number; kind: number }[] = []; // short-lived combat fx for clients
  byScreen = new Map<number, Squad[]>(); // rebuilt each tick
  campGone = new Map<number, number>();
  tutorial = false;
  index() { this.byScreen.clear(); for (const s of this.squads.values()) { const k = screenAt(s.x, s.y); const a = this.byScreen.get(k); if (a) a.push(s); else this.byScreen.set(k, [s]); } }
  on(sc: number) { return this.byScreen.get(sc) ?? []; }
  // a match-time constant (written for a 10-minute march) scaled to this match's length
  tm(x: number) { return x * this.lengthS / MATCH.length; }
  constructor(seed = 1, lengthS = MATCH.length) {
    this.rnd = rng(seed); this.lengthS = lengthS;
    for (const s of MAP) {
      if (s.kind === 'mine' || s.kind === 'outskirt' || s.kind === 'approach') this.mines.push({ screen: s.i, ...this.at(s, s.feature), owner: -1, cap: 0, capBy: -1, near: s.kind === 'mine' ? -1 : s.outskirtOf, guarded: false, alarmT: -99 });
      if (s.kind === 'shrine') this.shrines.push({ screen: s.i, ...this.at(s, s.feature), owner: -1, awakeUntil: -1, nextWake: 0 });
    }
    // shrines wake two at a time (opposite sides of the map), pairs alternating every shrinePulse*2
    const cx = this.shrines.reduce((a, s) => a + s.x, 0) / Math.max(1, this.shrines.length), cy = this.shrines.reduce((a, s) => a + s.y, 0) / Math.max(1, this.shrines.length);
    const byAng = [...this.shrines].sort((a, b) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx));
    byAng.forEach((sh, k) => sh.nextWake = this.tm(MATCH.shrineFirst + (k % 2) * MATCH.shrinePulse * 2));
  }
  at(s: Screen, p: { x: number; y: number }) { const o = origin(s.i); return { x: o.x + p.x, y: o.y + p.y }; }
  log(kind: string, text: string, who?: number[], screen?: number) { this.events.push({ t: this.t, kind, text, who, screen }); if (this.events.length > 200) this.events.splice(0, 100); }

  // ---------- setup ----------
  addPlayer(name: string, bot: boolean): Player | null {
    if (this.players.length >= 20) return null;
    const id = this.players.length;
    const p: Player = {
      id, name, bot, level: 2, slot: -1, color: id, gold: ECON.startGold, glory: 0, doctrine: null, wild: [], hand: [...CORE],
      offers: { doctrines: [], wild: [] }, upgrades: [], cap: ECON.commandCap,
      keep: { screen: -1, x: 0, y: 0, hp: MATCH.keepHp, max: MATCH.keepHp, alive: true, refoundAt: -1, shieldUntil: 0 },
      banner: { x: 0, y: 0 }, camera: -1, connected: true, lastCadence: -99, streak: 0,
      stats: { kills: 0, lost: 0, mustered: 0, razed: 0, bestFight: 0, drummed: 0 },
    };
    this.players.push(p); return p;
  }
  start() {
    // spread players evenly round the 20 slots, randomised; active sides scale with player count
    const n = this.players.length, slots = [...Array(20).keys()];
    const sidesActive = Math.max(2, Math.min(4, Math.ceil(n / 5)));
    const usable = slots.filter(s => Math.floor(s / 5) < sidesActive || sidesActive === 4);
    const step = usable.length / n, off = this.rnd() * step;
    const chosen = this.players.map((_, k) => usable[Math.floor(off + k * step) % usable.length]);
    const order = [...this.players].sort(() => this.rnd() - .5);
    order.forEach((p, k) => {
      p.slot = chosen[k];
      const ks = MAP.find(s => s.kind === 'keep' && s.slot === p.slot)!;
      const f = this.at(ks, ks.feature);
      p.keep = { ...p.keep, screen: ks.i, x: f.x, y: f.y };
      p.banner = { x: f.x + 140, y: f.y + 70 }; p.camera = ks.i;
      p.offers.doctrines = this.pickN(DOCTRINES.map(d => d.id), 3);
    });
    // sealed sides become Waste; unused keep slots hold bandits
    for (const s of MAP) if (s.side >= sidesActive && sidesActive < 4 && s.ring === 0) this.burnt.add(s.i);
    for (const s of MAP) {
      if (this.burnt.has(s.i)) continue;
      if (s.kind === 'keep') {
        const taken = this.players.some(p => p.slot === s.slot);
        this.spawnBandit(s, taken ? 'camp' : 'hold');
      }
      if (s.kind === 'hold') { this.spawnBandit(s, 'hold'); this.spawnBandit(s, 'hold'); }
    }
    // every mine starts in bandit hands
    for (const m of this.mines) if (!this.burnt.has(m.screen)) this.spawnBandit(MAP[m.screen], 'guard');
  }
  pickN<T>(a: T[], k: number) { const b = [...a]; const r: T[] = []; while (r.length < k && b.length) r.push(b.splice(Math.floor(this.rnd() * b.length), 1)[0]); return r; }
  offerWild(p: Player) {
    const doc = p.doctrine ? DOCTRINE[p.doctrine].cards : [];
    const pool = CARDS.filter(c => !c.core && !doc.includes(c.id) && !p.wild.includes(c.id)).map(c => c.id);
    return this.pickN(pool, 3);
  }
  spawnBandit(s: Screen, kind: 'camp' | 'hold' | 'warlord' | 'guard') {
    const o = origin(s.i);
    const pos = kind === 'camp' ? { x: o.x + s.camp.x, y: o.y + s.camp.y + 20 } : kind === 'guard' ? { x: o.x + s.feature.x - 40, y: o.y + s.feature.y + 50 } : { x: o.x + 300 + this.rnd() * 160, y: o.y + 120 + this.rnd() * 120 };
    const card = kind === 'warlord' ? 'ogre' : kind === 'camp' ? 'flagellant' : kind === 'guard' ? (s.kind === 'mine' ? 'halberd' : 'levy') : (this.rnd() < .5 ? 'levy' : 'hound');
    const wp = nearestWalkable(pos.x, pos.y);
    const sq = this.spawn(-1, card, wp.x, wp.y, 'hold');
    sq.bandit = kind; sq.home = { ...wp };
    if (kind === 'camp' || (kind === 'guard' && s.kind !== 'mine')) { sq.count = 6; sq.hp = 6 * CARD[card].hp; }
    if (kind === 'warlord') { sq.count = 4; sq.hp = 4 * CARD[card].hp * 1.6; }
    sq.born = this.t;
    return sq;
  }
  spawn(owner: number, card: string, x: number, y: number, stance: Stance = 'march'): Squad {
    const c = CARD[card];
    const sq: Squad = { id: this.nextId++, owner, card, count: c.size, hp: c.size * c.hp * this.vet(owner, card), x, y, path: [], banner: { x, y }, stance, target: -1,
      fervour: 0, fervourAt: 0, run: 0, routUntil: -1e9, dmgBy: new Map(), face: 1, fighting: -99, cool: 0 };
    this.squads.set(sq.id, sq); return sq;
  }
  vet(owner: number, card: string) { const p = this.players[owner]; return p && p.upgrades.includes('veterans') ? 1.2 : 1; }

  // ---------- commands ----------
  command(pid: number, cmd: any) {
    const p = this.players[pid]; if (!p || this.phase === 'ended') return;
    switch (cmd.k) {
      case 'doctrine': if (!p.doctrine && p.offers.doctrines.includes(cmd.id)) { p.doctrine = cmd.id; p.offers.wild = [this.offerWild(p)]; } break;
      case 'wild': if (p.doctrine && p.wild.length < 1 && p.offers.wild[0]?.includes(cmd.id)) { p.wild.push(cmd.id); p.offers.wild = []; this.buildHand(p); } break;
      case 'muster': this.muster(p, cmd.i, cmd.x, cmd.y); break;
      case 'order': {
        const foe = typeof cmd.target === 'number' ? this.squads.get(cmd.target) : undefined;
        for (const id of (cmd.ids || []).slice(0, 40)) { const s = this.squads.get(id); if (!s || s.owner !== pid || this.t < s.routUntil) continue;
          s.focus = foe && foe.owner !== pid ? foe.id : -1; this.setBanner(s, foe ? foe.x : cmd.x, foe ? foe.y : cmd.y, true); }
        break;
      }
      case 'rally': if (Number.isFinite(cmd.x) && Number.isFinite(cmd.y)) p.banner = this.clampWorld(cmd.x, cmd.y); break;
      case 'upgrade': this.upgrade(p, cmd.tier, cmd.c); break;
      case 'camera': if (cmd.s >= 0 && cmd.s < MAP.length) p.camera = cmd.s | 0; break;
      case 'strike': this.strike(p, cmd); break;
      case 'tutcamp': if (this.tutorial && this.phase === 'play' && !this.on(p.keep.screen).some(q => q.bandit === 'camp')) this.spawnBandit(MAP[p.keep.screen], 'camp'); break;
    }
  }
  clampWorld(x: number, y: number) { const s = screenAt(x, y); return clampToScreen(s, x, y); }
  buildHand(p: Player) { p.hand = [...CORE, ...(p.doctrine ? DOCTRINE[p.doctrine].cards : []), ...p.wild]; }
  cost(p: Player, card: string) {
    let c = CARD[card].cost;
    const rank = this.rank(p); if (this.t > 120 && rank >= this.players.length * 2 / 3) c = Math.round(c * 0.8);
    return c;
  }
  muster(p: Player, i: number, x?: number, y?: number) {
    if (this.phase !== 'play' || this.t < 0 || !p.keep.alive) return;
    const card = p.hand[i]; if (!card) return;
    const cost = this.cost(p, card); if (p.gold < cost) return;
    if (this.owned(p.id) >= p.cap) return;
    p.gold -= cost; p.stats.mustered++; ((p as any).cardCount ??= {})[card] = (((p as any).cardCount ?? {})[card] || 0) + 1;
    const sp = nearestWalkable(p.keep.x + 20 + this.rnd() * 30, p.keep.y + 48 + this.rnd() * 16);
    const sq = this.spawn(p.id, card, sp.x, sp.y);
    const b = Number.isFinite(x) && Number.isFinite(y) ? this.clampWorld(x!, y!) : p.banner;
    // fan new musters out around the rally point so they don't stack
    const k = this.owned(p.id) - 1, [cx, cy] = FAN[k % FAN.length], rr = k ? 22 + 6 * Math.sqrt(k) : 0;
    this.setBanner(sq, b.x + cx * rr, b.y + cy * rr * 0.6);
  }
  owned(pid: number) { let n = 0; for (const s of this.squads.values()) if (s.owner === pid) n++; return n; }
  setBanner(s: Squad, x: number, y: number, forced = false) {
    s.forced = forced;
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    const b = nearestWalkable(this.clampWorld(x, y).x, this.clampWorld(x, y).y);
    s.banner = b; s.target = -1;
    // cross-screen route through exit sockets, each in-screen leg routed around painted obstacles
    const wps = route(s.x, s.y, b.x, b.y), path: { x: number; y: number }[] = [];
    let cx = s.x, cy = s.y;
    for (const w of wps) { if (screenAt(cx, cy) === screenAt(w.x, w.y)) path.push(...localPath(cx, cy, w.x, w.y)); else path.push(w); cx = w.x; cy = w.y; }
    s.path = path;
  }
  upgrade(p: Player, tier: number, c: 'a' | 'b') {
    const u = UPGRADES[tier - 1]; if (!u || p.upgrades.length !== tier - 1 || p.gold < u.cost) return;
    const pick = c === 'a' ? u.a : u.b; p.gold -= u.cost; p.upgrades.push(pick.id);
    if (pick.id === 'walls') { p.keep.max *= 1.5; p.keep.hp *= 1.5; }
    if (pick.id === 'barracks' || pick.id === 'warchest') p.cap++;
    this.log('upgrade', `${p.name} RAISES ${pick.name}`, [p.id]);
  }
  // Timed strike: a ring closes over your fighting troops every strikeCycle seconds; tap as it closes for a heavy blow.
  // Judged on the client against the server clock; the server only checks it's near a cycle edge and once per cycle.
  strike(p: Player, cmd: any) {
    const C = MATCH.strikeCycle, ph = ((this.t % C) + C) % C, edge = Math.min(ph, C - ph);
    if (this.t - p.lastCadence < C * 0.6 || edge > 0.5 || cmd.screen !== p.camera) return;
    const q = cmd.q as 'perfect' | 'good' | 'miss', easy = !!cmd.easy;
    p.lastCadence = this.t;
    let any = false;
    for (const s of this.on(p.camera)) {
      if (s.owner !== p.id || this.t - s.fighting > 1.5 || this.t < s.routUntil) continue;
      any = true;
      if (q === 'miss') { s.fervour = Math.max(0, s.fervour - 1); continue; }
      const t = this.squads.get(s.target); if (!t) continue;
      const c = CARD[s.card], perfect = q === 'perfect' && !easy;
      let blow = c.dps * s.count * (perfect ? 0.6 : 0.3) * (1 + 0.2 * s.fervour) * counterMult(c, CARD[t.card]);
      s.fervour = Math.min(easy ? 2 : 3, s.fervour + (perfect ? 1 : 0.5)); s.fervourAt = this.t;
      // a full streak unleashes the war cry: a crushing blow that staggers the line
      if (perfect && s.fervour >= 3 && (s as any).primed) { blow *= 3; t.cool = Math.max(t.cool, 1.2); s.fervour = 1; (s as any).primed = false; this.hits.push({ t: this.t, x: t.x, y: t.y, kind: 2 }); }
      else if (s.fervour >= 3) (s as any).primed = true;
      this.damage(s, t, blow, c);
      this.hits.push({ t: this.t, x: t.x, y: t.y - 6, kind: perfect ? 6 : 5 });
    }
    if (any) { p.stats.drummed++; p.streak = q === 'miss' ? 0 : p.streak + 1; }
  }

  // ---------- tick ----------
  step(dt = 1 / MATCH.tick) {
    if (this.phase === 'ended') return;
    this.t += dt;
    if (this.phase === 'pick') {
      if (this.t >= 0 || this.players.every(p => p.wild.length === 1)) {
        for (const p of this.players) this.autoPick(p);
        this.phase = 'play'; this.t = this.tutorial ? 0 : -MATCH.intro;
      }
      return;
    }
    // the 'most glory wins' card holds everyone for a few seconds before the march begins
    if (this.t < 0) { if (this.t >= -dt / 2) this.log('start', 'THE MARCH BEGINS'); return; }
    this.timeline(dt);
    this.economy(dt);
    this.index();
    this.squadsTick(dt);
    this.index();
    this.objectives(dt);
    this.keeps(dt);
    if (Math.floor(this.t) !== Math.floor(this.t - dt)) this.reinforce();
    this.hits = this.hits.filter(h => this.t - h.t < 0.6);
    this.leader = this.rankList()[0]?.id ?? -1;
    if (this.t >= this.lengthS) this.end();
  }
  autoPick(p: Player) {
    if (!p.doctrine) this.command(p.id, { k: 'doctrine', id: p.offers.doctrines[0] });
    while (p.wild.length < 1) this.command(p.id, { k: 'wild', id: p.offers.wild[0][0] });
  }
  incomeMult() { let m = 1; for (const [t, v] of ECON.incomeSteps) if (this.t >= this.tm(t)) m = v; return m; }
  timeline(dt: number) {
    const was = this.t - dt, cross = (t: number) => was < t && this.t >= t;
    for (const sh of this.shrines) {
      if (cross(sh.nextWake - 20)) this.log('shrine', `${MAP[sh.screen].name} STIRS IN 0:20`, this.near(sh.screen), sh.screen);
      if (cross(sh.nextWake)) { sh.awakeUntil = this.t + MATCH.shrineAwake; sh.nextWake += this.tm(MATCH.shrinePulse * 4); this.log('shrine', `${MAP[sh.screen].name} AWAKENS`, this.near(sh.screen), sh.screen); }
    }
    for (const w of MATCH.warlords) if (cross(this.tm(w))) {
      const holds = MAP.filter(s => (s.kind === 'hold' || s.kind === 'crown') && !this.burnt.has(s.i));
      const h = holds[Math.floor(this.rnd() * holds.length)]; if (h) { this.spawnBandit(h, 'warlord'); this.log('warlord', `A BANDIT WARLORD RISES AT ${h.name}: ${this.warlordGlory()} GLORY`, undefined, h.i); }
    }
    // a living warlord's bounty grows; the herald keeps crying it
    if (Math.floor(this.t / 60) !== Math.floor((this.t - dt) / 60)) for (const s of this.squads.values()) if (s.bandit === 'warlord' && this.t - (s.born ?? 0) > 30)
      this.log('warlord', `THE WARLORD AT ${MAP[screenAt(s.x, s.y)].name} IS WORTH ${this.warlordGlory(s)} GLORY`, undefined, screenAt(s.x, s.y));
    // roaming bandit armies wander, raid unguarded mines and pick on weak squads
    if (Math.floor(this.t) !== Math.floor(this.t - dt)) this.roamers();
    if (cross(this.tm(MATCH.bountyAt))) this.log('bounty', 'A BOUNTY IS SET ON THE LEADER');
    if (cross(this.tm(MATCH.crownOpens))) this.log('crown', 'THE CROWN IS OPEN');
    if (cross(this.tm(MATCH.blightAnnounce))) this.log('blight', 'THE BLIGHT STIRS AT THE EDGES');
    // roaming bandit bands keep a fight near everyone; keep-screen camps return after they're cleared
    if (this.t > 30 && Math.floor(this.t / 40) !== Math.floor((this.t - dt) / 40)) {
      const n = this.players.length, roam = [...this.squads.values()].filter(q => q.roam).length;
      const want = Math.round(4 + n * 0.35 + (20 - n) * 0.6); // ~11 at 20 lords, ~14 at 8 (more per lord in small rooms)
      const spots = MAP.filter(sc => (sc.ring === 1 || sc.ring === 2) && !this.burnt.has(sc.i) && !this.on(sc.i).length);
      for (let k = 0; k < 3 && roam + k < want && spots.length; k++) {
        const sc = spots.splice(Math.floor(this.rnd() * spots.length), 1)[0];
        const tier = this.t < this.tm(160) ? 0 : this.t < this.tm(320) ? 1 : 2;
        const pool = [['levy', 'hound', 'flagellant'], ['xbow', 'halberd', 'reiver', 'hound'], ['greatsword', 'ogre', 'knight', 'handgun']][tier];
        const b = this.spawnBandit(sc, 'hold'); const card = pool[Math.floor(this.rnd() * pool.length)];
        b.card = card; b.count = CARD[card].size; b.hp = CARD[card].size * CARD[card].hp; b.roam = true; b.home = undefined; b.stance = 'march';
      }
      for (const sc of MAP) if (sc.kind === 'keep' && !this.burnt.has(sc.i) && !this.on(sc.i).some(q => q.bandit === 'camp')) {
        const gone = this.campGone.get(sc.i);
        if (gone === undefined) { this.campGone.set(sc.i, this.t); continue; }
        if (this.t - gone > 90 && this.players.some(p => p.keep.screen === sc.i && p.keep.alive)) { this.spawnBandit(sc, 'camp'); this.campGone.delete(sc.i); }
      }
    }
    MATCH.blightSteps.forEach((bt, ring) => { if (cross(this.tm(bt))) this.blight(ring); });
  }
  blight(ring: number) {
    for (const s of MAP) if (s.ring <= ring) this.burnt.add(s.i);
    this.log('blight', ring === 0 ? 'THE BLIGHT TAKES THE KEEPS' : 'ONLY THE CROWN REMAINS');
    // keeps in burnt ground fall back inward as war camps (no glory lost)
    for (const p of this.players) {
      if (!this.burnt.has(p.keep.screen)) continue;
      const here = MAP[p.keep.screen];
      const inward = MAP.filter(s => !this.burnt.has(s.i)).sort((a, b) => (Math.abs(a.r - here.r) + Math.abs(a.c - here.c)) - (Math.abs(b.r - here.r) + Math.abs(b.c - here.c)))[0];
      if (!inward) continue;
      const o = origin(inward.i), j = (p.id % 4);
      p.keep.screen = inward.i; p.keep.x = o.x + 120 + (j % 2) * 380; p.keep.y = o.y + 90 + Math.floor(j / 2) * 170;
      p.banner = { x: p.keep.x + (j % 2 ? -80 : 80), y: p.keep.y + 40 };
    }
  }
  income(p: Player, ranks = this.rankList()) {
    if (!p.keep.alive) return 0;
    let inc = ECON.keepIncome + (p.upgrades.includes('coffers') ? 0.5 : 0);
    for (const mi of this.mines) if (mi.owner === p.id && !this.burnt.has(mi.screen)) inc += (mi.near >= 0 ? ECON.outskirtMineIncome : ECON.mineIncome) * (mi.guarded ? 1 : ECON.ungarrisoned) * (p.doctrine === 'merc' ? 1.25 : 1);
    if (this.t > 120 && ranks.indexOf(p) >= ranks.length * 2 / 3) inc *= 1 + ECON.comebackIncome;
    if (p.bot) inc *= BOT_LEVELS[p.level]?.income ?? 1;
    return inc * this.incomeMult();
  }
  economy(dt: number) {
    const ranks = this.rankList();
    for (const p of this.players) p.gold = Math.min(ECON.bankCap, p.gold + this.income(p, ranks) * dt);
  }
  enemies(a: number, b: number) { return a !== b; }
  squadsTick(dt: number) {
    const list = [...this.squads.values()];
    if (!this.byScreen.size) this.index();
    const by = this.byScreen;
    for (const s of list) {
      if (!this.squads.has(s.id)) continue;
      const c = CARD[s.card], scr = screenAt(s.x, s.y), here = by.get(scr) || [];
      s.cool -= dt; s.run *= 1 - dt;
      if (s.fervour > 0 && this.t - s.fervourAt > 5) { s.fervour = Math.max(0, s.fervour - 1); s.fervourAt = this.t; }
      // routed squads flee home and can't fight until they rally
      if (this.t < s.routUntil) { this.follow(s, dt, 1.15); s.target = -1; continue; }
      if (s.routUntil > 0) { s.routUntil = 0; s.path = []; s.banner = { x: s.x, y: s.y }; }
      if (this.burnt.has(scr)) { s.hp -= s.count * c.hp * 0.04 * dt; this.syncCount(s, -2); if (!this.squads.has(s.id)) continue; }
      if (c.traits.includes('regen') && this.t - s.fighting > 3) s.hp = Math.min(s.count * c.hp * 1.0, s.hp + c.hp * 0.05 * dt * s.count);
      // an enemy you were told to attack: chase it across screens, fight it once it's here
      let focus = s.focus !== undefined && s.focus >= 0 ? this.squads.get(s.focus) : undefined;
      if (s.focus !== undefined && s.focus >= 0 && !focus) { s.focus = -1; s.forced = false; s.path = []; s.banner = { x: s.x, y: s.y }; }
      if (focus && screenAt(focus.x, focus.y) !== scr && Math.floor(this.t) !== Math.floor(this.t - dt)) this.setBanner(s, focus.x, focus.y, true);
      if (focus && screenAt(focus.x, focus.y) !== scr) focus = undefined;
      // a move order: walk all the way there before picking fights (no stopping in doorways)
      // ...unless something is actually hitting them: then they turn and fight it
      const assailant = s.forced && s.path.length && !focus ? here.find(o => o.target === s.id && o.owner !== s.owner && this.t - o.fighting < 0.6 && dist(o, s) < this.rangeOf(o) + this.radius(o) + this.radius(s)) : undefined;
      if (s.forced && s.path.length && !focus && !assailant) { s.target = -1; this.follow(s, dt, 1); continue; }
      if (assailant) { s.target = assailant.id; } else s.forced = false;
      // choose target on the same screen
      let tgt = focus ?? this.squads.get(s.target);
      if (!tgt || screenAt(tgt.x, tgt.y) !== scr || dist(s, tgt) > this.aggro(s) + 30) tgt = undefined;
      if (!focus && (!tgt || this.t % 1 < dt)) {
        let best: Squad | undefined, bd = 1e9;
        for (const o of here) {
          if (o === s || !this.enemies(s.owner, o.owner)) continue;
          if (s.owner === -1 && o.owner === -1) continue;
          const d = dist(s, o); if (d > this.aggro(s)) continue;
          // prefer counters a little, and keep fighting what's adjacent
          const score = d / (1 + 0.3 * (counterMultSafe(c, CARD[o.card]) - 1));
          if (score < bd) { bd = score; best = o; }
        }
        if (best) tgt = best;
      }
      s.target = tgt ? tgt.id : -1;
      const reach = (o: { x: number; y: number }) => this.rangeOf(s) + this.radius(s) + (tgt ? this.radius(tgt) : 0) * 0.6;
      if (tgt && dist(s, tgt) <= reach(tgt)) {
        // a charge: shock troops that crash in after a run hit hard and stagger, unless the line is braced to meet them
        if (this.t - s.fighting > 2 && s.run > 40 && (c.klass === 'mounted' || c.klass === 'large' || c.traits.includes('frenzy'))) {
          const tc = CARD[tgt.card], braced = tc.traits.includes('brace') && (tgt.stance === 'hold' || this.t - tgt.fighting > 2);
          const impact = c.dps * s.count * 2.5;
          if (braced) { this.damage(tgt, s, impact * 0.8, tc); s.cool = Math.max(s.cool, 1); }
          else { this.damage(s, tgt, impact * counterMult(c, tc), c); tgt.cool = Math.max(tgt.cool, 1); }
          this.hits.push({ t: this.t, x: tgt.x, y: tgt.y, kind: braced ? 8 : 7 });
          if (!this.squads.has(s.id)) continue;
        }
        s.run = 0;
        s.fighting = this.t; tgt.fighting = this.t;
        s.face = tgt.x >= s.x ? 1 : -1;
        if (!this.squads.has(tgt.id)) continue;
        this.morale(s, tgt);
        if (s.cool <= 0) {
          s.cool = 0.5;
          const mult = counterMultSafe(c, CARD[tgt.card]);
          this.damage(s, tgt, c.dps * s.count * mult * 0.5 * this.fervourMult(s), c);
          if (c.range > 40 && this.rnd() < .5) this.hits.push({ t: this.t, x: tgt.x, y: tgt.y, kind: 1 });
          else if (this.rnd() < .3) this.hits.push({ t: this.t, x: (s.x + tgt.x) / 2, y: (s.y + tgt.y) / 2, kind: 0 });
        }
        if (c.range > 40 && dist(s, tgt) < c.range * 0.4 && c.speed > 30) this.moveToward(s, { x: s.x - (tgt.x - s.x), y: s.y - (tgt.y - s.y) }, c.speed * 0.5 * dt);
        continue;
      }
      if (tgt && s.stance !== 'raid' && !(s.stance === 'hold' && dist(s, s.banner) > 60) && !c.traits.includes('static')) {
        this.chase(s, tgt, this.speed(s) * dt); continue;
      }
      // structures: keeps on this screen
      if (s.owner >= 0 && this.attackKeep(s, scr, dt)) continue;
      if (s.bandit && !s.roam) { if (s.home && dist(s, s.home) > 6) this.moveToward(s, s.home, this.speed(s) * 0.6 * dt); continue; }
      // follow path to banner
      if (c.traits.includes('static') && s.path.length === 0) continue;
      this.follow(s, dt, 1);
    }
    // separation: squads push apart on the same screen
    for (const arr of by.values()) for (let a = 0; a < arr.length; a++) for (let b = a + 1; b < arr.length; b++) {
      const A = arr[a], B = arr[b]; if (!this.squads.has(A.id) || !this.squads.has(B.id)) continue;
      // friends on the march ghost through each other (no traffic jams in narrow passes); they only spread out once settled
      if (A.owner === B.owner && (A.path.length || B.path.length)) continue;
      const d = dist(A, B), want = (this.radius(A) + this.radius(B)) * (A.owner === B.owner ? 1.0 : 0.75);
      if (d < want && d > 0.01) { const k = (want - d) / d * 0.25; const dx = (B.x - A.x) * k, dy = (B.y - A.y) * k; if (walkable(A.x - dx, A.y - dy) || !walkable(A.x, A.y)) { A.x -= dx; A.y -= dy; } if (walkable(B.x + dx, B.y + dy) || !walkable(B.x, B.y)) { B.x += dx; B.y += dy; } }
    }
    for (const s of this.squads.values()) { const p = this.clampInside(s.x, s.y); s.x = p.x; s.y = p.y; }
    // nobody stands inside a keep: troops brushing its walls are eased out to the front step
    for (const p of this.players) { const k = p.keep; if (!k.alive) continue;
      for (const s of this.on(k.screen)) { const dx = s.x - k.x, dy = s.y - k.y; if (Math.abs(dx) < 62 && dy > -100 && dy < 34 && walkable(s.x, s.y + 3)) { s.y += Math.min(3, 34 - dy); } } }
  }
  warlordGlory(s?: Squad) { const age = s ? this.t - (s.born ?? this.t) : 0; return Math.min(200, 60 + 15 * Math.floor(age / 30)); }
  // lords whose keep is within 3 screens, or who have troops within one screen, of sc
  near(sc: number) {
    const out: number[] = [];
    for (const p of this.players) {
      if (screenPath(p.keep.screen, sc).length <= 4) { out.push(p.id); continue; }
      for (const s of this.squads.values()) if (s.owner === p.id && screenPath(screenAt(s.x, s.y), sc).length <= 2) { out.push(p.id); break; }
    }
    return out;
  }
  roamers() {
    for (const s of this.squads.values()) {
      if (!s.roam || s.path.length || this.t - s.fighting < 3 || this.t < (s.roamAt ?? 0)) continue;
      const here = screenAt(s.x, s.y), opts = [here, ...MAP[here].links].filter(i => !this.burnt.has(i));
      let best = here, bv = -1e9;
      for (const i of opts) {
        let v = this.rnd() * 2 + (i === here ? -1.5 : 0);
        const mi = this.mines.find(m => m.screen === i); if (mi && mi.owner >= 0 && !mi.guarded) v += 3;
        if (mi && mi.owner < 0) v -= 1; // already bandit land
        const foes = this.on(i).filter(q => q.owner >= 0), mine = CARD[s.card].cost * s.count / CARD[s.card].size;
        const theirs = foes.reduce((a, q) => a + CARD[q.card].cost * q.count / CARD[q.card].size, 0);
        if (foes.length && theirs < mine * 1.2) v += 2; else if (theirs > mine * 2) v -= 3;
        if (MAP[i].kind === 'keep' || MAP[i].kind === 'crown') v -= 4;
        if (MAP[i].links.some(j => this.on(j).some(q => q.owner >= 0))) v += 1; // drift toward lords
        if (v > bv) { bv = v; best = i; }
      }
      const o = origin(best), f = MAP[best].feature;
      this.setBanner(s, o.x + f.x + (this.rnd() - .5) * 120, o.y + f.y + 40 + (this.rnd() - .5) * 60);
      s.roamAt = this.t + 18 + this.rnd() * 14;
    }
  }
  follow(s: Squad, dt: number, k: number) {
    if (!s.path.length) return;
    const wp = s.path[0], d = dist(s, wp), last = s.path.length === 1, v = this.speed(s) * k;
    // arrive: exact for waypoints, loose for the final banner (crowds); skip a waypoint we've stalled on
    if (d < 4 || (last && d < this.radius(s) * 1.3)) { s.path.shift(); (s as any).stall = 0; return; }
    const bx = s.x, by = s.y; this.chase(s, wp, v * dt);
    (s as any).stall = Math.abs(s.x - bx) + Math.abs(s.y - by) < v * dt * 0.2 ? ((s as any).stall || 0) + dt : 0;
    if ((s as any).stall > 2) { s.path.shift(); (s as any).stall = 0; }
  }
  // a beaten squad (under a third strength and outmatched nearby) breaks and runs for home
  morale(s: Squad, foe: Squad) {
    for (const q of [s, foe]) {
      if (q.owner < 0 || q.bandit || this.t < q.routUntil) continue;
      const c = CARD[q.card]; if (q.count > Math.max(1, c.size * 0.3) || c.traits.includes('static')) continue;
      let ours = 0, theirs = 0;
      for (const o of this.on(screenAt(q.x, q.y))) { if (dist(o, q) > 130) continue; const v = CARD[o.card].cost * o.count / CARD[o.card].size; if (o.owner === q.owner) ours += v; else theirs += v; }
      if (ours < theirs * 0.5 && this.t - ((q as any).rallied ?? -99) > 20) {
        // break away from the enemy, then rally in place (hold) a short way off
        const o = q === s ? foe : s, dx = q.x - o.x, dy = q.y - o.y, d = len2(dx, dy) || 1, k = q.owner >= 0 && this.players[q.owner].keep.screen === screenAt(q.x, q.y);
        const away = k ? { x: this.players[q.owner].keep.x + 40, y: this.players[q.owner].keep.y + 50 } : this.clampWorld(q.x + dx / d * 150, q.y + dy / d * 110);
        this.setBanner(q, away.x, away.y);
        q.routUntil = this.t + 4; (q as any).rallied = this.t + 4; q.fervour = 0; this.hits.push({ t: this.t, x: q.x, y: q.y, kind: 9 });
      }
    }
  }
  clampInside(x: number, y: number) {
    // allow standing on exit sockets; otherwise keep 12 px from the screen frame
    const sc = screenAt(x, y), o = origin(sc), lx = x - o.x, ly = y - o.y;
    const nearExit = Object.values(MAP[sc].exits).some(e => e && len2(e.x - lx, e.y - ly) < 30);
    if (nearExit) return { x, y };
    return { x: o.x + Math.max(12, Math.min(SW - 12, lx)), y: o.y + Math.max(14, Math.min(SH - 10, ly)) };
  }
  rangeOf(s: Squad) {
    const c = CARD[s.card], p = this.players[s.owner]; let r = c.range;
    if (p?.doctrine === 'free' && c.family === 'shot') r *= 1.15;
    if (p?.doctrine === 'gunnery' && c.klass === 'engine') r *= 1.15;
    return r;
  }
  aggro(s: Squad) { const r = this.rangeOf(s); return s.stance === 'hold' ? r + 60 : s.stance === 'raid' ? r + 10 : Math.max(140, r + 40); }
  radius(s: Squad) { const c = CARD[s.card], k = c.klass; const n = c.size <= 6 ? s.count : Math.max(1, Math.round(s.count * 7 / c.size)); return (k === 'large' || k === 'mounted' || k === 'engine' ? 12 : 7) + Math.sqrt(n) * 6; }
  speed(s: Squad) { const c = CARD[s.card], p = this.players[s.owner]; let v = c.speed * MATCH.moveMult; if (p?.doctrine === 'chivalric' && c.klass === 'mounted') v *= 1.1; if (s.bandit) v *= .9; return v; }
  fervourMult(s: Squad) { return 1 + 0.05 * Math.min(3, Math.floor(s.fervour)); }
  // move toward p, routing around painted obstacles when the straight line is blocked
  chase(s: Squad, p: { x: number; y: number }, step: number) {
    const k = Math.min(1, step / Math.max(0.01, dist(s, p)));
    if (walkable(s.x + (p.x - s.x) * k * 3, s.y + (p.y - s.y) * k * 3) || screenAt(s.x, s.y) !== screenAt(p.x, p.y)) return this.moveToward(s, p, step);
    const lp = localPath(s.x, s.y, p.x, p.y); this.moveToward(s, lp[0] ?? p, step);
  }
  moveToward(s: Squad, p: { x: number; y: number }, step: number) {
    const dx = p.x - s.x, dy = p.y - s.y, d = len2(dx, dy); if (d < 0.01) return;
    const k = Math.min(1, step / d), nx = s.x + dx * k, ny = s.y + dy * k;
    if (Math.abs(dx) > 0.5) s.face = dx > 0 ? 1 : -1;
    s.run = Math.min(200, s.run + Math.min(step, d));
    if (walkable(nx, ny) || !walkable(s.x, s.y)) { s.x = nx; s.y = ny; return; }
    // slide along obstacles
    if (walkable(nx, s.y)) s.x = nx; else if (walkable(s.x, ny)) s.y = ny;
  }
  damage(src: Squad, t: Squad, amount: number, c: Card) {
    const tc = CARD[t.card];
    let a = amount;
    // flanking: melee hitting a squad that's busy with someone else
    if (c.range <= 40 && t.target >= 0 && t.target !== src.id && this.t - t.fighting < 0.6) a *= 1.25;
    if (this.t < t.routUntil) a *= 1.3;
    if (this.players[t.owner]?.doctrine === 'iron') a *= 0.9;
    else if (t.bandit && t.stance === 'hold' && dist(t, t.banner) < 50) a *= 0.85; // bandit camps dig in
    if (this.players[src.owner]?.upgrades.includes('veterans')) a *= 1.2;
    if (this.players[src.owner]?.doctrine === 'chivalric' && c.klass === 'mounted') a *= 1.15;
    // warrior priests' aura: nearby friends hit 15% harder
    if (src.owner >= 0) for (const o of this.on(screenAt(src.x, src.y))) if (o.owner === src.owner && o !== src && CARD[o.card].traits.includes('aura') && dist(o, src) < 90) { a *= 1.15; break; }
    if (c.traits.includes('frenzy')) src.hp -= amount * 0.04;
    t.hp -= a;
    t.dmgBy.set(src.owner, (t.dmgBy.get(src.owner) || 0) + a);
    this.syncCount(t, src.owner);
    if (c.traits.includes('frenzy')) this.syncCount(src, -2);
    void tc;
  }
  syncCount(s: Squad, killer: number) {
    const c = CARD[s.card];
    if (s.hp <= 0) { this.kill(s); return; }
    s.count = Math.max(1, Math.ceil(s.hp / (c.hp * (s.bandit === 'warlord' ? 1.6 : 1) * this.vet(s.owner, s.card))));
    void killer;
  }
  kill(s: Squad) {
    this.squads.delete(s.id);
    const c = CARD[s.card], total = [...s.dmgBy.values()].reduce((a, b) => a + b, 0) || 1;
    const leaderBonus = this.t >= this.tm(MATCH.bountyAt) && s.owner === this.leader ? 1.5 : 1;
    const glory = (s.bandit === 'warlord' ? this.warlordGlory(s) : s.bandit ? (s.roam ? 10 : 6) : c.cost / 5) * leaderBonus;
    const gold = s.bandit === 'warlord' ? 120 + this.warlordGlory(s) : s.bandit ? 30 : c.cost * ECON.killBounty;
    for (const [pid, d] of s.dmgBy) {
      const p = this.players[pid]; if (!p) continue;
      const share = d / total;
      p.glory += glory * share; p.stats.kills += share;
      p.gold = Math.min(ECON.bankCap, p.gold + gold * share * (p.upgrades.includes('warchest') ? 1.5 : 1));
      if (p.doctrine === 'grave') p.gold = Math.min(ECON.bankCap, p.gold + 5 * share);
    }
    if (s.owner >= 0) this.players[s.owner].stats.lost++;
    this.hits.push({ t: this.t, x: s.x, y: s.y, kind: 3 });
    if (c.traits.includes('raise')) void 0;
    // necromancers raise the dead near them
    for (const o of this.on(screenAt(s.x, s.y))) if (this.squads.has(o.id) && CARD[o.card].traits.includes('raise') && dist(o, s) < 120) {
      o.hp = Math.min(o.hp + CARD[o.card].hp * 2, CARD[o.card].hp * 12); this.syncCount(o, -2);
    }
    if (s.bandit === 'warlord') this.log('warlord', 'THE WARLORD IS SLAIN');
  }
  attackKeep(s: Squad, scr: number, dt: number): boolean {
    const c = CARD[s.card];
    for (const p of this.players) {
      if (p.id === s.owner || !p.keep.alive || p.keep.screen !== scr || this.t < p.keep.shieldUntil) continue;
      if (s.stance === 'hold' && dist(s, s.banner) < 40 && dist(s, p.keep) > c.range + 40) continue;
      const d = dist(s, p.keep), reach = c.range + 26;
      if (d > reach) { this.chase(s, p.keep, this.speed(s) * dt); return true; }
      s.fighting = this.t;
      const dmg = c.dps * s.count * counterMultFn(c, null, true) * dt * (c.traits.includes('raid') ? 1.3 : 1); // raiders hit keeps harder
      p.keep.hp -= dmg;
      const reg = (p as any)._dmgBy || ((p as any)._dmgBy = new Map<number, number>());
      reg.set(s.owner, (reg.get(s.owner) || 0) + dmg);
      if (this.rnd() < dt * 3) this.hits.push({ t: this.t, x: p.keep.x + (this.rnd() - .5) * 30, y: p.keep.y + (this.rnd() - .5) * 20, kind: 4 });
      if (p.keep.hp <= 0) this.raze(p);
      return true;
    }
    return false;
  }
  raze(p: Player) {
    p.keep.alive = false; p.keep.hp = 0; p.keep.refoundAt = this.t + MATCH.refoundDelay;
    const lost = p.glory * MATCH.razeGloryLoss; p.glory -= lost;
    const reg: Map<number, number> = (p as any)._dmgBy || new Map(); const total = [...reg.values()].reduce((a, b) => a + b, 0) || 1;
    const names: string[] = [];
    for (const [pid, d] of reg) { const q = this.players[pid]; if (!q) continue; q.glory += (lost * 0.5 + 40) * d / total; q.stats.razed += d / total; names.push(q.name); }
    (p as any)._dmgBy = new Map();
    this.log('raze', `${names[0] ?? 'THE BLIGHT'} HAS RAZED ${p.name}'S KEEP`, [p.id, ...reg.keys()], p.keep.screen);
  }
  // squads resting by their own keep buy back lost soldiers (a gold sink and a reason to fall back)
  reinforce() {
    for (const s of this.squads.values()) {
      if (s.owner < 0 || s.bandit) continue;
      const p = this.players[s.owner], c = CARD[s.card];
      if (!p.keep.alive || s.count >= c.size || this.t - s.fighting < 4 || dist(s, p.keep) > 160) continue;
      const price = c.cost / c.size * 1.1; if (p.gold < price) continue;
      p.gold -= price; s.count++; s.hp = Math.min(s.count * c.hp * this.vet(s.owner, s.card), s.hp + c.hp * this.vet(s.owner, s.card));
    }
  }
  keeps(dt: number) {
    for (const p of this.players) {
      const k = p.keep;
      if (!k.alive) {
        if (this.t >= k.refoundAt) {
          k.alive = true; k.hp = k.max * 0.6; k.shieldUntil = this.t + MATCH.shield;
          const sq = this.spawn(p.id, 'levy', k.x + 30, k.y + 40, 'hold'); this.setBanner(sq, k.x + 40, k.y + 50);
          this.log('refound', `${p.name} RE-FOUNDS THEIR KEEP`, [p.id], k.screen);
        }
        continue;
      }
      // the keep shoots at enemies on its screen; bastion triples it; ganged-up keeps fight harder
      const scr = k.screen; const attackers = new Set<number>();
      let target: Squad | undefined;
      for (const s of this.on(scr)) if (this.squads.has(s.id) && s.owner !== p.id && dist(s, k) < 150) { attackers.add(s.owner); if (!target || dist(s, k) < dist(target, k)) target = s; }
      if (target) {
        let dps = 10 * (p.upgrades.includes('bastion') ? 3 : 1) * (attackers.size >= 2 ? 1.5 : 1);
        target.hp -= dps * dt; target.dmgBy.set(p.id, (target.dmgBy.get(p.id) || 0) + dps * dt); this.syncCount(target, p.id);
        if (attackers.size >= 2 && !(p as any)._gangAid) { (p as any)._gangAid = this.t; const sq = this.spawn(p.id, 'levy', k.x + 20, k.y + 40, 'hold'); this.setBanner(sq, k.x + 30, k.y + 50); this.log('aid', `${p.name} IS BESET: LEVIES ANSWER THE CALL`, [p.id], scr); }
      } else if (this.t - ((p as any)._gangAid ?? -999) > 60) (p as any)._gangAid = undefined;
      if (!target && k.hp < k.max) k.hp = Math.min(k.max, k.hp + 4 * dt);
    }
  }
  objectives(dt: number) {
    // presence by screen
    const pres = new Map<number, Map<number, number>>();
    for (const [sc, arr] of this.byScreen) { const m = new Map<number, number>(); for (const s of arr) m.set(s.owner, (m.get(s.owner) || 0) + (s.owner < 0 ? 1 : s.count)); pres.set(sc, m); }
    // -1 empty, -2 contested, -3 only bandits, else the one lord standing there
    const sole = (sc: number) => { const m = pres.get(sc); if (!m || !m.size) return -1; if (m.size > 1) return -2; const k = [...m.keys()][0]; return k < 0 ? -3 : k; };
    for (const mi of this.mines) {
      const who = sole(mi.screen), prev = mi.owner;
      mi.guarded = prev >= 0 && this.on(mi.screen).some(q => q.owner === prev);
      // enemies or bandits alone on the mine take it over time; the owner gets warned
      const taker = who >= 0 && who !== prev ? who : who === -3 && prev >= 0 ? -1 : -9;
      if (taker !== -9) {
        if (mi.capBy !== taker) { mi.capBy = taker; mi.cap = 0; }
        if (prev >= 0 && this.t - mi.alarmT > 20) { mi.alarmT = this.t; this.log('alarm', `${MAP[mi.screen].name} IS UNDER ATTACK`, [prev], mi.screen); }
        mi.cap += dt;
        if (mi.cap >= (taker < 0 ? 8 : 5)) {
          mi.owner = taker; mi.cap = 0;
          this.log('mine', taker >= 0 ? `${this.players[taker].name} TAKES ${MAP[mi.screen].name}` : `BANDITS SEIZE ${MAP[mi.screen].name}`, taker >= 0 ? [taker, ...(prev >= 0 ? [prev] : [])] : [prev], mi.screen);
        }
      } else { mi.cap = 0; mi.capBy = -9; }
      if (prev >= 0 && who >= 0 && who !== prev && this.squadsOf(who, mi.screen).some(s => CARD[s.card].traits.includes('steal'))) {
        const lord = this.players[prev], thief = this.players[who], amt = 1.5 * dt; if (lord.gold > amt) { lord.gold -= amt; thief.gold = Math.min(ECON.bankCap, thief.gold + amt); }
      }
      const prosp = mi.owner >= 0 ? this.squadsOf(mi.owner, mi.screen).filter(s => CARD[s.card].traits.includes('prospect')).length : 0;
      if (prosp) this.players[mi.owner].gold = Math.min(ECON.bankCap, this.players[mi.owner].gold + 0.75 * prosp * dt);
    }
    for (const sh of this.shrines) {
      if (this.t > sh.awakeUntil) continue;
      const who = sole(sh.screen);
      if (who >= 0) { if (sh.owner !== who) { sh.owner = who; this.log('shrine', `${this.players[who].name} HOLDS ${MAP[sh.screen].name}`, this.near(sh.screen), sh.screen); } this.players[who].glory += 3 * dt; }
      else if (who === -2 && sh.owner >= 0) { /* contested: no glory */ }
    }
    if (this.t >= this.tm(MATCH.crownOpens)) {
      const crownScreens = MAP.filter(s => s.kind === 'crown').map(s => s.i);
      const holders = new Set<number>(); let bandits = false;
      for (const sc of crownScreens) { const m = pres.get(sc); if (m) for (const k of m.keys()) k >= 0 ? holders.add(k) : bandits = true; }
      const who = holders.size === 1 && !bandits ? [...holders][0] : -1;
      if (who >= 0) {
        this.players[who].glory += 3 * dt;
        if (this.crown.owner !== who) { this.crown.owner = who; this.log('crown', `${this.players[who].name} SEIZES THE CROWN`, [who]); }
      } else this.crown.owner = -1;
      // Coronation
      const ranks = this.rankList(); const tot = ranks.reduce((a, p) => a + Math.max(0, p.glory), 0) || 1;
      const L = ranks[0], S2 = ranks[1];
      const eligible = this.t >= this.tm(MATCH.blightSteps[0]) && who >= 0 && L && L.id === who && (!S2 || L.glory >= 2 * S2.glory) && L.glory / tot >= (1 / this.players.length + 0.15);
      if (eligible) { if (this.crown.coronation !== who) { this.crown.coronation = who; this.crown.coronationT = 0; this.log('coronation', `${L.name} BEGINS A CORONATION: 0:45`, [who]); } this.crown.coronationT += dt; if (this.crown.coronationT >= 45) { this.end(who); } }
      else { if (this.crown.coronation >= 0) this.log('coronation', 'THE CORONATION IS BROKEN'); this.crown.coronation = -1; this.crown.coronationT = 0; }
    }
  }
  squadsOf(pid: number, sc: number) { return this.on(sc).filter(s => s.owner === pid && this.squads.has(s.id)); }
  rankList() { return [...this.players].sort((a, b) => b.glory - a.glory); }
  rank(p: Player) { return this.rankList().indexOf(p); }
  end(w = -1) { this.phase = 'ended'; this.winner = w >= 0 ? w : this.rankList()[0]?.id ?? -1; this.log('end', `${this.players[this.winner]?.name ?? 'NOBODY'} IS CROWNED`); }
}
const counterMultFn = (a: Card, d: Card | null, b = false) => (b ? (a.traits.includes('siege') ? 4 : a.klass === 'engine' ? 1.5 : 0.6) : 1) * (d ? 1 : 1);
import { counterMult } from './defs';
const counterMultSafe = (a: Card, d: Card) => counterMult(a, d);
