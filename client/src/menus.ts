// Menus and overlays. Frameless words over the world; ornament only on the war table (parchment).
import { BOT_LEVELS, CARD, DOCTRINE, UPGRADES } from '../../shared/defs';
import { MAP, N, origin } from '../../shared/map';
import { S, W, H, VY, TOP, VIEW_H, word, region, over, now, saveOpts, saveName, saveSeen, error } from './state';
import { text, rich, textWidth, BONE, DIM, GOLD, RED, INK, PARCH, SEPIA } from './text';
import { img, unitSprite, unitRects } from './assets';
import { screenArt, teamHex } from './render';
import { atlasName, minimap, blurb } from './hud';
import { vol, applyVolume, initAudio } from './audio';
import { startTutorial } from './tutorial';

const dark = (ctx: CanvasRenderingContext2D, a = 0.6) => { ctx.fillStyle = `rgba(14,11,9,${a})`; ctx.fillRect(0, 0, W, H); };
function backdrop(ctx: CanvasRenderingContext2D, dim = 0.74) {
  const t = now(), screens = [27, 19, 35, 26, 10, 29], s = screens[Math.floor(t / 9) % screens.length];
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  ctx.drawImage(screenArt(s), 0, VY); dark(ctx, dim);
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, TOP); ctx.fillRect(0, H - 46, W, 46);
  parade(ctx, t);
}

// companies of soldiers skirmishing along the bottom bar of the menus
const MARCHERS: [string, number][] = [['Levy Spears', 26], ['Shieldwall', 22], ['Halberdiers', 24], ['Greatswords', 24], ['Flagellants', 30], ['Crossbows', 24],
  ['Longbows', 26], ['Handgunners', 24], ['Knights', 52], ['Outriders', 58], ['Border Reivers', 54], ['War Hounds', 62], ['Ogre Mercs', 30], ['Troll Pack', 30],
  ['Witch Hunters', 28], ['Warrior Priest', 24]];
function parade(ctx: CanvasRenderingContext2D, t: number) {
  const h = (k: number, s: number) => { let n = Math.imul(k * 2654435761 + s * 40503, 2246822519) ^ (k >>> 3); n = Math.imul(n ^ (n >>> 15), 3266489917); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const pick = (k: number, s: number) => MARCHERS[Math.floor(h(k, s) * MARCHERS.length)];
  ctx.save(); ctx.beginPath(); ctx.rect(0, H - 46, W, 46); ctx.clip();
  // two rows, each staging one skirmish at a time: two companies close from opposite edges, clash, the loser falls, the winner marches on
  const P = 34, FIGHT = 4.5;
  for (const lane of [0, 1]) {
    const lt0 = t + lane * P / 2, k = Math.floor(lt0 / P), lt = lt0 - k * P, foot = lane ? H - 5 : H - 21, kk = k * 2 + lane;
    const side = [0, 1].map(j => { const [name, speed] = pick(kk, 11 + j), w = unitRects[name]?.[2] ?? 16;
      return { name, w, v: Math.min(speed, 44), team: Math.floor(h(kk, 21 + j) * 20), n: speed > 40 ? 2 + Math.floor(h(kk, 31 + j) * 2) : speed < 20 ? 2 : 3 + Math.floor(h(kk, 31 + j) * 2) }; });
    const tm = (W + 20) / (side[0].v + side[1].v), mx = -10 + side[0].v * tm, win = h(kk, 41) < 0.5 ? 0 : 1, end = tm + FIGHT;
    const falls: { x: number; team: number; at: number }[] = [];
    side.forEach((c, j) => {
      const dir = j ? -1 : 1, lose = j !== win, dead = lose ? c.n : Math.floor(c.n / 3);
      const deathAt = (i: number) => i < dead ? tm + FIGHT * (lose ? (i + 1) / c.n : 0.3 + 0.5 * h(kk, 51 + i)) : 1e9;
      for (let i = 0; i < c.n; i++) {
        const back = i * (c.w + 3) + c.w / 2 + 2;
        // the front ranks die first; the loser's last man falls as the fight ends
        const dieAt = deathAt(i);
        const frontAt = (u: number) => u < tm ? (j ? W + 10 - c.v * u : -10 + c.v * u) : u < end ? mx : mx + dir * c.v * (u - end);
        const front = frontAt(lt);
        // survivors close up over the fallen
        let gone = 0; for (let q = 0; q < i; q++) if (deathAt(q) <= lt) gone++;
        const x = front - dir * (back - gone * (c.w + 3));
        if (lt >= dieAt) { let g0 = 0; for (let q = 0; q < i; q++) if (deathAt(q) < dieAt) g0++; falls.push({ x: frontAt(dieAt) - dir * (back - g0 * (c.w + 3)), team: c.team, at: dieAt }); continue; }
        if (x < -40 || x > W + 40) continue;
        const fighting = lt >= tm && lt < end, lunge = fighting && i - gone === 0 ? Math.round(Math.sin(t * 9 + j * 2) * 2) : 0;
        const bob = fighting ? 0 : Math.floor(t * c.v / 7 + i * 0.5) % 2;
        const hit = fighting && i - gone === 0 && Math.floor(t * 5 + j * 2) % 7 === 0;
        unitSprite(ctx, c.name, x + dir * lunge, foot - bob, c.team, j === 1, hit);
      }
    });
    for (const f of falls) { ctx.globalAlpha = Math.max(0, 1 - (lt - f.at) / 8); unitSprite(ctx, 'Fallen', f.x, foot, f.team); unitSprite(ctx, 'Blood', f.x + 4, foot + 1, 'bandit'); }
    ctx.globalAlpha = 1;
    if (lt >= tm && lt < end && Math.floor(t * 6) % 2) unitSprite(ctx, 'Dust', mx + Math.round(Math.sin(t * 13) * 4), foot - 2, 'bandit');
  }
  ctx.restore();
}
const title = (ctx: CanvasRenderingContext2D, s: string, y = 44) => text(ctx, s, W / 2, y, { align: 'center', scale: 2, color: BONE, outline: INK });

export function drawTitle(ctx: CanvasRenderingContext2D) {
  backdrop(ctx);
  const logo = img.logo;
  // logo + menu as one block, centred on the painting
  const lh = logo.height, rows = 7, rh = 16, gap = 30, sep = 12, top = Math.round(VY + (VIEW_H - (lh + gap + rows * rh + 3 * sep)) / 2);
  ctx.drawImage(logo, Math.round((W - logo.width) / 2), top);
  let y = top + lh + gap;
  word(ctx, 'TUTORIAL', W / 2, y, () => go('tutorial'), { align: 'center', color: S.seen.tutorial ? undefined : GOLD }); y += rh + sep;
  word(ctx, 'PLAY WITH BOTS', W / 2, y, () => go('practice'), { align: 'center' }); y += 13;
  { const o = S.opts, lv = BOT_LEVELS[o.botLevel].name, hw = 48;
    word(ctx, '<', W / 2 - hw, y, () => { o.botLevel = Math.max(0, o.botLevel - 1); saveOpts(); }, { align: 'center' });
    text(ctx, lv, W / 2, y, { align: 'center', color: o.botLevel >= 3 ? RED : DIM, outline: INK });
    word(ctx, '>', W / 2 + hw, y, () => { o.botLevel = Math.min(4, o.botLevel + 1); saveOpts(); }, { align: 'center' }); }
  y += rh + sep;
  word(ctx, 'CREATE A ROOM', W / 2, y, () => { S.scene = 'create'; S.editing = ''; }, { align: 'center' }); y += 16;
  word(ctx, 'JOIN A ROOM', W / 2, y, () => { S.scene = 'join'; S.code = ''; S.editing = 'code'; }, { align: 'center' }); y += 16 + sep;
  word(ctx, 'OPTIONS', W / 2, y, () => { S.back = 'title'; S.scene = 'options'; }, { align: 'center' }); y += 16;
  word(ctx, 'CREDITS', W / 2, y, () => { S.scene = 'credits'; }, { align: 'center' });
  errLine(ctx);
}
export function go(kind: 'quick' | 'practice' | 'create' | 'tutorial') {
  initAudio(); saveName(); S.editing = '';
  S.tut.on = false;
  if (kind === 'quick') S.net.send({ t: 'quick', name: S.name });
  else S.net.send({ t: 'create', name: S.name, practice: kind === 'practice', tutorial: kind === 'tutorial', level: S.opts.botLevel });
  (S as any).practice = kind === 'practice' || kind === 'tutorial';
  if (kind === 'tutorial') startTutorial();
}
// your name, shown and editable where you enter a room with other people
function nameField(ctx: CanvasRenderingContext2D, ny: number) {
  const nx = W / 2, editing = S.editing === 'name';
  text(ctx, 'YOUR NAME', nx, ny - 12, { align: 'center', color: '#6e6050', outline: INK });
  const nm = S.name + (editing && Math.floor(now() * 2) % 2 ? '_' : '');
  const hv = region(nx - 90, ny - 3, 180, 14, () => { S.editing = 'name'; });
  text(ctx, nm, nx, ny, { align: 'center', color: editing ? GOLD : hv ? GOLD : BONE, outline: INK });
  ctx.fillStyle = editing ? GOLD : '#4a3c30'; ctx.fillRect(nx - 80, ny + 10, 160, 1);
}
export function drawCreate(ctx: CanvasRenderingContext2D) {
  backdrop(ctx); title(ctx, 'CREATE A ROOM', 90);
  text(ctx, 'YOU GET A FOUR-LETTER CODE TO SHARE WITH FRIENDS', W / 2, 120, { align: 'center', color: DIM, outline: INK });
  nameField(ctx, 170);
  word(ctx, 'CREATE', W / 2 + 60, 230, () => go('create'), { align: 'center' });
  word(ctx, 'BACK', W / 2 - 60, 230, () => { S.scene = 'title'; S.editing = ''; saveName(); }, { align: 'center' });
  errLine(ctx);
}
export function drawJoin(ctx: CanvasRenderingContext2D) {
  backdrop(ctx); title(ctx, 'JOIN A ROOM', 70);
  nameField(ctx, 120);
  text(ctx, 'TYPE THE FOUR-LETTER CODE', W / 2, 152, { align: 'center', color: DIM, outline: INK });
  const code = (S.code + '____').slice(0, 4);
  region(W / 2 - 72, 168, 144, 40, () => { S.editing = 'code'; saveName(); });
  for (let i = 0; i < 4; i++) text(ctx, code[i], W / 2 - 54 + i * 36, 176, { align: 'center', scale: 4, color: S.code[i] ? GOLD : S.editing === 'code' ? '#6e6050' : '#4a3c30', outline: INK });
  word(ctx, 'JOIN', W / 2 + 60, 230, () => { if (S.code.length === 4) { initAudio(); saveName(); S.net.send({ t: 'join', code: S.code, name: S.name, token: localTok(S.code) }); } }, { align: 'center', disabled: S.code.length !== 4 });
  word(ctx, 'BACK', W / 2 - 60, 230, () => { S.scene = 'title'; S.editing = ''; saveName(); }, { align: 'center' });
  errLine(ctx);
}
const localTok = (c: string) => { try { return localStorage.getItem('warhost.seat.' + c) || ''; } catch { return ''; } };
export function drawCredits(ctx: CanvasRenderingContext2D) {
  backdrop(ctx); title(ctx, 'CREDITS', 70);
  const lines = ['TYPE', 'GELATIN MONO TTF BY VOID, AFTER GELATIN MONO', 'BY LOREN SCHMIDT · CC BY-SA 4.0', 'ARCADE.ITCH.IO/GELATIN-MONO-TTF'];
  lines.forEach((l, i) => text(ctx, l, W / 2, 150 + i * 14, { align: 'center', color: i === 0 ? GOLD : BONE, outline: INK }));
  word(ctx, 'BACK', W / 2, H - 70, () => { S.scene = 'title'; }, { align: 'center' });
}
export function drawOptions(ctx: CanvasRenderingContext2D) {
  if (S.back === 'title') backdrop(ctx); else dark(ctx, 0.75);
  title(ctx, 'OPTIONS', 50);
  const o = S.opts; let y = 96; const lx = W / 2 - 150, rx = W / 2 + 150;
  const row = (label: string, value: string, prev: () => void, next: () => void, hint = '') => {
    text(ctx, label, lx, y, { color: BONE, outline: INK });
    word(ctx, '<', rx - 120, y, () => { prev(); saveOpts(); applyOpts(); }, {});
    text(ctx, value, rx - 60, y, { align: 'center', color: GOLD, outline: INK });
    word(ctx, '>', rx - 6, y, () => { next(); saveOpts(); applyOpts(); }, { align: 'right' });
    if (hint && over(lx, y - 3, rx - lx, 14)) text(ctx, hint, W / 2, H - 64, { align: 'center', color: DIM, outline: INK });
    y += 20;
  };
  const pct = (v: number) => `${Math.round(v * 100)}%`, step = (v: number, d: number) => Math.max(0, Math.min(1, Math.round((v + d) * 10) / 10));
  row('MASTER VOLUME', pct(o.master), () => o.master = step(o.master, -.1), () => o.master = step(o.master, .1));
  row('MUSIC', pct(o.music), () => o.music = step(o.music, -.1), () => o.music = step(o.music, .1));
  row('EFFECTS', pct(o.sfx), () => o.sfx = step(o.sfx, -.1), () => o.sfx = step(o.sfx, .1));
  row('SCALING', o.scale === 0 ? 'FIT WINDOW' : o.scale < 0 ? 'PIXEL PERFECT' : `${o.scale}×`, () => o.scale = Math.max(-1, o.scale - 1), () => o.scale = Math.min(6, o.scale + 1), 'FIT FILLS THE WINDOW · PIXEL PERFECT USES WHOLE-NUMBER SCALES (BLACK BARS)');
  row('COLOURS', o.colours === 'relative' ? 'YOU IN GOLD' : 'TRUE COLOURS', () => o.colours = o.colours === 'relative' ? 'true' : 'relative', () => o.colours = o.colours === 'relative' ? 'true' : 'relative', 'YOU IN GOLD: YOUR ARMY IS ALWAYS GOLD, RIVALS KEEP THEIR COLOURS');
  const cad = ['full', 'steady', 'off'] as const, cn = { full: 'ON', steady: 'EASY', off: 'OFF' };
  row('TIMED STRIKES', cn[o.cadence], () => o.cadence = cad[(cad.indexOf(o.cadence) + 2) % 3], () => o.cadence = cad[(cad.indexOf(o.cadence) + 1) % 3], 'EASY: WIDER TIMING WINDOW, SMALLER BLOWS, NO WAR CRY');
  row('BOT DIFFICULTY', BOT_LEVELS[o.botLevel].name, () => o.botLevel = Math.max(0, o.botLevel - 1), () => o.botLevel = Math.min(4, o.botLevel + 1), 'FOR PRACTICE AND ROOMS YOU HOST · IMPOSSIBLE BOTS GET EXTRA GOLD');
  row('BEAT PULSE', o.pulse ? 'ON' : 'OFF', () => o.pulse = !o.pulse, () => o.pulse = !o.pulse, 'A FAINT EDGE PULSE ON EACH BAR');
  row('HELP PROMPTS', o.prompts ? 'ON' : 'OFF', () => o.prompts = !o.prompts, () => { o.prompts = !o.prompts; for (const k in S.seen) delete S.seen[k]; saveSeen(); }, 'TURN BACK ON TO SEE THE FIRST-MATCH PROMPTS AGAIN');
  y += 10;
  text(ctx, 'KEYS', W / 2, y, { align: 'center', color: '#6e6050', outline: INK }); y += 12;
  for (const l of ['1-7 MUSTER · RIGHT-CLICK MOVE OR RALLY · U KEEP UPGRADES', 'SPACE SELECT ALL IN VIEW · ARROWS CHANGE SCREEN · SCROLL OR - = ZOOM', 'F STRIKE AS THE RING CLOSES · A LATEST ALERT · ? ALL HOTKEYS']) { text(ctx, l, W / 2, y, { align: 'center', color: DIM, outline: INK }); y += 11; }
  word(ctx, 'BACK', W / 2, H - 46, () => { S.scene = S.back === 'title' ? 'title' : 'game'; }, { align: 'center' });
}
export function applyOpts() { vol.master = S.opts.master; vol.music = S.opts.music; vol.sfx = S.opts.sfx; applyVolume(); (S as any).resize?.(); }

// ---------- lobby: the map is the lobby ----------
export function drawLobby(ctx: CanvasRenderingContext2D) {
  const L = S.lobby; backdrop(ctx); if (!L) return;
  text(ctx, (S as any).practice ? 'PRACTICE' : 'ROOM', W / 2, 32, { align: 'center', color: DIM, outline: INK });
  text(ctx, L.code, W / 2, 46, { align: 'center', scale: 4, color: GOLD, outline: INK });
  const link = `${location.host}/${L.code}`;
  word(ctx, `COPY LINK  ${link.toUpperCase()}`, W / 2, 88, () => { navigator.clipboard?.writeText(`${location.protocol}//${link}`); error('LINK COPIED'); }, { align: 'center', color: DIM });
  // 20 seats as two columns
  const seats = L.seats as any[];
  for (let i = 0; i < 20; i++) {
    const s = seats[i], col = i < 10 ? 0 : 1, x = W / 2 - 200 + col * 220, y = 112 + (i % 10) * 15;
    ctx.fillStyle = s ? teamHex(i, 2) : '#2a221b'; ctx.fillRect(x, y + 1, 6, 6);
    if (s) text(ctx, `${s.name}${s.bot ? ' (BOT)' : ''}${s.host ? ' · HOST' : ''}${s.on ? '' : ' · AWAY'}`, x + 12, y, { color: s.bot ? DIM : BONE, outline: INK });
    else text(ctx, '— OPEN SEAT —', x + 12, y, { color: '#4a3c30', outline: INK });
  }
  const y = H - 92;
  if (S.host && !L.inGame) {
    const bots = seats.filter(s => s.bot).length;
    text(ctx, 'BOTS', W / 2 - 200, y, { color: DIM, outline: INK });
    word(ctx, '<', W / 2 - 150, y, () => S.net.send({ t: 'bots', n: seats.length - 1 }));
    text(ctx, String(bots), W / 2 - 128, y, { align: 'center', color: GOLD, outline: INK });
    word(ctx, '>', W / 2 - 112, y, () => S.net.send({ t: 'bots', n: seats.length + 1 }));
    word(ctx, 'FILL', W / 2 - 92, y, () => S.net.send({ t: 'bots', n: 20 }));
    text(ctx, 'MATCH', W / 2 + 40, y, { color: DIM, outline: INK });
    word(ctx, '<', W / 2 + 84, y, () => S.net.send({ t: 'len', m: L.len - 1 }));
    text(ctx, `${L.len} MIN`, W / 2 + 116, y, { align: 'center', color: GOLD, outline: INK });
    word(ctx, '>', W / 2 + 146, y, () => S.net.send({ t: 'len', m: L.len + 1 }));
    text(ctx, 'BOTS ARE', W / 2 - 200, y - 18, { color: DIM, outline: INK });
    const lv = L.level ?? 2;
    word(ctx, '<', W / 2 - 140, y - 18, () => S.net.send({ t: 'level', v: lv - 1 }));
    text(ctx, BOT_LEVELS[lv].name, W / 2 - 92, y - 18, { align: 'center', color: GOLD, outline: INK });
    word(ctx, '>', W / 2 - 44, y - 18, () => S.net.send({ t: 'level', v: lv + 1 }));
    word(ctx, 'BEGIN THE MARCH', W / 2, y + 24, () => S.net.send({ t: 'start' }), { align: 'center', scale: 2 });
  } else if (L.inGame) text(ctx, 'A MARCH IS UNDER WAY…', W / 2, y + 24, { align: 'center', color: DIM, outline: INK });
  else text(ctx, 'WAITING FOR THE HOST', W / 2, y + 24, { align: 'center', color: DIM, outline: INK });
  word(ctx, 'LEAVE', 10, H - 18, () => { S.net.leave(); S.scene = 'title'; });
  errLine(ctx);
}

// ---------- doctrine + wild picks (match start) ----------
// unit icon; hovering it names the unit
function pickIcon(ctx: CanvasRenderingContext2D, id: string, x: number, y: number, lift: boolean) {
  unitSprite(ctx, atlasName(id), x, y - (lift ? 2 : 0), S.opts.colours === 'relative' ? 'gold' : S.you);
  if (over(x - 14, y - 30, 28, 32)) (S as any).pickTip = `${CARD[id].name.toUpperCase()} · ${blurb(id)}`;
}
export function drawPick(ctx: CanvasRenderingContext2D) {
  const me = S.meta.me; dark(ctx, 0.88);
  const left = Math.max(0, Math.ceil(-S.meta.time)), you = S.opts.colours === 'relative' ? 'gold' : S.you;
  (S as any).pickTip = '';
  if (!me.doctrine) {
    title(ctx, 'CHOOSE YOUR DOCTRINE', 56);
    if (left < 99) text(ctx, String(left), W / 2, 80, { align: 'center', color: DIM, outline: INK });
    me.offers.doctrines.forEach((id: string, i: number) => {
      const d = DOCTRINE[id], x = 140 + i * 180, y = 130, hv = region(x - 80, y - 14, 160, 170, () => S.net.cmd({ k: 'doctrine', id }));
      text(ctx, d.name.toUpperCase(), x, y, { align: 'center', color: hv ? GOLD : BONE, outline: INK });
      // three units in a triangle
      const spots = [[0, 50], [-18, 82], [18, 82]];
      d.cards.forEach((c, k) => pickIcon(ctx, c, x + spots[k][0], y + spots[k][1], hv));
      text(ctx, d.passive, x, y + 104, { align: 'center', color: hv ? GOLD : '#8a7a5a', outline: INK });
      text(ctx, String(i + 1), x, y + 126, { align: 'center', color: '#4a3c30', outline: INK });
    });
    (S as any).pickKeys = me.offers.doctrines.map((id: string) => () => S.net.cmd({ k: 'doctrine', id }));
  } else if (me.wild.length < 1 && me.offers.wild[0]) {
    title(ctx, 'CHOOSE A WILD CARD', 56);
    if (left < 99) text(ctx, String(left), W / 2, 80, { align: 'center', color: DIM, outline: INK });
    me.offers.wild[0].forEach((id: string, i: number) => {
      const c = CARD[id], x = 220 + i * 100, y = 170, hv = region(x - 45, y - 50, 90, 110, () => S.net.cmd({ k: 'wild', id }));
      pickIcon(ctx, id, x, y, hv);
      text(ctx, `${c.cost}`, x, y + 10, { align: 'center', color: hv ? GOLD : '#8a7a5a', outline: INK });
      text(ctx, String(i + 1), x, y + 30, { align: 'center', color: '#4a3c30', outline: INK });
    });
    (S as any).pickKeys = me.offers.wild[0].map((id: string) => () => S.net.cmd({ k: 'wild', id }));
  } else { title(ctx, 'THE LORDS ARE CHOOSING', 120); text(ctx, String(left), W / 2, 160, { align: 'center', color: GOLD, scale: 2, outline: INK }); (S as any).pickKeys = []; }
  const tip = (S as any).pickTip; if (tip) text(ctx, tip, W / 2, H - 70, { align: 'center', color: BONE, outline: INK });
  void you;
}
export function drawUpgrade(ctx: CanvasRenderingContext2D) {
  const me = S.meta.me, u = UPGRADES[me.upgrades.length];
  const y = VY + 120; ctx.fillStyle = 'rgba(14,11,9,.85)'; ctx.fillRect(W / 2 - 170, y - 12, 340, 92);
  if (!u) { text(ctx, 'YOUR KEEP IS FULLY RAISED', W / 2, y + 30, { align: 'center', color: GOLD, outline: INK }); word(ctx, 'CLOSE', W / 2, y + 60, () => S.upgradeOpen = false, { align: 'center' }); return; }
  text(ctx, `RAISE YOUR KEEP · TIER ${u.tier} · ${u.cost} GOLD`, W / 2, y - 6, { align: 'center', color: me.gold >= u.cost ? GOLD : RED, outline: INK });
  [u.a, u.b].forEach((o, i) => {
    const x = W / 2 - 80 + i * 160;
    word(ctx, o.name, x, y + 16, () => { S.net.cmd({ k: 'upgrade', tier: u.tier, c: i ? 'b' : 'a' }); S.upgradeOpen = false; }, { align: 'center', disabled: me.gold < u.cost });
    text(ctx, o.desc, x, y + 30, { align: 'center', color: DIM, outline: INK });
  });
  text(ctx, me.upgrades.length ? 'RAISED: ' + me.upgrades.join(' · ').toUpperCase() : 'ONE CHOICE PER TIER, FOREVER', W / 2, y + 50, { align: 'center', color: '#6e6050', outline: INK });
  word(ctx, 'CLOSE', W / 2, y + 66, () => S.upgradeOpen = false, { align: 'center' });
}
export function drawPause(ctx: CanvasRenderingContext2D) {
  dark(ctx, 0.7); title(ctx, 'PAUSED (THE WAR GOES ON)', 120);
  let y = 170;
  word(ctx, 'RESUME', W / 2, y, () => S.pause = false, { align: 'center' }); y += 18;
  word(ctx, 'OPTIONS', W / 2, y, () => { S.pause = false; S.back = 'game'; S.scene = 'options'; }, { align: 'center' }); y += 18;
  word(ctx, 'LEAVE THE MARCH', W / 2, y, () => { S.pause = false; S.net.leave(); S.scene = 'title'; S.meta = null; }, { align: 'center', color: RED });
}
// ---------- war table: parchment map + full ledger ----------
// ? : every hotkey on one card
export function drawHelp(ctx: CanvasRenderingContext2D) {
  const rows: [string, string][] = [
    ['CLICK / DRAG', 'SELECT ARMIES'], ['SPACE', 'SELECT EVERY ARMY IN VIEW'], ['CTRL+A', 'SELECT ALL YOUR ARMIES'], ['TAB', 'NEXT ARMY'],
    ['RIGHT-CLICK', 'MOVE THERE, THEN FIGHT (NOTHING SELECTED: RALLY)'], ['RIGHT-CLICK FOE', 'ATTACK THAT ARMY'], ['1 - 7', 'MUSTER A CARD (OR DRAG IT ONTO THE MAP)'],
    ['F', 'TIMED STRIKE AS THE RING CLOSES'], ['ARROWS', 'CHANGE SCREEN'], ['SCROLL  -  =', 'ZOOM: 1 SCREEN, 3X3, WHOLE MAP'],
    ['H', 'JUMP HOME'], ['A', 'JUMP TO THE LATEST ALERT'], ['U', 'KEEP UPGRADES'], ['ESC', 'PAUSE'], ['?', 'THIS LIST'],
  ];
  const h = rows.length * 13 + 30, y0 = VY + (360 - h) / 2;
  ctx.fillStyle = 'rgba(14,11,9,.9)'; ctx.fillRect(W / 2 - 200, y0, 400, h);
  text(ctx, 'HOTKEYS', W / 2, y0 + 8, { align: 'center', color: GOLD, outline: INK });
  rows.forEach(([k, d], i) => { text(ctx, k, W / 2 - 40, y0 + 26 + i * 13, { align: 'right', color: GOLD, outline: INK }); text(ctx, d, W / 2 - 28, y0 + 26 + i * 13, { color: BONE, outline: INK }); });
}
export function drawWarTable(ctx: CanvasRenderingContext2D) {
  const m = S.meta; dark(ctx, 0.6);
  const px = 16, py = 34, pw = 420, ph = 330;
  ctx.fillStyle = PARCH; ctx.fillRect(px, py, pw, ph); ctx.fillStyle = '#a88f66'; ctx.fillRect(px, py + ph - 3, pw, 3); ctx.fillStyle = SEPIA; ctx.fillRect(px, py, pw, 1); ctx.fillRect(px, py, 1, ph);
  text(ctx, 'THE WAR TABLE', px + pw / 2, py + 6, { align: 'center', color: SEPIA, outline: false });
  const cw = 46, ch = 34, g = 4, x0 = px + (pw - (N * cw + (N - 1) * g)) / 2, y0 = py + 22;
  for (const s of MAP) {
    const X = x0 + s.c * (cw + g), Y = y0 + s.r * (ch + g), owner = m.mm[s.i * 2], f = m.mm[s.i * 2 + 1];
    ctx.fillStyle = f & 4 ? '#7a4a3a' : '#bfa57a'; ctx.fillRect(X, Y, cw, ch);
    if (owner >= 0) { ctx.fillStyle = teamHex(owner, 2); ctx.fillRect(X, Y, cw, 4); }
    for (const l of s.links) { const o = MAP[l]; ctx.fillStyle = SEPIA; if (o.c > s.c) ctx.fillRect(X + cw, Y + ch / 2, g, 1); if (o.r > s.r) ctx.fillRect(X + cw / 2, Y + ch, 1, g); }
    const lab = s.kind === 'keep' ? (m.names.find((n: any) => n[0] === owner)?.[1] ?? 'BANDITS') : s.kind === 'crown' ? 'CROWN' : s.kind === 'shrine' ? 'SHRINE' : s.kind === 'mine' ? 'MINE' : s.kind === 'hold' ? 'HOLD' : '';
    if (lab) text(ctx, lab.slice(0, 7), X + cw / 2, Y + 14, { align: 'center', color: SEPIA, outline: false });
    if (f & 1) text(ctx, 'X', X + cw - 6, Y + 6, { color: '#8e1b1b', outline: false });
    if (f & 2) { ctx.fillStyle = '#9c691d'; ctx.fillRect(X + 3, Y + ch - 6, 4, 4); }
    if (s.i === S.camera) { ctx.strokeStyle = SEPIA; ctx.strokeRect(X - 1.5, Y - 1.5, cw + 3, ch + 3); }
    region(X, Y, cw, ch, () => { (S as any).jump(s.i); S.warTable = false; });
  }
  // ledger
  const lx = 448; text(ctx, 'LEDGER', lx, py + 6, { color: GOLD, outline: INK });
  (m.board as number[][]).forEach(([pid, g2], i) => {
    const nm = m.names.find((n: any) => n[0] === pid); const y = py + 22 + i * 15;
    ctx.fillStyle = teamHex(pid, 2); ctx.fillRect(lx, y + 1, 6, 6);
    text(ctx, `${i + 1}. ${(nm?.[1] ?? '').slice(0, 14)}`, lx + 10, y, { color: pid === S.you ? GOLD : BONE, outline: INK });
    text(ctx, String(g2), W - 10, y, { align: 'right', color: DIM, outline: INK });
    if (nm?.[3]) text(ctx, DOCTRINE[nm[3]]?.name.split(' ')[0].slice(0, 5) ?? '', W - 40, y, { align: 'right', color: '#6e6050', outline: INK });
  });
}
// ---------- end of match ----------
export function drawEnd(ctx: CanvasRenderingContext2D) {
  const m = S.meta; dark(ctx, 0.78);
  const r = m.me.rank, win = m.winner === S.you;
  text(ctx, win ? 'YOU ARE CROWNED' : `#${r} OF ${m.me.of}`, W / 2, 60, { align: 'center', scale: 3, color: win ? GOLD : BONE, outline: INK });
  text(ctx, `${(m.names.find((n: any) => n[0] === m.winner)?.[1] ?? '')} WINS THE MARCH`, W / 2, 100, { align: 'center', color: DIM, outline: INK });
  const podium = (m.board as number[][]).slice(0, 3);
  podium.forEach(([pid, g], i) => {
    const x = W / 2 + [0, -130, 130][i], y = 200 + [0, 16, 28][i];
    const nm = m.names.find((n: any) => n[0] === pid);
    ctx.fillStyle = teamHex(pid, 2); ctx.fillRect(x - 30, y, 60, 4);
    text(ctx, nm?.[1] ?? '', x, y + 10, { align: 'center', color: pid === S.you ? GOLD : BONE, outline: INK });
    text(ctx, `${g} GLORY`, x, y + 22, { align: 'center', color: DIM, outline: INK });
    text(ctx, ['1ST', '2ND', '3RD'][i], x, y - 14, { align: 'center', color: ['#f0c766', '#c9c7c5', '#c46c33'][i], outline: INK });
  });
  const st = m.me.stats;
  text(ctx, `MUSTERED ${st.mustered} · KILLED ${st.kills.toFixed(0)} · LOST ${st.lost} · KEEPS RAZED ${st.razed.toFixed(0)} · STRIKES ${st.drummed}`, W / 2, 276, { align: 'center', color: '#cfb887', outline: INK });
  if (S.host) word(ctx, 'AGAIN', W / 2 - 60, 320, () => { S.net.send({ t: 'start' }); }, { align: 'center', scale: 2 });
  word(ctx, 'LEAVE', S.host ? W / 2 + 60 : W / 2, 324, () => { S.net.leave(); S.scene = 'title'; S.meta = null; }, { align: 'center' });
  if (!S.host) text(ctx, 'THE HOST MAY CALL ANOTHER MARCH', W / 2, 350, { align: 'center', color: '#6e6050', outline: INK });
}
// onboarding prompts next to the thing they're about
export function drawPrompts(ctx: CanvasRenderingContext2D) {
  if (!S.opts.prompts || !S.meta || S.meta.phase !== 'play' || S.tut.on) return;
  const seen = S.seen, me = S.meta.me;
  if (!seen.muster) { text(ctx, 'CLICK A SOLDIER (OR PRESS 1) TO MUSTER', 92 + 10, H - 58, { color: GOLD, outline: INK }); return; }
  if (!seen.order && me.owned > 0) { if (!(S as any).ownOnScreen) text(ctx, 'PRESS H TO SEE YOUR KEEP AND TROOPS', W / 2, VY + 8, { align: 'center', color: GOLD, outline: INK }); return; }
  if (!seen.flick && seen.order) { text(ctx, 'ARROW KEYS OR THE GLOWING EXITS MOVE BETWEEN SCREENS', W / 2, VY + 8, { align: 'center', color: GOLD, outline: INK }); return; }
  if (!seen.drum && (S as any).ownFightHere && S.opts.cadence !== 'off') text(ctx, 'TAP F AS THE RING CLOSES FOR A HEAVY BLOW · OPTIONAL', W / 2, VY + 8, { align: 'center', color: GOLD, outline: INK });
}
function errLine(ctx: CanvasRenderingContext2D) { if (S.err && now() - S.errT < 3) text(ctx, S.err, W / 2, H - 16, { align: 'center', color: S.err.includes('COPIED') ? GOLD : RED, outline: INK }); }
void img; void origin; void minimap; void rich; void textWidth;
