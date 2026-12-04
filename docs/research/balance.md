# Warhost research: economy, roster, variety and balance

Scope: how the best games make card and unit choices interesting, varied and balanced, and how Warhost should do the
same. Part 1 lists the evidence by source. Part 2 pulls out the patterns that recur. Part 3 is the concrete proposal:
the economy as numbers, a 24-card pool, the variety engine, and an automated balance harness.

Source note: **[P]** marks a primary source (the developer's own post, talk or paper). **[S]** marks a secondary
source (press, wiki or community). Where a number only comes from a secondary source, it says so.

---

## 1. Findings by source

### Clash Royale (Supercell)
- **Elixir clock.** Elixir regenerates at about 1 per 2.8 s, doubles in the final minute and triples in overtime, and
  the bank caps at 10 [S: [support page](https://support.clashroyale.com/hc/en-us/articles/49484936933403-Elixir),
  [cycle calculator](https://everycalculators.com/calculator-clash-royale.html)]. Card costs run from 1 to 9, and an
  8-card deck from a pool of roughly 120 cards usually averages 3.0–4.0 [S]. A community analysis finds that decks
  averaging about 2.8 elixir have the best win rate [S: [cr-ds](https://cr-ds.github.io/html/avg_elixir.html)].
  *Takeaway: the drip of a single currency, a bank cap and a late-game multiplier create the pacing. A cap forces
  you to spend, and the surge forces a climax.*
- **Balance philosophy (Stefan Engblom, GDC 2017)** [P: [Game Developer](https://www.gamedeveloper.com/design/-i-clash-royale-i-s-card-balancing-guru-leans-less-on-metrics-more-on-design-intuition),
  [GDC Vault](https://www.gdcvault.com/play/1024272/)]:
  - The team mostly watches **use rate**, which shows the meta and the overpowered cards, and **win rate**, which
    finds "sleeper" cards. Data is used to check player feedback, not to replace judgment.
  - "Everything needs a counter, and counters need counters." Layers of counters act as a **safety net**, so one bad
    change can't break the meta.
  - Every card needs a "moment", a clear purpose. New cards should fill gaps and must not be reskins.
  - Changes should be small, predictable stat changes that keep the card's identity. Engblom **prefers buffs to
    nerfs**, because a nerf hits the many players who use a card. Every change must serve fun, variety or freshness.
  - Each card level adds +10% HP and +10% damage, so relative interactions stay the same across levels.
  - The team rebalances about once a month, when the meta goes stale.
- **Usage band (official).** Most cards sit between **5% and 15% usage**, measured overall and at the top 1000 and
  top 200 [P: [May balance post](https://supercell.com/en/games/clashroyale/blog/release-notes/may-balance-changes-2/)].
  A **45–55% win-rate band** is attributed to Supercell only by a third party [S: [RoyaleAPI](https://royaleapi.com/blog/champion-card-trends)].
  The official posts also judge context: a Royal Giant at 5% use and 54% win was left alone [P: [Feb 2023](https://clashroyale.com/blog/release-notes/balance-changes-february-2023.html)].
- **Elixir-trade reasoning.** A 5-cost Earthquake was cut because it was an equal or negative trade against its
  intended targets. The shipped version is a positive trade against Furnace and Collector [P: [Earthquake design blog](https://devtrackers.gg/clash-royale/p/5a1caefe-official-design-blog-the-creation-of-earthquake)].
  *Takeaway: a counter should be a positive trade in currency, not an automatic win.*
- **Draft Challenge.** Each round offers two cards. You keep one and your opponent gets the other, until both decks
  are built [P: [What is Draft Challenge](https://supercell.com/en/games/clashroyale/blog/news/what-is-draft-challenge)].
  This shows that per-match variety works with the same card pool.

### Teamfight Tactics (Riot)
- **Shared, finite pool** per cost tier, for example 30/25/18/10/9 copies for tiers 1–5 in recent sets. Shop odds by
  level shift toward expensive units [S: [Dot Esports](https://dotesports.com/tft/news/teamfight-tactics-champion-pool-rolling-chances),
  [LoL wiki](https://wiki.leagueoflegends.com/en-us/Champions_(Teamfight_Tactics))]. Because the pool is shared,
  contesting a composition is a natural brake on dominant picks.
- **Augments** are a 1-of-3 offer at fixed points (stages 2-1, 3-2 and 4-2), in silver, gold and prismatic tiers,
  with limited rerolls. Later offers are tailored to what you already hold [S: [LoL wiki](https://leagueoflegends.fandom.com/wiki/Augment_(Teamfight_Tactics)),
  [PCGamesN 13.3](https://www.pcgamesn.com/teamfight-tactics/tft-patch-13-3-hero-augments-rerolls)].
  *Takeaway: a few forks at fixed times, with "pick 1 of 3", make every game different at little UI cost.*

### Hearthstone Battlegrounds (Blizzard)
- **Shifting minion pools.** Each game uses 5 of the 6 available minion types, and heroes built around a missing type
  sit out. Blizzard's stated rationale is to "keep things fair" [S: [Out of Games, patch 17.4](https://outof.games/hearthstone/1432-hearthstones-battlegrounds-implements-shifting-minion-pools)].
  The pool has grown since then. Types rotate in and out by season, and Elementals were put into the rotation after
  they appeared in every game [P: [26.2 patch notes](https://hearthstone.blizzard.com/en-us/news/23935322/26-2-patch-notes),
  [BlizzCon](https://news.blizzard.com/en-us/article/24302091/blizzcon)]. *Takeaway: leaving content out of each
  lobby is the cheapest variety lever there is. It also stops "solved" builds, because the solve keeps changing.*

### Slay the Spire (Mega Crit)
- **Metrics-driven design (GDC 2019, Anthony Giovannetti)** [P: [GDC](https://gdconf.com/news/learn-slay-spires-successful-metrics-driven-approach-game-balancing-gdc-2019);
  [Game Developer write-up](https://gamedeveloper.com/design/how-i-slay-the-spire-i-s-devs-use-data-to-balance-their-roguelike-deck-builder)]:
  - The two key metrics were **pick rate when offered** and **how often a card appears in a winning deck**. A card
    with too low a pick rate is "basically not a card in our game at that point."
  - Every decision was logged to a homemade metrics server from the prototype onward. The dashboard grew from 3
    graphs to more than 90.
  - Worked example: Dual Wield had a low pick rate, so it was buffed. It then went infinite, so it was limited to
    copying Skills. The team was willing to scrap whole archetypes.
  - "A single well-reasoned post can be more useful than many players asking for a nerf."
- The core loop is a **1-of-3 card reward** after each fight. It is the template for low-UI, high-variety choice.

### Sirlin ("Playing to Win", balance essays)
- **Definition:** a game is balanced if "a reasonably large number of options available to the player are viable,
  especially … during high-level play by expert players" [P: [Part 1](https://www.sirlin.net/articles/balancing-multiplayer-games-part-1-definitions)].
- **A single dominant option is the worst failure** [P: [Part 2, Viable Options](https://www.sirlin.net/articles/balancing-multiplayer-games-part-2-viable-options)].
- **Heavy customization can reduce the number of viable options.** Fixed, curated sets, like Yomi's 20 decks, are
  balanceable. Open-ended deckbuilding is "almost inherently unbalanceable" [P: [Part 3](https://www.sirlin.net/articles/balancing-multiplayer-games-part-3-fairness)].
- **Balance is a "wicked problem"**: you can't solve your own game, yet you have to balance it. Expert intuition and
  iteration are required [P: [Part 4](https://www.sirlin.net/articles/balancing-multiplayer-games-part-4-intuition)].
  *Takeaway for Warhost: offer curated bundles (doctrines) rather than a free 8-of-24 deckbuilder. Fewer, curated
  combinations can be balanced; free combinations can't.*

### League of Legends (Riot): the explicit numeric framework
[P: [Champion balance framework](https://www.leagueoflegends.com/en-us/news/dev/dev-champion-balance-framework/),
[update](https://www.leagueoflegends.com/en-us/news/dev/dev-balance-framework-update/)]

| Audience | Overpowered if | Underpowered if |
|---|---|---|
| Average | WR > 54.5% (at or below avg ban rate ~7%), tapering to 52.5% at 5× ABR | WR < 49% |
| Skilled | WR > 54%, tapering to 52% | WR < 49% |
| Elite | ban rate ≥ 45% | presence < 5% |
| Pro | presence ≥ 90% (or ≥ 80% over consecutive patches) | presence < 5% |

- A champion counts as overpowered if **any** audience flags it, and as underpowered only if **all** of them do. The
  framework uses win rate where samples are large and **presence (pick + ban)** where they are small.
- The update adds a check that compares the *predicted* post-patch win rate with the actual one, to catch overshooting.
  *Takeaway: write the thresholds down before you look at the data, and use different signals at different sample
  sizes.*

### StarCraft II and AoE2: counter design
- **StarCraft II**: Dustin Browder wanted only **12–15 unit types per race**, because "too many units causes
  confusion" [S: [PC Gamer](https://www.pcgamer.com/blizzard-say-making-starcraft-2-was-like-inventing-basketball-2)].
  Counters are mostly done with **bonus damage against an attribute** (Armored, Light and so on), not with reduced
  damage [S: [GameStar interview](https://www.gamestar.de/artikel/starcraft-2-exclusive-interview-with-lead-designer-dustin-browder,2313674,seite5.html)].
- **AoE2**: the counter web is spear beats cavalry, cavalry beats archers, skirmisher beats archer. It is built from
  armor classes and bonus attack, so every counter is *soft*. A counter is cost-efficient, not an auto-win
  [P: [ageofempires.com, Military units](https://ageofempires.com/learn-to-play/military-and-economy-aoe2);
  S: [armor classes](https://ageofempires.fandom.com/wiki/Armor_class:_Spearman)].
- **Hard counters**, where one side practically can't win, are defended in [Game Developer](https://www.gamedeveloper.com/design/in-defense-of-hard-counters-in-real-time-strategy-games)
  as a way to force composition. The consensus, and AoE2's practice, is that hard counters belong on **specialists
  only**.
- **Lanchester's square law**: in ranged, focused-fire combat, fighting strength scales with the **square** of the
  number of units, while melee is closer to linear [S: [Wikipedia](https://en.wikipedia.org/wiki/Lanchester%27s_laws)].
  RTS combat models built on it predict StarCraft fights well [P: [Combat Models for RTS Games, arXiv 1605.05305](https://arxiv.org/pdf/1605.05305);
  [AIIDE paper](https://ojs.aaai.org/index.php/AIIDE/article/download/12780/12628)]. *Implication for a 20-player
  brawl: big ranged blobs scale superlinearly, so area damage has to exist to punish clumping.*

### Northgard (Shiro Games)
- Clans share a standard lore tree. Each clan swaps in about **5 clan-specific "replacement" knowledges** (Boar has 7)
  and has its own passive bonuses [S: [Northgard wiki: Lore](https://northgard.fandom.com/wiki/Lore),
  [Clans](https://northgard.fandom.com/wiki/Clans)]. The full tree costs 27,450 lore, and lore costs rise steeply.
- The team balanced several victory types through intense repeated testing, "until they could immediately detect the
  impact of even the smallest changes" [S: [Game Developer](https://gamedeveloper.com/design/crafting-the-multiple-victory-states-of-the-rts-i-northgard-i-)].
  *Takeaway: a faction can be "shared core + a small set of swaps + one passive". That is cheap to build and cheap to
  balance.*

### Thronefall (Grizzly Games)
[P: [Game Developer: Mastering minimalism](https://gamedeveloper.com/design/mastering-minimalism-and-layering-complexity-with-strategy-game-thronefall)]
- "If you want to simplify you need to subtract." "You should never add a game mechanic without reason." Ideally one
  mechanic serves several goals.
- Building slots are predefined, which leaves "only one decision: when to build it."
- "We can limit the amount of buildings and units … without needing anything like a supply count", and that gives "a
  lot more freedom in the balancing."
- Complexity is layered over time through perks and modifiers. It sold 1M copies in its first year
  [S: [Pragmatic Engineer](https://newsletter.pragmaticengineer.com/p/thronefall)].

### Bad North (Plausible Concept)
- Three base classes form a clean triangle: **shields beat projectiles, projectiles beat polearms, polearms beat
  shields** [S: [unit guide](https://gameplay.tips/guides/3395-bad-north.html)]. Items fork each squad: the Ring of
  Command takes a squad from 9 to 12 to 16 men but slows replenishment [S: [items](https://kosgames.com/bad-north-all-items-guide-146/)].
- The design principles are readability and a deep simulation that the player never has to manage
  [S: [Medium interview](https://medium.com/subpixelfilms-com/a-minimal-brand-of-madness-oskar-st%C3%A5lberg-and-richard-meredith-on-the-development-of-bad-north-514d5cf1a7a1)].

### Kingdom / Kingdom Two Crowns
- Coins and your mount are the only ways to act. The only UI metric is a coin pouch
  [S: [Game Developer interview](https://gamedeveloper.com/design/-i-kingdom-two-crowns-i-and-the-practical-intersection-of-pixel-art-and-roguelike-design),
  [review](https://gideonsgaming.com/kingdom-two-crowns-review-money/)]. This proves that "one currency, spent at
  places" can carry a whole strategy game.

### Totally Accurate Battle Simulator
- Each faction has a **cost ladder** where power ramps up steeply with cost. Expensive units have practical caps, and
  shields beat ranged units [S: [Mechanics of Magic](https://mechanicsofmagic.com/?p=1773), [TABS wiki](https://tabs.wiki.gg/wiki/UC)].
  Patches tune **cost**, not identity: the Brawler went from 230 to 220. *Takeaway: cost is the first balance knob.*

### Rogue Tower, Into the Breach, Mini Warfare
- **Rogue Tower**: towers are upgraded "through card draws and cash", and each tower suits certain enemies
  [P: [Steam](https://store.steampowered.com/app/1843760/Rogue_Tower)]. This is the offer-on-level-up pattern.
- **Into the Breach**: every enemy attack is **telegraphed** and there's no hit chance. The designers called
  telegraphing "by far the most interesting thing" they tried, and it turns the game into a fair puzzle
  [P/S: [GDC 2019 coverage](https://80.lv/articles/gdc-2019-an-inside-look-at-into-the-breach),
  [Game Developer](https://gamedeveloper.com/game-platforms/road-to-the-igf-subset-games-i-into-the-breach-i-)].
  *For Warhost: show each lord's doctrine and current army on the scoreboard and minimap, so counters are readable.*
- **Mini Warfare**: I couldn't find a verifiable developer or press source, so no claims are made about it.

### Automated balancing: research and industry
- **Restricted play (Jaffe et al., AIIDE 2012)** [P: [AAAI](https://ojs.aaai.org/index.php/AIIDE/article/view/12513)]:
  measure balance by pitting *restricted* agents (for example "never uses card X" or "only uses X") against
  unrestricted ones. The win-rate gap is the card's importance or dominance. No human data is needed.
- **Metagame autobalancing (Hernandez et al., IEEE CoG 2020)** [P: [arXiv 2006.04419](https://arxiv.org/abs/2006.04419v1)]:
  the designer **draws the target win-rate graph** between strategies (who beats whom, and by how much). A
  simulation-based optimizer then searches the game parameters to match it. It was shown on RPS variants and a
  fighting game. This fits a designed counter web exactly.
- **Evolving the Hearthstone Meta (2019)** [P: [arXiv 1907.01623](https://arxiv.org/abs/1907.01623)]: evolutionary
  search over card changes, run on the SabberStone simulator, with "balanced" meaning decks near 50%. It also
  studies which cards to target.
- **Hearthstone AI Competition** (CoG 2018–2020, built on SabberStone, 30–50 entries a year)
  [P: [arXiv 1906.04238](https://arxiv.org/abs/1906.04238)] shows that an open, simulator-based testbed works.
- **Automatic balancing is feasible (Volz, Rudolph & Naujoks 2016)** [P: [arXiv 1603.03795](https://arxiv.org/abs/1603.03795)]:
  multi-objective evolution on Top Trumps produced decks at least as good as the published ones. The paper argues
  that **multi-objective** search is necessary, and suggests the approach extends to RTS.
- **RTS specifically**: Snell, Masek & Lam (MODSIM 2021) used an evolutionary search over RTS variables for balance
  or deliberate disruption [P: [ECU](https://ro.ecu.edu.au/ecuworkspost2013/11752)]. Sorochan & Guzdial (AAAI 2022)
  generated balanced units in microRTS by searching HP, damage, range and speed
  [P: [arXiv 2212.03387](https://arxiv.org/pdf/2212.03387.pdf)].
- **Commercial RTS**: NetEase's Lamarckian platform used evolutionary RL to find over-strong *lineups* in *LotR: Rise
  to War*. Designers then nerfed the parameters behind them [P: [arXiv 2209.10055](https://arxiv.org/pdf/2209.10055)].
- **AlphaStar league (DeepMind, 2019)**: *main exploiters* and *league exploiters* exist only to find weaknesses
  [P: [DeepMind blog](https://deepmind.google/discover/blog/alphastar-grandmaster-level-in-starcraft-ii-using-multi-agent-reinforcement-learning/)].
  A caveat from a replication: diversity in the league collapsed toward two rushes within days
  [P: [TStarBot-X](https://arxiv.org/pdf/2011.13729v1)]. *So diversity has to be measured, not assumed.*
- **King (Candy Crush)**: a CNN trained on player moves predicts level difficulty better than MCTS, at a fraction of
  the compute [P: [Gudmundsson et al.](https://www.gwern.net/doc/reinforcement-learning/imitation-learning/2018-gudmundsson.pdf)].
  King reports its bot cut manual level adjustments by 95% [S: company claim, [wnhub](https://wnhub.io/news/Generative_AI/item-43934)].

---

## 2. Recurring patterns

1. **One currency on a visible clock, with a cap and a late surge.** Clash Royale has a 2.8 s drip, a cap of 10 and
   ×2/×3 at the end. Kingdom has only coins. The cap forces you to spend. The surge forces a climax.
2. **Cost is the first knob, and identity is sacred.** Engblom calls for small predictable stat changes, and TABS
   tunes cost. Balance numbers; never redesign a card to balance it.
3. **Soft counters everywhere, hard counters only on specialists.** Use bonus damage of about ×1.5 against a tag,
   never immunity (AoE2, StarCraft II). Every card needs an answer, and every answer needs an answer (Clash Royale).
   Counters should be a positive *trade*, not a guaranteed win (Earthquake).
4. **A small roster per player, a big pool overall.** A deck of 8 from about 120 (Clash Royale), 5 of N minion types
   per lobby (Battlegrounds), 12–15 units per race (StarCraft II). Players hold a few things; matches differ through
   *which* few.
5. **Pick 1 of 3 at fixed beats.** Slay the Spire rewards, TFT augments and Rogue Tower draws all use it. It is
   cheap UI, it creates a fork, and its pick rate is a free balance metric.
6. **Curated bundles beat free deckbuilding for balance.** Examples are Sirlin on Yomi, Northgard's clans (shared
   core + 5 swaps + passive) and Battlegrounds heroes tied to types.
7. **Decide thresholds before looking at data, and use the signal that fits the sample size.** Riot uses win rate
   with large samples and presence with small ones. Supercell uses a 5–15% usage band. Slay the Spire uses pick rate
   plus win-deck rate.
8. **Simulate first, then confirm with humans.** Restricted play, target-graph optimization, evolutionary exploit
   search and exploiter leagues all work offline. Every team that relies on them still playtests, and Engblom and
   Sirlin both insist on intuition.
9. **Subtract.** Cap counts directly instead of building supply systems (Thronefall). Show the information instead of
   hiding it (Into the Breach).

---

## 3. Recommendation for Warhost

### 3.1 Economy (all numbers are first-pass and set as the harness's starting point)

| Lever | Value | Why |
|---|---|---|
| Keep income | **2.0 g/s** (120/min) | Card about every 25 s from the keep alone |
| Mine (3 near each slot, 1 shared with each neighbour) | **+0.75 g/s** while your squad holds it uncontested | Gives a reason to send the banner out right away |
| Village | **+0.5 g/s**, can be raided (a raid takes 30 s of its income) | Target for Raid stance |
| Phase multiplier | **×1.0** 0–5:00, **×1.25** 5–10:00, **×1.5** in the Blight 10–15:00 | Clash Royale-style surge that feeds the final brawl |
| Starting purse | **150 g** | 2–3 musters at drop, so first contact comes before 0:40 |
| Bank cap | **400 g** (gold above it is lost; the counter flashes) | Stops turtles from banking and keeps the decision cadence going |
| Command cap | **6 live warbands** (+1 at keep tier 2, +1 at tier 3) | Thronefall rule: cap counts directly, no supply |
| Kill bounty | **20%** of the killed squad's cost goes to the killer; neutral bandit camps pay 60–100 once | Fights pay, which pulls players into combat |
| Underdog rally | **+20% income** for lords in the bottom quarter by Glory | Mild rubber band against snowballing from bounties |
| Refugee | Re-found with **200 g**, the keep drops one tier, ×1.5 income for 60 s | Nobody sits out |
| Keep upgrades | **150 / 300 / 450 g** (about 20% of a match's income) | A real greed-versus-army trade-off |

Expected income for a typical lord holding 2 mines: 3.5 g/s → 4.4 → 5.25, which is about **3,900 g + about 400 in
bounties ≈ 4,300 g per match**. At an average card cost of about 60, that is **~70 musters, one every 10–15 s**.
That matches Clash Royale's cadence of about one decision every 10 s. With the cap of 6, it implies a mean warband
life of about 60–90 s, which suits a dense map.

**Power budget for stat seeding.** Lanchester-style value: `sqrt(totalHP × totalDPS) = k × cost`, so HP × DPS scales
with cost². Calibrate k on Levy Spears (12 men × 40 HP, 4 DPS each gives sqrt(480 × 48) ≈ 152 for 40 g, so k ≈ 3.8).
Spend part of the budget on traits: **range** −20% per +3 tiles, **fast** −15%, **AoE** −25%, **structure bonus**
−20%, **economy or utility effect** −40%. **Counter tags** give ×1.5 damage against the tag and ×0.67 against hard
resistances. Never use immunity; Siege Ram and Prospectors are the only deliberate specialists.

**Damage tags → armor tags:**
- Brace ×1.5 vs Mounted and Large.
- Shock (charge) ×1.5 vs Shot and Engine.
- AP ×1.5 vs Heavy and Large.
- Pierce ×1.5 vs Light, and ×0.67 vs Shield (frontal).
- Cleave and Blast ×1.5 vs Mass (squads of 10 or more).
- Fire ×1.5 vs Regen and Undead.
- Holy ×1.5 vs Arcane and Undead.
- Siege ×3 vs Structure.

### 3.2 Roster: a 24-card pool (each player holds 8)

The original 8 cards are kept. Core cards are in every hand.

| # | Card | Family | Cost | Squad | Role | Counters (beats at equal gold) | Countered by | Drum buff |
|---|---|---|---|---|---|---|---|---|
| 1 | **Levy Spears** (core) | Line | 40 | 12 Light, Brace | cheap screen, anti-horse | Knights, Border Reivers, War Hounds | Longbows, Mortar, Ogre Mercs | Shield wall: −30% damage taken |
| 2 | **Crossbows** (core) | Shot | 60 | 8 Light, AP, range 5 | anti-heavy volley | Greatswords, Halberdiers, Ogre Mercs | Knights, Shieldwall, War Hounds | Volley: next shot ×2 |
| 3 | **Knights** (core) | Horse | 100 | 5 Mounted Heavy, Shock | shock, backline killer | Crossbows, Longbows, Great Cannon, Mortar | Levy Spears, Halberdiers, Handgunners | Charge: re-charge now |
| 4 | Shieldwall | Line | 60 | 8 Heavy, Shield | missile anvil | Longbows, Crossbows, Flagellants | Greatswords, Mortar, Handgunners | Testudo: immune to Pierce for 4 s |
| 5 | Halberdiers | Line | 70 | 8 Heavy, Brace | anti-large hold | Knights, Ogre Mercs, Troll Pack | Crossbows, Handgunners, Mortar | Set halberds: Brace ×2 |
| 6 | Greatswords | Line | 90 | 6 Heavy, Cleave | elite line-breaker | Levy Spears, Shieldwall, Flagellants, Witch Hunters | Crossbows, Handgunners, Mortar | Sweep: cleave arc +50% |
| 7 | Flagellants | Line | 30 | 10 Light, Frenzy (loses HP) | cheap rush, ties up shooters | Longbows, Handgunners, Great Cannon | Ogre Mercs, Greatswords, Hedge Wizard | Ecstasy: +40% attack speed |
| 8 | Longbows | Shot | 50 | 10 Light, Pierce, range 7 | anti-light harass | Levy Spears, Flagellants, War Hounds, Halberdiers | Shieldwall, Knights, Outriders | Arrow storm: +1 volley |
| 9 | Handgunners | Shot | 80 | 8 Light, AP, range 3, burst | anti-large and heavy | Ogre Mercs, Troll Pack, Knights, Greatswords | Longbows, Flagellants, Border Reivers | Rank fire: reload −50% |
| 10 | Outriders | Horse | 70 | 6 Mounted Light, range 3 | hunter of engines and raiders | Great Cannon, Mortar, Rat-catchers, Hedge Wizard | Longbows, Levy Spears, War Hounds | Caracole: free disengage |
| 11 | Border Reivers | Horse | 50 | 6 Mounted Light, Raid-native | burns villages, hunts raiders | Rat-catchers, Prospectors, Siege Ram | Levy Spears, Outriders, Palisade | Torch: double raid speed |
| 12 | War Hounds | Beast | 30 | 8 Light, very fast | chaff that chases shooters | Crossbows, Hedge Wizard, Rat-catchers, Outriders | Longbows, Levy Spears, Ogre Mercs | Pack: +speed, +bite |
| 13 | **Ogre Mercs** | Big | 110 | 3 Large, Cleave | bruiser, shreds chaff | Levy Spears, Flagellants, War Hounds, Shieldwall | Halberdiers, Handgunners, Crossbows | Bellow: knockback |
| 14 | Troll Pack | Big | 100 | 3 Large, Regen | attrition tank, holds shrines | Longbows, Outriders, Greatswords | Hedge Wizard (Fire), Halberdiers, Handgunners | Gorge: heal 30% |
| 15 | **Great Cannon** | Engine | 120 | gun + 3 crew, Siege | breaks keeps and walls, snipes big targets | Keeps, Palisade, Ogre Mercs, Troll Pack | Knights, Outriders, Flagellants | Grapeshot: AoE shot |
| 16 | Mortar | Engine | 90 | mortar + 3 crew, Blast, indirect | anti-blob, breaks Hold | Levy Spears, Shieldwall, Halberdiers, Palisade | Knights, Outriders, War Hounds | Barrage: +2 shells |
| 17 | Siege Ram | Engine | 60 | covered ram + 6, Siege ×4 | keep-cracker, no anti-unit (specialist) | Keeps and gates only | Everything, especially Border Reivers and Knights | Ram rhythm: +50% hits |
| 18 | Palisade & Bolt-thrower | Engine | 50 | static emplacement at the banner | zone control, shrine anchor | Border Reivers, War Hounds, Knights (stakes) | Mortar, Great Cannon, Siege Ram | Reload: bolt ×2 |
| 19 | **Hedge Wizard** | Arcane | 70 | wizard + 4 apprentices, Fire AoE | fireball or ward | Troll Pack, Flagellants, Levy Spears, Necromancer's zombies | War Hounds, Outriders, Witch Hunters | Big spell: radius +50% |
| 20 | Warrior Priest | Arcane | 60 | priest + 5 zealots, Holy aura | +15% damage and no rout for nearby own squads | Necromancer; lifts any blob | Mortar, Longbows (weak alone) | Sermon: aura radius ×2 |
| 21 | Witch Hunters | Arcane | 60 | 4 Light, Holy, range 3 | anti-magic assassins | Hedge Wizard, Necromancer, Warrior Priest, Troll Pack | Knights, Greatswords, War Hounds | Mark: target takes +30% |
| 22 | Necromancer | Arcane | 80 | necro + 6 Undead, raises up to 12 from corpses on either side | snowballs in long brawls | Levy Spears, Flagellants, any grinding fight | Witch Hunters, Warrior Priest, Hedge Wizard | Raise: +4 zombies now |
| 23 | **Rat-catchers** | Rogue | 40 | 6 Light, fast | steal 1.5 g/s from an enemy mine they stand on | Prospectors, Siege Ram, idle mines | War Hounds, Border Reivers, Outriders | Pilfer: double the theft |
| 24 | Prospectors | Rogue | 50 | 6 workers, no combat (specialist) | +0.75 g/s on a held mine, paying back in about 67 s | (economy greed) | Rat-catchers, Border Reivers, any combat | Strike gold: +40 g |

Checks the harness enforces on this table:
- Every combat card beats at least 2 cards and is beaten by at least 2.
- The core triangle (Spears → Knights → Crossbows → Spears-and-heavies) is always in every hand, so **every lord
  always holds an answer**.
- Area damage (Mortar, Wizard, Ogre, Greatswords) exists to punish the square-law ranged blob.

### 3.3 Variety engine: "Doctrine + Wild + Muster Call"

The aim is maximum variety from 3 small decisions, each a 1-of-3 pick with a sensible auto-pick on timeout.

**Hand = 3 Core + 3 Doctrine + 2 Wild = 8 cards** (the 8-card hand from DESIGN.md).

1. **Doctrine (at the drop, 15 s).** You're offered **3 of 6** doctrines at random and pick one. A doctrine is 3
   signature cards plus 1 passive (Northgard model, curated bundles per Sirlin). Your doctrine sigil shows on the
   scoreboard so others can read and counter you (Into the Breach).

   | Doctrine | Cards | Passive |
   |---|---|---|
   | Iron Company | Shieldwall, Halberdiers, Greatswords | Hold bonus +10% |
   | Free Companies | Longbows, Handgunners, Palisade | Shot squads +1 range on Hold |
   | Chivalric Order | Outriders, Border Reivers, Warrior Priest | Mounted +10% speed |
   | Gunnery School | Great Cannon, Mortar, Siege Ram | Engines set up 50% faster, +1 range |
   | Grave Covenant | Necromancer, Hedge Wizard, Flagellants | +5 g per enemy squad that dies near yours |
   | Mercenary Guild | Ogre Mercs, Troll Pack, Rat-catchers | Mines yield +25% |

2. **Wild picks (at the drop).** Two picks, each 1 of 3, drawn from the 18 non-core cards outside your doctrine.
   War Hounds, Witch Hunters and Prospectors are Wild-only. This is the Slay the Spire reward and doubles as the
   **pick-rate telemetry**.
3. **Muster Call (at 5:00 and at the Blight, 10:00).** A 1-of-3 offer lets you **swap** one Wild slot or skip (TFT
   augment beats). Offers are weighted 2:1 toward counters to the most common doctrine in your room, which acts as a
   soft negative feedback on any dominant meta.
4. **Keep upgrades are forks, never a tree.** There are 3 tiers, each a binary choice. That gives 8 paths with no
   tech-tree UI.
   - T1, 150 g: **Walls** (+50% keep HP) | **Coffers** (+0.5 g/s).
   - T2, 300 g: **Barracks** (+1 command cap, −10% muster time) | **Veterans** (one chosen card gets +20% HP and
     damage, Clash Royale-style +10%/level steps).
   - T3, 450 g: **Bastion** (keep fires bolts, Hold +15% near the keep) | **Warchest** (+1 command cap, +50% kill
     bounty).
5. **Optional later: per-room rotation.** If the meta solves, leave 1 doctrine out of each room's draw (Battlegrounds
   5-of-N). This costs nothing in UI.

**The arithmetic.** 6 doctrines × C(18,2) = 153 Wild pairs gives **~900 starting hands**, × 8 keep paths, × Muster
Call swaps. In a room of 20 you still face at most 6 recognizable doctrines plus the shared core. That keeps variety
high and complexity low. Not recommended for v1: free 8-of-24 deckbuilding (unbalanceable, per Sirlin) and a TFT-style
shared finite pool (real anti-meta pressure, but it adds supply UI).

### 3.4 Automated balance harness

**Sim.** Reuse the authoritative server simulation, which is deterministic at a fixed 20 Hz step, with rendering and
network turned off. Run it in Bun worker threads, **capped at 4 workers** because the Mac is shared. Seeded RNG, every
match reproducible from `(seed, config hash)`. A 15-minute match is 18,000 ticks with about 300 squads; the target is
≥150× real time, or about 6 s per match. Telemetry uses the **same event schema as the live server**, so bot runs and
human playtests feed one dashboard (Slay the Spire's metrics server from day 1).

**Three test layers:**
- **L0 Duel matrix** (seconds).
  - Every card faces every card at **equal gold**, at 4 budgets: 120, 300, 600 and 1,200 g. Scaling matters because
    of the square law.
  - Each pairing runs on 3 terrains × 2 stances (March vs March, March vs Hold), 200 seeds each.
  - Output: a 24×24 win-probability matrix plus the mean gold traded.
- **L1 Skirmish** (minutes). 4 bots on a quarter map for 6 min, to test economy and raid timings.
- **L2 Full room** (hours, nightly). 20 bots on the real map for 15 min, with random doctrine and Wild offers and
  real Muster Call picks. At least 2,000 matches per nightly run gives about ±2 pp on per-card win rates.

**Bot policies.** All bots are parameterized scripts, not ML. Each is a weight vector over `{aggression, greed, raid
bias, shrine bias, card affinities, attention}`.
- **Baseline**: random legal cards, banner to the nearest objective.
- **Counter-picker**: uses the L0 matrix to buy the best gold-trade against visible enemies.
- **Archetypes**: Rusher, Turtle (Hold + mines), Shrine-seeker, Raider, Greedy-econ (Prospectors and Coffers first).
- **Drummer model**: attends to one fight at a time and applies the drum buff with skill p ∈ {0, 0.5, 0.9}.
- **Restricted variants (Jaffe)**: for each card, "never uses X" and "favours X ×3".
- **Exploiter search (AlphaStar, Lamarckian)**: CMA-ES or a simple GA evolves bot weights to **maximize placement
  against the current field**. If any evolved bot holds more than 60% top-3 rate, its strategy is flagged as
  dominant and written up for a designer.

**Tuning loop (Hernandez + Volz).**
- **Knobs**: card cost first, then one identity-preserving stat per card. Cost is tuned in steps of 5 g; HP and
  damage in steps of ±5%.
- **Optimizer**: multi-objective CMA-ES, minimizing distance to (a) the **target counter graph** drawn from the
  §3.2 table, (b) the usage and win bands below, and (c) the pacing targets.
- **Guardrails**: never more than 3 cards changed per pass, buffs preferred over nerfs (Engblom), and a human signs
  off on every diff.
- **CI gate**: a PR fails if any L0 or L2 metric leaves its band.

**Metrics and targets.** Thresholds are written down before any data comes in, as Riot does.

| Metric | Target | Flag / action |
|---|---|---|
| L0: designed counter, equal gold | wins **65–80%** | <60%: counter too weak. >90%: hard counter, soften (unless specialist) |
| L0: undesigned pair | **35–65%** | outside: hidden counter, add to graph or fix |
| L0: card's mean WR vs all others | **45–55%** | Pareto check: no card weakly dominated by another across all matchups |
| L0: counter flips with budget | ≤ 1 flip per pair across 120–1,200 g | blob scaling broken (square law) |
| Wild pick rate when offered (neutral 33%) | **20–50%** | <15%: "not a card in our game" (Slay the Spire), buff |
| Doctrine pick rate when offered (neutral 50%, 3 offered, 1 picked) | **35–65%** | outside for 2 runs: adjust passive or a signature card |
| Muster share per card among holders | each card **5–15%** of its holders' musters (Supercell band) | <3%: dead card. >20%: auto-pick |
| Card or doctrine "win" in 20-FFA = top-3 rate (neutral 15%) | **12–18%** | >19% or <11% (about Riot's 54.5/49 ratio applied to FFA) |
| Mean placement percentile per doctrine | **0.45–0.55** | |
| Restricted play: "never X" top-3 drop | < 3 pp for any single card | larger: X is mandatory, nerf or spread its role |
| Exploiter top-3 rate | < 30% | ≥ 30%: dominant strategy, write it up |
| Doctrine meta: Nash support (empirical doctrine-vs-doctrine payoff matrix from L2) | ≥ 4 of 6 doctrines | fewer: meta collapsing |
| Macro-only bot vs drum-only bot (Pillar 3) | **45–55%** | |
| Drummed fight vs undrummed, equal gold | +15–25 pp win (≈ +25–35% power) | |

**No-lull and pacing metrics** (Pillar 1, measured per lord from L2 and from human telemetry):

| Metric | Target |
|---|---|
| Time to first combat | median **< 40 s**, p95 < 75 s |
| **Combat-idle fraction** (share of time none of your squads is fighting) | **< 35%** overall, **< 20%** after 10:00 |
| Longest no-combat stretch per lord | p90 **< 45 s** |
| Room-wide ticks with zero fights | **< 1%** |
| Decision cadence (gap between musters) | median **10–20 s** |
| Time at bank cap (wasted gold) | **< 5%** of the match |
| Mean unspent gold | < 1.5 × average card cost |
| Time spent fled or re-founding | < 5% of a lord's match |
| Comeback: P(top-3 \| bottom half of Glory at 7:30) | **5–15%** (not 0, not a coin flip) |
| Glory Gini at 10:00 | 0.35–0.55 |
| Early end (60% of Glory) | < 10% of matches |
| Match length | median 14–15 min |

**Human loop.**
- Bots fill empty seats, so 4–8 humans make a full 20-player room.
- After each match, ask 3 questions: most-fun card, card you felt helpless against, any lull you noticed.
- Human data goes onto the same dashboard. Where the sim and the humans disagree, the humans win, and the bot policy
  is fixed (Engblom, Sirlin: intuition beats metrics when they conflict).
- Cadence: nightly sim, a human session weekly, and a balance patch at most monthly once live.
