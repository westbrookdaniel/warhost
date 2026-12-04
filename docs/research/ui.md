# Warhost UI research: a HUD that sits back

Brief: the first HUD (`mockups/ui.png`) was rejected as "too panel-y". It had six boxed iron panels: gold, clock,
scoreboard, minimap, muster bar and selection. The target look is `art/concepts/old-world-green-3x.png`. In that image
the world fills the frame, and the only "UI" is a planted red banner and the team colours on tabards.

How to read the evidence. **[src]** means a cited, developer-stated or published fact. **[obs]** means it was
observed in the shipped game and no citable write-up was found, so check it against footage before you lean on it.

---

## 1. Findings per game

### Bad North (Plausible Concept, 2018)
- [src] "We keep interactions and UI super lightweight so that anyone can pick up the game and have fun
  immediately." "We've distilled down a lot of the concepts to a very minimalistic form, reduced the number and
  frequency of actions." ([Nintendo UK interview](https://www.nintendo.com/en-gb/News/2018/April/Interview-Taking-on-hordes-of-invading-Vikings-in-Bad-North-1368315.html))
- [src] "The core value behind the art of Bad North is readability… We don't present you with explicit rules and
  stats." The outcome of a fight is read from the fight itself: "You can see and hear when arrows strike a shield." (same)
- [src] Players only position squads, and the units decide how to attack. On gamepad it plays "more like a
  turn-based game". (same) The triggers slow time while you give orders. ([TrueAchievements controls](https://www.trueachievements.com/game/Bad-North/walkthrough/2))
- [obs] There is no minimap and no resource bar. Each squad has a small class icon floating over its commander.
  Coins for a house hover over the house. Losses show as fewer bodies, not as a number.
- **Lesson:** strength is shown by headcount. The world sound and hit sparks *are* the combat readout.

### Thronefall (Grizzly Games, 2023)
- [src] Coins are spent in the world. Walk to a build spot and "an outline of the building appears along with the
  outline of how many coins it will take". Coins "magically float out of your coin purse" into empty slots above it.
  Upgrades use "the same elegant interface". ([GameIndustry](https://www.gameindustry.com/?p=155639))
- [src] Before night, icons for the incoming enemies "are shown on the side of the screen near their entry point".
  These give the count, type and direction. Health bars appear "over their heads", in different colours for friend
  and foe. (same)
- [src] Build choice is cut to "when to build it (or in what order)". Complexity is added late, so "the beginning
  of the game and the onboarding experience will stay beautifully unaffected". Auto-attack makes it "much easier to
  pick up". Active abilities "can be safely ignored in the beginning, but mastered later". Silhouettes and outlines
  carry the readability. ([Game Developer](https://gamedeveloper.com/design/mastering-minimalism-and-layering-complexity-with-strategy-game-thronefall))
- [src] The coin-into-slot idea is borrowed directly from Kingdom. ([Kotaku](https://kotaku.com/thronefall-islanders-tower-defense-strategy-steam-pc-1850701534))
- **Lesson:** show the cost *at the place you spend it*. Threats arrive as edge icons placed where they will enter.
  Optional mastery layers sit on top of an automatic default, the same model as Warhost's drum call.

### Kingdom Two Crowns (Noio / Coatsink, 2018)
- [src] Currency is "a little money pouch in the corner of the screen". "Each coin is one coin in the bag, and not
  a number on your screen." "Everything in the world is represented by an entity, there are very little
  'aggregate numbers.'" When the pouch is full, coins spill out and are lost. ([Game Developer](https://gamedeveloper.com/design/-i-kingdom-two-crowns-i-and-the-practical-intersection-of-pixel-art-and-roguelike-design))
- [src] On pixel UI: "Finding a font and UI design of the right size also took some work… pixel art does not let
  itself be scaled to arbitrary sizes." (same)
- [src] There is no text tutorial. A Ghost teaches only the controls, and players complain that the systems go
  unexplained. ([fandom](https://kingdomthegame.fandom.com/wiki/Menu), [App Store reviews](https://apps.apple.com/app/id1477991646))
- **Lesson:** a physical, countable resource makes the best receding gold display. But wordless onboarding taken
  too far leaves players confused, and that is a known failure mode.

### Into the Breach (Subset, 2018)
- [src] "We would sacrifice cool ideas for the sake of clarity every time." Attacks are telegraphed on the map
  before they happen. Animated tooltips replaced text: "showing that little animation of them moving is a thousand
  times more effective." ([Game Developer, Justin Ma](https://gamedeveloper.com/design/-i-into-the-breach-i-dev-on-ui-design-sacrifice-cool-ideas-for-the-sake-of-clarity-every-time-))
- [src] The team restricted the design itself, for example capping how many status effects a move can apply, so
  that the UI stayed clear. ([GDC 2019 postmortem coverage](https://80.lv/articles/gdc-2019-an-inside-look-at-into-the-breach))
- **Lesson:** draw intent on the ground: banner, path and target. Explain units with tiny looping animations, not
  text. Cut any rule that cannot be shown.

### Clash Royale (Supercell, 2016)
- [src] The deck holds 8 cards. You see a hand of 4 plus a "Next" slot, and a played card returns after three
  more plays. ([Prima](https://primagames.com/eguides/mobile-gaming-eguide-tips-tricks-and-strategies-for-todays-hottest-mobile-games/clash-royale/elixir-fueled-battles), [Giant Bomb](https://www.giantbomb.com/-/3030-52342/))
- [src] Unaffordable cards are drawn in black and white and affordable ones in full colour. Elixir regenerates at
  a fixed rate. ([Game Developer deconstruction](https://www.gamedeveloper.com/design/clash-royale---deconstructing-supercell-s-next-billion-dollar-game))
  "Cards have radial progress until elixir reaches the point when they can be used." A full bar "glows". You can
  drag and drop *or* tap a card and then tap the ground. The drop zone is shown and placement snaps to a grid. The
  tutorial "throws you" into the arena: "It suggests what to do but doesn't limit your movement." ([The Rookies UX breakdown](https://www.therookies.co/blog/game-design-ux-best-practices-detailed-breakdown-of-clash-royale/))
- [src] "All key elements of the interface are within reach of your finger." ([same](https://www.therookies.co/blog/game-design-ux-best-practices-detailed-breakdown-of-clash-royale/))
- **Lesson:** the card itself is the resource display, because a fill shows how close it is to affordable. The
  4-card hand works because Clash is 1v1 and you build your own deck. A forced cycle would add random scarcity to
  a 20-player brawl that already has plenty of chaos. That trade-off is discussed in §3.

### Total War: Warhammer III (Creative Assembly)
- [src] Floating banners above units show "type, strength, and allegiance", and you can toggle them off.
  ([fandom](https://totalwarwarhammer.fandom.com/wiki/Units), [Steam](https://steamcommunity.com/sharedfiles/filedetails/comments/2862737999))
- [src] "Lazy health bars… react to incoming damage by highlighting the new value and draining to it over time."
  Ticks at 75/50/25% mark the thresholds. ([totalwar.com QoL post](https://www.totalwar.com/?p=16273))
- [src] Morale is a separate white bar under health, and ammo is a brown bar in WH2. ([gamepressure](https://www.gamepressure.com/totalwarwarhammer/leadership-and-unit-fatigue/z38a4f))
- **Lesson:** the right anchor for the art style is the *unit banner* as a carrier of state. Total War stacks
  three bars on it, which Warhost should not copy. Copy one thing: a lazy drain on a single bar that appears only
  when it is relevant.

### Dorfromantik (Toukana, 2021)
- [src] "Does the game really need this? Does it actually improve the experience?" Their review phrase was: "This
  is creating too much visual noise." ([80.lv](https://80.lv/articles/how-dorfromantik-expands-its-cozy-world-through-minimalist-design))
- [src] The tile queue sits in one corner and the score in another. "Quest indicators float above active objective
  tiles. There is no map, no minimap, and no UI clutter." ([Spawning Point review](https://spawningpoint.com/article/dorfromantik-review-2026))
- [src] Players asked to see the predicted score before placing a tile, and the developers pushed back to keep a
  "minimally intrusive UI". ([itch comments](https://toukana.itch.io/dorfromantik-prototype/comments?after=88))
- **Lesson:** two corners plus world-anchored objective markers is enough for a whole game. No minimap is viable
  when the play space is one connected board.

### Mini Motorways / Mini Metro (Dinosaur Polo Club)
- [src] "Minimalism is definitely one of the most important things for us." "We want all these things to be
  transparent to the player." ([Game Developer](https://gamedeveloper.com/audio/-i-mini-motorways-i-and-the-delicate-art-of-marrying-complexity-and-minimalism))
  "Graphic design is game design" in a game this minimal. ([Peter Curry via Giant Bomb](https://www.giantbomb.com/dinosaur-polo-club/3010-10760/forums/interview-peter-curry-co-creator-of-mini-metro-1871069/?page=1))
- [obs] A building that is overflowing grows a circular countdown *on the building itself*, and the camera never
  needs a separate alert list. Upgrade choices arrive weekly as a pick-one-of-two moment. The clock is a small
  day/week glyph in a corner, with no box.
- **Lesson:** put the warning on the thing in danger, with a fill timer. Present choices as rare, discrete
  moments, not a permanent shop.

### Tiny Glade (Pounce Light, 2024)
- [src] "No words appear anywhere on the screen, instead using simple and immediately recognizable symbols."
  ([Gameluster](https://gameluster.com/?p=107947)) The UI is "like a whisper instead of a shout".
  ([Atomic Object](https://spin.atomicobject.com/?p=3664445))
- **Lesson:** this is the ceiling for receding UI: icon-only tools on a thin strip. Warhost needs a little text,
  for numbers and names, but every *verb* can be an icon plus a key.

### Northgard (Shiro, 2018). A conventional counterexample.
- [src] It uses a classic top bar of resources with growth rates, and a build menu on the right. ([gamepedia](https://northgard.gamepedia.com/Production))
  interfaceingame.com catalogues about 24 distinct screens for it, including create game, build, skill tree,
  victory conditions and leaderboard. ([interfaceingame](https://interfaceingame.com/games/northgard/))
- [src] Reviews call the UI "pretty minuscule" and the menus "a little fiddly". An early-access review asked for an
  advisor to warn about food shortages. ([PlayStation Lifestyle](https://www.playstationlifestyle.net/2019/10/02/northgard-review-winter-coming-ps4/), [Gaming Nexus](https://gamingnexus.com/Article/5544/Northgard))
- **Lesson:** an economy with many resources forces panels. Warhost's single currency is what makes a panel-less
  HUD possible, so protect it.

### Songs of Conquest (Lavapotion, 2024). A pixel art counterexample.
- [src] It uses 2D pixel sprites under 3D lighting and inherits HoMM's interface lineage, with framed city and
  army screens. ([foro3d](https://foro3d.com/en/2026/mayo/songs-of-conquest-el-pixel-art-25d-que-moderniza-los-90-en-unity.html), [Menu analysis PDF](https://maimichael.github.io/files/Menu%20Analysis_%20Songs%20of%20Conquest.pdf))
- [obs] Its adventure map is beautiful *because* the ornate frames are pushed to the screen edges and modal screens.
- **Lesson:** ornate frames are fine on modal, out-of-play screens such as the lobby, the end screen and the war
  table. They should not sit over live play.

### Against the Storm (Eremite). A warning about over-correcting.
- [src] Eremite replaced a "patchwork" UI with one that was "more minimalistic and toned down". It "met with mixed
  responses". The later Rationing Update "brought back an improved and embellished UI", because "many of you didn't
  like the blue-ish, minimalistic design". ([hotfix post](https://eremitegames.com/interface-hotfix-we-hear-you/), [Rationing update](https://www.moddb.com/news/rationing-update-is-here))
- **Lesson:** "sits back" does not mean flat or generic. Keep the character in the *glyphs, colour and motion*
  (woodcut icons, heraldry, parchment ink) while removing the *containers*.

### Diplomacy is Not an Option (Door 407)
- [src] Its UI has "a lot going on", with notifications plus current-options and core menus.
  ([TechRaptor](https://techraptor.net/gaming/guides/diplomacy-is-not-option-guide-for-beginners))
  It is "old-school", and new players find it frustrating. ([GameGrin](https://www.gamegrin.com/reviews/diplomacy-is-not-an-option-review/))
- **Lesson:** horde-scale battles do not need a horde-scale HUD. Unit count is readable from the crowd itself.

### Totally Accurate Battle Simulator (Landfall)
- [obs] In the placement phase, a budget readout sits top-centre and the unit roster is a strip of portraits at the
  bottom. In the battle phase the HUD disappears almost entirely. [src] The early grid placement was criticised
  because there was "no actual way of seeing where the units are going to end up". ([Steam pre-alpha thread](https://steamcommunity.com/app/527140/discussions/0/350542050094487243))
- **Lesson:** once your orders are given, get out of the way of the spectacle. Always preview placement in the world.

### Foxhole (Siege Camp; about 100 players per side)
- [src] The UI is "highly utilitarian that fits the bleak mood", and it "must support a medium to high density of
  information". A sleeker concept "ended up feeling too 'sleek'". ([Devblog 47](https://www.foxholegame.com/post/devblog-47))
- [src] Recon is a *map intel* system, and the map is the main place to coordinate. Callouts let players mark
  "Enemies sighted" on the map. ([Devblog 34](https://www.foxholegame.com/post/devblog-34), [Devblog 18](https://www.foxholegame.com/post/devblog-18))
- [obs] There is no persistent minimap. A full-screen map is opened on a key.
- **Lesson:** at scale, a *summoned full-screen map* beats a permanent minimap, and pinging places beats a text log.

### generals.io and territorial.io (browser .io strategy)
- [src] generals.io has a leaderboard (army and land per player) that you can "click to minimize", and it
  "defaults to minimized on mobile". "Dead players are now shown in order of death." Team boards auto-collapse a few
  seconds after the start. Sounds play for captures and surrenders. "Anonymous users must pick a username after
  playing 5 games." ([generals.io versions](https://generals.io/versions))
- [src] territorial.io shows your balance at the top *and* "on the map near usernames". A percentage bar sets how
  much of your balance goes into an attack. ([itch tutorial](https://kavya78.itch.io/territorialio/devlog/372910/territorialio-tutorial))
- **Lesson:** in a free-for-all with many players, the board is the scoreboard. Numbers sit on territory, and the
  side list is collapsible and short. Delay account friction until after the player is hooked.

### Tetris 99 (adjacent: 99-player standings)
- [src] "Your own Matrix is surrounded by miniature versions of your opponents' live screens." Targeting modes
  (Badges, KOs, Attackers, Random) turn the "who to hit" choice into one switch. Reviewers praised it, though the
  mechanics are "not explained". ([Shacknews](https://shacknews.com/article/110011/tetris-99-controls-how-to-play-and-strategy), [Siliconera](https://www.siliconera.com/always-remember-to-choose-your-targets-in-tetris-99/))
- **Lesson:** you can show 20 opponents as a field of tiny tokens instead of a ranked table. The ranked table is
  only needed on demand.

### Tooth and Tail (Pocketwatch)
- [src] It is an "Arcade RTS" built to "get rid of the burdensome interface design that has become synonymous with
  the genre", and plays better on a controller than with mouse and keyboard. ([Game Developer](https://gamedeveloper.com/design/crafting-i-tooth-tail-i-a-gamepad-rts-that-aims-to-i-hearthstone-starcraft-i-), [PC Gamer](https://www.pcgamer.com/uk/tooth-and-tail-review))
- [obs] The commander carries a banner and *is* the selection and rally point. The unit roster is a small radial
  near the commander, not a panel.

### Framework and research
- [src] "Beyond the HUD" (Fagerholt and Lorentzon, Chalmers 2009) sorts UI into four kinds: **diegetic** (in the
  fiction and in the space), **spatial** (in the space, not the fiction, such as outlines and rings), **meta** (in
  the fiction, not the space, such as screen blood) and **non-diegetic** (the classic HUD). ([thesis](https://publications.lib.chalmers.se/records/fulltext/111921.pdf))
- [src] Peacocke et al. 2018 compared diegetic and HUD displays empirically. For ammo, a diegetic or spatial
  display gave the best performance. For health, "players performed significantly better with a HUD". ([York U](https://www.yorku.ca/mack/ec2018.html))
  **Implication:** the one number you budget against constantly, which is Gold, keeps a small non-diegetic readout.
  Everything situational goes spatial or diegetic.

### Onboarding references
- [src] .io games: "1 click to go straight into the gameplay. There is no tutorial or account creation."
  ([Megacool](https://megacool.medal.tv/blog/9-growth-hacks-from-viral-hit-game-agar-io/)) In slither.io you are "in
  a real match with real players within two seconds". ([dinogame](https://dinogame.gg/blog/why-is-slither-io-so-popular/))
- [src] Jackbox: "Go to Jackbox.tv, enter the 4-letter room code… enter your player name, hit play." The player's
  name and a random avatar "pop up on the host's main screen", which confirms the join. A QR code pre-fills the
  code. ([Jackbox support](https://support.jackboxgames.com/hc/en-us/articles/15794759479959-How-do-I-join-a-game), [Built In](https://builtin.com/articles/jackbox-games-design-party-pack))
- [src] Kingdoms and Castles teaches with no tutorial. It starts with only two problems, gives each building one
  obvious purpose, gates options by resource, makes logistics visible and delays threats.
  ([Game Developer](https://www.gamedeveloper.com/design/teaching-players-without-tutorials-in-i-kingdoms-and-castles-i-))

### Pixel font and integer scale
- [src] Godot recommends a 640×360 base because it maps cleanly to 720p, 1080p, 1440p and 4K. Draw "100% pixel art
  including all UI" into the low-res viewport so that the UI shares the world's pixel grid.
  ([itch: Godot 4.4 pixel settings](https://itch.io/blog/806788/godot-44-settings-for-pixel-art))
  The Defold advice is the same: author the GUI at native resolution and scale by a whole number. ([Defold forum](https://forum.defold.com/t/gui-for-pixel-art-games-heres-how/77704))
- [src] Bitmap fonts only look right at whole-number scales. ([gamedev.net](https://gamedev.net/forums/topic/719580-ui-scaling-problem/5472779/))
- [src] Gelatin Mono uses a 5×7 glyph with a 2 px descender and a 10 px line, plus one extra antialias grey.
  ([Loren Schmidt](https://lorenschmidt.itch.io/gelatin-mono))
- **Measured from `client/public/fonts/GelatinMonoTTF.ttf`:** unitsPerEm = 1024, and 1 font pixel = 64 units. That
  gives an advance of 384 (6 px), a cap height of 448 (7 px) and a descender of −128 (2 px). **The only correct
  render size is 16 px em at 1×** (32 px em for the 2× display size). Other sizes land on half-pixels.
  `mockups/src.html` uses `font-size:8px` for `.t8`, which is half the native size, so re-check that mockup.
  At 1× the 640 px buffer fits **106 characters** per line.

---

## 2. Recurring patterns

1. **Remove containers, keep glyphs.** Every receding example draws text and icons straight onto the world
   (Dorfromantik, Thronefall, Tiny Glade, Bad North). The warning case is Against the Storm: the ornament was
   removed along with the frames and players revolted. Keep the heraldry, woodcut icons and ink colours, and drop
   the boxes.
2. **Put the state on the thing.** Cost goes over the build spot (Thronefall, Kingdom). Timers go on the
   overflowing building (Mini Motorways). Quests go over the tile (Dorfromantik). Type, health and allegiance go on
   the unit banner (Total War). Intent goes on the target tile (Into the Breach). Wherever possible, the panel is
   replaced by the object it describes.
3. **Show quantity with bodies.** Squad strength is headcount (Bad North). Coins are one entity each (Kingdom).
   Use numbers only where the player does arithmetic, which in Warhost means Gold.
4. **Two corners, not six.** Minimal games keep at most two or three persistent readouts, hugging the edges
   (Dorfromantik: queue and score; Thronefall: purse and the occasional edge icon). Everything else is contextual.
5. **Context on hover or selection, gone after.** Banners and bars appear when relevant (Total War toggles; health
   only while damaged). Build outlines appear on approach (Thronefall). Tooltips are animations (Into the Breach).
6. **The card is the resource meter.** Clash Royale greys out unaffordable cards and fills a radial as elixir
   accrues. That makes a separate gold bar almost redundant.
7. **Choices are few, always visible, and previewed in the world.** Thronefall shows the outline and cost. Clash
   shows the drop zone. TABS was criticised for blind placement.
8. **Threats are edge icons that point at the source.** Thronefall's wave icons sit at the entry point. Foxhole
   uses map pings and callouts. Neither uses a text log.
9. **At scale, summon the map instead of always showing it.** Dorfromantik and Bad North have no minimap. Foxhole
   uses a full-screen map on a key. In generals.io and territorial.io the board *is* the map.
10. **Standings are short, collapsible and spatial.** generals.io minimises the leaderboard by default on mobile
    and orders dead players by death. territorial.io puts numbers on territory. Tetris 99 shows the crowd as
    tokens.
11. **Default automation, optional mastery.** Thronefall auto-attacks and abilities are ignorable. Bad North units
    fight on their own. Clash's tutorial "suggests but doesn't limit". This matches Warhost's pillar 3 one to one.
12. **The UI shares the world's pixel grid.** Draw it into the same low-res buffer at a whole-number scale. A pixel
    font has exactly one correct size.
13. **Zero-friction entry.** Getting to play takes one click (.io games). A room is a 4-letter code with visible
    join confirmation (Jackbox). An account is asked for only after N games (generals.io).

---

## 3. Warhost HUD proposal: "The Field"

### 3.0 Global rules
- **Buffer.** Render the world and all UI into one canvas at native resolution, then blit it nearest-neighbour at
  integer scale S (1080p→3, 1440p→4, 4K→6). For non-16:9 windows, make the buffer `floor(window/S)` in each axis,
  so you get more world instead of letterbox bars. The HUD **anchors to edges**, so it survives any buffer size.
- **Margins.** All HUD text sits 6 px in from the buffer edge (18 px on screen at 1080p). Stack items on a 10 px
  line grid, which is Gelatin's line height.
- **Type.** Gelatin Mono in capitals, at 16 px em (7 px caps, 6 px advance) for everything. Use 32 px em (2×) only
  for big moments (§3.6). Canvas `fillText` antialiases arbitrarily, so **pre-bake a glyph atlas** from the TTF at
  16 px with alpha quantised to {0, grey, 1}, then blit the glyphs.
- **No boxes.** Text gets a **1 px ink outline** in `--iron #14110f`, drawn in 8 directions, which reads on grass,
  mud and snow. Big 2× text also gets a 1 px drop shadow to the lower right. If a corner needs more contrast, add an
  **edge vignette**: a 2-step ordered-dither darkening of the outer 20 px at the top and bottom edges, about 25%.
  It is a gradient, not a rectangle, so no edge or frame shows.
- **Colour budget.** Use only five HUD colours: `--bone #eadfc6` for text, `--dim #8c7b66` for secondary text,
  `--gold #e0a93e` for Gold and Glory, `--blood #8e1b1b`/`--me #c0352b` for danger, and the player's team ramp.
  Any other colour comes from in-world art.
- **Icons.** Woodcut-style 8×8 glyphs (coin, crown, skull, shrine, horn, drum) and 16×16 unit busts cut from the
  unit atlas. Ornament lives *in the glyphs*. This is the Against the Storm lesson.
- **Idle fade.** Persistent readouts (gold, clock, standings, muster line) sit at 100% only while they change or
  while the cursor is within 48 px. After 4 s of no change they ease down to 70% opacity. They never go below that,
  because the gold number has to stay readable (Peacocke 2018).

### 3.1 Layout at 640×360 (1×)

```
 6px                                                                              6px
┌──────────────────────────────────────────────────────────────────────────────────────┐
│ ◉ 74  +14                       11:42                          #4 OF 20   ♛ 388      │ y=6
│                                 ─────── (blight fuse)          ALDRIC 412 ▲          │ y=16
│                          THE SHRINE OF ASH IS CONTESTED        MORGWEN 301           │ y=26  herald line
│                                                                                      │
│      ◄ (edge pip: keep attacked)                                                     │
│                         [world: banners, pennants, drum strip over the fight]        │
│                                                                                      │
│                                                                                      │
│ ·  ·    (ghost minimap,                                                              │
│  ·  ·    no frame, 96×54)                                                            │
│ ·⌜  ⌝·                1    2    3    4    5    6    7    8                           │
│  ⌞  ⌟ ·            [bust][bust][bust][bust][bust][bust][bust][bust]   MARCH HOLD RAID│ y≈330
│                      20   35   60   25   80   90   70   30           Q    W    E     │ y=348
└──────────────────────────────────────────────────────────────────────────────────────┘
```

### 3.2 Persistent elements (always on, frameless)

| # | Element | Position (1× px) | Drawn as | Behaviour |
|---|---|---|---|---|
| 1 | **Gold** | top-left (6,6) | 8×8 coin glyph, number in gold, `+14` in dim beside it | When income ticks, the number ticks up and a 1 px coin hops on the glyph. When spending, coins fly from the counter to the card you clicked (Thronefall/Kingdom idiom). Diegetic twin: a visible coin pile in the keep courtyard that grows in 3 states. |
| 2 | **Clock** | top-centre, y=6 | `11:42` in bone, nothing else | Before 9:00 the only Blight readout is a 1 px "fuse" line under the clock that burns shorter. At 9:00 the text turns `BLIGHT 0:58` in blood and pulses once per 10 s. Under 60 s remaining, the clock turns gold. |
| 3 | **Standing** | top-right, right-aligned | `#4 OF 20` and a crown glyph with your Glory | Always shown. Below it, the **two players nearest you in rank** (the one above and the one below) appear in their team colour with Glory. Those are the only rivals that matter moment to moment, which is the generals.io collapsed-board idea. When a rank changes, a ▲/▼ glyph shows for 3 s. |
| 4 | **Muster line** | bottom-centre, baseline y=348 | 8 unit **busts** (16×16, cut from the unit sprite, no card frame) standing on a 1 px ink ground line. The hotkey digit (dim) is above, the cost (gold) below. | Affordable: full colour. Unaffordable: desaturated, with the colour **rising from the feet up** as gold accrues (a vertical version of Clash's radial fill). When a card becomes affordable it **hops 2 px once**. On cooldown or capped: a dim bust with a ticking dither. Hover lifts it 3 px and shows the name and role on one line above (`KNIGHTS  ·  BEATS CROSSBOWS · FEARS SPEARS`). After 600 ms of hover, a 32×24 looping vignette plays above it showing the unit beating its prey (the Into the Breach idea). |
| 5 | **Ghost minimap** | bottom-left (6, 300), 96×54 | **No frame.** The map silhouette is drawn as ink linework at 35% over the world, with keeps as 2×2 heraldic dots, shrines as glyphs and your warbands as team-colour pixels. The camera view is shown as **4 corner ticks**, not a rectangle. The Blight is a dithered blood ring closing in. | Brightens to 100% on hover and is clickable to jump. See §3.5 for why it stays. You can toggle it off in settings for the full Dorfromantik look. |

**What is deliberately gone:** the selection panel, the boxed scoreboard, card frames, the clock box, the panel
behind gold and the minimap frame. The DESIGN.md pillar 4 list is still met: gold, muster bar, orders, minimap and
scoreboard are all present, but none of them is boxed.

### 3.3 In-world and diegetic elements (always on, part of the art)

| Element | Drawn as | Carries |
|---|---|---|
| **Keep banner** | A tall flag on each keep in the owner's heraldry. The owner's name is drawn in Gelatin on a pennant tail *only* when on screen and zoomed in, or on hover. | Ownership and identity. The **leader's** keep flies a gold crown finial, and the top 3 get gold, silver and bronze finials. That puts the standings on the map, the territorial.io and Tetris 99 lesson. |
| **Keep damage** | Three art states: clean, cracked and smoking, then burning and breached. | Keep HP. A thin lazy-drain bar appears over the gate **only while under attack** or when hovered. |
| **Warband pennant** | Each warband's standard bearer carries a 6×8 pennant in team colours, with the card's 5×5 class glyph (spear, crossbow, horse and so on) on it. | Type and allegiance, the Total War banner reduced to a sprite. Strength is shown by **headcount**, as in Bad North. A 1 px lazy-drain bar under the pennant shows only while the warband is selected or took damage in the last 3 s. |
| **Stance on the flag** | The pennant changes pose: March streams forward, Hold is planted with a ring of stakes at its feet, Raid has a torch tied to the pole. | Stance, readable for your units *and the enemy's*, with no extra UI. |
| **Rally banner** | When planted it is a real flag sprite, as in the concept art. The order path is a dotted line in team colour, and it is shown only for selected warbands, or for 2 s after a new order. | Orders. The keep's **default banner** is always visible and always yours. |
| **Shrines** | A pillar whose flame takes the holder's colour. A contest is two colours flickering, and capture progress is drawn as a ring of 8 braziers lighting up around it. | Objective state, the Mini Motorways "timer on the thing" idea. |
| **Mines and villages** | They hoist your colour when held. A floating `+3` coin pops on each income tick, but **only for yours**, and only when on screen. | Economy. |
| **Blight** | Ash fog and dead grass creeping in from the edge, with embers. | Its position, without needing the clock. |
| **Glory pop** | When a warband dies, `+12` in gold with a crown glyph rises from the fallen pennant for 1 s. You only see it for your own gains. | Feedback for score. |

### 3.4 Contextual elements (appear only when relevant)

| Trigger | Element | Position | Drawn as |
|---|---|---|---|
| Warband(s) selected | **Selection mark** | in-world | A 1 px dotted ellipse in team colour under each squad, and the pennant glyph brightens. No box marquee after release. While dragging, the marquee is shown as 4 corner ticks. |
| Warband(s) selected | **Stance verbs** | bottom-right, on the muster baseline | `MARCH  HOLD  RAID` with `Q W E` in dim beneath. The current stance is bone with a 1 px underline, and the others are dim. The verbs fade in over 120 ms and fade out on deselect. The muster line stays put. |
| Warband(s) selected | **Selection caption** | above the selected group, in-world | One line, such as `LEVY SPEARS ×2`. The count appears only when you have more than one. Health is not shown in the caption; it is read from headcount and the pennant bar. |
| Cursor over the ground with a selection | **Cursor banner** | at the cursor | The cursor becomes a tiny flag in the stance's pose. Right-click plants it, which is the "you can always tell what a click does" rule. |
| Hover over an enemy warband or keep | **Name tag** | 4 px above the pennant or keep banner | The owner's name in their colour and the unit type in dim, plus `×3 VS YOU` if they counter your selection. |
| Hover over a muster bust | **Card detail** | above the bust | The name and counters on one line, then the vignette after 600 ms (see §3.2). |
| Camera over your fight | **Drum strip** | in-world, 12 px above the warband's pennant, 4 lanes × 40 px tall | **No box.** There are four 1 px dotted rails. Notes are 6×6 drum glyphs falling toward a hit line drawn *as the pennant's crossbar*. Fervour fills as **flames climbing the pole**. Lane keys `A S D F` show under the rails for the first 3 drum calls of a player's life, then never again. It fades out 1 s after the camera leaves. Pre-strip prompt: the drum glyph pulses on the pennant of any of your fights that is on screen. |
| Your thing is threatened off-screen | **Edge pip** | screen edge, on the line from the screen centre to the event | An 8×8 glyph (horn for your keep under attack, skull for a warband lost, shrine) in blood or gold, with a 1 px arrow pointing to the event. It pulses three times and then stays dim until the situation resolves. Click it, or tap Space, to jump there. At most 3 pips; the oldest one is dropped. |
| Unaffordable click | **Purse shake** | gold readout | The number shakes 2 px and flashes blood once. There is no toast. |

### 3.5 Minimap: keep a ghost one, add a summoned war table
- **Why keep one** when Dorfromantik and Bad North have none: Warhost has 20 rivals, a closing Blight, shrines on a
  timer and a map larger than one screen. Those games are single-screen and solo. With 20 players, spatial
  awareness *is* the standings, and both .io references and Foxhole put the map at the centre.
- **Why not framed:** the ghost style (ink linework at 35%, corner ticks for the view, no frame) gives the
  information while letting the world show through.
- **War table (hold `SPACE`).** The world dims to 40% and sepia. A full-screen parchment map fades in, drawn as
  a hand-inked campaign map, with every keep's heraldry, its Glory written beside it in ink, shrine owners, the
  Blight line and your warbands as tiny painted figures. On the right edge is the **full 20-player ledger**:
  rank, heraldry swatch, name and Glory, with fallen lords struck through and ordered by when they fell, as in
  generals.io. Release to return. Tap `SPACE` (without holding) to jump to the newest edge pip. It is modal and
  short-lived, so ornament is allowed here (the Songs of Conquest lesson).
- **Lock to warband:** `Tab` cycles warbands, as in DESIGN.md. Double-tap `Tab` to centre the camera on one.

### 3.6 Notification and event design (three tiers, no log)
1. **Personal and urgent**: your keep is attacked or falls, or one of your warbands is wiped. You get an edge pip
   (§3.4), a distinct **horn** sound with stereo pan toward the event, and a herald line.
2. **World and objectives**: a shrine is contested or taken, the Blight advances, a keep is razed, or a new
   leader appears. You get a **herald line**: a single line of bone text centred at y=26, under the clock,
   outlined and frameless. It fades in over 150 ms, holds 2.5 s and fades out over 400 ms. **At most 1 line on
   screen**, with a queue of at most 2, and duplicates merge (`SHRINE OF ASH CONTESTED ×3`). Lines are always
   phrased as heraldry: `MORGWEN HAS RAZED ALDRIC'S KEEP`. Text naming you is in your team colour.
3. **Ambient**: kills elsewhere, income and others' musters. These appear **only in the world** (Glory pops and
   flags changing colour). They are never text.
- **Big moments at 2× type, centre screen, once each:** `THE BLIGHT RISES` at 10:00, `YOUR KEEP HAS FALLEN`, the
  ruin choice (the war table opens with free ruins glowing; click one; `RE-FOUND IN 15`), `1:00 REMAINS` and
  `VICTORY`/`DEFEAT`. The world desaturates behind the text and there is no panel.
- No chat by default in v1. If it is added, use 4 preset callouts as pings on the map (the Foxhole and Clash emote
  model).

### 3.7 The muster hand: all 8 visible, not a 4-card cycle
- Clash's 4+Next hand is excellent UI. But its cycle creates scarcity, and that is designed for a 1v1 with player-built
  decks. Warhost has a fixed set of 8 cards, plays out as rock-paper-scissors across 20 opponents, and its pillar 2
  is "every choice is a trade-off you can *see at a glance*". Hiding a counter card behind a cycle would make loss
  feel random, so **show all 8**.
- To make 8 feel as light as 4, drop the card frames (bare busts on a ground line, 8×22 px pitch, about 180 px
  wide in total). Use the affordability fill and the single hop as the only animation. Hotkeys 1–8 are dim. Left-click
  musters the warband to the keep's default banner. **Drag a bust onto the ground** (Clash's drag-to-deploy) to
  muster *and* plant that warband's first banner in one motion, with the walking path previewed as dotted.
- Keep upgrades are not on the HUD. Click your keep and three upgrade glyphs appear *on the keep* in the world, with
  coin-slot costs above them as in Thronefall.

### 3.8 Lobby flow (target: from URL to playing in under 30 s)
1. **Landing** (`warhost.gg`): a full-bleed live view of the map, slowly panning over a bot battle. In 2× type it
   says `WARHOST`. Below that is one field, `NAME` (prefilled with a random title such as `SIR ODO THE DAMP`, which
   can be edited), and two words: `PLAY` (quick-join a public room) and `ENTER CODE`. There is no account and no
   settings screen. generals.io asks for a username only after 5 games, and Warhost should never ask for an account.
2. **Join by link:** `warhost.gg/ABCD` drops you straight into room ABCD with your saved name. The host's lobby
   shows the code in 2× type plus a QR code (the Jackbox model) and a `COPY LINK` word.
3. **The lobby *is* the map.** The 20 keep slots show as empty ruins. When someone joins, their heraldry banner
   **pops onto a slot** with a horn note, the Jackbox "name pops up" confirmation. Players can click their own
   banner to cycle the heraldry pattern. **Colour plus pattern** keeps 20 players distinguishable for colour-blind
   players, because 20 hues alone cannot be told apart.
4. **Warm-up while waiting.** Every joined player already controls their keep in a sandbox with a 200-gold stipend
   and a training dummy camp. They can muster and plant banners while the host waits. Nothing here counts. This
   teaches the two core verbs before the match starts (§3.9).
5. **Host** sees `START` (2×), `FILL WITH BOTS` and `MATCH 12/15 MIN`, nothing else. On start there is a 5 s
   countdown in 2× type, the sandbox units dissolve, keeps are reshuffled to random slots and the camera pans to
   your keep.
6. **Reconnect:** a token in localStorage restores your seat, with the herald line `ODO RETURNS`.

### 3.9 Onboarding: able to play in 30 s, good in 3 matches
The principles come from the evidence: start with few problems (Kingdoms and Castles), automate the default
(Thronefall and Bad North), suggest without restricting (Clash), show rather than describe (Into the Breach), and
avoid the fully wordless trap (Kingdom).
- **0–5 s:** income is high, so the cheapest bust (Levy Spears) is affordable at once and **hops**. A world-anchored
  prompt in bone next to it says `CLICK TO MUSTER`. That is the only text on screen.
- **5–15 s:** soldiers march out of the keep to the default banner. A prompt by the cursor says `RIGHT-CLICK THE
  GROUND TO MOVE YOUR BANNER`, and the cursor already shows the little flag.
- **15–30 s:** once they reach a mine or a dummy camp, they fight on their own. When the camera is over the fight,
  the drum glyph pulses and the prompt says `PRESS A S D F TO DRUM — OPTIONAL`.
- **Rules:** each prompt is one line, sits next to the thing it refers to, disappears on the first success and is
  remembered per browser so it never returns. There are no modal tutorials and no pauses. A player who ignores
  every prompt still plays, because the default banner and auto-fight carry them.
- **Teaching layers per match** (Thronefall-style complexity added later): the first match surfaces stances only
  after your first two musters (`Q W E` appear on first selection). Counters are taught by the hover vignette and
  by the `×3 VS YOU` name-tag hint. Keep upgrades are taught when your gold first exceeds 150, with a pulse on
  your keep.
- **Death is a lesson, not a wait.** The 15 s flee is spent on the war table, so the player sees the whole map and
  standings and chooses a ruin.
- **End screen:** your rank in 2×, the top 3 heraldry on a podium and one stat line (`BEST FIGHT: +84 GLORY AT
  SHRINE OF ASH`). Then `AGAIN` returns everyone to the same lobby with the same code.

### 3.10 Things to prototype and kill if they fail
- Ghost minimap against no minimap plus war table only. A/B it with 5 testers, and measure "did you notice your
  keep was attacked" and "could you name the leader".
- Whether the 70% idle fade hurts the gold read. If testers check gold by hovering, keep gold at 100% always.
- Herald-line volume at 20 players: if lines queue past 2 more than once a minute, demote shrine events to
  world-only.
- The outline against the vignette on the snow biome (`ashen-winter`): bone text on snow might need an ink
  outline 2 px thick at 2× only.
