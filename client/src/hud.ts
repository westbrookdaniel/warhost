// Console HUD: black bars outside the painting. Top: gold, clock, standing, herald. Bottom: minimap, muster, selection.
import { CARD, MATCH } from '../../shared/defs';
import { MAP, N } from '../../shared/map';
import { S, W, H, TOP, BOT, VY, region, over, word, now } from './state';
import { text, rich, textWidth, BONE, DIM, GOLD, RED, INK } from './text';
import { unitSprite, unitRects } from './assets';
import { teamHex } from './render';

const BAR = '#000', LINE = '#2a221b';
const clock = (s: number) => { s = Math.max(0, Math.floor(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
export const atlasName = (id: string) => id === 'palisade' ? 'Palisade & Bolt-thrower' : CARD[id].name;

export function drawHud(ctx: CanvasRenderingContext2D, squads: { id: number; owner: number; card: number; count: number }[]) {
  const m = S.meta; if (!m) return;
  const me = m.me, t = now();
  ctx.fillStyle = BAR; ctx.fillRect(0, 0, W, TOP); ctx.fillRect(0, H - BOT, W, BOT);
  ctx.fillStyle = LINE; ctx.fillRect(0, TOP - 1, W, 1); ctx.fillRect(0, H - BOT, W, 1);
  // ----- top row 1
  coin(ctx, 6, 4);
  const gold = Math.floor(me.gold);
  const shake = t - (S as any).denyT < 0.3 ? Math.round(Math.sin(t * 80) * 2) : 0;
  text(ctx, String(gold), 17 + shake, 3, { color: t - (S as any).denyT < 0.3 ? RED : GOLD });
  text(ctx, `+${(me.inc ?? 0).toFixed(1)}`, 17 + textWidth(String(gold)) + 6, 3, { color: DIM });
  // only warn about mines when one is unguarded (the minimap shows the rest)
  const mines = (m.mines ?? []) as number[][], bare = mines.filter(x => !x[1]).length, gx = 17 + textWidth(String(gold)) + 6 + textWidth(`+${(me.inc ?? 0).toFixed(1)}`) + 10;
  if (gold >= 399) text(ctx, 'FULL', gx, 3, { color: RED });
  else if (bare) {
    // click: jump to the first unguarded mine (one under attack first)
    const lab = `${bare} UNGUARDED`, hv = region(gx - 2, 1, textWidth(lab) + 4, 11, () => { const m = mines.find(x => !x[1] && x[2]) ?? mines.find(x => !x[1]); if (m) (S as any).jump(m[0]); });
    text(ctx, lab, gx, 3, { color: hv ? GOLD : mines.some(x => x[2]) && Math.floor(t * 3) % 2 ? RED : '#a0563c' });
    if (hv) { ctx.fillStyle = GOLD; ctx.fillRect(gx, 11, textWidth(lab), 1); }
  }
  const left = m.len - m.time;
  text(ctx, m.phase === 'pick' ? 'CHOOSE' : clock(Math.min(m.len, left)), W / 2, 3, { align: 'center', color: left < 60 ? GOLD : BONE });
  rich(ctx, [[`#${me.rank}/${me.of}  `, DIM], [`${Math.floor(me.glory)}`, GOLD], [" GLORY", DIM]], W - 6, 3, { align: "right" });
  // glory gained flashes under the standing; hover the standing for the board, the ? for how glory is won
  if (me.glory > lastGlory + 0.5) { gain = t - gainT < 1.4 ? gain + (me.glory - lastGlory) : me.glory - lastGlory; gainT = t; lastGlory = me.glory; }
  else if (me.glory < lastGlory) lastGlory = me.glory;
  if (t - gainT < 2 && gain >= 1) { const a = Math.min(1, (2 - (t - gainT)) / 0.5), rise = 1 - Math.pow(1 - Math.min(1, (t - gainT) / 0.7), 3); ctx.globalAlpha = a; text(ctx, `+${Math.round(gain)} GLORY`, W - 6, TOP + 16 - Math.round(rise * 11), { align: 'right', color: t - gainT < 0.5 && Math.floor(t * 12) % 2 ? BONE : GOLD, outline: INK }); ctx.globalAlpha = 1; }
  const sw = textWidth(`#${me.rank}/${me.of}  ${Math.floor(me.glory)} GLORY`), qx = W - 6 - sw - 12;
  const hvBoard = region(W - 8 - sw, 1, sw + 4, 11, () => {}), hvQ = region(qx - 3, 1, 10, 11, () => {});
  text(ctx, '?', qx, 3, { color: hvQ ? GOLD : '#6e6050' });
  if (hvBoard) board(ctx); else if (hvQ) gloryRules(ctx, 99, false);
  else if (m.phase === 'play' && m.time < 0) gloryRules(ctx, MATCH.intro + S.net.serverNow(), true);
  // ----- top row 2: one line of news, or the next thing worth doing
  const h = S.herald.filter(e => t - e.t < 3.5).slice(-1)[0];
  if (h) text(ctx, h.text, W / 2, 14, { align: 'center', color: h.you ? GOLD : '#cfb887' });
  else { const hint = nextObjective(); if (hint) text(ctx, hint, W / 2, 14, { align: 'center', color: hint.startsWith('BLIGHT') ? '#a0563c' : '#6e6050' }); }
  void short; void teamHex;
  // ----- bottom: minimap
  minimap(ctx, 6, H - BOT + 3);
  // ----- muster line
  const mx = 92, pitch = 44, by = H - BOT;
  me.hand.forEach((id: string, i: number) => {
    const x = mx + i * pitch, cost = me.costs[i], ok = me.gold >= cost && me.owned < me.cap && me.keep.alive, frac = Math.min(1, me.gold / cost);
    const hv = region(x, by + 1, pitch - 2, BOT - 2, () => { (S as any).muster(i); });
    if (hv && !S.mouse.down) S.mouse.dragBust = -1;
    text(ctx, String(i + 1), x + 2, by + 4, { color: hv ? GOLD : '#6e6050' });
    const nm = atlasName(id), rr = unitRects[nm];
    if (rr) {
      const cx = x + pitch / 2 + 2, cy = by + 33 - (hv ? 2 : 0) - (ok && t - ((S as any).affordAt?.[i] ?? -9) < 0.25 ? 2 : 0);
      if (ok) unitSprite(ctx, nm, cx, cy, S.opts.colours === 'relative' ? 'gold' : (S.players.find(p => p.id === S.you)?.color ?? 0));
      else {
        ctx.save(); ctx.globalAlpha = 0.35; unitSprite(ctx, nm, cx, cy, 'bandit'); ctx.restore();
        ctx.save(); ctx.beginPath(); const fh = Math.round(rr[3] * frac); ctx.rect(cx - 20, cy - fh, 40, fh); ctx.clip(); unitSprite(ctx, nm, cx, cy, 'bandit'); ctx.restore();
      }
    }
    text(ctx, String(cost), x + pitch / 2 + 2, by + 35, { align: 'center', color: ok ? GOLD : '#6e6050' });
    if (hv) {
      const c = CARD[id];
      ctx.fillStyle = BAR; const label = `${c.name.toUpperCase()} · ${blurb(id)}`; const w = textWidth(label) + 10;
      const lx = Math.max(4, Math.min(W - w - 4, x + pitch / 2 - w / 2));
      ctx.fillRect(lx, by - 13, w, 12); ctx.fillStyle = LINE; ctx.fillRect(lx, by - 13, w, 1);
      text(ctx, label, lx + 5, by - 11, { color: BONE });
    }
  });
  // cap
  { const cx = mx + 8 * pitch + 2, label = `${me.owned}/${me.cap}`, hv = region(cx - 2, by + 1, textWidth(label) + 4, BOT - 2, () => {});
    text(ctx, label, cx, by + 4, { color: me.owned >= me.cap ? RED : hv ? GOLD : '#6e6050' });
    if (hv) { const tip = `ARMIES: ${me.owned} OF ${me.cap} · THE BARRACKS UPGRADE (U) RAISES THE LIMIT`, w = textWidth(tip) + 10, lx = Math.max(4, Math.min(W - w - 4, cx - w / 2));
      ctx.fillStyle = BAR; ctx.fillRect(lx, by - 13, w, 12); ctx.fillStyle = LINE; ctx.fillRect(lx, by - 13, w, 1); text(ctx, tip, lx + 5, by - 11, { color: BONE }); } }
  // ----- selection
  const sx = W - 6;
  const mine = squads.filter(s => S.sel.has(s.id));
  if (mine.length) {
    const names = new Map<number, number>(); for (const s of mine) names.set(s.card, (names.get(s.card) || 0) + 1);
    const label = names.size === 1 ? `${CARDSn(mine[0].card)}${mine.length > 1 ? ' ×' + mine.length : ''}` : `${mine.length} ARMIES`;
    text(ctx, label, sx, by + 5, { align: 'right', color: GOLD });
  } else {
    text(ctx, 'RIGHT-CLICK RALLY', sx, by + 5, { align: 'right', color: '#6e6050' });
    text(ctx, 'U UPGRADES', sx, by + 17, { align: 'right', color: '#6e6050' });
    text(ctx, '? HOTKEYS', sx, by + 29, { align: 'right', color: '#6e6050' });
  }
  if (!S.netUp) text(ctx, 'RECONNECTING…', W / 2, VY + 6, { align: 'center', color: RED, outline: INK });
}
const CARDSn = (i: number) => (Object.values(CARD)[i]?.name ?? '').toUpperCase();
const short = (n: string) => n.length > 12 ? n.slice(0, 11) + '.' : n;
export function blurb(id: string) {
  const B: Record<string, string> = { levy: 'BEATS KNIGHTS', xbow: 'BEATS HEAVIES', knight: 'BEATS SHOOTERS', shieldwall: 'SHRUGS ARROWS', halberd: 'BEATS BIG + HORSE', greatsword: 'BREAKS LINES',
    flagellant: 'CHEAP FRENZY', longbow: 'LONG RANGE, BEATS LIGHT', handgun: 'BEATS BIG + HEAVY', outrider: 'HUNTS ENGINES', reiver: 'FAST RAIDER', hound: 'CHASES SHOOTERS', ogre: 'SHREDS CHAFF',
    troll: 'REGENERATES', cannon: 'BREAKS KEEPS', mortar: 'BREAKS BLOBS', ram: 'KEEPS ONLY', palisade: 'STATIC BOLTS', wizard: 'FIREBALLS', priest: 'HOLY BRAWLER', witchhunter: 'KILLS MAGIC',
    necro: 'RAISES THE DEAD', rats: 'STEAL MINE GOLD', prospector: 'MINE +GOLD' };
  return B[id] ?? '';
}
function nextObjective() {
  const m = S.meta; if (!m) return '';
  const tm = (x: number) => x * m.len / MATCH.length;
  const blightIn = tm(MATCH.blightSteps[0]) - m.time; if (blightIn > 0 && blightIn < 60) return `BLIGHT IN ${clock(blightIn)}`;
  const soon = m.shrines.filter((s: number[]) => s[2] === 0 && s[3] > 0 && s[3] < 25).sort((a: number[], b: number[]) => a[3] - b[3])[0];
  if (soon) return `${MAP[soon[0]].name} WAKES IN 0:${String(soon[3]).padStart(2, '0')}`;
  const wl = (m.warlords ?? [])[0]; if (wl) return `WARLORD AT ${MAP[wl[0]].name} · ${wl[1]} GLORY`;
  const aw = m.shrines.find((s: number[]) => s[2] > 0); if (aw) return `${MAP[aw[0]].name} IS AWAKE`;
  if (m.time > tm(MATCH.crownOpens) - 30 && m.time < tm(MATCH.crownOpens)) return `THE CROWN OPENS IN ${clock(tm(MATCH.crownOpens) - m.time)}`;
  if (m.crown?.coronation >= 0) return `CORONATION ${clock(45 - m.crown.coronationT)}`;
  return '';
}
function coin(ctx: CanvasRenderingContext2D, x: number, y: number) { ctx.fillStyle = INK; ctx.fillRect(x, y, 8, 8); ctx.fillStyle = '#9c691d'; ctx.fillRect(x + 1, y + 1, 6, 6); ctx.fillStyle = GOLD; ctx.fillRect(x + 1, y + 1, 5, 5); ctx.fillStyle = '#ce9c3c'; ctx.fillRect(x + 3, y + 2, 1, 4); }
export const MM = { cw: 10, ch: 5, g: 1 };
let lastGlory = 0, gain = 0, gainT = -9;
// the whole standing, over the right side of the view
function board(ctx: CanvasRenderingContext2D) {
  const m = S.meta, rows = (m.board as number[][]).slice(0, Math.floor((H - TOP - BOT - 12) / 11)), w = 196, x0 = W - w, y0 = TOP;
  ctx.fillStyle = 'rgba(0,0,0,.92)'; ctx.fillRect(x0, y0, w, rows.length * 11 + 10); ctx.fillStyle = LINE; ctx.fillRect(x0, y0, 1, rows.length * 11 + 10);
  rows.forEach(([pid, g], i) => {
    const y = y0 + 6 + i * 11, you = pid === S.you, nm = m.names?.find((n: any) => n[0] === pid)?.[1] ?? '';
    if (you) { ctx.fillStyle = '#2a2013'; ctx.fillRect(x0 + 1, y - 2, w - 1, 11); }
    text(ctx, `${i + 1}`, x0 + 18, y, { align: 'right', color: i < 3 ? ['#f0c766', '#c9c7c5', '#c46c33'][i] : '#6e6050' });
    ctx.fillStyle = teamHex(pid, 3); ctx.fillRect(x0 + 24, y + 1, 4, 5);
    text(ctx, you ? 'YOU' : nm, x0 + 32, y, { color: you ? GOLD : BONE });
    text(ctx, String(g), W - 6, y, { align: 'right', color: you ? GOLD : DIM });
  });
}
// what earns glory: before the march begins (everyone, with a pointer to the standing) and on the ? by the standing
const RULES: [string, string][] = [['SLAY ENEMY ARMIES', '+8 TO +24'], ['CLEAR BANDITS', '+6 · ROAMERS +10'], ['SLAY THE WARLORD', '+60, RISING TO +200'],
  ['RAZE A KEEP', '+40 AND HALF THEIR LOSS'], ['HOLD AN AWAKE SHRINE', '+3 EVERY SECOND'], ['HOLD THE CROWN', '+3 EVERY SECOND'], ["THE LEADER'S ARMIES", 'WORTH 1.5×']];
export function gloryRules(ctx: CanvasRenderingContext2D, el: number, intro: boolean) {
  const k = (a: number, d = 0.3) => Math.max(0, Math.min(1, (el - a) / d));
  ctx.fillStyle = `rgba(8,6,5,${0.86 * k(0, 0.4)})`; ctx.fillRect(0, intro ? TOP : TOP, W, H - TOP - (intro ? 0 : BOT));
  if (intro) {
    // a dotted pointer up to the standing
    ctx.fillStyle = GOLD; const n = Math.floor(k(0.3, 0.6) * 26);
    for (let i = 0; i < n; i++) { const f = i / 26; ctx.fillRect(Math.round(W / 2 + 100 + f * (W - 40 - W / 2 - 100)), Math.round(92 - f * 76), 2, 2); }
    if (k(0.9) > 0 && Math.floor(el * 4) % 2) { ctx.fillStyle = GOLD; ctx.fillRect(W - 6 - textWidth('0 GLORY') - 2, 12, textWidth('0 GLORY') + 4, 1); }
  }
  ctx.globalAlpha = k(0.2); text(ctx, 'MOST GLORY WINS', W / 2, 96, { align: 'center', scale: 2, color: GOLD, outline: INK }); ctx.globalAlpha = 1;
  RULES.forEach(([a, b], i) => {
    const f = k(0.9 + i * 0.32, 0.25); if (f <= 0) return; const y = 136 + i * 16 + Math.round((1 - f) * 4);
    ctx.globalAlpha = f; text(ctx, a, W / 2 - 8, y, { align: 'right', color: BONE, outline: INK }); text(ctx, b, W / 2 + 8, y, { color: GOLD, outline: INK }); ctx.globalAlpha = 1;
  });
  if (intro) { const left = Math.ceil(MATCH.intro - el); if (left > 0 && left <= 3) text(ctx, `THE MARCH BEGINS IN ${left}`, W / 2, 268, { align: 'center', color: DIM, outline: INK }); }
}
export function minimap(ctx: CanvasRenderingContext2D, x0: number, y0: number, big = 1) {
  const m = S.meta, cw = MM.cw * big, ch = MM.ch * big, g = MM.g * big, t = now();
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    const i = r * N + c, sc = MAP[i], X = x0 + c * (cw + g), Y = y0 + r * (ch + g);
    const owner = m.mm[i * 2], f = m.mm[i * 2 + 1];
    let col = sc.kind === 'crown' ? '#6b6236' : sc.kind === 'hold' ? '#4a3c30' : '#2f2a22';
    if (owner >= 0) col = teamHex(owner, owner === S.you ? 2 : 1);
    if (f & 4) col = '#3a1a14';
    ctx.fillStyle = col; ctx.fillRect(X, Y, cw, ch);
    if (!(f & 8) && !(f & 4)) { ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(X, Y, cw, ch); }
    ctx.fillStyle = INK;
    if (sc.kind === 'keep') ctx.fillRect(X + cw / 2 - big, Y + big, 2 * big, ch - 2 * big);
    if (sc.kind === 'shrine') { const sh = m.shrines.find((s: number[]) => s[0] === i); ctx.fillStyle = sh && sh[2] > 0 ? GOLD : BONE; ctx.fillRect(X + cw / 2 - big / 2, Y + big, big, ch - 2 * big); }
    if (sc.kind === 'crown') { ctx.fillStyle = t > 0 && m.time >= MATCH.crownOpens * m.len / MATCH.length ? GOLD : '#a89a84'; ctx.fillRect(X + 2 * big, Y + big, cw - 4 * big, big); }
    if (f & 1) { ctx.fillStyle = Math.floor(t * 4) % 2 ? RED : '#842e38'; ctx.fillRect(X + cw - 2 * big, Y, 2 * big, 2 * big); }
    if (f & 2) { ctx.fillStyle = GOLD; ctx.fillRect(X + big, Y + ch - 2 * big, 2 * big, big); }
    if ((m.warlords ?? []).some((w: number[]) => w[0] === i)) { ctx.fillStyle = Math.floor(t * 2) % 2 ? GOLD : RED; ctx.fillRect(X + cw / 2 - big, Y + ch / 2 - big / 2, 2 * big, big + 1); }
    if (f & 16) { ctx.fillStyle = '#842e38'; ctx.fillRect(X + cw - 2 * big, Y + ch - big, big, big); }
    const mn = (m.mines as number[][] | undefined)?.find(x => x[0] === i); if (mn && !mn[1]) { ctx.fillStyle = mn[2] && Math.floor(t * 4) % 2 ? RED : '#a0563c'; ctx.fillRect(X, Y, big, ch); }
    region(X - g, Y - g, cw + 2 * g, ch + 2 * g, () => (S as any).jump(i));
  }
  // camera outline
  const c = S.camera % N, r = Math.floor(S.camera / N), X = x0 + c * (cw + g), Y = y0 + r * (ch + g);
  ctx.strokeStyle = BONE; ctx.lineWidth = 1; ctx.strokeRect(X - 1.5, Y - 1.5, cw + 3, ch + 3);
  void over; void word; void TOP;
}
