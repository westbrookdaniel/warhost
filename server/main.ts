// Warhost server: static files + WebSocket rooms. One process, authoritative 20 Hz sim per room.
import type { ServerWebSocket } from 'bun';
import { Game, type Player } from '../shared/sim';
import { botThink } from '../shared/bots';
import { CARD, MATCH, UPGRADES } from '../shared/defs';
const CARD_SIZE = (c: string) => CARD[c].size;
import { MAP, origin, screenAt } from '../shared/map';
import { CARD_INDEX, encodeFrame, stanceIndex, type SquadView } from '../shared/protocol';
import { loadSlotMasks, nearestWalkable } from '../shared/walk';
loadSlotMasks(await Bun.file(new URL('../client/public/art/screens/walk.json', import.meta.url).pathname).json());

const PORT = Number(process.env.PORT || 8080);
const FAST = Math.max(1, Number(process.env.WARHOST_FAST || 1)); // test only: sim runs N× real time
const TRAILER = process.env.WARHOST_TRAILER === '1'; // tools/trailer.ts: client steps the sim and stages scenes
const ROOT = new URL('..', import.meta.url).pathname;
const BOT_NAMES = ['SIR ODO THE DAMP', 'LADY SABLE', 'OLD KETTLE', 'THE BARON', 'MOTHER ROOK', 'HOB GREYMANTLE', 'SISTER VEY', 'WULFGAR', 'ANSELM', 'PIG-IRON', 'CORVIN', 'ALDRIC', 'MORGWEN', 'BLIND GUNTHER', 'DAME HEXLEY', 'THE PARDONER', 'GRISWOLD', 'MAUD THE LOUD', 'EDGAR NOLAND', 'SIR PELL'];

interface Seat { name: string; bot: boolean; token: string; ws: ServerWebSocket<Conn> | null; pid: number; lastSeen: number }
interface Conn { room?: Room; seat?: Seat; bucket?: number; bucketAt?: number }
class Room {
  code: string; seats: Seat[] = []; host: Seat | null = null; game: Game | null = null; lengthMin = 10; botLevel = 2; isPublic: boolean;
  timer: ReturnType<typeof setInterval> | null = null; tick = 0; autoStart = -1; created = Date.now(); trailer = false;
  constructor(code: string, isPublic: boolean) { this.code = code; this.isPublic = isPublic; }
  humans() { return this.seats.filter(s => !s.bot); }
  lobbyMsg() {
    return JSON.stringify({ t: 'lobby', code: this.code, len: this.lengthMin, level: this.botLevel, pub: this.isPublic, autoStart: this.autoStart > 0 ? Math.max(0, Math.ceil((this.autoStart - Date.now()) / 1000)) : -1,
      seats: this.seats.map((s, i) => ({ name: s.name, bot: s.bot, host: s === this.host, on: s.bot || !!s.ws, i })), inGame: !!this.game && this.game.phase !== 'ended' });
  }
  broadcastLobby() { const m = this.lobbyMsg(); for (const s of this.seats) s.ws?.send(m); }
  start() {
    if (this.game && this.game.phase !== 'ended') return;
    const humans = this.humans();
    if (!humans.length) return;
    this.seats = this.seats.filter(s => !s.bot || true);
    const g = new Game((Math.random() * 1e9) | 0, this.lengthMin * 60);
    for (const s of this.seats) { const p = g.addPlayer(s.name, s.bot)!; s.pid = p.id; p.level = this.botLevel; }
    g.start(); this.game = g; this.tick = 0; this.autoStart = -1;
    for (const s of this.seats) s.ws?.send(JSON.stringify({ t: 'start', you: s.pid, players: g.players.map(p => ({ id: p.id, name: p.name, color: p.color, slot: p.slot, bot: p.bot })), seed: 0, len: g.lengthS }));
    if (this.timer) clearInterval(this.timer);
    if (this.trailer) return;
    let last = performance.now(), acc = 0;
    this.timer = setInterval(() => {
      const now = performance.now(); acc += Math.min(250, now - last); last = now;
      const step = 1000 / MATCH.tick;
      while (acc >= step / FAST) { acc -= step / FAST; this.step(); }
    }, 10);
  }
  step() {
    const g = this.game!; this.tick++;
    for (const s of this.seats) {
      const p = g.players[s.pid];
      // bots, and humans who have been gone 10 s, are played by the bot brain
      if (!this.trailer && (s.bot || (!s.ws && Date.now() - s.lastSeen > 10000))) botThink(g, p, { drum: true });
    }
    g.step();
    this.send();
    if (g.phase === 'ended' && this.timer) {
      clearInterval(this.timer); this.timer = null; this.sendMeta(true);
      setTimeout(() => this.broadcastLobby(), 200);
    }
  }
  send() {
    const g = this.game!;
    const meta = this.tick % 5 === 0;
    for (const s of this.seats) {
      if (!s.ws) continue;
      const p = g.players[s.pid];
      const vis = this.trailer ? ALL : vision(g, p);
      const sq: SquadView[] = [];
      for (const q of g.squads.values()) {
        const sc = screenAt(q.x, q.y);
        if (!vis.has(sc)) continue;
        sq.push({ id: q.id, owner: q.owner, card: CARD_INDEX[q.card], count: q.count, x: q.x, y: q.y, face: q.face, fighting: g.t - q.fighting < 0.6, fervour: q.fervour, stance: stanceIndex(q.stance), bandit: !!q.bandit, routed: g.t < q.routUntil });
      }
      const hits = g.hits.filter(h => vis.has(screenAt(h.x, h.y)) && g.t - h.t < 0.06);
      if (s.ws.getBufferedAmount() < 256 * 1024 || meta) s.ws.send(encodeFrame(g.t, sq, hits));
      if (meta) remember(s, g, p, vis);
      if (meta) { const full = this.tick % 20 === 0 || this.tick < 60; const mm = metaFor(g, p, vis, s) as any; if (!full) { delete mm.names; } s.ws.send(JSON.stringify(mm)); }
    }
  }
  sendMeta(final = false) {
    const g = this.game!; for (const s of this.seats) if (s.ws) s.ws.send(JSON.stringify({ ...metaFor(g, g.players[s.pid], vision(g, g.players[s.pid]), s), final }));
  }
}

const ALL = new Set(MAP.map(s => s.i));
const lastEv = new WeakMap<Seat, number>();
// fog of war memory: what each lord last saw on every screen (enemy armies), so fogged screens show stale intel
type Ghost = [number, number, number, number, number]; // owner, card, count, x, y
const memory = new WeakMap<Seat, Map<number, { t: number; g: Ghost[] }>>();
function remember(seat: Seat, g: Game, p: Player, vis: Set<number>) {
  let m = memory.get(seat); if (!m) memory.set(seat, m = new Map());
  for (const sc of vis) m.set(sc, { t: g.t, g: g.on(sc).filter(q => q.owner !== p.id).slice(0, 14).map(q => [q.owner, CARD_INDEX[q.card], q.count, Math.round(q.x), Math.round(q.y)] as Ghost) });
}
function vision(g: Game, p: Player) {
  const v = new Set<number>();
  if (g.phase === 'ended') { for (const s of MAP) v.add(s.i); return v; }
  v.add(p.keep.screen);
  for (const s of MAP) if (s.outskirtOf === p.slot) v.add(s.i);
  for (const q of g.squads.values()) if (q.owner === p.id) v.add(screenAt(q.x, q.y));
  for (const m of g.mines) if (m.owner === p.id) v.add(m.screen);
  return v;
}
function metaFor(g: Game, p: Player, vis: Set<number>, seat: Seat) {
  const ranks = g.rankList(); const r = ranks.indexOf(p);
  const since = lastEv.get(seat) ?? -1e9;
  const ev = g.events.filter(e => e.t > since && (!e.who || e.who.includes(p.id) || !['upgrade', 'alarm', 'shrine'].includes(e.kind)));
  if (g.events.length) lastEv.set(seat, g.events[g.events.length - 1].t);
  const own = [...g.squads.values()].filter(s => s.owner === p.id);
  // minimap: per screen [owner id or -1, fight flag, your presence]
  const mm: number[] = [];
  for (const s of MAP) {
    let owner = -1;
    if (s.kind === 'keep') owner = g.players.find(q => q.slot === s.slot)?.id ?? -1;
    if (s.kind === 'mine' || s.outskirtOf >= 0) owner = g.mines.find(m => m.screen === s.i)?.owner ?? owner;
    if (s.kind === 'shrine') owner = g.shrines.find(x => x.screen === s.i)?.owner ?? -1;
    if (s.kind === 'crown') owner = g.crown.owner;
    const fight = vis.has(s.i) && [...g.squads.values()].some(q => screenAt(q.x, q.y) === s.i && g.t - q.fighting < 1) ? 1 : 0;
    const mineHere = own.some(q => screenAt(q.x, q.y) === s.i) ? 1 : 0;
    const seen = memory.get(seat)?.get(s.i);
    mm.push(owner, fight | (mineHere << 1) | (g.burnt.has(s.i) ? 4 : 0) | (vis.has(s.i) ? 8 : 0) | (!vis.has(s.i) && seen?.g.some(q => q[0] >= 0) ? 16 : 0) | (seen ? 32 : 0));
  }
  const cam = p.camera, mem = memory.get(seat)?.get(cam);
  const ghosts = !vis.has(cam) && mem ? { screen: cam, age: Math.round(g.t - mem.t), g: mem.g } : null;
  const mines = g.mines.filter(mi => mi.owner === p.id).map(mi => [mi.screen, mi.guarded ? 1 : 0, mi.capBy >= -1 && mi.cap > 0 ? 1 : 0]);
  const caps = g.mines.filter(mi => mi.cap > 0 && vis.has(mi.screen)).map(mi => [mi.screen, mi.capBy, +(mi.cap / (mi.capBy < 0 ? 8 : 5)).toFixed(2)]);
  return {
    t: 'm', time: g.t, phase: g.phase, len: g.lengthS, winner: g.winner, leader: g.leader,
    me: { gold: p.gold, inc: g.income(p), glory: p.glory, rank: r + 1, of: g.players.length, hand: p.hand, costs: p.hand.map(c => g.cost(p, c)), cap: p.cap, owned: g.owned(p.id),
      doctrine: p.doctrine, wild: p.wild, offers: p.offers, upgrades: p.upgrades, keep: p.keep, banner: p.banner, camera: p.camera, nextUp: UPGRADES[p.upgrades.length] ?? null,
      own: own.map(s => [s.id, Math.round(s.banner.x), Math.round(s.banner.y), s.path.length ? 1 : 0]), stats: p.stats },
    board: ranks.map(q => [q.id, Math.round(q.glory)]),
    keeps: g.players.map(q => [q.id, q.keep.screen, Math.round(q.keep.x), Math.round(q.keep.y), +(q.keep.hp / q.keep.max).toFixed(2), q.keep.alive ? 1 : 0, g.t < q.keep.shieldUntil ? 1 : 0]),
    shrines: g.shrines.map(s => [s.screen, s.owner, s.awakeUntil > g.t ? Math.ceil(s.awakeUntil - g.t) : 0, Math.max(0, Math.ceil(s.nextWake - g.t))]),
    warlords: [...g.squads.values()].filter(s => s.bandit === 'warlord').map(s => [screenAt(s.x, s.y), g.warlordGlory(s)]),
    ghosts, mines, caps, crown: g.crown, burnt: [...g.burnt], mm, ev: ev.slice(-6).map(e => ({ kind: e.kind, text: e.text, you: e.who?.includes(p.id) ?? false, screen: e.screen ?? -1 })),
    names: g.players.map(q => [q.id, q.name, q.color, q.doctrine, q.bot || !seat ? 1 : 0]),
  };
}

const rooms = new Map<string, Room>();
const code4 = () => { let c = ''; const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; do { c = [0, 0, 0, 0].map(() => A[Math.floor(Math.random() * A.length)]).join(''); } while (rooms.has(c)); return c; };
const token = () => crypto.getRandomValues(new Uint8Array(16)).reduce((a, b) => a + b.toString(16).padStart(2, '0'), '');
const clean = (s: unknown) => String(s ?? '').toUpperCase().replace(/[^A-Z0-9 '\-]/g, '').trim().slice(0, 18) || 'NAMELESS LORD';

function join(ws: ServerWebSocket<Conn>, room: Room, name: string, tok?: string) {
  let seat = tok ? room.seats.find(s => s.token === tok && !s.bot) : undefined;
  if (seat) { seat.ws?.close(); seat.ws = ws; seat.lastSeen = Date.now(); }
  else {
    if (room.game && room.game.phase !== 'ended') { ws.send(JSON.stringify({ t: 'err', msg: 'THAT MARCH HAS ALREADY BEGUN' })); return; }
    if (room.seats.length >= 20) { const b = room.seats.find(s => s.bot); if (b) room.seats.splice(room.seats.indexOf(b), 1); else { ws.send(JSON.stringify({ t: 'err', msg: 'THE ROOM IS FULL' })); return; } }
    seat = { name: clean(name), bot: false, token: token(), ws, pid: -1, lastSeen: Date.now() };
    room.seats.push(seat);
    if (!room.host) room.host = seat;
  }
  ws.data.room = room; ws.data.seat = seat;
  ws.send(JSON.stringify({ t: 'joined', code: room.code, token: seat.token, host: room.host === seat }));
  if (room.game && room.game.phase !== 'ended') {
    const g = room.game;
    ws.send(JSON.stringify({ t: 'start', you: seat.pid, players: g.players.map(p => ({ id: p.id, name: p.name, color: p.color, slot: p.slot, bot: p.bot })), len: g.lengthS, resume: true }));
    ws.send(JSON.stringify(metaFor(g, g.players[seat.pid], vision(g, g.players[seat.pid]), seat)));
  }
  room.broadcastLobby();
}

const MIME: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json', '.ttf': 'font/ttf', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.svg': 'image/svg+xml' };
Bun.serve<Conn>({
  port: PORT,
  async fetch(req, server) {
    const url = new URL(req.url);
    if (url.pathname === '/ws') return server.upgrade(req, { data: {} }) ? undefined : new Response('upgrade failed', { status: 400 });
    if (url.pathname === '/health') return new Response(JSON.stringify({ ok: true, rooms: rooms.size }), { headers: { 'content-type': 'application/json' } });
    let path = url.pathname;
    if (path === '/' || /^\/[A-Z]{4}$/.test(path)) path = '/index.html';
    for (const base of ['client/dist', 'client/public', 'client']) {
      const f = Bun.file(ROOT + base + path);
      if (!path.includes('..') && await f.exists()) {
        const ext = path.slice(path.lastIndexOf('.'));
        return new Response(f, { headers: { 'content-type': MIME[ext] || 'application/octet-stream', 'cache-control': ext === '.html' || ext === '.js' ? 'no-cache' : 'public, max-age=3600' } });
      }
    }
    return new Response('not found', { status: 404 });
  },
  websocket: {
    maxPayloadLength: 16 * 1024, idleTimeout: 60,
    message(ws, raw) {
      const nowMs = Date.now(); ws.data.bucket = Math.min(60, (ws.data.bucket ?? 60) + ((nowMs - (ws.data.bucketAt ?? nowMs)) / 1000) * 40); ws.data.bucketAt = nowMs;
      if ((ws.data.bucket -= 1) < 0 && !TRAILER) return; // flood: drop
      let m: any; try { m = JSON.parse(String(raw)); } catch { return; }
      if (!m || typeof m !== 'object') return;
      const room = ws.data.room, seat = ws.data.seat;
      if (seat) seat.lastSeen = Date.now();
      switch (m.t) {
        case 'ping': ws.send(JSON.stringify({ t: 'pong', ct: m.ct, st: room?.game?.t ?? 0 })); break;
        case 'create': {
          const r = new Room(code4(), false); rooms.set(r.code, r); r.botLevel = Math.max(0, Math.min(4, Number(m.level ?? 2) | 0)); join(ws, r, m.name);
          if (m.tutorial) { r.lengthMin = 10; r.start(); const g = r.game!; g.t = -3600; g.tutorial = true; g.players[0].gold = 300; break; }
          if (m.practice) { let k = 0; while (r.seats.length < 12) r.seats.push({ name: BOT_NAMES[k++ % BOT_NAMES.length], bot: true, token: '', ws: null, pid: -1, lastSeen: 0 }); r.lengthMin = 10; r.start(); }
          break;
        }
        case 'trailer': if (TRAILER) {
          const r = new Room(code4(), false); rooms.set(r.code, r); r.trailer = true; r.botLevel = 3; join(ws, r, m.name);
          let k = 1; while (r.seats.length < 12) r.seats.push({ name: BOT_NAMES[k++ % BOT_NAMES.length], bot: true, token: '', ws: null, pid: -1, lastSeen: 0 });
          r.lengthMin = 10; r.start(); const g = r.game!;
          g.command(0, { k: 'doctrine', id: 'chivalric' }); g.t = -0.01; r.step(); g.t = 0;
        } break;
        case 'tstep': if (room?.trailer && room.game) { for (let i = 0; i < Math.min(400, m.n | 0); i++) if (room.game.phase !== 'ended') room.step(); if (room.game.phase === 'ended') room.sendMeta(true); ws.send(JSON.stringify({ t: 'tack' })); } break;
        case 'tscene': if (room?.trailer && room.game) { const info = stage(room.game, m.k); ws.send(JSON.stringify({ t: 'tack', info })); } break;
        case 'join': { const r = rooms.get(String(m.code || '').toUpperCase()); if (!r) ws.send(JSON.stringify({ t: 'err', msg: 'NO SUCH ROOM' })); else join(ws, r, m.name, m.token); break; }
        case 'quick': {
          let r = [...rooms.values()].find(r => r.isPublic && (!r.game || r.game.phase === 'ended') && r.seats.filter(s => !s.bot).length < 20);
          if (!r) { r = new Room(code4(), true); rooms.set(r.code, r); }
          join(ws, r, m.name);
          break;
        }
        case 'bots': if (room && seat === room.host && !(room.game && room.game.phase !== 'ended')) {
          const want = Math.max(0, Math.min(20, m.n | 0));
          room.seats = room.seats.filter(s => !s.bot);
          let k = 0; while (room.seats.length < want) room.seats.push({ name: BOT_NAMES[k++ % BOT_NAMES.length], bot: true, token: '', ws: null, pid: -1, lastSeen: 0 });
          room.broadcastLobby();
        } break;
        case 'level': if (room && seat === room.host) { room.botLevel = Math.max(0, Math.min(4, m.v | 0)); if (room.game && room.game.phase !== 'ended') for (const p of room.game.players) if (p.bot) p.level = room.botLevel; room.broadcastLobby(); } break;
        case 'len': if (room && seat === room.host) { room.lengthMin = Math.max(8, Math.min(20, m.m | 0)); room.broadcastLobby(); } break;
        case 'start': if (room && seat === room.host) room.start(); break;
        case 'leave': if (room && seat) { leave(ws); } break;
        case 'cmd': if (room?.game && seat && seat.pid >= 0 && m.c && typeof m.c === 'object') { try { room.game.command(seat.pid, m.c); } catch (e) { console.error('bad cmd', e); } } break;
      }
    },
    close(ws) { const seat = ws.data.seat; if (seat && seat.ws === ws) { seat.ws = null; seat.lastSeen = Date.now(); const r = ws.data.room; if (r && (!r.game || r.game.phase === 'ended')) leave(ws); } },
  },
});
function leave(ws: ServerWebSocket<Conn>) {
  const room = ws.data.room, seat = ws.data.seat; if (!room || !seat) return;
  if (!room.game || room.game.phase === 'ended') { room.seats.splice(room.seats.indexOf(seat), 1); if (room.host === seat) room.host = room.humans()[0] ?? null; }
  else seat.ws = null;
  ws.data.room = undefined; ws.data.seat = undefined;
  if (!room.humans().some(s => s.ws)) { if (room.timer) clearInterval(room.timer); rooms.delete(room.code); }
  else room.broadcastLobby();
}
// public lobbies auto-start; empty rooms are swept
setInterval(() => {
  for (const r of rooms.values()) {
    if (r.isPublic && r.autoStart > 0 && Date.now() > r.autoStart && (!r.game || r.game.phase === 'ended')) {
      let k = 0; while (r.seats.length < 12) r.seats.push({ name: BOT_NAMES[k++ % BOT_NAMES.length], bot: true, token: '', ws: null, pid: -1, lastSeen: 0 });
      r.start();
    } else if (r.isPublic && r.autoStart > 0) r.broadcastLobby();
    if (!r.humans().some(s => s.ws || Date.now() - s.lastSeen < 60000)) { if (r.timer) clearInterval(r.timer); rooms.delete(r.code); }
  }
}, 1000);
// ---------- trailer staging (WARHOST_TRAILER=1 only) ----------
// Arranges set pieces for the trailer: armies placed to collide, a mine contested three ways, the warlord, the endgame.
const pending: [number, number, number, number?][] = [];
function stage(g: Game, k: string) {
  if (k === 'go') {
    for (const [id, x, y, foe] of pending.splice(0)) { const s = g.squads.get(id); if (!s) continue; s.stance = 'march';
      const f = foe !== undefined ? g.squads.get(foe) : undefined; if (f) g.command(s.owner, { k: 'order', ids: [id], target: f.id }); else g.setBanner(s, x, y); }
    return {};
  }
  pending.length = 0;
  const me = g.players[0], bots = g.players.slice(1);
  const at = (sc: number, x: number, y: number) => { const o = origin(sc); return nearestWalkable(o.x + x, o.y + y); };
  const put = (pid: number, card: string, sc: number, x: number, y: number, tx: number, ty: number) => {
    const p = at(sc, x, y), s = g.spawn(pid, card, p.x, p.y); const t = at(sc, tx, ty); s.stance = 'hold'; pending.push([s.id, t.x, t.y]); return s;
  };
  const clear = (sc: number, keepBandits = false) => { for (const s of [...g.squads.values()]) if (screenAt(s.x, s.y) === sc && !(keepBandits && s.bandit)) g.squads.delete(s.id); };
  const K = me.keep.screen, near = (a: { r: number; c: number }, b: { r: number; c: number }) => Math.abs(a.r - b.r) + Math.abs(a.c - b.c);
  if (k === 'base') {
    me.gold = 400;
    clear(K, true); if (!g.on(K).some(s => s.bandit === 'camp')) g.spawnBandit(MAP[K], 'camp');
    for (const c of g.on(K)) if (c.bandit === 'camp') { c.count = 9; c.hp = 9 * CARD[c.card].hp * 2.2; }
    return { camera: K };
  }
  // a tidy column of armies facing a point; each marches on it (or straight at a foe) when the scene says go
  const column = (pid: number, sc: number, cards: [string, number?][], x: number, y: number, tx: number, ty: number, gap = 58) =>
    cards.map(([card, n], i) => { const q = put(pid, card, sc, x + (i % 2) * (tx > x ? -14 : 14), y + (i - (cards.length - 1) / 2) * gap, tx, ty + (i - (cards.length - 1) / 2) * gap * 0.45);
      if (n) { q.count = Math.min(q.count, n); q.hp = q.hp * q.count / CARD_SIZE(card); } return q; });
  const charge = (ours: { id: number }[], foes: { id: number }[]) => ours.forEach((q, i) => { const e = pending.find(p => p[0] === q.id); if (e) e[3] = foes[i % foes.length].id; });
  if (k === 'mine') {
    // the Baron's mine (one with its pit in the top right), lightly held; our host goes straight at the garrison
    const baron = g.players.find(p => p.name === 'THE BARON') ?? bots[2];
    const sc = MAP.filter(s => s.kind === 'mine' && s.outskirtOf !== me.slot).sort((a, b) => (b.feature.x - b.feature.y) - (a.feature.x - a.feature.y))[0], M = sc.i;
    clear(M); const mine = g.mines.find(m => m.screen === M)!; mine.owner = baron.id; mine.cap = 0; mine.capBy = -1;
    const f = sc.feature, gx = Math.min(f.x, 470), gy = f.y + 110;
    const foes = column(baron.id, M, [['levy', 4], ['xbow', 3], ['halberd', 3]], gx, gy, gx, gy, 46);
    const ours = column(me.id, M, [['knight'], ['greatsword'], ['outrider'], ['xbow']], 110, 215, gx, gy, 52);
    charge(ours, foes); for (const q of foes) pending.splice(pending.findIndex(p => p[0] === q.id), 1);
    return { camera: M, ids: ours.map(q => q.id) };
  }
  if (k === 'warlord') {
    for (const [i, p] of g.players.entries()) p.glory += 200 + ((i * 7919) % 11) * 60;
    me.glory += 900;
    const Hd = MAP.filter(s => s.kind === 'shrine').sort((a, b) => near(a, MAP[K]) - near(b, MAP[K]))[1].i;
    clear(Hd); const c = at(Hd, 320, 200), o = origin(Hd);
    const w = g.spawnBandit(MAP[Hd], 'warlord'); w.x = c.x; w.y = c.y; w.home = { x: c.x, y: c.y }; w.banner = { x: c.x, y: c.y }; w.born = g.t - 200; w.count = 2; w.hp = 2 * CARD.ogre.hp * 1.6;
    const wx = c.x - o.x, wy = c.y - o.y;
    const ours = column(me.id, Hd, [['knight'], ['outrider'], ['priest'], ['handgun']], wx - 190, wy, wx - 30, wy);
    const theirs = column(bots[7].id, Hd, [['troll'], ['greatsword'], ['hound']], wx + 190, wy, wx + 30, wy);
    charge(ours, [w]); charge(theirs, [w]);
    return { camera: Hd, ids: ours.map(q => q.id) };
  }
  if (k === 'blight') {
    // a field on the inner ring: three lords brawl as the Blight bears down on it
    g.t = g.tm(470); for (const s of MAP) if (s.ring === 0) g.burnt.add(s.i);
    const B = MAP.filter(s => s.kind === 'mine' && s.i !== K).sort((a, b) => near(b, MAP[K]) - near(a, MAP[K]))[0].i; clear(B);
    const ours = column(me.id, B, [['reiver'], ['xbow'], ['knight']], 120, 190, 300, 195);
    column(bots[3].id, B, [['ogre'], ['halberd', 6]], 520, 150, 340, 185, 64);
    column(bots[6].id, B, [['flagellant'], ['longbow', 7], ['hound']], 430, 300, 330, 230, 40);
    return { camera: B, ids: ours.map(q => q.id) };
  }
  if (k === 'crown') {
    // the last seconds at the Crown: four hosts of different sizes, with room to breathe
    g.t = g.lengthS - 13;
    const Cr = MAP.filter(s => s.kind === 'crown')[0].i; clear(Cr);
    const ours = column(me.id, Cr, [['knight'], ['greatsword'], ['xbow'], ['priest']], 90, 200, 300, 200, 56);
    column(bots[3].id, Cr, [['troll'], ['handgun', 6]], 560, 120, 360, 170, 60);
    column(bots[6].id, Cr, [['halberd'], ['shieldwall'], ['longbow', 6]], 560, 280, 360, 230, 50);
    column(bots[8].id, Cr, [['outrider', 3]], 330, 330, 330, 240);
    // stragglers right in our path: three quick kills to light up the glory
    const prey = column(bots[9].id, Cr, [['levy', 2], ['hound', 2], ['xbow', 2]], 200, 200, 200, 200, 70);
    for (const q of prey) pending.splice(pending.findIndex(p => p[0] === q.id), 1);
    return { camera: Cr, ids: ours.map(q => q.id) };
  }
  if (k === 'burn') { for (const s of MAP) if (s.ring <= 1) g.burnt.add(s.i); g.log('blight', 'THE BLIGHT TAKES THE FIELDS'); return {}; }
  return {};
}
console.log(`warhost on :${PORT}`);
