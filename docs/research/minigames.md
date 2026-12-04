# Optional skill micro inside a macro game: research for the Warhost drum call

Scope: how games bolt optional, skill-based timing inputs onto a system that runs fine without them, and what that
means for Warhost's "Drum call" (DESIGN.md, pillar 3: drumming worth about +25–35% in that fight, and macro elsewhere
worth as much). Researched 2026-12-04. Evidence comes first. Where a number comes from a wiki, guide or forum
rather than the developer, it says so.

---

## 1. Findings per game

### Patapon (Pyramid / SCE Japan Studio, 2007)
The closest precedent: four drum buttons issue commands to an army that fights on its own.
- **Mechanics.** The four face buttons are drums. A "pulsating border indicates the beat". Commands move, attack,
  defend and so on. Fever "can be reached by maintaining a combination of 10, or earlier if a combo of 3 or more is
  performed perfectly in sync". If you stop or go off-beat, "the combo and fever will be lost".
  ([Wikipedia](https://en.wikipedia.org/wiki/Patapon)) One summary says Fever triples damage (unverified, from a
  search summary).
- **Design intent: no prompts, sound first.** Kotani rejected on-screen command prompts because "the game should be
  about communicating with this tribe that doesn't understand your words". He said it "felt like communicating
  rather than commanding" and that "the most satisfying stimulus usually comes from the sound and music". The sound
  lead wanted each drum "to feel commanding as well as satisfying to hear".
  ([PlayStation Blog interview](https://blog.playstation.com/?p=193468))
- **Simplicity.** The concept, "communicating a command to soldiers by the drumbeat", "is simple". Customisation "is
  not a hardcore element that the player must master".
  ([Pocket Gamer](https://www.pocketgamer.com/patapon/talking-a-different-beat-with-patapons-designer-hiroyuki-kotani))
  The early design used "adjectives and complex grammar". It was cut down to onomatopoeic four-beat phrases.
  ([Wikipedia](https://en.wikipedia.org/wiki/Patapon))
- **Chores.** Critics flagged repetitiveness, no pause, and grinding. X-Play said it "can feel like a grind"
  ([Wikipedia](https://en.wikipedia.org/wiki/Patapon)). A review said "some of the missions can get monotonous as
  all you do is drum" ([RPGFan](https://www.rpgfan.com/review/patapon/)). Patapon 3 was described as "less punishing
  ... where the timing of your drum beats is concerned"
  ([GameSpot](https://www.gamespot.com/patapon-3/reviews/patapon-3-review-6308897/)).
- **Latency lesson.** The 2025 *Patapon 1+2 Replay* added "a ten-point input timing scale" with "no extra help for
  calibrating it". Players still report input lag on TVs and docked Switch
  ([TheSixthAxis](https://www.thesixthaxis.com/2025/07/10/patapon-12-replay-review-rhythm-action-repeat/),
  [Push Square](https://pushsquare.com/news/2025/04/bandai-namcos-ps5-patapon-remasters-will-fix-issues-sony-didnt-bother-to-on-ps4)).
  Its difficulty settings change "how precise your timing has to be". A full combo reset on a single miss is
  harsh when the latency is unknown.
- **Takeaway.** Call-and-response works: you drum a phrase, then the army answers for one measure while you watch.
  Your eyes leave the rhythm UI half the time. A beat carried by sound and a screen-edge pulse, with no note
  highway, keeps the battle visible. The weak points are the punishing full reset and how repetitive it gets as
  the whole game. Warhost avoids the second, because drumming is optional and comes in short bursts.

### Gears of War: active reload (Epic, 2006 onward)
- **Mechanics.** Press reload again inside a sweet spot on a moving bar. "Perfect" gives a temporary damage boost.
  A normal active reload is just faster. A miss jams the gun. The size of the bonus is disputed: guides say about 8%
  in Gears 1 ([SuperCheats](https://www.supercheats.com/xbox360/guides/gearsofwar/activereload.php)) and 20–30% in
  Gears 4 ([Prima](https://primagames.com/eguides/gears-of-war-4-eguide/basic-training/combat-the-finer-points)).
  In Gears 3 the window tightens after each consecutive perfect
  ([Prima](https://primagames.com/eguides/gears-war-3-eguide/multiplayer/gears-concepts)). In *E-Day* the perfect
  bonus depends on a per-weapon mod ([GamingBolt](https://gamingbolt.com/gears-of-war-e-day-adds-new-active-reload-mechanics-to-certain-weapons-moves-the-active-reload-bar)).
- **Takeaway.** One button, a small and readable reward, and it rides on an action you already do. Tiers are
  layered: speed for a good press, damage for a perfect one. *E-Day* shows the model for per-unit variety: **the
  same input with a different reward per weapon**. This is the cleanest template for "optional but felt".

### Paper Mario (TTYD) and Mario & Luigi: action commands
- **TTYD.** Timed presses during attacks add damage or block. "Stylish" moves are harder still and only give
  *extra Star Power/XP*, not raw power. Superguard has about a "1/4 second" window. The **Simplifier** badge makes
  commands easier but cuts the Star Power they give, and **Unsimplifier** does the reverse. *Timing Tutor* adds a
  visual prompt but no extra power. ([MarioWiki: Stylish move](https://www.mariowiki.com/Stylish_move),
  [MarioWiki: Action Command](https://www.mariowiki.com/Action_Command))
- **Mario & Luigi.** In Superstar Saga each brother has his own button (A or B). Bros. Attacks repeat "until the
  player fails a command" ([MarioWiki](https://www.mariowiki.com/Bros._Attack)). The remake added a toggle that makes
  timing "much more lenient" ([Wikipedia](https://en.wikipedia.org/wiki/Mario_%26_Luigi:_Superstar_Saga)).
- **Takeaway.** Ease is traded openly against payoff, which keeps it fair without making it mandatory. The hardest
  tier pays in a side currency, so missing it never hurts your core power. Keep one input per actor (one button
  per brother).

### Sea of Stars (Sabotage, 2023): timed hits
- **Mechanics.** Timed hits add damage and timed blocks reduce it. The *Adamant Shard* relic auto-times every hit
  but halves the bonus ([Sea of Stars wiki: Difficulty Presets](https://seaofstars.fandom.com/wiki/Difficulty_Presets),
  [Gamer Guides](https://www.gamerguides.com/sea-of-stars/guide/getting-started/tips-and-tricks/all-relics-locations-in-sea-of-stars)).
  Prima says the penalty is 20% instead. *Sequent Flare* adds a "clear-as-day confirmation" flash on success. *Artful
  Gambit* cuts HP by 95% for double the timed-hit damage
  ([Escapist](https://www.escapistmagazine.com/?p=156206)).
- **Chore evidence.** Sportskeeda: "how tedious it can be to mash out timed hits every single fight". Reviewers said
  "some timed hits are hard to effectively judge" and that blocks felt off because "animations sometimes seemed
  delayed". By mid-game the combat "started to feel a bit stale". ([Sportskeeda](https://www.sportskeeda.com/esports/sea-stars-review),
  [Shacknews](https://shacknews.com/article/136801/sea-of-stars-review-score),
  [VideoGamer](https://www.videogamer.com/reviews/sea-of-stars-review))
- **Takeaway.** A timed input on *every* action becomes a chore. Unclear windows and animation/cue mismatch are
  the top complaint, which in Warhost becomes a latency problem. Success feedback has to be unmistakable. A
  "half-value auto" option is the accepted way out.

### Clair Obscur: Expedition 33 (Sandfall, 2025): parry and dodge
- **Mechanics.** Reactive parry and dodge in turn-based fights. Patch 1.3.0: "Story mode ... parry and dodge windows
  increased by 40%" and incoming damage cut by 10–50%
  ([Siliconera](https://www.siliconera.com/clair-obscur-expedition-33-patch-adjusts-dodge-and-parry-timing/)).
  Window sizes from the community, not official: dodge 350/220/220 ms and parry 250/150/150 ms for
  Story/Normal/Expert ([Steam thread](https://steamcommunity.com/app/1903340/discussions/0/592895445665067342)).
- **Chore evidence.** Siliconera: attack "tells ... occasionally aren't clear", parrying "is the most effective way
  to deal damage, so players need to pick it up quickly". PC Gamer: combat "rarely as fun as it looks". Steam players
  found the windows "too tight ... takes away from how good the rest of the combat is".
  ([Siliconera review](https://www.siliconera.com/review-clair-obscur-expedition-33-embraces-its-premise/),
  [PC Gamer](https://www.pcgamer.com/games/rpg/clair-obscur-expedition-33-review),
  [Steam](https://steamcommunity.com/app/1903340/discussions/0/592895445665149150))
  Praise: "I can win any match up on skill alone"
  ([GamesRadar](https://www.gamesradar.com/games/rpg/clair-obscur-expedition-33s-brilliant-parry-system-solves-a-classic-jrpg-problem-i-can-win-any-match-up-on-skill-alone-so-being-under-leveled-is-just-a-state-of-mind)).
- **Takeaway.** Once the optional input is the *best* way to do damage, it becomes mandatory. Reactive windows of
  150–250 ms are about the size of Warhost's network latency (50–150 ms), so **reactive parry against
  server-timed enemy events is unfair online**. Rhythm against a predictable clock is fine.

### Crypt of the NecroDancer (Brace Yourself, 2015)
- At 120 BPM (500 ms per beat), the prototype allowed 20% leeway (about ±100 ms). Clark widened it until it
  "felt best at 100 percent". Reasons: "the times when you are least accurate are the times when you are most
  stressed" and "Requiring accuracy is just frustrating". A **leaky-integrator auto-calibration** shifts the
  effective beat toward the player's consistent timing "without drifting more than 1/2 beat". Player and enemies
  move together on the beat. ([Game Developer deep dive](https://gamedeveloper.com/audio/game-design-deep-dive-finding-the-beat-in-i-crypt-of-the-necrodancer-i-))
- The Bard character ignores the beat entirely. *Cadence of Hyrule* added a "Fixed-Beat Mode"
  ([MSPowerUser](https://mspoweruser.com/?p=314642)).
- **Takeaway.** When rhythm is layered on a *tactical* game, use wide windows and silent auto-calibration. The
  challenge should be the decision, not millisecond accuracy. This applies directly to Warhost's attention split.

### Hi-Fi Rush (Tango, 2023)
- "Regardless of the input timing, the action is interpolated to eventually execute on the beat." Player attacks are
  "always guaranteed to land to the beat". On-beat presses are stronger. Off-beat presses still work and *look*
  identical. ([Unreal Engine interview](https://www.unrealengine.com/developer-interviews/hi-fi-rush-was-inspired-by-shaun-of-the-dead-and-futurama),
  [Game Informer](https://www.gameinformer.com/review/hi-fi-rush/riff-city))
- **Takeaway.** Snap the *presentation* to the beat and grade only the *bonus*. The world always looks musical,
  and misses never look like failure. For Warhost, soldiers should stamp and chant on the beat even when nobody
  is drumming.

### Rhythm Heaven (Nintendo / Tsunku)
- Played "using your ears at least as much as your eyes". Visual cues are "obvious yet unobtrusive" signs that "we
  did it wrong" ([GamesRadar hands-on](https://www.gamesradar.com/rhythm-heaven-hands-on)). Tsunku taught rhythm to the
  team by having them dance ([Iwata Asks](https://iwataasks.nintendo.com/interviews/ds/rhythm-heaven/0/3)).
- **Takeaway.** Audio can carry timing. Visuals can be tiny and serve as confirmation, not a note highway. This is
  what makes a near-invisible overlay possible.

### Clash Royale (Supercell, 2016)
- Units are "fire and forget" with predictable behaviour. The skill is in picking cards and timing where you place
  them ([Wayward Strategy](https://waywardstrategy.com/2016/12/27/some-thoughts-about-clash-royale/)). Elixir sets the
  tempo, not input speed ([Deconstructor of Fun](https://www.deconstructoroffun.com/blog//2016/02/clash-royale-next-billion-dollar-game.html)).
  The game is built for one thumb.
- **Takeaway.** It shows that "macro only" can carry a whole game. It is Warhost's baseline for a player who never
  drums.

### Overcooked (Ghost Town, 2016)
- The fun comes from split attention and the "chaos" of too many simultaneous jobs
  ([Wikipedia](https://en.wikipedia.org/wiki/Overcooked),
  [Game Developer](https://gamedeveloper.com/design/road-to-the-igf-ghost-town-games-i-overcooked-i-)).
- **Takeaway.** Making attention scarce *is* a game, but only when the choice of where to look is the decision.
  Warhost's "drum one fight at a time" rule turns attention into the currency.

### Sid Meier's Pirates! (2004 and the 2010 Wii port)
- Reviewers call it "a bunch of mini games all wrapped up into one". The fights are "way too easy and repetitive".
  Ballroom dancing was the "worst offender" and could only be skipped with a trainer. "The same short
  button-presses ... over and over again." ([GameRevolution](https://www.gamerevolution.com/review/37883-sid-meier-pirates-review),
  [GameSpot user review](https://gamespot.com/sid-meiers-pirates/user-reviews/2200-163866/),
  [Cubed3](https://www.cubed3.com/games/reviews/wii/sid-meiers-pirates))
- **Takeaway.** A *forced* mini game that repeats unchanged is the canonical chore. It needs to be skippable, have
  variety, or change with context.

### Mount & Blade: Warband
- You fight as one soldier while giving orders through an "obtuse interface [that] made giving commands a real
  pain" ([PC Gamer](https://www.pcgamer.com/uk/hands-on-with-mount-blade-2-bannerlords-thrilling-large-scale-combat)).
  Mods added an F10 toggle to an overhead RTS camera ([TrueRTS](https://www.moddb.com/mods/truerts)).
- **Takeaway.** Players will build a macro view themselves if the micro view hides the battle. Never take the
  overview away.

### Dungeon Keeper: possession
- Possessing a creature gives direct first-person control with that creature's abilities. Reviewers found the
  "first-person controls are difficult to use ... easy to become disoriented", it "only has limited usage", and
  it was "a sub-par" FPS inside the game ([Wikipedia](https://en.wikipedia.org/wiki/Dungeon_Keeper),
  [MobyGames DK2 reviews](https://www.mobygames.com/game/533/dungeon-keeper-2/reviews/)). The spiritual successor,
  Dungeons 2, dropped it.
- **Takeaway.** A full mode switch costs the overview and needs its own controls. It is fun as a novelty and weak
  as a system.

### Brütal Legend: stage battles
- Critics: RTS battles "underwhelm with tricky battle commands" ([Game Informer](https://gameinformer.com/games/brutal_legend/b/xbox360/archive/2009/10/13/review)).
  The mix "pretty much fail[s] to successfully implement either"
  ([Co-Optimus](https://www.co-optimus.com/review/338/page/6/Beyond_Co-Op_Reviews_-_October_and_November_2009.html.html)).
  Double Team moves were praised as "pretty neat", but "with all the time you spend directing units' movement,
  there's not much opportunity to do this" ([VideoGamer](https://www.videogamer.com/?p=163782)).
- **Takeaway.** A good micro move dies when macro already eats all of the player's attention. Warhost's macro has
  to be light enough that drumming fits, and it is: one banner and cards.

### Sacrifice (Shiny, 2000)
- In a third-person avatar RTS, "the camera ... isn't very well suited to the strategic aspects ... you can't really
  see what's happening behind your wizard" ([GameSpot](https://www.gamespot.com/pc/strategy/sacrifice/review.html)).
- **Takeaway.** Same lesson as Dungeon Keeper: the micro view must not replace the strategic view.

### Majesty (Cyberlore, 2000): indirect control
- Heroes act on their own, and you steer them with gold bounties. The PocketGamer quip: it made you the realm's
  "accountant" ([PocketGamer](https://www.pocketgamer.com/majesty-the-fantasy-kingdom-sim/review)). Majesty 2 "elevated
  hatred of real-time strategy micromanagement to an art form"
  ([GameSpot](https://www.gamespot.com/reviews/majesty-2-the-fantasy-kingdom-sim-review/1900-6228664/)).
- **Takeaway.** Indirect control on its own can feel passive. A light, physical way to "cheer on" the army fills
  that gap, which is exactly the drum call's job.

### Battlezone (1998): command from the cockpit
- A hybrid of FPS, tank sim and RTS with a 9.4 at GameSpot
  ([GameSpot](https://www.gamespot.com/battlezone-1998/reviews/battlezone-review-2538156/)). The criticism: "this RTS
  hidden behind the first person action is really shallow", and on foot it is "cumbersome and frustrating"
  ([moddb reviews](https://www.moddb.com/games/battlezone/reviews),
  [Destructoid](https://www.destructoid.com/review-battlezone-combat-commander/)).
- **Takeaway.** When the micro body is also where you issue macro commands, both get shallower. Keep the two on
  separate hands and separate channels.

### Online rhythm timing (netcode precedent)
- **One clock, explicit windows, calibration at the input boundary.** Don't change judgement windows silently
  based on performance ([dev.to: fair judgement windows in JS](https://dev.to/skywalker_2de7de5f97df567/building-fair-rhythm-game-judgement-windows-in-javascript-1og9)).
- **Audio, video and input latencies can't be measured separately**, only their sums, and audio is usually the
  largest ([Bemuse PR #87](https://github.com/bemusic/bemuse/pull/87),
  [Rhythm Quest devlog 10](https://ddrkirby.com/rhythm-quest/devlog/10.html)). Use about 10 tap samples and drop the
  min and max. Tap *to the sound* with eyes closed for pure audio calibration
  ([devlog 14](https://ddrkirby.com/rhythm-quest/devlog/14.html)). Use 25 ms calibration steps
  ([v0.39.0](https://ddrkirbyisq.itch.io/rhythm-quest/devlog/1087168/demo-v0390-released)).
- **Browser APIs.** `AudioContext.outputLatency` gives hardware output delay, which is large on Bluetooth.
  `baseLatency` is about 0 for the "interactive" hint. `getOutputTimestamp()` maps audio time to
  `performance.now()`, but Safari returns unreliable values
  ([web.dev](https://web.dev/articles/audio-output-latency),
  [MDN getOutputTimestamp](https://developer.mozilla.org/en-US/docs/Web/API/AudioContext/getOutputTimestamp),
  [Apple forum](https://developer.apple.com/forums/thread/696356)).
- **Multiplayer.** osu!lazer: "health changes are not synchronized in multiplayer. Each client tracks their own
  health independently" ([osu dev docs mirror](https://www.mintlify.com/ppy/osu/development/systems/gameplay)). Each
  client judges locally and the server collects results. The YARG online fork documents clock sync plus
  prediction and rollback ([design doc](https://docs.google.com/document/d/1pSc8cZaO2NFfVT5loMdoC1ttlgPYbiMvZuWqrpV7OfE/export?format=pdf)).
  A broadcast rhythm patent records each player's input and "offset[s] the phone and display latency" per player
  ([US 9511293](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/9511293)).
- **Clock sync.** NTP-style ping exchange repeated over time to follow drift. Riot targets "single-millisecond
  accuracy" with fast convergence ([Riot: unified clock](https://technology.riotgames.com/node/73)).

---

## 2. Recurring patterns

**Keeping it optional (and how much it pays)**
1. **The payoff is a bonus on something that already happens, never the main source of power.** Gears gives about
   8–30% on rounds you were firing anyway. TTYD's Stylish moves pay in a side currency. Clair Obscur is the
   counter-example: parry became "the most effective way to deal damage", so it read as mandatory.
2. **Ease is traded openly for payoff.** Sea of Stars' Adamant Shard gives a guaranteed hit at half the bonus. TTYD's
   Simplifier and Unsimplifier work the same way, and Clair Obscur's Story mode adds +40% to its windows. Players
   accept a lower ceiling for less effort if the deal is stated.
3. **Missing costs nothing beyond the bonus,** and the decay is gentle. Patapon's full reset of combo and Fever on
   one miss is the most-cited frustration pattern, made worse by input lag.
4. **Use it in bursts.** Where it is required on every action (Sea of Stars, Patapon), reviews say "tedious",
   "monotonous", "all you do is drum". Where it is occasional and situational (Gears reloads, Double Team), it reads
   as a treat.

**Not hiding the battle**
5. **Sound carries the timing and visuals confirm it** (Patapon's border pulse, Rhythm Heaven by ear, Kotani:
   "the most satisfying stimulus ... sound"). A scrolling note highway forces your eyes to fixate. A pulse doesn't.
6. **Call and response frees your eyes half the time.** In Patapon you play one measure, then the army plays one
   measure.
7. **Never replace the strategic camera** (Sacrifice, Dungeon Keeper, Battlezone, Warband mods). Micro has to
   happen in place.
8. **Snap the world to the beat regardless of the input** (Hi-Fi Rush). The battle always looks in sync, so skilled
   play shows only as stronger effects.

**Latency**
9. **Judge on the client against a predictable clock, not against server events.** Rhythm is predictable, so
   network jitter is irrelevant if the client judges and the server only checks. Reactive parries against server
   events (Clair Obscur style) are not viable at 50–150 ms.
10. **Calibrate once, then auto-calibrate quietly** (NecroDancer's leaky integrator, Rhythm Quest's tap test, Patapon
    Replay's slider and the complaints when it is missing).
11. **Wide windows when the rhythm is layered on tactics.** NecroDancer ended at ±250 ms of leeway. Expedition 33's
    windows are 150–350 ms. Tight windows belong to pure rhythm games.

**Variety without overload**
12. **One input grammar, many outcomes.** Patapon's four drums for every unit type, and Gears E-Day's per-weapon
    perfect-reload mods. Distinct inputs per actor cap out at about 2 (one button per brother).

**Chores vs joy**
- *Joy:* sound you'd play for fun (Patapon), a visible puff of power (Gears' white shells, the Sequent Flare),
  feeling heard ("communicating rather than commanding"), the world dancing with you (Hi-Fi Rush).
- *Chore:* the same unchanging mini game forced again and again (Pirates!), timing on every action (Sea of
  Stars), unclear or lagged cues (Sea of Stars, Clair Obscur, Patapon 1), a micro mode that eats the macro
  (Brütal Legend, Dungeon Keeper).

---

## 3. Recommendation for Warhost

### 3.1 Concepts ranked
| Rank | Concept | Why |
|---|---|---|
| **1** | **War Cadence: call and response** (Patapon-style 4-beat phrases, no note highway) | The phrase *chooses* the buff, so drumming carries a decision. Eyes are free during the response measure. The response lands a whole measure later, so latency is invisible. One grammar works for every unit. |
| **2** | **Steady Hand: one key** (any key on the beat; Gears-style sweet-spot pulse) | Ships as the accessibility, touch and "I just want the bonus" mode. Capped below the full Cadence (the Adamant Shard model). |
| 3 | Free tap with the action snapped to the beat (Hi-Fi Rush) | Very low friction, but no decision, so it gets boring quickly. Its *presentation* rule is adopted inside rank 1. |
| 4 | 4-lane scrolling strip (current draft) | Demands eye fixation on the notes, so it hides the battle. Needs charts to be authored per unit. The 4-key reading load competes with watching the fight. Accuracy-heavy. |
| 5 | Brace/parry on enemy telegraphs (Clair Obscur) | Tied to server-timed events. 150–250 ms windows against 50–150 ms RTT is unfair, and it turns into a "best DPS" trap. Its *flavour* is kept as the Spears' BRACE phrase, without real-time telegraphs. |
| 6 | Possess a champion (Dungeon Keeper / Brütal Legend Double Team / Sacrifice) | Replaces the strategic view, needs a second control scheme, and is the hardest netcode. Reviews call it disorienting and of "limited usage". |

**Chosen:** War Cadence (rank 1), with Steady Hand (rank 2) as a built-in lower-ceiling mode. The 4-lane strip is
dropped.

### 3.2 Rules
- **A match-wide beat**, 120 BPM: beat = 500 ms, measure = 4 beats = 2.0 s, cycle = call measure + response
  measure = 4.0 s. Every player shares the same grid, derived from server match time. The music, the soldiers'
  stamping and every drummer agree.
- **Call measure:** the player drums a 4-beat phrase. **Response measure:** the warband chants and acts. Keys
  pressed during the response are ignored, with no penalty (unlike Patapon). Drumming always applies to the warbands
  you own in the fight under your camera, one fight at a time (server-enforced with the camera rect, see 3.5).
- **Four drums** with original names. Left hand: `A` = **DUM** (bass), `S` = **TAK** (snare), `D` = **KRA**
  (shield-clash), `F` = **HO!** (horn shout). The alternative set is `J K L ;`. The right hand stays on the mouse for
  banners and selection, so macro and micro never fight over a hand. Muster hotkeys stay on `1`–`8`.
- **Three phrases total**, each with a unique first beat so it is recognised by beat 1:
  - `DUM DUM DUM TAK` → **PRESS** (the unit's offensive Fervour)
  - `TAK TAK DUM DUM` → **BRACE** (the unit's defensive Fervour)
  - `HO! HO! DUM HO!` → **SIGNATURE** (only works at Fervour 3; the unit's special, then drops to Fervour 2)
- **Judgement windows** (from the beat, after calibration): PERFECT ±60 ms, GOOD ±130 ms, OK ±200 ms, otherwise a
  miss. A measure is **clean** if all 4 beats are OK or better and the phrase is valid. It is **perfect** if all 4
  are PERFECT. These are much wider than a rhythm game and in line with NecroDancer and Clair Obscur, because the
  player's attention is split.

### 3.3 Payoff curve (numbers)
| Fervour | Reached by | Buff to the drummed warband (applies to the chosen phrase's stat) |
|---|---|---|
| 0 | default / skipping | +0% (baseline; the game is balanced here) |
| 1 | 1 clean measure | +10% |
| 2 | 2 consecutive clean measures | +20% |
| 3 "WAR FEVER" | 3 consecutive clean, **or** 2 consecutive perfect | +30%, and SIGNATURE is unlocked |

- **Time to Fever:** 3 cycles = 12 s (or 8 s if perfect). Over a typical 30 s fight a solid drummer averages
  ≈ (4×0 + 4×10 + 4×20 + 18×30)/30 ≈ **22% sustained, 30% peak**, plus a SIGNATURE worth roughly another +5–10%
  for a burst. That lands inside pillar 3's +25–35% "in that fight".
- **Decay, never a reset:** a missed or sloppy call measure drops **one** tier. Moving the camera away holds the
  tier for 1 cycle (4 s), then drops one tier per cycle. Popping in for 10 s is still worth something.
- **Steady Hand mode** (any key, on each beat, no phrases, auto-PRESS): caps at Fervour 2 (+20%) and never unlocks
  SIGNATURE. This is the Adamant Shard / Simplifier trade, stated openly in the settings.
- **Perfect only speeds you up** (Fever in 8 s instead of 12 s). It never raises the ceiling, which limits what
  a cheater can gain (see 3.5) and keeps accuracy from becoming mandatory.
- **Macro parity target for balancing:** a +30% warband of about 10 bodies ≈ +3 bodies ≈ 0.3–0.4 of a mid card.
  So 60 s of drumming should be worth about one extra mid-tier muster over the same 60 s. Tune card costs and
  income against that, and playtest that "drummer" and "pure macro" bots win about 50/50.
- **Readable to opponents:** a warband at Fever shows a burning banner, so macro players can choose to avoid that
  fight. Drumming makes your army visible, not invincible.

### 3.4 Drawing it while barely covering the battle (640×360 buffer)
- **No note highway.** The beat lives in **audio** (the drum loop and your soldiers' stamp) plus **diegetic
  motion**: the banner-bearer pumps the standard on each beat, and a one-pixel ground ring under the warband
  flashes on beat 1.
- **The phrase pips** are a 4-glyph row, each glyph 5×5 px with 1 px gaps (**about 24×7 px, ≈0.07% of the screen**).
  They sit above the warband's banner, on the side *away from* the enemy centroid, and are clamped on-screen. Each
  pip fills with the hit drum's glyph and colour: gold PERFECT, white GOOD, grey OK, empty miss. During the
  response measure the pips fade to 30% and the soldiers shout the phrase as a short Gelatin Mono caps
  word ("PRESS!") for 0.5 s, then it vanishes.
- **The Fervour level** shows as 0–3 notches on the banner pole (no separate HUD element). Fever puts flames on the
  banner. A SIGNATURE plays as a full-squad animation.
- **An optional 2 px screen-edge pulse** on beat 1 for players who want it (Patapon's border). Off by default.
- **The world snaps to the beat regardless** (Hi-Fi Rush): squads in melee strike on the beats of the global grid
  even when nobody drums. The battle looks musical, and skill shows as *bigger* hits, not *different* timing.
- The strip appears only when the camera is over a fight containing your warband. That keeps pillar 4's
  "nothing else on screen" true.

### 3.5 Latency model (server-authoritative, 50–150 ms RTT)
1. **Clock sync.** On join and every 5 s, ping: the client sends `t0 = performance.now()`, the server answers with
   `S`, and the client receives at `t1`. Keep the 8 most recent samples and use the one with the **lowest RTT**:
   `offset = S − (t0+t1)/2`. Slew by at most 5 ms/s and never jump. The residual error is mostly route asymmetry
   and is *constant*, so step 4 absorbs it.
2. **Beat grid.** `beat_n = matchStartServer + n·500 ms`. The client schedules drum audio in Web Audio at
   `ctxTime(beat_n) − outputLatency` (using `getOutputTimestamp`, or `currentTime + outputLatency + baseLatency` on
   Safari). Visuals flash at the frame nearest `beat_n`.
3. **Input timestamp.** `keydown.timeStamp` (same timebase as `performance.now`) → server time via `offset` →
   minus `userCalibration` → nearest beat → offset in ms. **The client judges instantly** and shows the pip and
   plays a hit sound with zero network wait. This is why jitter doesn't matter: nothing waits on the network
   inside a beat.
4. **Calibration.** First launch: an optional 10-tap "tap to the drum" test (eyes-closed wording, drop the min and
   max). A manual slider in settings in 10 ms steps over ±250 ms. During play, NecroDancer-style auto-calibration:
   `cal += 0.05 × meanOffset(last measure)` when |meanOffset| < 150 ms, capped at ±80 ms of drift from the
   manual value.
5. **Send.** At the end of each call measure, send one message:
   `{measure: u16, drums: [u2×≤4], offsets: [i8×≤4] (in 2 ms units)}`, about 8 bytes. The **server re-judges from the
   offsets with its own windows.** The client never sends "PERFECT".
6. **Server validation.** Accept only if: `measure` equals the call measure that just ended (late grace of
   600 ms after its end); the sender's reported camera rect (sent at 4 Hz, also used for interest) contained that
   fight during the measure; at most 4 drum events; the phrase is valid. Clamp offsets to ±200 ms. **Anti-bot:**
   if a player's offset standard deviation over the last 32 hits is under 4 ms, quietly treat their PERFECTs as
   GOOD. A bot then gains only the 8 s vs 12 s Fever speed-up, which is the same ceiling as an honest good player.
7. **Apply.** The server applies the new Fervour on the first sim tick (20 Hz) after receipt, during the response
   measure, which has 2 s of slack, so RTT up to about 1 s is invisible. The client **predicts the cosmetic
   response** (chant, pose) on response beat 1. The stat effect is server-only and shows up through normal
   snapshots (already about 100 ms interpolated). If the server rejects the measure, the pips grey out on the
   next snapshot.
8. **Packet loss.** If the measure message isn't acked within 300 ms, resend once. After that the measure counts
   as a miss (one-tier decay, not a reset).

### 3.6 Input per device
- **Keyboard and mouse (primary):** left hand on `A S D F` drums, right hand on the mouse for macro. `J K L ;` is
  the left-handed or right-hand option. Steady Hand: `Space` or any drum key.
- **Mouse only:** Steady Hand on the middle mouse button or `Space`. Mouse buttons are never used for phrases,
  because they belong to banners and selection.
- **Touch:** Steady Hand by default: tap anywhere on the **bottom-left 25% of the screen** (a thumb zone that never
  takes map input) on the beat. Optional "4-pad" mode: four 44 px pads in a thumb arc, bottom-left. Touch latency
  is higher, so its manual calibration defaults to +40 ms.
- **Haptics (mobile):** a 10 ms vibration on beat 1 where the Vibration API exists. It helps you play by feel and
  draws nothing on screen.

### 3.7 Per-unit variants (one grammar, different answers: Patapon drums + Gears E-Day mods)
| Card | PRESS (offence) | BRACE (defence) | SIGNATURE (Fever only) |
|---|---|---|---|
| Levy Spears | +atk, pike push (knockback) | shield wall: −dmg taken, ×1.5 vs cavalry | SET PIKES: the next cavalry charge into them is stopped dead |
| Crossbows | reload speed | pavise: −ranged dmg taken | VOLLEY: the whole squad fires together on the response's beat 4 (alpha strike) |
| Knights | charge speed and impact | reform: fast regroup, −dmg while disengaging | LANCES: an immediate re-charge with no wind-up |
| Flagellants | +atk, +self-harm | pain trance: −dmg taken | MARTYRDOM: the dead burst and stagger nearby enemies |
| Ogre Mercs | cleave arc | bellow: brief stagger aura | HURL: throw an enemy body into the enemy line |
| Great Cannon | reload speed | dig-in: +armour | DOUBLE SHOT next salvo |
| Hedge Wizard | spell power (fireball) | ward strength | CAST NOW: instant fireball or ward, no cooldown |
| Rat-catchers | move speed and gold theft | scatter: dodge chance | SMOKE: drop out of combat |

- No unit adds new keys, new phrases or a new tempo. Variety comes from *what you hear and see answer you*:
  each card has its own chant, pose and SIGNATURE animation. The total vocabulary to learn is 4 drums and
  3 phrases, for life.
- Choosing PRESS or BRACE is the micro *decision*. Spears braced against knights, crossbows pressing against a
  slow blob: the drum call teaches the RPS table instead of competing with it.

### 3.8 Things to watch in playtests
- Fervour time-average across fights; target 20–25%. Win-rate parity between drummer and pure-macro bots.
- Share of players who never drum. Fine if they still win about 50% at equal skill.
- Miss distribution by browser and device. If Safari or Bluetooth skews late, raise the default calibration there.
- Whether players stare at the pips. If they do, make them smaller or audio-only, since the battle should hold
  their eyes.
