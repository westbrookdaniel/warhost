// The menus' bottom bar: a tiny live skirmish. Companies drawn exactly like in-game armies march in from both
// edges, lock shields with whatever enemy they meet, trade men, break and run. Bodies fade where they fall.
import { CARD } from '../../shared/defs';
import { W, H, now } from './state';
import { unitSprite, unitRects, diegSprite } from './assets';
import { ENTOURAGE, poseFor } from './render';
import { atlasName } from './hud';

const POOL = ['levy', 'shieldwall', 'halberd', 'greatsword', 'flagellant', 'xbow', 'longbow', 'handgun', 'knight', 'outrider', 'reiver', 'hound', 'ogre', 'troll', 'priest'];
const FOOT = H - 16;
type Sq = { id: number; card: string; team: number; x: number; dir: number; count: number; acc: number; fighting: boolean; moving: boolean; routed: boolean; flash: number };
const sq: Sq[] = [], corpses: { x: number; y: number; t: number; team: number; flip: boolean }[] = [];
let last = -1, nextSpawn = 0, nextId = 1, era = -1, teams = [0, 1];
const hash = (n: number) => { n = (n ^ 61) ^ (n >>> 16); n += n << 3; n ^= n >>> 4; n = Math.imul(n, 0x27d4eb2d); n ^= n >>> 15; return (n >>> 0) / 4294967296; };
const shape = (s: Sq) => {
  const c = CARD[s.card], big = c.klass === 'large' || c.klass === 'mounted';
  const n = c.size <= 6 ? Math.min(s.count, c.size) : Math.max(1, Math.round(s.count * 7 / c.size)), cols = big ? Math.min(3, n) : Math.max(2, Math.ceil(Math.sqrt(n * 1.3)));
  const dx = big ? 17 : 11, dy = big ? 6 : 5;
  return { n, cols, dx, dy, big, half: (cols * dx) / 2 + 4 };
};

function step(t: number, dt: number) {
  if (Math.floor(t / 40) !== era) { era = Math.floor(t / 40); const a = Math.floor(Math.random() * 20); let b = Math.floor(Math.random() * 19); if (b >= a) b++; teams = [a, b]; }
  if (t >= nextSpawn && sq.filter(s => !s.routed).length < 7) {
    const side = sq.filter(s => s.dir === 1).length > sq.filter(s => s.dir === -1).length ? 1 : sq.filter(s => s.dir === 1).length < sq.filter(s => s.dir === -1).length ? 0 : Math.random() < 0.5 ? 0 : 1;
    const card = POOL[Math.floor(Math.random() * POOL.length)];
    const s: Sq = { id: nextId++, card, team: teams[side], x: 0, dir: side ? -1 : 1, count: CARD[card].size, acc: 0, fighting: false, moving: true, routed: false, flash: -9 };
    s.x = side ? W + shape(s).half + 4 : -shape(s).half - 4;
    sq.push(s); nextSpawn = t + 2 + Math.random() * 3.5;
  }
  for (const s of sq) {
    const c = CARD[s.card], me = shape(s);
    s.fighting = false; s.moving = false;
    if (s.routed) { s.x -= s.dir * c.speed * 1.2 * dt; s.moving = true; continue; }
    // nearest thing in front of us
    let foe: Sq | null = null, friend: Sq | null = null, fd = 1e9, md = 1e9;
    for (const o of sq) {
      if (o === s || o.routed) continue;
      const d = (o.x - s.x) * s.dir; if (d <= 0) continue;
      const gap = d - me.half - shape(o).half;
      if (o.team !== s.team) { if (gap < fd) { fd = gap; foe = o; } } else if (gap < md) { md = gap; friend = o; }
    }
    if (foe && fd < 2) {
      s.fighting = true;
      // trade men: heavier troops hit harder; the front of the fight is noisy
      const hit = (c.klass === 'large' || c.klass === 'mounted' ? 1.1 : c.klass === 'heavy' ? 0.8 : 0.6) * (0.6 + Math.random() * 0.8) * dt * (s.count / c.size + 0.4);
      foe.acc += hit;
    } else if (!(friend && md < 3)) { s.x += s.dir * c.speed * 0.75 * dt; s.moving = true; }
  }
  for (const s of sq) {
    const c = CARD[s.card];
    while (s.acc >= 1 && s.count > 0) {
      s.acc -= 1; s.count--; s.flash = t;
      const me = shape(s);
      corpses.push({ x: s.x + s.dir * (me.half - 6) + (Math.random() - .5) * 8, y: FOOT + (Math.random() - .5) * 8, t, team: s.team, flip: s.dir < 0 });
    }
    if (!s.routed && s.count > 0 && s.count <= Math.ceil(c.size * 0.3) && Math.random() < dt * 1.5) s.routed = true;
  }
  for (let i = sq.length - 1; i >= 0; i--) { const s = sq[i], h = shape(s).half; if (s.count <= 0 || s.x < -h - 40 || s.x > W + h + 40) sq.splice(i, 1); }
  for (let i = corpses.length - 1; i >= 0; i--) if (t - corpses[i].t > 7) corpses.splice(i, 1);
}

export function drawSkirmish(ctx: CanvasRenderingContext2D) {
  const t = now(), dt = last < 0 ? 0 : Math.min(0.05, t - last); last = t;
  step(t, dt);
  ctx.save(); ctx.beginPath(); ctx.rect(0, H - 46, W, 46); ctx.clip();
  for (const c of corpses) { ctx.globalAlpha = Math.max(0, 1 - (t - c.t) / 7); unitSprite(ctx, 'Blood', c.x + 3, c.y + 2, 'bandit'); unitSprite(ctx, 'Fallen', c.x, c.y, c.team, c.flip); }
  ctx.globalAlpha = 1;
  const sprites: { y: number; draw: () => void }[] = [];
  for (const s of sq) {
    const { n, cols, dx, dy } = shape(s), face = s.routed ? -s.dir : s.dir, flip = face < 0, rows = Math.ceil(n / cols);
    const ent = ENTOURAGE[s.card], poses = poseFor(s.card);
    for (let i = 0; i < n; i++) {
      const row = Math.floor(i / cols), col = i % cols;
      let x = s.x + (col - (cols - 1) / 2) * dx + (row % 2) * dx * 0.4 + (hash(s.id * 13 + i) - .5) * 3;
      let y = FOOT + (row - (rows - 1) / 2) * dy + (hash(s.id * 17 + i) - .5) * 2;
      if (s.fighting) x += face * Math.max(0, Math.sin(t * 9 + i * 1.7)) * 2;
      if (s.moving) y -= Math.floor(t * 6 + i) % 2 ? 1 : 0;
      if (s.routed) x += (hash(i + Math.floor(t * 8)) - .5) * 2;
      const base = ent && i % 3 !== 1 && s.card !== 'hound' ? ent : s.card === 'hound' && i === 1 ? ent : atlasName(s.card);
      let nm = base;
      if (s.fighting && poses && Math.floor(t * 3 + i * 0.7) % 3 === 0) nm = poses[(i + Math.floor(t * 2)) % poses.length];
      const name = unitRects[nm] ? nm : base, fl = t - s.flash < 0.09 && i % 3 === 0;
      sprites.push({ y, draw: () => { ctx.fillStyle = 'rgba(20,17,15,.28)'; ctx.fillRect(Math.round(x - 4), Math.round(y - 1), 8, 2); unitSprite(ctx, name, x, y, s.team, flip, fl); } });
    }
    // standard-bearer
    const bx = s.x - face * (cols * dx * 0.5 + 6), by = FOOT - 1;
    sprites.push({ y: by, draw: () => { unitSprite(ctx, 'Bearer', bx, by, s.team, flip); diegSprite(ctx, 'pennant-march', bx + (flip ? 3 : -3), by - 18, s.team, flip); } });
  }
  sprites.sort((a, b) => a.y - b.y).forEach(s => s.draw());
  ctx.restore();
}
