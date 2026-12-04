// Game data: cards, doctrines, economy. First-pass numbers from docs/research/balance.md; the harness tunes them.

export type Klass = 'light' | 'heavy' | 'mounted' | 'large' | 'engine' | 'arcane' | 'worker';
export type Trait = 'brace' | 'ap' | 'pierce' | 'cleave' | 'shock' | 'siege' | 'frenzy' | 'regen' | 'fire' | 'holy'
  | 'blast' | 'raid' | 'steal' | 'prospect' | 'aura' | 'raise' | 'static' | 'shield';

export interface Card {
  id: string; name: string; family: string; cost: number;
  size: number;          // soldiers in the squad
  hp: number;            // per soldier
  dps: number;           // per soldier
  range: number;         // px (melee ~14)
  speed: number;         // px/s
  klass: Klass; traits: Trait[];
  sprite: string;        // base sprite in the unit atlas
  buff: string;          // what its Fervour does (shown in the UI)
  core?: boolean; wildOnly?: boolean;
}

const C = (id: string, name: string, family: string, cost: number, size: number, hp: number, dps: number,
  range: number, speed: number, klass: Klass, traits: Trait[], sprite: string, buff: string, extra: Partial<Card> = {}): Card =>
  ({ id, name, family, cost, size, hp, dps, range, speed, klass, traits, sprite, buff, ...extra });

export const CARDS: Card[] = [
  C('levy', 'Levy Spears', 'line', 40, 12, 19.3, 2.12, 16, 44, 'light', ['brace'], 'levy-spears', 'SHIELD WALL', { core: true }),
  C('xbow', 'Crossbows', 'shot', 60, 8, 15.1, 3.53, 110, 40, 'light', ['ap'], 'crossbows', 'VOLLEY', { core: true }),
  C('knight', 'Knights', 'horse', 100, 5, 75.4, 9.15, 16, 81, 'mounted', ['shock'], 'knights', 'CHARGE', { core: true }),
  C('shieldwall', 'Shieldwall', 'line', 60, 8, 45.9, 2.5, 14, 40, 'heavy', ['shield'], 'levy-spears', 'TESTUDO'),
  C('halberd', 'Halberdiers', 'line', 70, 8, 44.6, 3.61, 18, 40, 'heavy', ['brace'], 'levy-spears', 'SET HALBERDS'),
  C('greatsword', 'Greatswords', 'line', 90, 6, 64.6, 6.68, 14, 42, 'heavy', ['cleave'], 'levy-spears', 'SWEEP'),
  C('flagellant', 'Flagellants', 'line', 30, 10, 15.4, 3.48, 14, 55, 'light', ['frenzy'], 'flagellants', 'ECSTASY'),
  C('longbow', 'Longbows', 'shot', 50, 10, 10.2, 1.6, 130, 44, 'light', ['pierce'], 'crossbows', 'ARROW STORM'),
  C('handgun', 'Handgunners', 'shot', 80, 8, 18.6, 6.21, 70, 40, 'light', ['ap'], 'crossbows', 'RANK FIRE'),
  C('outrider', 'Outriders', 'horse', 70, 6, 45.8, 5.31, 70, 91, 'mounted', [], 'knights', 'CARACOLE'),
  C('reiver', 'Border Reivers', 'horse', 50, 6, 40.6, 4.5, 16, 95, 'mounted', ['raid'], 'knights', 'TORCH'),
  C('hound', 'War Hounds', 'beast', 30, 8, 18.6, 3.7, 14, 83, 'light', [], 'rat-catchers', 'PACK', { wildOnly: true }),
  C('ogre', 'Ogre Mercs', 'big', 110, 3, 182, 13.23, 18, 44, 'large', ['cleave'], 'ogre-mercs', 'BELLOW'),
  C('troll', 'Troll Pack', 'big', 100, 3, 185.7, 11.13, 18, 40, 'large', ['regen'], 'ogre-mercs', 'GORGE'),
  C('cannon', 'Great Cannon', 'engine', 120, 4, 31, 7.6, 170, 26, 'engine', ['siege', 'blast'], 'great-cannon', 'GRAPESHOT'),
  C('mortar', 'Mortar', 'engine', 90, 4, 36, 7.38, 150, 26, 'engine', ['blast'], 'great-cannon', 'BARRAGE'),
  C('ram', 'Siege Ram', 'engine', 60, 6, 40, 3.0, 16, 29, 'engine', ['siege'], 'great-cannon', 'RAM RHYTHM'),
  C('palisade', 'Palisade', 'engine', 50, 4, 59.6, 3.19, 120, 18, 'engine', ['static'], 'great-cannon', 'RELOAD'),
  C('wizard', 'Hedge Wizard', 'arcane', 70, 5, 26.6, 6.64, 110, 40, 'arcane', ['fire', 'blast'], 'hedge-wizard', 'BIG SPELL'),
  C('priest', 'Warrior Priest', 'arcane', 60, 6, 52.5, 4.27, 14, 42, 'arcane', ['aura', 'holy'], 'hedge-wizard', 'SERMON'),
  C('witchhunter', 'Witch Hunters', 'arcane', 60, 4, 49.7, 7.46, 70, 47, 'light', ['holy'], 'hedge-wizard', 'MARK', { wildOnly: true }),
  C('necro', 'Necromancer', 'arcane', 80, 7, 33.6, 5.21, 14, 36, 'arcane', ['raise'], 'flagellants', 'RAISE'),
  C('rats', 'Rat-catchers', 'rogue', 40, 6, 16, 2.0, 14, 69, 'light', ['steal', 'raid'], 'rat-catchers', 'PILFER'),
  C('prospector', 'Prospectors', 'rogue', 50, 6, 14, 0.6, 14, 44, 'worker', ['prospect'], 'rat-catchers', 'STRIKE GOLD', { wildOnly: true }),
];
export const CARD: Record<string, Card> = Object.fromEntries(CARDS.map(c => [c.id, c]));
export const CORE = ['levy', 'xbow', 'knight'];

export interface Doctrine { id: string; name: string; cards: string[]; passive: string }
export const DOCTRINES: Doctrine[] = [
  { id: 'iron', name: 'Iron Company', cards: ['shieldwall', 'halberd', 'greatsword'], passive: 'ARMIES TAKE 10% LESS DAMAGE' },
  { id: 'free', name: 'Free Companies', cards: ['longbow', 'handgun', 'palisade'], passive: 'SHOOTERS +15% RANGE' },
  { id: 'chivalric', name: 'Chivalric Order', cards: ['outrider', 'reiver', 'priest'], passive: 'MOUNTED +10% SPEED, +15% DAMAGE' },
  { id: 'gunnery', name: 'Gunnery School', cards: ['cannon', 'mortar', 'ram'], passive: 'ENGINES +15% RANGE' },
  { id: 'grave', name: 'Grave Covenant', cards: ['necro', 'wizard', 'flagellant'], passive: '+5 G PER NEARBY ENEMY DEATH' },
  { id: 'merc', name: 'Mercenary Guild', cards: ['ogre', 'troll', 'rats'], passive: 'MINES YIELD +25%' },
];
export const DOCTRINE: Record<string, Doctrine> = Object.fromEntries(DOCTRINES.map(d => [d.id, d]));

// Soft counters, ~x1.5. Attacker trait/class -> defender class multiplier.
export function counterMult(att: Card, def: Card | null, defIsBuilding = false): number {
  let m = 1;
  const t = att.traits, k = def?.klass;
  if (defIsBuilding) return t.includes('siege') ? 4 : att.klass === 'engine' ? 1.5 : 0.5;
  if (!def || !k) return m;
  if (t.includes('brace') && k === 'mounted') m *= 1.8;
  if (t.includes('brace') && k === 'large') m *= 1.3;
  if (t.includes('ap') && (k === 'heavy' || k === 'large' || k === 'mounted')) m *= 1.5;
  if (t.includes('pierce') && (k === 'light' || k === 'arcane' || k === 'worker')) m *= 1.5;
  if (t.includes('cleave') && (k === 'light' || k === 'worker')) m *= 1.6;
  if (t.includes('shock') && (att.klass === 'mounted') && (def.range > 40 || k === 'engine' || k === 'arcane')) m *= 1.7;
  if (t.includes('fire') && (def.traits.includes('regen') || def.traits.includes('raise'))) m *= 1.8;
  if (t.includes('holy') && k === 'arcane') m *= 1.7;
  if (t.includes('blast') && def.size >= 8) m *= 1.4;
  if (att.family === 'beast' && def.range > 40) m *= 1.5;
  if (att.family === 'horse' && def.klass === 'engine') m *= 1.5;
  if (def.traits.includes('shield') && att.range > 40) m *= 0.45;
  if (att.range > 40 && k === 'heavy') m *= 0.8;
  return m;
}

// bot difficulty. think = seconds between decisions; skill = timed-strike accuracy; counter = how much they pick counters;
// armies = most armies they field; income = gold multiplier (impossible cheats a little and says so)
export const BOT_LEVELS = [
  { name: 'VERY EASY', think: 3.0, skill: 0.0, counter: 0.0, armies: 5, income: 0.75, garrison: false, raid: false },
  { name: 'EASY', think: 2.0, skill: 0.2, counter: 0.3, armies: 9, income: 0.9, garrison: true, raid: false },
  { name: 'MEDIUM', think: 1.1, skill: 0.5, counter: 0.6, armies: 15, income: 1.0, garrison: true, raid: true },
  { name: 'HARD', think: 0.7, skill: 0.8, counter: 1.0, armies: 15, income: 1.15, garrison: true, raid: true },
  { name: 'IMPOSSIBLE', think: 0.45, skill: 1.0, counter: 1.3, armies: 15, income: 1.35, garrison: true, raid: true },
];
export const ECON = {
  // the keep alone is slow; mines are where income comes from, and they only pay in full while garrisoned
  startGold: 180, bankCap: 400, keepIncome: 1.25, mineIncome: 1.2, outskirtMineIncome: 0.7, ungarrisoned: 0.5,
  killBounty: 0.2, commandCap: 15, comebackIncome: 0.35,
  incomeSteps: [[0, 1], [240, 1.5], [440, 2], [560, 3]] as [number, number][],
};

export const UPGRADES = [
  { tier: 1, cost: 150, a: { id: 'walls', name: 'WALLS', desc: '+50% KEEP HP' }, b: { id: 'coffers', name: 'COFFERS', desc: '+0.5 G/S' } },
  { tier: 2, cost: 300, a: { id: 'barracks', name: 'BARRACKS', desc: '+1 ARMY CAP' }, b: { id: 'veterans', name: 'VETERANS', desc: '+20% HP AND DAMAGE' } },
  { tier: 3, cost: 450, a: { id: 'bastion', name: 'BASTION', desc: 'KEEP FIRES BOLTS' }, b: { id: 'warchest', name: 'WARCHEST', desc: '+1 CAP, +50% BOUNTY' } },
];

export const MATCH = {
  // timings are for a 10-minute march; other lengths scale them (Game.tm)
  length: 600, pickTime: 15, intro: 7, shrineFirst: 60, shrinePulse: 50, shrineAwake: 45,
  warlords: [180, 380], bountyAt: 200, crownOpens: 360, blightAnnounce: 400,
  blightSteps: [440, 500, 560] as number[],
  keepHp: 2400, refoundDelay: 15, shield: 30, razeGloryLoss: 0.25,
  tick: 20, strikeCycle: 2.0,
  moveMult: 1.15,            // global march speed
};

// 20 team colours: 10 hues x light/dark trim. Index 0 is reserved for "you" (gold) in relative mode.
export const TEAM = [
  ['#542632', '#842e38', '#ba4147', '#ec6960'], ['#2c344f', '#334b81', '#4c71b5', '#86a9db'],
  ['#3c4a1f', '#4f6a28', '#6f9035', '#9cbf55'], ['#4a2a5c', '#6b3a85', '#9353b5', '#c08ae0'],
  ['#5c3410', '#98452c', '#c46c33', '#e8955a'], ['#1f4a4a', '#2a6b6b', '#3a9090', '#6cc0c0'],
  ['#4a4a4a', '#6a6a6a', '#9a9a9a', '#d0d0d0'], ['#5c1a4a', '#8a2a6e', '#b84a94', '#e07ac0'],
  ['#3a2a1a', '#5a4026', '#80603a', '#a8875a'], ['#1a2a5c', '#24408a', '#3060c0', '#6090f0'],
  ['#702020', '#a03030', '#d05050', '#ff8a8a'], ['#203a70', '#3058a0', '#5080d0', '#90b8ff'],
  ['#2a5020', '#3c7030', '#58a048', '#8cd078'], ['#5a2a70', '#7c40a0', '#a060d0', '#d098ff'],
  ['#704010', '#a06020', '#d08838', '#ffb870'], ['#1a5050', '#287878', '#3aa8a8', '#7ad8d8'],
  ['#303030', '#505050', '#808080', '#b8b8b8'], ['#701a50', '#a02a78', '#d050a8', '#ff88d8'],
  ['#4a3a20', '#6a5430', '#907448', '#c0a070'], ['#202a70', '#3040a0', '#4860d0', '#8898ff'],
];
export const GOLD_RAMP = ['#69461a', '#9c691d', '#ce9c3c', '#f0c766'];
export const BANDIT_RAMP = ['#2a2522', '#3c332b', '#554033', '#77513a'];
