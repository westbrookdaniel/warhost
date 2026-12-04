# Map design and match pacing for big FFA rooms (4–20 players)

Research for Warhost (see `../DESIGN.md`). Evidence comes first, then patterns, then a recommendation.
Confidence tags: **[src]** means a primary or official source, or a well-sourced wiki. **[weak]** means a single fan
guide, a forum post or a clone project. **[mem]** means general knowledge I could not re-verify (several Fandom and
Liquipedia pages returned 402/403 to the fetcher). Don't build exact numbers on [weak] or [mem] items.

---

## 1. Findings per game

### RTS

**Age of Empires II: Nomad, Arena, Regicide, King of the Hill, Empire Wars**
- *Nomad*: you start with 3 scattered villagers, no Town Center and no scout, plus +275 wood and +100 stone. You found
  your own base where you choose. Whether a map is Nomad is hardcoded per map, not a toggle.
  [src] [AoE wiki: Nomad](https://ageofempires.fandom.com/wiki/Nomad_(map)) (via search snippet),
  [forum](https://forums.ageofempires.com/t/really-dumb-question-how-do-i-set-up-a-single-player-game-starting-a-nomad/109273).
  On Nomad you can build, and rebuild, one TC before Castle Age
  ([TC page](https://ageofempires.fandom.com/wiki/Town_Center_(Age_of_Empires_II))). *Lesson: "re-found anywhere" is
  a proven, popular start in which the player picks the location.*
- *Arena*: the canonical "closed" map. Each player starts inside a full ring of stone walls. The forum describes it as
  "intentionally designed around stone wall builds". [weak] [aoe2-guide](https://aoe2-guide.pages.dev/tr/maps/arena),
  [forum](https://forums.ageofempires.com/t/arena-should-have-palisades-instead/127068). Liquipedia says closed maps
  like Black Forest let players "build walls early to protect themselves until they reach the late game"
  ([Liquipedia Black Forest](https://liquipedia.net/ageofempires/Black_Forest)). *Lesson: closed starts produce
  late, boomy games. That is the opposite of Warhost's "fight fast".*
- *Regicide*: your King is a starting unit, and you are defeated instantly when he dies
  ([Liquipedia Regicide](https://liquipedia.net/ageofempires/Regicide), search snippet). Regicide has no relic or
  wonder victories. *Lesson: one fragile VIP gives everyone a sudden-death target and makes games swingy.*
- *King of the Hill*: in AoE2 you hold a central Monument for a countdown, like a Wonder timer. Sources say the
  Wonder and Relic countdown length scales with map size, and once someone holds all relics "a timer is shown to all
  players". [src/mem] [AoE wiki: Wonder](https://ageofempires.fandom.com/wiki/Wonder_(Age_of_Empires_II)),
  [Armenian relic bug thread](https://forums.ageofempires.com/t/armenians-free-relic-starts-relic-countdown-on-king-of-the-hill/250867).
  *Lesson: a public, interruptible countdown on a central object turns the end game into a dogpile.*
- *Empire Wars* starts players with a pre-built economy, so fighting starts minutes earlier.
  [mem] [AoE wiki: Empire Wars](https://ageofempires.fandom.com/wiki/Empire_Wars) (page blocked). *Lesson: skip
  the boring build-up by handing out the opening.*

**Warcraft III FFA** ([Hive "FFA tips"](https://classic.hiveworkshop.com/war3/basics/ffatips.shtml), community guide)
- Third-partying is the defining FFA risk: "If a 3rd player engages your base while you fight your neighbor then its
  likely you will lose the game."
- The winning heuristic is to let two players fight, then clean up: "wait for both to weaken, then finish the
  wounded units."
- The middle spawn is the worst spot, and the guide gives specific advice for it (more towers, an expansion on the far
  side, TP scrolls).
- Dropped players' starts are "effectively untapped gold mines". That matches Warhost's "unused slots become bandit
  camps".
- "FFA games often last an hour or longer." The guide recommends stockpiling during stalemates. *Lesson: without
  timers or a closing zone, RTS FFA drifts to turtle-and-snipe at about 60 minutes.*
- Creeps are pre-placed and don't respawn ([warcraft.wiki.gg Creeps](https://warcraft.wiki.gg/wiki/Creeps)), so the
  early PvE runs out.

**StarCraft II FFA.** I found no designer source specific to FFA. General SC2 commentary says the game is "balanced to
push you into a rush", and that turtling in 1v1 tends to lose
([PC Gamer](https://www.pcgamer.com/uk/the-forgotten-joys-of-turtling-in-strategy-games),
[Blizzard forum](https://us.forums.blizzard.com/en/sc2/t/returned-after-years-is-this-now-turtle-craft/26777)).
FFA lessons carry over from WC3.

**Northgard** (Sebastien Vidal, lead designer, [Game Developer interview](https://gamedeveloper.com/design/crafting-the-multiple-victory-states-of-the-rts-i-northgard-i-)) [src]
- The colonization cost rises with each tile you own. Vidal: "This allowed us to control the pace of expansion and
  make direct rushes impossible… That single feature made all the other victory conditions possible."
- There are several victories (Fame, Trade, Lore, Domination) plus map-specific ones that appear mid-game, such as
  capturing and guarding the Gate to Helheim for one in-game year. Vidal: "Northgard forces you to adapt."
- Domination is "one of the hardest" victories.
- Vidal says that with war as the only goal "the game would have been very bland". He favoured macro and automation.
- Fame victory requires controlling 12 areas on small/medium maps or 14 on large/huge maps, so the victory threshold
  scales with map size. [weak] (search snippet).

**Rise of Nations** (stands in for "Rising Empires". I found no RTS by that exact name. The one hit was a 2-player
board game, [BGA](https://en.boardgamearena.com/doc/Gamehelprisingempires), in which the biggest army in each
kingdom takes it.)
- Borders plus **attrition**: enemy units inside your borders lose HP unless they bring supply. A designer-focused
  article credits attrition with giving boomers a defence against rushes
  ([Wikipedia](https://www.wikipedia.org/wiki/Rise_of_Nations),
  [Game Developer](https://gamedeveloper.com/design/ruling-the-world-with-rise-of-nations-again-)).
- **Capital capture starts a countdown**. The game ends when it expires unless the capital is retaken. Captured cities
  take about 2 minutes to assimilate. Victory options are capture, territory (about 70% of the map), wonders or score.
  [src/weak, sources differ]. *Lesson: capture timers create a window for counter-attack. That is a built-in
  comeback.*

**Supremacy 1914 / Call of War** (Bytro; 100+ players, games last days to weeks)
- Ranking is by **relative** power. The "Index of Power" is "a share of power among all participants" ([Bytro
  help](https://bytro.helpshift.com/hc/en/3-supremacy-1914/faq/1-how-do-i-win-a-game-round)) [src].
- Win thresholds are a share of a fixed point pool. One guide says 2000 VP are "permanently divided amongst all
  players"; a solo win needs about 50% and a coalition about 75%. A coalition win takes priority over a solo win.
  [weak] ([forum](https://www.playsupremacy.com/en/forums/1914/1914-questions-answers/question-about-victory-conditions-a845b52a),
  [diplomacy guide](https://www.yekbot.com/supremacy-1914-diplomacy-guide/),
  [CoW forum](https://www.playsupremacy.com/en/forums/call-of-war-1942/call-of-war-1942-questions-and-answers/how-many-vps-for-a-coalition-win-e2d0bb13)).
  *Lesson: a share-of-pool win condition scales with player count automatically. A fixed 60% in a 20-player FFA is
  effectively unreachable.*

### Battle royale

**Fortnite**
- Storm phases are tuned constantly. Early versions used about a 1-minute wait and 1-minute shrink for circle 1, and
  later circles got longer. Epic repeatedly re-tuned the late-circle speed
  ([fandom archive](https://fortnite-archive.fandom.com/wiki/The_Storm_(Battle_Royale)),
  [TechRadar](https://www.techradar.com/gaming/consoles-pc/fortnites-storm-circles-are-getting-nerfed-because-theyre-too-fast),
  [PCGamesN](https://www.pcgamesn.com/fortnite/storm-circle-late-game-changes)) [weak on exact numbers].
- **Storm Surge** (competitive): when too many players are alive at a circle, the players who have dealt the *least
  damage* take periodic damage. Reports put it at about 25 per tick. Epic's stated reason was server performance, and
  the effect was forced fighting
  ([Epic](https://www.fortnite.com/competitive/news/fortnite-chapter-3-season-3-competitive-storm-surge-update),
  [Sportskeeda](https://www.sportskeeda.com/esports/what-storm-surge-fortnite)). *This is the cleanest anti-turtle
  device in the genre: it punishes passivity, not position.*

**PUBG** ([Dev Letter: Blue Zone Revamp, 2026](https://pubg.com/news/10280)) [src]
- The developers name the two failure modes outright. The **early-game lull** happens when "teams settle inside the
  safe zone early" after looting. **Late-game chaos** happens because phases 5–6 "compress movement, combat and Blue
  Zone damage together… several teams converging on the same spots".
- Their fixes: shorter warnings, longer shrinks (slower movement), damage that scales with *time spent* in the zone,
  and weaker centering so the next circle is less predictable.
- An earlier patch made damage scale with distance from safety
  ([PC Gamer](https://www.pcgamer.com/au/pubgs-deadlier-blue-zone-has-arrived-the-farther-you-are-from-safety-the-more-damage-you-take)).

**Warzone Gulag / Redeploy** ([PC Gamer](https://pcgamer.com/cod-warzone-gulag-redeploy-respawn-revive),
[GameSpot](https://www.gamespot.com/articles/cod-warzone-2-will-bring-back-1v1-gulag-with-season-2-update-devs-confirm/1100-6510711/))
- Your first death sends you to a 1v1 to earn a respawn. Teammates can also buy you back, and the Gulag entry cost
  equals the redeploy price. When WZ2 changed it to 2v2 there was a backlash, and Infinity Ward reverted to 1v1 "based
  on what [they] have heard from the player community". *Lesson: players love a respawn they earn, and dislike one
  that depends on randoms.*

**Brawl Stars Showdown** (10 players solo, or 5 duos) [weak]
- Gas closes in from the edges. Power Cubes come from boxes and **drop from defeated players**, so kills snowball
  stats ([TouchArcade](https://toucharcade.com/2018/12/17/brawl-stars-battle-royale-guide-everything-you-need-to-know-about-showdown-mode/),
  [samurai-gamers](https://samurai-gamers.com/brawl-stars/showdown-guide)). Matches last about 2–3 minutes, and the map
  is small enough that gas forces contact within about 60 s. [mem]

**Tetris 99** ([Wikipedia](https://en.wikipedia.org/wiki/Tetris_99)) [src]
- There are 99 players and four auto-targeting modes: Random, **Attackers** (hit everyone attacking you),
  **KOs** (players near death) and **Badges** (players with the most badges).
- A KO gives you the victim's badges, and badges raise outgoing attack by up to **+100%**. That makes a
  self-advertising, stealable bounty.
- "Attackers" means being ganged up on lets you counter-attack all of them at once. Guides recommend switching to it
  when several players target you ([Siliconera](https://www.siliconera.com/always-remember-to-choose-your-targets-in-tetris-99/),
  [Nintendo Life](https://nintendolife.com/news/2019/02/guide_how_to_claim_battle_royale_victory_in_tetris_99)).
- Speed rises with time and when the field shrinks. One guide says music and gravity step up at the top 50
  ([HardDrop](https://harddrop.com/wiki/Tetris_99)) [weak on thresholds].

### .io and large-room games

**generals.io**
- On FFA maps of 30–40 tiles with up to 8 players, the **minimum spawn distance is 9 tiles** (Manhattan distance),
  versus 15 in 1v1 ([wiki.generals.io](https://wiki.generals.io/1v1guide)) [src]. Land grows +1 army every 25-turn
  "round". Generals and cities produce constantly. Capturing a general transfers their territory and army
  ([Tildes](https://tildes.net/~games/1uw3/generals_io_a_simple_yet_very_cool_online_real_time_strategy_game)) [weak].
  *Lesson: there is an explicit spawn-spacing rule, and the denser FFA spacing gives faster contact.*

**territorial.io** ([creator tutorial](https://kavya78.itch.io/territorialio/devlog/702590/the-territorial-tutorial)) [weak-src]
- Your balance is also your defence. Interest peaks at a balance of 100× your pixels, and the balance **caps at
  150× pixels**. Once you hit the cap ("turns red") you must expand or waste income. A full conquest needs 2× the
  defender's balance. *Lesson: an income cap is a clean anti-turtle rule, because sitting still wastes money.*

**agar.io**
- Bigger cells move slower and lose mass faster: "the larger you are, the faster you lose it". Viruses split big cells
  ([Wikipedia](https://en.wikipedia.org/wiki/Agar.io)) [src qualitative]. *Lesson: the leader's own size slows
  them, so you don't need a targeting rule.*

**diep.io**
- On death you respawn at **half your level**, rounded down (level 45 respawns at 22)
  ([archive wiki](https://diepio-archive.fandom.com/wiki/Levels)) [weak/old]. *Lesson: a respawn that keeps half your
  progress keeps people in the room and makes death sting without ending the run.*

**Foxhole** (persistent war, two factions, thousands of players)
- A faction wins by holding and upgrading a set number of "Victory Towns". The World Conquest 22 update cut these to
  one per region ([foxhole.wiki.gg](https://foxhole.wiki.gg/fr/wiki/Conqu%C3%AAte_du_monde),
  [devblog 13](https://www.foxholegame.com/post/devblog-13), [devblog 19](https://www.foxholegame.com/post/devblog-19)).
- War Charlie 9 lasted about **70 days and 9 million deaths**, and the developers **lowered the victory requirement**
  to break the stalemate ([GamesRadar](https://www.gamesradar.com/games/mmo/a-battle-in-this-ww2-mmo-went-on-for-over-2-months-and-killed-9-million-players-so-devs-stepped-in-to-end-it-early-only-for-one-last-hurrah-to-win-it-anyway),
  [PCGamesN](https://www.pcgamesn.com/foxhole/longest-deadliest-war)). *Lesson: an objective-only win condition
  stalemates. You need a hard clock or a victory threshold that relaxes over time.*

### Other

**Clash Royale** ([Supercell support: Elixir](https://support.clashroyale.com/hc/en-us/articles/49484936933403-Elixir), via search) [src]
- The schedule is minutes 1–2 at ×1 elixir, minute 3 at ×2, overtime minute 4 at ×2 and minute 5 at **×3**. Supercell
  shortened overtime from 3 minutes to 2 and added ×3 to "raise the skill cap… players need to cycle faster"
  ([November update](https://supercell.com/en/games/clashroyale/blog/release-notes/november-update)).
  Rates are about 1 elixir per 2.8 s, 1.4 s and 0.9 s [weak, calculator].
  *Lesson: a stepped, announced income multiplier creates late-match crescendos with no new rules.*

**League of Legends / Dota 2**: timed, telegraphed neutral objectives
- LoL: Rift Herald spawns at **15:00** (moved from 16:00 in V25.09), once only, and despawns at 19:45. Baron spawns at
  **20:00** in the same pit ([LoL wiki](https://wiki.leagueoflegends.com/en-us/Rift_Herald_(League_of_Legends))) [src].
  Dragons spawn about every 5 min [weak, timings vary by season,
  [Dignitas](https://dignitas.gg/articles/five-in-game-times-every-league-player-should-know)].
- Dota: Roshan respawns in a **random 8–11 min window** ([Liquipedia](https://liquipedia.net/dota2/Roshan)) [src].
  The Aegis expires after 5 min. Wisdom runes come every 7 min. Tormentors spawn at 20:00 in 7.33
  ([7.33](https://liquipedia.net/dota2game/7.33)), though other sources say 15:00.
  *Lesson: a fixed clock creates planned fights everyone shows up to. A random window adds scouting and tension.
  Rewards that expire stop people from hoarding.*

**Mario Kart** ([MK8 tables](https://www.mariowiki.com/Mario_Kart_8_item_probability_distributions),
[MKWii tables](https://www.mariowiki.com/Mario_Kart_Wii_item_probability_distributions)) [src]
- MK8 and MK8D roll items by **distance behind the leader** in distance bands. MKWii rolls by **position**, with one
  column per rank out of 12. For example, a CPU in 1st has a 25% Green Shell chance versus 2.5% in 12th. Mario Kart
  Tour went back to position-based rolls.
  *Lesson: rubber-banding works best through **tools**, not score, and distance-based rubber-banding is harder to
  game than rank-based.*

**Among Us** (4–15 players, up to 3 impostors)
- Settings scale with room size, for example "2 impostors with 8+ players". The meeting cooldown should be shorter
  than the kill cooldown ([PCGamesN](https://www.pcgamesn.com/among-us/settings-best),
  [Wikipedia](https://wikipedia.com/wiki/Amogus)) [weak]. *Lesson: a few room-size-driven knobs, applied in the lobby,
  are enough. You don't need separate maps.*

**Teamfight Tactics** (8-player FFA). Damage to the loser is stage base + 1 per surviving enemy unit, and the stage
base rises over time, roughly 2, 5, 8, 10, 12, 17 ([tacter](https://www.tacter.com/tft/guides/new-player-damage-system-tft-set-11-patch-148-de50e615),
[LoL wiki](https://wiki.leagueoflegends.com/en-us/Teamfight_Tactics_%28game%29)) [weak]. *Lesson: early losses
are cheap and late losses are expensive. That is an escalating stake with no map change.*

**FFA design theory**
- Lewis Pulsipher's "three-player problem" (*Tabletop*, 2011) names four failure modes: turtling (worse when the map
  is large for the player count), leader-bashing, sandbagging and kingmaking. The fixes he lists are hidden victory
  info, sudden or forecast victory, small increments ("inertia"), elimination, points for 2nd/3rd, and actions that
  hit several players at once ([Skeleton Code Machine](https://www.skeletoncodemachine.com/p/three-player-problem)).
- Alex Jaffe (Riot), GDC 2019, ["Cursed Problems in Game Design"](https://gdcvault.com/play/1025756/Cursed-Problems-in-Game),
  uses kingmaking as the example of a problem with no full solution. You only choose which side of the trade-off you
  lean toward.
- An economics paper on catch-up mechanics warns that too much catch-up makes "early moves meaningless"
  ([MPRA 108784](https://mpra.ub.uni-muenchen.de/108784/1/MPRA_paper_108784.pdf)).
- A player poll ranked kingmaking (42%) and leader-bashing (23%) as the worst problems
  ([Thoughtful Gamer](https://thethoughtfulgamer.com/2017/09/16/losing-propositions/)).

---

## 2. Recurring patterns

1. **Lulls come from safety, not from a lack of map.** PUBG's early lull came from teams being "settled inside the
   safe zone", and WC3 FFAs run an hour because walls and stockpiles are safe. Fixes that work: an income cap
   (territorial.io), damage for passivity (Storm Surge), expiring rewards (Aegis), and rising colonization cost
   (Northgard, which also prevents rushes).
2. **Pacing is a stepped curve with announced steps.** Examples: Clash ×1→×2→×3, the TFT stage base, LoL 15:00/20:00
   objectives, Tetris 99 speed steps. Each step is telegraphed, so players plan toward it. Random windows (Roshan
   8–11) add tension but should be used sparingly.
3. **Late stakes > early stakes.** Escalating late values let trailing players catch up without erasing early skill.
   Too much catch-up makes early play meaningless (MPRA), so a common rule of thumb is that about half the total
   available score sits in the last third.
4. **Shrinking zones fail at both ends.** If the zone is too slow you get a lull; if it is too fast and compressed
   you get late chaos, and too much centering makes it predictable (PUBG letter). Zones need telegraphing, pauses
   between shrinks, damage that ramps with time rather than instant death, and a final area sized to the survivors.
5. **Third-parties are the default FFA outcome.** "Let two fight, then clean up" is the optimal play (WC3), so
   designs give the ganged player tools. Tetris 99's "Attackers" counter-targeting is one. Rise of Nations'
   home-turf attrition and capture timers give the defender an advantage on their own ground. Damage-share credit
   stops last-hit stealing.
6. **Bounties beat blind leader-bashing.** Tetris 99 badges and Brawl Stars cube drops make the leader a visible,
   valuable target, but the reward goes to whoever *earns* the kill. Agar.io makes the leader slower and decaying
   without any targeting rule.
7. **Respawn works when it is earned or partial, and quick.** Examples: diep.io's half level, the Warzone Gulag,
   Nomad re-founding. It fails when the respawn location is predictable (spawn camping), when respawners feed the
   killer (snowball), or when death costs nothing (no stakes).
8. **Victory by share of the pool scales with player count. Fixed thresholds don't.** Supremacy's 50% of the VP pool
   and Northgard's area thresholds that grow with map size both work this way. Pure objective wins stalemate (Foxhole
   at 70 days), so you need a clock.
9. **Spawn fairness = symmetry + spacing rule + randomised rotation.** Examples: generals.io minimum distance, WC3's
   "middle spawn is worst", AoE2's mirrored resources. A ring of identical slots has no "middle".
10. **One map, several room sizes: scale with closed regions and knobs, not new maps.** Among Us uses lobby knobs,
    Northgard's thresholds scale with map size, and WC3 treats empty starts as loot. A large map with few players
    breeds turtling (Pulsipher), so *close off* space rather than leave it empty.

---

## 3. Recommendation for Warhost

### 3.1 Map layout: "The Five Marches"

The map is a circle with 5-fold rotational symmetry. Distances below are infantry march-seconds (ms), so they survive
any later tile-scale decisions.

```
                              . . . W A S T E   E D G E . . .
                       K   b   K   b   K   b   K            (March I: 4 keep slots)
                         m       v       m
                  ==F==        road    road        ==F==
        K  m              \     S1 (shrine)    /              K  m
     b      (March V)      r       |        r      (March II)     b
        K       ==S5==---- bridge (CROWN) bridge----==S2==       K
     b                      r      |  hill   r                   b
        K  v              /     ruins ring    \              v  K
                  ==F==    S4 ----------- S3     ==F==
                         m       v       m
                       K   b   K   b   K   b   K
                    (March IV)            (March III)

  K = keep slot (20 total, 4 per March, on the slot ring)   b = bandit camp (between slots)
  m = mine   v = village   F = Ford, the ONLY pass between neighbouring Marches (chokepoint)
  S1–S5 = Shrines on the Middle ring, one at each March's inner gate (chokepoint: 2 roads in)
  r = Ruins (10, two per shrine, inside the Middle ring): re-found sites, never inside the Blight
  CROWN = central hill objective with 3 bridges (chokepoints). Opens at 8:00.
```

The rings, from the outside in:

| Ring | Contents | Key distances |
|---|---|---|
| Waste edge | Decorative edge where the Blight starts | — |
| Slot ring | 20 keep slots, 4 per March, with walled keeps. Unused slot = bandit camp (as DESIGN.md) | adjacent keeps 35–40 ms; keep→bandit camp 12–15 ms |
| March interior | Per March: 2 mines and 1 village, all **between** two slots so neighbours share them | keep→mine 20 ms |
| Fords | 1 narrow pass per March border (5 total) | neighbour across a Ford ≈ 45 ms |
| Middle ring | 5 Shrines (one per March gate) and 10 Ruins | keep→own shrine 45 ms; shrine→next shrine 40 ms |
| Crown | Central hill, reached by 3 bridges | shrine→Crown 30 ms; whole-map crossing ≈ 2.5 min |

Rules of thumb behind this layout:
- **Contact timing.** Bandits in about 15 s, a neighbour's mine in about 30 s, a shrine fight in about 60–90 s.
- **No middle spawn.** Every slot is identical up to rotation, and every slot has exactly one shared mine with each
  neighbour.
- **Chokepoints are on the routes inward and across**, not at the keeps. Holding a Ford or a bridge gets the
  DESIGN.md Hold bonus, which creates real decisions without making keeps turtle-proof.
- **Shared mines between slots** force early neighbour contact, the same way Northgard's tiles do.

### 3.2 Scaling from 4 to 20 players: activate Marches and seal the rest as Waste

The Pulsipher pattern is that a large map with few players breeds turtling, so empty space should be removed rather
than left. We use one fixed map but a variable number of **active Marches**: `M = clamp(ceil(N/4), 2, 5)`. Each
inactive March's outer zone (its slots, mines and village) starts as **Waste**, which is pre-burnt Blight with the
same visuals and rules. Its Ford is sealed. Its Shrine and Ruins on the Middle ring stay live, so objectives
stay central.

| N players | Active Marches | Players per March | Shrines live | Shrines awake per pulse | Final Blight radius |
|---|---|---|---|---|---|
| 4 | 2 (adjacent) | 2 (slots 1 & 3) | 3 (2 gates + 1 between) | 1 | Crown + 1 ring of bridges |
| 5–8 | 2 | 3–4 | 3 | 1–2 | Crown + bridges |
| 9–12 | 3 | 3–4 | 4 | 2 | Crown + half Middle ring |
| 13–16 | 4 | 3–4 | 5 | 2 | Crown + ¾ Middle ring |
| 17–20 | 5 | 3–4 | 5 | 3 | Crown + whole Middle ring |

- **Slot choice is random but spread out.** Pick a random March rotation, then fill slots so no two players are
  adjacent while the March has room (for example, with 3 in a March use slots 1, 2 and 4, and the gap becomes a
  bandit camp). This works like the generals.io minimum spacing rule.
- **Density stays at about 2–4 players per March at every size.** So time to first contact (about 1:30) and fights
  per minute per player stay roughly constant, which is the property we actually care about.
- **Known wrinkle.** With M < 5 the two end Marches each have one Waste flank. Those end slots get one fewer neighbour
  and a slightly safer flank. This is mitigated because the Waste is where the Blight advances first, so the end
  slots relocate first.
- **The Glory scale needs no tuning** because the victory rule below is relative (see 3.5).

### 3.3 Pacing timeline (14:00 match)

Income runs on a Clash-style stepped multiplier: ×1 until 6:00, ×1.5 from 6:00 to 10:00, ×2 from 10:00 to 13:00,
and ×3 in the last minute. Shrine Glory per tick ramps at the same times. All steps are announced 15–20 s ahead with
a horn and a minimap pulse.

| Time | What happens | Why |
|---|---|---|
| 0:00 | Drop. Keep plus 1 free warband plus gold for about 2 cards. The default banner points at your nearest bandit camp. | Empire Wars logic: skip the build-up |
| 0:15–0:45 | First bandit fights. Every player is fighting PvE within 20 s. | No dead first minute |
| 0:45–1:30 | Mines and villages claimed. Shared mines between slots spark the first neighbour skirmishes. Raiders appear. | Northgard-style shared tiles |
| 1:40 | Horn: first Shrine wake announced. 1–3 shrines (per table) glow on the minimap. | LoL-style telegraphed objective |
| 2:00 | **Shrine Pulse 1.** Woken shrines tick Glory for 60 s, then sleep. | Gives a reason to leave home |
| 3:00 | Keep tier-1 upgrades become affordable. First raids on undefended mines. | — |
| 3:30 | **Shrine Pulse 2** (different shrines; never the same one twice in a row). | Rotates the hotspots |
| 4:30 | **Bandit Warlord** spawns at a random empty-slot camp (or at a Waste-edge camp). It is announced, and killing it pays Gold and a little Glory. | Roshan-style mid-match PvE draw |
| 5:00 | **Shrine Pulse 3.** The first leader **Bounty** appears (see 3.4). | — |
| 6:00 | **Income ×1.5.** | Clash step 1 |
| 6:30 | **Shrine Pulse 4** (×1.5 Glory). | — |
| 7:30 | Horn: "The Crown opens at 8:00." | 30 s of warning for a march |
| 8:00 | **Crown opens.** It ticks Glory to whoever holds it uncontested. **Shrine Pulse 5** fires at the same time, splitting attention between the Crown and the shrines. | KotH. A split objective stops a single dogpile too early |
| 9:00 | Horn: "The Blight wakes at 10:00." The minimap shows the first Blight line. | PUBG: telegraph first |
| 9:30 | **Shrine Pulse 6** (×2 Glory from here on). Second Warlord spawns. | — |
| 10:00 | **Blight step 1** (60 s creep): the Waste edge to just past the slot ring. Outer keeps burn and owners re-found at Ruins *with no Glory loss*. **Income ×2.** Early-end check goes live (3.5). | DESIGN.md Blight, made fair |
| 11:00 | Pause (30 s). **Shrine Pulse 7.** | Pauses between shrinks prevent PUBG's phase 5–6 compression |
| 11:30 | **Blight step 2** (60 s): Fords and March interiors burn. Everyone is on the Middle ring. | — |
| 12:30 | Pause. All live shrines wake together (×3 Glory). | Crescendo |
| 13:00 | **Blight step 3** (45 s): down to the final radius for this room size (3.2 table). **Income ×3.** Crown Glory ×3. | Clash triple elixir |
| 13:45 | "Final 15" horn. | — |
| 14:00 | Match ends, unless there is a Last Stand: if the top two are within 5% of each other **and** a Crown fight is ongoing, the match runs up to 30 s more and ends when the Crown changes hands or time expires. | Clash overtime, capped |

The Glory budget, in rough targets to check in playtests: about 35% from shrines, 30% from combat (warband kills
and razes), 20% from the Crown and 15% from PvE and the Warlord. **About half of all Glory should be earned after
10:00**, so an early lead matters but doesn't decide the match (MPRA warns against going further than that).

### 3.4 Elimination, third-parties and comebacks

**There is never permanent elimination.** We keep the DESIGN.md "flee and re-found", with these changes:

| Rule | Detail | Evidence |
|---|---|---|
| **Keep razed by a player** | You lose **25%** of your Glory, not 50% (50% plus a public bounty over-punishes the leader into a guaranteed collapse). You pick **1 of 3** free Ruins, always the 3 farthest from the razer. You re-found after 15 s with a refugee stipend that scales with match time (it is worth about 2 cards at 5:00 and about 4 at 12:00). | Nomad re-founding, diep.io's partial loss, avoiding spawn camping |
| **Keep burnt by the Blight** | No Glory loss. You re-found instantly at the nearest Ruin and keep your keep upgrades. | The Blight is weather, not a defeat |
| **Sanctuary** | A re-founded keep is invulnerable for 30 s and can't be razed again by the same lord for 3 min. That lord gets 0 Glory from razing it during that time. | Anti-spawn-camp |
| **Raze reward** | A flat amount plus 10% of the victim's Glory. It is **split by damage dealt to the keep** in the last 30 s. | Damage-share credit kills last-hit third-party stealing |
| **Warband kill Glory** | Split by damage share. Killing a warband that was already fighting someone else pays the third party only its share. | Same |
| **Beleaguered** | When warbands of 2 or more different lords are hitting your keep, or your warbands at one spot, you get +40% walls and Hold defence there, plus one free Levy Spears muster (cooldown 90 s). | Tetris 99 "Attackers", RoN home-turf attrition |
| **Bounty (from 5:00)** | The #1 Glory holder is marked on everyone's minimap with a crown icon. Warband and raze Glory taken from them pays ×1.5. Like Tetris 99 badges, the bonus goes to whoever earns it. | Bounty beats blind leader-bashing |
| **Rubber-banding on tools, not score** | Lords in the bottom third of Glory get −20% card cost and +1 free muster per pulse. The UI shows this as "Desperate Levies", on purpose. | Mario Kart (items, not position) |
| **Partial scoreboard** | During play, show the top 3 and your own rank and neighbours (±2), not all 20 ranks. Show the full table at the end. | Pulsipher: hidden info reduces kingmaking and bashing |
| **Placement recognition** | The end screen ranks every lord and shows awards (Most Razes, Shrine Keeper, Comeback: biggest rank gain after 10:00). | Points for 2nd and 3rd keep losers motivated |

**When the Blight and respawn ideas work or fail** (checklist for playtests):
- *The Blight works* when it is telegraphed 60 s ahead, moves in steps with pauses, and burns into **relocation**
  rather than loss, and when the final circle fits the room size.
- *The Blight fails* when it starts so late that minutes 6–10 drag (the PUBG early lull), when it shrinks so fast
  that 11–13 is pure chaos (PUBG phases 5–6), when outer slots are punished for the RNG of where they spawned, or
  when the final area is the same size for 4 and 20 players.
- *Respawn-at-ruin works* when re-founding is fast (15 s), the location is chosen and safe, death costs something
  visible (25% Glory, lost upgrades), and the stipend keeps returners relevant.
- *Respawn-at-ruin fails* when Ruins are predictable and campable, when returners are free Glory for whoever is
  nearby (snowball), or when death is free (no tension). The rules above address each of these.
- *Fallback if turtling shows up anyway:* add a Storm-Surge-style **"Restless Levies"** rule. From 8:00, a lord
  whose warbands dealt no combat damage in the last 90 s loses 10% income until they fight. This targets passivity,
  not position. Only add it if playtests show turtling.

### 3.5 Victory condition

- **Primary: most Glory at 14:00**, with the Last Stand overtime rule from 3.3.
- **Early end, "Coronation"** (this replaces the fixed 60% rule, which is unreachable with 20 players because the
  average share is 5%). From 10:00, if the leader has at least **2× the Glory of #2** *and* at least `100/N + 15`
  percent of all Glory (40% at N=4, 20% at N=20), they can start a **Coronation**. They must hold the Crown
  uncontested for **45 s**. The countdown is shown to everyone; any enemy warband on the hill pauses it, and losing
  the hill resets it.
  - This follows AoE2's King of the Hill and Wonder timers and Rise of Nations' capital countdown: a public,
    interruptible timer creates the final dogpile, and the threshold is relative to the pool, like Supremacy.
- **Ties** are broken by Crown-hold seconds, then by raze count.

### 3.6 Open questions for playtest
1. Is 4 keep slots per March right, or do 3 per March (15 slots) give cleaner neighbour spacing? DESIGN.md says 20.
2. At N=4 with 2 active Marches, is the map still too big? If first contact takes more than 2:00, shrink the active
   area further by sealing the outer half of the active Marches too.
3. Does Bounty ×1.5 combined with 25% raze loss cause leader ping-pong? Watch for the lead changing hands more than
   about 6 times in the last 4 minutes, which would mean the match is too swingy.
4. Should the Shrine wake order be fixed and public (planning) or random (scouting, like Roshan)? Start with random
   picks announced 20 s ahead.
