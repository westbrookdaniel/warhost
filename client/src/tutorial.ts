// Guided tutorial: a real match with no rival lords. A small card walks through every mechanic; action steps
// complete when you actually do the thing, explainer steps have NEXT. SKIP is always there.
import { MAP, N, SH, SW, origin } from '../../shared/map';
import { S, W, H, VY, BOT, word, now, saveSeen } from './state';
import { text, textWidth, BONE, DIM, GOLD, INK } from './text';
import { MM } from './hud';

interface Step { title: string; body: string; done?: () => boolean; point?: () => { x: number; y: number } | null; next?: string }
const me = () => S.meta?.me;
const bust = (i: number) => ({ x: 92 + i * 44 + 24, y: H - BOT + 8 });
const cell = (s: number) => ({ x: 6 + (s % N) * (MM.cw + MM.g) + MM.cw / 2, y: H - BOT + 3 + Math.floor(s / N) * (MM.ch + MM.g) });
const keepScreen = () => me()?.keep?.screen ?? -1;
const fighting = () => { const o = origin(S.camera); return S.net.view().squads.some(s => s.owner === S.you && s.fighting && s.x >= o.x && s.x < o.x + SW && s.y >= o.y && s.y < o.y + SH); };
// nearest screen with a mine, walking out from the keep
function nearestMine() {
  const k = keepScreen(); if (k < 0) return -1;
  const seen = new Set([k]), q = [k];
  while (q.length) { const u = q.shift()!; if (u !== k && ['outskirt', 'approach', 'mine'].includes(MAP[u].kind)) return u; for (const v of MAP[u].links) if (!seen.has(v)) { seen.add(v); q.push(v); } }
  return -1;
}
const camp = () => { const k = keepScreen(); if (S.camera !== k || k < 0) return null; const c = MAP[k].camp; return { x: c.x, y: c.y + VY - 10 }; };

const STEPS: Step[] = [
  { title: 'WELCOME, LORD', body: 'WARHOST IS A 15-MINUTE BATTLE FOR GLORY. YOU EARN GLORY BY WINNING FIGHTS, HOLDING SHRINES AND THE CROWN, AND RAZING KEEPS. MOST GLORY AT THE END WINS. THIS PRACTICE FIELD HAS ONLY BANDITS.', next: 'BEGIN' },
  { title: 'CHOOSE A DOCTRINE', body: 'A DOCTRINE ADDS THREE CARDS AND A PASSIVE TO YOUR SPEARS, CROSSBOWS AND KNIGHTS. THEN PICK ONE WILD CARD. CLICK ONE, OR PRESS 1 2 3.', done: () => S.meta?.phase === 'play' },
  { title: 'MUSTER AN ARMY', body: 'YOUR KEEP MAKES GOLD. EACH CARD BELOW RAISES AN ARMY FOR ITS PRICE. CLICK A SOLDIER OR PRESS 1. MUSTER TWO.', done: () => (me()?.owned ?? 0) >= 2, point: () => bust(0) },
  { title: 'SELECT', body: 'CLICK ONE OF YOUR ARMIES, OR DRAG A BOX AROUND SEVERAL. SPACE SELECTS EVERY ARMY IN VIEW. PRESS ? ANY TIME FOR ALL HOTKEYS.', done: () => S.sel.size > 0 },
  { title: 'MOVE', body: 'RIGHT-CLICK THE GROUND TO SEND THE SELECTED ARMIES THERE. THEY MARCH ALL THE WAY, THEN FIGHT. RIGHT-CLICK AN ENEMY TO ATTACK IT. WITH NOTHING SELECTED, RIGHT-CLICK SETS THE RALLY POINT FOR NEW ARMIES.', done: () => S.tut.orders > 0 },
  { title: 'CLEAR YOUR CAMP', body: 'BANDITS CAMP ON YOUR KEEP SCREEN. SEND YOUR ARMIES AT THE TENTS. FIGHTS ARE AUTOMATIC ONCE THEY MEET.', done: () => fighting() || !S.net.view().squads.some(s => s.bandit && Math.floor(s.y / SH) * N + Math.floor(s.x / SW) === keepScreen()), point: camp },
  { title: 'TIMED STRIKE', body: 'IN A FIGHT A RING CLOSES OVER YOUR ARMY EVERY 2 SECONDS. TAP F AS IT CLOSES. PERFECT HITS HARD, AND THREE PERFECTS IN A ROW LET OUT A WAR CRY. LAND TWO.', done: () => S.tut.strikes >= 2 },
  { title: 'CHANGE SCREENS', body: 'THE WORLD IS A GRID OF SCREENS. PRESS AN ARROW KEY TO STEP TO THE NEXT ONE. YOU CAN ALSO CLICK A GLOWING EXIT ARROW OR THE MINIMAP, AND H JUMPS HOME.', done: () => S.tut.arrows > 0, point: () => cell(keepScreen()) },
  { title: 'ZOOM', body: 'SCROLL THE MOUSE WHEEL (OR PRESS - AND =) TO ZOOM OUT TO A 3X3 VIEW OR THE WHOLE MAP. ZOOMED OUT, ARROWS SLIDE THE VIEW AND YOU CAN STILL SELECT AND SEND ARMIES. ZOOM OUT NOW.', done: () => S.zoom > 1 },
  { title: 'FOG OF WAR', body: 'YOU ONLY SEE SCREENS WHERE YOU HAVE TROOPS, YOUR KEEP\'S LANDS AND YOUR MINES. FOGGED SCREENS SHOW FADED FIGURES: WHAT YOU LAST SAW THERE, AND HOW LONG AGO.', next: 'NEXT' },
  { title: 'TAKE A MINE', body: 'YOUR KEEP ALONE MAKES 1 GOLD A SECOND. MINES ARE THE REAL MONEY. SEND ARMIES TO THE MARKED MINE, BEAT ITS BANDIT GUARDS, THEN STAND THERE ALONE FOR 5 SECONDS. TIP: RIGHT-CLICK THE MINIMAP TO SEND THEM.', done: () => (S.meta?.mines?.length ?? 0) > 0, point: () => { const m = nearestMine(); return m >= 0 ? cell(m) : null; } },
  { title: 'GUARD YOUR MINES', body: 'A MINE PAYS HALF UNLESS ONE OF YOUR ARMIES STANDS ON IT. RIVALS AND ROAMING BANDITS RAID UNGUARDED MINES, AND THE HORN SOUNDS WHEN ONE IS UNDER ATTACK. KEEP AN ARMY THERE.', next: 'NEXT' },
  { title: 'COUNTERS', body: 'SPEARS BEAT HORSE. HORSE BEATS ARCHERS AND ENGINES. CROSSBOWS AND GUNS BEAT HEAVY TROOPS. HOVER AN ENEMY WITH ARMIES SELECTED AND IT WARNS YOU IF IT COUNTERS YOURS. CHARGES, FLANKS AND ROUTS DECIDE FIGHTS TOO.', next: 'NEXT' },
  { title: 'UPGRADE YOUR KEEP', body: 'PRESS U. THREE UPGRADES, EACH A CHOICE OF TWO: WALLS OR MORE GOLD, MORE ARMIES OR VETERANS, BOLTS OR A WAR CHEST. OPEN IT NOW.', done: () => S.upgradeOpen },
  { title: 'WHAT TO FIGHT FOR', body: 'SHRINES WAKE IN PAIRS AND PAY GLORY WHILE ONLY YOU STAND ON THEM. A BANDIT WARLORD RISES AT 4:30 AND 9:30, AND HIS BOUNTY GROWS THE LONGER HE LIVES. THE CROWN AT THE CENTRE OPENS AT 9:00.', next: 'NEXT' },
  { title: 'THE BLIGHT', body: 'FROM 11:00 THE BLIGHT BURNS THE MAP FROM THE EDGES IN, SO EVERYONE ENDS UP AT THE CROWN. HOLD IT ALONE WITH TWICE THE GLORY OF SECOND PLACE AND A 45-SECOND CORONATION STARTS. SURVIVE IT AND YOU WIN EARLY.', next: 'NEXT' },
  { title: 'READY', body: 'THAT\'S EVERYTHING. STAY HERE AND PLAY ON, OR TRY A PRACTICE MATCH AGAINST 11 BOT LORDS.' },
];

let doneAt = -1, respawnAt = -99;
export function startTutorial() { S.tut = { on: true, step: 0, orders: 0, strikes: 0, stance: 0, arrows: 0 }; doneAt = -1; }
function advance() { S.tut.step++; doneAt = -1; if (S.tut.step >= STEPS.length - 1) { S.seen.tutorial = true; saveSeen(); } }
// wrap to a pixel width
function wrap(s: string, w: number) { const out: string[] = []; let line = ''; for (const word of s.split(' ')) { const t = line ? line + ' ' + word : word; if (textWidth(t) > w && line) { out.push(line); line = word; } else line = t; } if (line) out.push(line); return out; }

export function drawTutorial(ctx: CanvasRenderingContext2D, leave: () => void, practice: () => void) {
  if (!S.tut.on || !S.meta) return;
  const st = STEPS[S.tut.step]; if (!st) return;
  const t = now();
  if (st.done && doneAt < 0 && st.done()) doneAt = t;
  // steps that need bandits to fight: if the camp is gone and you're not fighting, bring it back
  if ((st.title === 'CLEAR YOUR CAMP' || st.title === 'TIMED STRIKE') && doneAt < 0) {
    const k = keepScreen(), here = S.net.view().squads.some(s => s.bandit && Math.floor(s.y / SH) * N + Math.floor(s.x / SW) === k);
    if (!here && !fighting() && t - respawnAt > 8) { respawnAt = t; S.net.cmd({ k: 'tutcamp' }); S.herald.push({ text: 'THE BANDITS RETURN TO THEIR CAMP', you: true, t }); }
  }
  if (doneAt > 0 && t - doneAt > 0.9) advance();
  const s = STEPS[S.tut.step];
  // card: top-left of the world, or low during the doctrine pick so it doesn't cover the choices
  const w = 250, lines = wrap(s.body, w - 16), h = 34 + lines.length * 10 + 16;
  const x = 8, y = S.meta.phase === 'pick' ? H - BOT - h - 8 : VY + 8;
  ctx.fillStyle = 'rgba(14,11,9,.86)'; ctx.fillRect(x, y, w, h); ctx.fillStyle = '#4a3c30'; ctx.fillRect(x, y, w, 1); ctx.fillRect(x, y + h - 1, w, 1);
  text(ctx, `${S.tut.step + 1}/${STEPS.length}`, x + w - 8, y + 6, { align: 'right', color: '#6e6050' });
  text(ctx, doneAt > 0 ? `${s.title}  DONE!` : s.title, x + 8, y + 6, { color: GOLD });
  lines.forEach((l, i) => text(ctx, l, x + 8, y + 22 + i * 10, { color: BONE }));
  const by = y + h - 13;
  if (S.tut.step === STEPS.length - 1) {
    word(ctx, 'PRACTICE MATCH', x + 8, by, () => { S.tut.on = false; practice(); });
    word(ctx, 'PLAY ON', x + 120, by, () => { S.tut.on = false; });
    word(ctx, 'MENU', x + w - 8, by, () => { S.tut.on = false; leave(); }, { align: 'right' });
  } else {
    if (s.next) word(ctx, s.next, x + 8, by, advance, { color: GOLD });
    else if (doneAt < 0) text(ctx, 'DO IT TO CONTINUE', x + 8, by, { color: DIM });
    word(ctx, 'SKIP', x + w - 60, by, advance, { color: '#6e6050' });
    word(ctx, 'END', x + w - 8, by, () => { S.tut.on = false; }, { align: 'right', color: '#6e6050' });
  }
  // pointer: a bobbing arrow at whatever the step is about
  const p = doneAt < 0 ? s.point?.() : null;
  if (p) { const bob = Math.round(Math.sin(t * 6) * 2), ax = Math.round(p.x), ay = Math.round(p.y) - 4 + bob;
    // pixel arrow pointing down, ink outline
    for (const [c, g] of [[INK, 1], [GOLD, 0]] as [string, number][]) { ctx.fillStyle = c; for (let r = 0; r < 5; r++) ctx.fillRect(ax - (4 - r) - g, ay - 5 + r - g, (4 - r) * 2 + 1 + 2 * g, 1 + 2 * g); ctx.fillRect(ax - 1 - g, ay - 11 - g, 3 + 2 * g, 6 + 2 * g); } }
}
export function tutorialKey(key: string) { if (!S.tut.on) return false; const s = STEPS[S.tut.step]; if (key === 'Enter' && s?.next) { advance(); return true; } return false; }
void W;
