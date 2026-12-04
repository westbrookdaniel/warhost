# Units research: readability, squads, team colour, animation, AI sprite pipeline

Research date: 2026-12-04. Scope: the unit layer of Warhost (DESIGN.md: 640×360 buffer, 16 px grid, 20 players,
~60 sprites each, squads of 4–12, magenta team ramp).

**Source tags.** **[P]** means primary: the developer's own words or official notes. **[S]** means secondary
press quoting developers. **[C]** means community reverse-engineering or forum posts. **[M]** means from memory or
general knowledge with no source fetched this session; treat these as plausible but unverified. Several official
pages (totalwar.com, Medium, the fandom wiki) refused automated fetches, so a few claims sit at [S] or [C] when a
primary source probably exists.

**The two reference images, measured at native 640×360.**
- `art/concepts/old-world-green-3x.png` (liked). Infantry bodies are about 14–16 px tall and 7–9 px wide, and a spear
  tip adds about 4 px. Riders are about 18 px tall and 16 px wide. Ogres are about 20 px tall and 22 px wide, roughly
  2× the infantry bulk. Each sprite has a 1 px near-black outline, steel-grey caps and tan/brown clothes. Team colour
  is only a **small shield or tabard patch (~10–15 % of a sprite's pixels)**. Squads stand in loose 2–3 rank blocks
  with a banner bearer beside them. One corpse lies flat and reads clearly. **The weakness is the central melee.**
  Red and blue soldiers interpenetrate, and because everyone shares the same dark outline, grey helmet and tan
  clothes, the fight reads as one dark mass. You can only tell sides apart from a few shield pixels. That is the
  classic blob problem, and it already shows in the concept we like.
- `art/tools/.work/units-3x.png` (current, weaker). This is an AI sheet of 8 units × 4 facings × 6 phases. In it,
  helmet shape and body proportions drift between cells, attack frames change pose language from row to row, and
  deaths are different blobs per facing. Magenta coverage swings from almost none (levy east/north) to most of the
  sprite (wizard, rat-catcher). The silhouettes are thinner than the concept's and lack the concept's chunky
  head-to-body ratio. Weapons are 1 px lines that disappear at 1×.

---

## 1. Findings per game

### Warcraft II / Warcraft III (Blizzard)
- **WC3: the scale was exaggerated deliberately for the top-down camera.** Samwise Didier: "We scaled the characters
  back up and made them bigger and bulkier so they read from that top-down camera." An earlier realistic-scale build
  "made everything in the game much smaller". [S] [Game Informer, How Blizzard has reforged WC3](https://www.gameinformer.com/2018/11/02/how-blizzard-has-reforged-warcraft-iii)
- Pete Stilwell (Reforged): "For RTS you want things to be a little bit overbuilt and easier to read from the top
  down." [S] same source. Reforged kept the "imposing shoulder pads, towering war mauls" [P] [Blizzard, Tales from the Smithy: Humans](https://news.blizzard.com/en-us/article/23150108/tales-from-the-smithy-reforging-the-humans).
- **Team colour at 24 players.** Patch 1.29 (Feb 2018) raised lobbies to 24 players and added 12 colours: Maroon,
  Navy, Turquoise, Violet, Wheat, Peach, Mint, Lavender, Coal, Snow, Emerald, Peanut. [P via S] [PC Invasion patch notes](https://pcinvasion.com/?p=166477), [Warcraft wiki 1.29.0](https://warcraft.wiki.gg/wiki/Warcraft_III/Patch_1.29.0).
  Lesson: past ~12 players, colours become "light/dark twins" of earlier hues (Maroon/Red, Navy/Blue,
  Coal/Black, Snow/White). That works on WC3's large, chunky team-colour areas and much worse on small patches.
- WC3 also has an Ally/Enemy colour toggle (self, ally and enemy in fixed colours). [M]
- WC2 used mirrored facings: 5 drawn directions mirrored to 8 (the general retro convention per [TV Tropes: Sprite Mirroring](https://tvtropes.org/pmwiki/pmwiki.php/Main/SpriteMirroring)). [C/M]

### StarCraft: Brood War (Blizzard)
- **Team colour is a magenta index range.** Pixels with palette indices 8–15 (shown as magenta in the unit palette)
  are swapped at runtime for 8 per-player colours from `tunit.pcx`. [C] [StarEdit: Understanding StarCraft palette](https://staredit.net/377528/).
  This is the same reserved-magenta-ramp approach Warhost already uses, with an 8-step ramp where Warhost has 4.
- **Facings.** A frame set holds 17 frames covering 180°, and the other half is mirrored. [C] [StarEdit EUD docs](https://staredit.net/381029/).
  So a unit has about 32 facings for the cost of 17 drawings. This is affordable because the units were rendered from
  3D. [M]
- Remaster: "stay true to the original". Zergling hands were "just two pixels on the actual unit". [P] [Blizzard, Remastering StarCraft's Art](https://news.blizzard.com/en-us/starcraft/20695698).
  Small units carry their identity in 1–2 pixel features plus their silhouette.

### Age of Empires II (Ensemble / Forgotten Empires)
- **Sprites are renders of 3D models.** Per the openage docs, 5 directions are stored per animation and the other 3
  are generated by flipping. [C] [openage SLP docs](https://simonsan.github.io/openage-webdocs/sphinx/doc/media/slp-files.html).
  DE moved to 16 directions with no mirroring. [C] [AoE forums, SLD/directions](https://forums.ageofempires.com/t/add-age3-feature-to-use-graphic-mirroring-mode/206208).
  A forum estimate puts each DE unit at 3,000–6,000 sprites. [C]
- **8 players, plus a Friend-or-Foe mode.** DE's accessibility page lists "Unique Player Colors". When it is unchecked
  the game uses Friend or Foe colouring. It also has protan, deutan and tritan colour-blind modes. [P] [AoE II DE accessibility](https://www.ageofempires.com/age-ii-de-accessibility/).
- Corpses decay in stages (body → bones → gone), and decaying corpses act as a battle-history decal. [M]
- AoE IV: Relic said "Readability and playability are top on our list in terms of the visual direction". Players
  still complained that silhouettes in the same unit class were "too similar" (crossbow variants).
  [S] [GamePressure](https://www.gamepressure.com/newsroom/age-of-empires-4-takes-flak-for-visuals-devs-respond/z13167), [C] [AoE forum: Cho-ko-nu vs crossbow](https://forums.ageofempires.com/t/it-is-difficult-to-distinguish-cho-ko-nu-from-chinese-crossbow/175787?page=2).
  Lesson: a variant that keeps its parent's silhouette is unreadable at RTS zoom.

### Total War: Warhammer I–III (Creative Assembly)
- **Floating unit banners.** Banners above each unit "indicate the unit's type, strength, and allegiance". Health is
  "divided up between the remaining models", so the squad's model count is itself the health readout.
  [C] [TW:WH wiki, Units](https://totalwarwarhammer.fandom.com/wiki/Units).
- WH3 added "lazy" health bars: the damaged portion flashes, then drains. It also added 75/50/25 % tick marks.
  [P] [Total War: WH3 QoL post](https://www.totalwar.com/?p=16273) (summarised in [ProGameGuides](https://progameguides.com/total-war-warhammer-iii/total-war-warhammer-3-will-include-a-host-of-quality-of-life-improvements/)).
- **Melee clarity comes from matched combat.** The team creates "matched fighting animations between specific
  entities". [S] [Game Developer: designing TW:WH2 for massive battles](https://gamedeveloper.com/design/designing-i-total-war-warhammer-ii-i-to-handle-tons-of-units-and-massive-battles).
  Fights resolve as 1v1 duels along a front, which keeps a melee from reading as an undifferentiated blob.
- Morale states (wavering, broken, routing) show on the banner, and routing soldiers physically turn and run, so
  motion itself carries the state. [M]
- Players regard the unit cards as poor ("generally regarded as freaking horrible"). [C] Steam workshop.

### Company of Heroes (Relic): the squad model
- The squad is the unit. Its health bar is the total HP pool, so "every model on 40hp" can show half a bar with all
  4 models alive. [C] [coh2.org](https://coh2.org/topic/46462/suppression-indicator).
  The visible model count does most of the work.
- Suppression and pinned states show as an icon or bar state plus prone and crawling animations. Players asked for
  a suppression strip over the health bar. [C] same thread. The lesson: show state through animation first and add
  UI only as a backup. [M]

### Bad North (Plausible Concept)
- The team called readability the art's central principle: the strategy runs on a hidden simulation, and "It's also
  really important that the sound design complements and enhances the readability". [S] [Nintendo UK interview](https://www.nintendo.co.uk/News/2018/April/Interview-Taking-on-hordes-of-invading-Vikings-in-Bad-North-1368315.html),
  [Gaming Audio News](https://gamingaudionews.com/2018/04/26/bad-norths-developers-talk-about-inspiration-behind-audio-and-gameplay/)
  ("you should be able to close your eyes and still understand what is going on").
- Each squad is a commander plus about 9 soldiers acting individually, which gives "patterns of behaviour that you're
  not fully in control of". [S] [Nintendo Life](https://www.nintendolife.com/news/2018/05/feature_battling_the_viking_horde_with_bad_north_dev_plausible_concept).
- Faceless, near-monochrome soldiers read by weapon shape (spear, bow, sword-and-shield) and squad banner colour.
  Blood spatter stays on the white/green islands as permanent history, and soldiers are knocked off cliffs. [M]

### Thronefall (Grizzly Games)
- "The silhouette of objects is the element that communicates the most information to players". The team added
  outlines to objects and "took great care to make things as distinguishable from each other as we could". They used
  "a very limited color palette" and admitted "some room for improvement when it comes to the different units".
  [P/S] [Game Developer interview](https://gamedeveloper.com/design/mastering-minimalism-and-layering-complexity-with-strategy-game-thronefall).

### Wargroove (Chucklefish): the closest analogue for pixel art and palette swaps
- Every unit is drawn in the "red team" palette, which has a faction colour range, a skin-tone range and a fixed
  range. A build step converts the art to greyscale index images, and a shader looks up "the corresponding colour on
  the palette image, adjusting for the current palette swap parameters". They were investigating colour-blind
  palettes. [P] [Wargroove blog: Palette Swapping](https://wargroove.com/blog/page/15/).
- **Cost warning.** "15,000 or something like that" frames (the IGF entry says 30,000+ stills, hand-drawn, 3+ years).
  Pixel art "requires so many hand-drawn frames of animation that it can be very slow and very expensive". Factions
  "needed to be entirely reanimated", and the team had to check that "all the units look good on all the different
  colors". [S] [Game Developer: Wargroove design choices](https://gamedeveloper.com/design/an-inside-look-at-i-wargroove-s-i-wicked-design-choices),
  [IGF](https://igf.com/wargroove). The team used Aseprite and loaded .ase files directly.
- Units face left or right only (side view), and most of each unit's frame budget goes on idle and attack. [M]

### Kingdom / Kingdom Two Crowns (Noio, Raw Fury)
- Pixel art chosen as "the shortest possible path between sketch/production/in-engine". The style is
  "impressionist": viewers "fill in the details with their imagination". [S] [Game Developer](https://gamedeveloper.com/design/-i-kingdom-two-crowns-i-and-the-practical-intersection-of-pixel-art-and-roguelike-design).
- Side-only facing. Squads of archers and knights read by group motion and by the single gold-crowned leader. [M]

### Songs of Conquest (Lavapotion)
- All pixel art was made in Aseprite (tiles in PyxelEdit), shown as 2D sprites lit dynamically in a 3D scene.
  [S] [80.lv](https://80.lv/articles/mixing-2d-billboards-and-3d-environments-in-a-game/).
- Battle stacks show as 1 to a few sprites plus a number badge, so the count is the health readout. [M]

### They Are Billions (Numantian)
- The custom engine can handle "20,000 infected units in real time". [S] [DualShockers](https://www.dualshockers.com/steampunk-zombie-rts-they-are-billions-2017/).
  Enemy readability comes from mass and colour (sickly greens against player steel). Individual zombies are
  deliberately low-information, and only special infected get distinct large silhouettes. [M]

### Dead Cells (Motion Twin): the 3D-to-pixel pipeline
- 3D models are rendered to 2D sprites with a homebrew tool. Thomas Vasseur says they "had to find a pipeline that
  could give us great looking pixel art" without hand-drawing every retake, and that it saved "hundreds of hours".
  [P via S] [80.lv case study](https://80.lv/articles/case-study-dead-cells-character-art-pipeline/?amp=1).

### Clash Royale, Northgard, Mini Warfare, Diplomacy is Not an Option
- No primary art or readability sources were found this session. From general knowledge [M]: Clash Royale uses
  exaggerated size classes (Skeleton ≪ Knight ≪ Giant), with one weapon prop per unit and a team side marked by
  red/blue plus a coloured base ring and health bars that appear only when damaged. Northgard uses clan colour on
  banners and roofs, with small, fairly uniform warriors. DiNaO renders thousands of instanced 3D units with health
  shown on hover.
  The nearest primary source is Supercell's Brawl Stars GDC material, which stresses that silhouette and "instant
  readability" are vital in fast action. [S] [GDC schedule](https://schedule.gdconf.com/session/recent-bets-outcomes-from-supercells-clash-royale/917002).

### Game feel ("juice")
- Vlambeer, "The Art of Screenshake" (2013): 30 small tweaks. They include screenshake, a "33% chance of enemies
  exploding harmlessly on death", hit pause (~20 ms), knockback, muzzle flash and permanence (corpses and shells stay).
  [S] [Game Developer](https://gamedeveloper.com/design/vlambeer-co-founder-shares-advice-on-building-better-action-games),
  [wikidocs hit-stop article](https://wikidocs.net/461505), [talk video](https://www.youtube.com/watch?v=AJdEqssNZ-U).

### Many-player colour, beyond games
- Kelly (1965), "Twenty-Two Colors of Maximum Contrast", ordered so the first N colours are the best N-colour set.
  The first two are white and black. [P] [NIST](https://www.nist.gov/publications/determination-color-maximum-contrast),
  [Polychrome kelly.colors](https://search.r-project.org/CRAN/refmans/Polychrome/html/palettes.html).
  Even an expert set tops out at about 20 colours, and that assumes large flat swatches, not 3-pixel patches on a
  moving sprite.
- .io games with many players (agar.io, diep.io) solve identity with **relative colour**: you are always one fixed
  colour, enemies another, plus name labels. Absolute per-player colour is never relied on past about 8 players. [M]

### AI tooling for frame-consistent sprites
- **PixelLab** offers endpoints `create-character-with-4-directions` / `-8-directions`, `generate-8-rotations-v3`,
  `rotate`, `animate-with-skeleton(-v3)` + `estimate-skeleton`, `animate-with-text-v3`, `interpolation-v2`,
  `edit-animation-v2`, `inpaint-v3`, `reduce-colors`, animation `mirror`, and export to spritesheet or .aseprite.
  [P] [PixelLab API llms.txt](https://api.pixellab.ai/v2/llms.txt). The skeleton animation endpoint supports
  "init images and forced palettes and inpainting" at up to 128×128, for about $0.014–0.016 per call.
  [P] [PixelLab API](https://pixellab.ai/pixellab-api).
- **Retro Diffusion RD Animation**: "Four Angle Walking" is 48×48 only, 4 rows × 4 frames (back, right, front, left).
  "Small Sprites" are 32×32 only. It takes one optional reference image, but "image references are not used as
  direct initial images". [P] [Scenario: RD essentials](https://help.scenario.com/en/articles/retro-diffusion-models-the-essentials/),
  [Replicate rd-animation](https://replicate.com/retro-diffusion/rd-animation/readme).
  Its fixed sizes don't match Warhost's 14–24 px, and the reference doesn't lock the design.
- **3D route**: Tripo/Meshy model → Mixamo auto-rig → Blender orthographic render → pixelate. Several open tools
  exist (mixamo-to-2d, Blender sprite-sheet add-ons). [C] [r/aigamedev pipeline thread](https://nyc1.lr.ggtyler.dev/r/aigamedev/comments/1kie75h/pipeline_to_create_2d_walking_animation_sprite),
  [alexferl/mixamo-to-2d](https://awesome.ecosyste.ms/projects/github.com%2Falexferl%2Fmixamo-to-2d).
  A tutorial warns that generating animations a frame set at a time makes sprites "vary significantly".
  [C] [tawusgames tutorial](https://tawusgames.itch.io/ai-gen-sprite-tutorial).
- Research: "Sprite Sheet Diffusion" (Hsieh et al., arXiv 2412.03685) names consistency of "design, proportions and
  style" across frames as the core unsolved problem. [P] [arXiv](https://arxiv.org/abs/2412.03685v2).
- Our own evidence is `units-3x.png`. Asking one image call for an 18-cell sheet gives the drift listed at the top of
  this document. That matches the community reports.

---

## 2. Recurring patterns

1. **Exaggerate for the camera.** Bulky bodies, oversized heads, helmets and weapons, and props wider than anatomy
   allows (WC3, Clash). At 14 px, *one* prop silhouette per unit type carries its identity: a spear above the head,
   a horizontal crossbow bar, a horse's width, a pointed hat.
2. **Size class first, silhouette second, colour third, detail never.** Every readable roster separates types by
   footprint and height before anything else (Clash, SC, TW). Variants that share a parent's silhouette fail
   (AoE IV crossbows).
3. **Outline plus a limited palette** (Thronefall, our concept). A dark 1 px outline is what makes sprites pop off
   soft terrain. It is also what welds a melee into a blob, so the outline needs relief in a melee (see §3).
4. **Team colour is a reserved index range swapped at runtime** (SC magenta 8–15, Wargroove's red-team range). This
   is universal and cheap, and the team-colour area must be *big*.
5. **Past about 8–12 players, absolute colour stops working.** Games add light/dark twins (WC3 24) or switch to
   relative colour (AoE2 Friend-or-Foe, .io games). Nobody relies on 20 distinguishable hues on small patches.
6. **Squads show health by headcount.** TW and CoH bars are a supplement. Morale shows through *motion* (routing,
   cowering), and UI comes second.
7. **Melee reads because it is structured.** TW uses matched 1v1 duels along a front, Bad North uses lines meeting
   at a shore, and Wargroove uses one-on-one cut-ins. Unstructured interpenetration reads as soup.
8. **Facings get cut by mirroring.** Draw 5 of 8 (WC2, AoE2) or 17 of 32 (SC). Side-only games (Wargroove,
   Kingdom) draw one and flip. Many directions are affordable only when frames are rendered from 3D.
9. **Permanence and feedback make combat feel good.** Corpses and blood that persist, a hit flash, knockback, and
   sound that stands in for vision (Bad North). Hit pause and shake are single-player tools and need to stay local
   in a 20-player RTS.
10. **Hand pixel animation is the most expensive asset class** (Wargroove: 15–30k frames, 3 years, full reanimation
    per faction). Every studio without a large art team rendered from 3D (AoE2, Dead Cells) or kept frame counts tiny.

---

## 3. Recommendations for Warhost

### 3.1 Size classes (native px at 640×360, standing pose)
| Class | Units | Body H × W | With prop | Notes |
|---|---|---|---|---|
| Small | Rat-catchers, Flagellants | 12–13 × 7 | 14 | Hunched; reads as "lesser". Flagellants are lanky and bare-armed |
| Infantry | Levy Spears, Crossbows | 14–15 × 8 | spear to 20 | Matches the liked concept. Head ≈ 5 px wide (chunky) |
| Hero/caster | Hedge Wizard | 16 × 8 | staff to 20 | Single sprite plus 1–2 acolytes, with an idle glow pixel |
| Mounted | Knights | 18 × 16–18 | lance to 22 | Width is the tell: horses are about 2× an infantryman's width |
| Large | Ogre Mercs | 20–22 × 20–22 | – | About 2× infantry bulk; 3 bodies per squad |
| Machine | Great Cannon | 12 × 24 (barrel) | +2 crew | Horizontal mass; crew are infantry-class |

Rule: every class differs from its neighbour by **at least 4 px in height or 6 px in width**. Keep all sprites in
cells (24×24 for infantry, 32×32 for large), with a shared feet baseline 2 px above the cell bottom.

### 3.2 Directions and frames
- **Draw 3 facings (S, E, N) and mirror E→W.** That gives 4 facings, which is what `build_art.py` already does
  (`FACING`). At 14 px the extra pixels in a diagonal are not worth doubling cost and AI drift. Add SE/NE later only
  for Knights and the Cannon, whose long bodies make diagonals obvious.
- **The squad picks one facing** from its banner heading or nearest enemy, with hysteresis of about 30°, and every
  soldier in it uses that facing. A block that faces one way reads as a regiment, as in TW.
- **Frames per facing** (12 fps for animation; the sim runs at 20 Hz):

| Anim | Frames | Notes |
|---|---|---|
| idle | 2 | 1 px breathing bob or banner flutter; desync with a random start frame |
| walk | 4 | contact A, pass, contact B, pass. Pass frames = contact + 1 px bob, so only **2 are drawn** |
| attack | 3 | anticipation (held 2 ticks), strike (1 tick), recover. Strike is the readable one: weapon at max extent |
| hit | 0 | in code: 1-frame white flash + 1 px push-back |
| death | 2 | stagger/fall + corpse. The corpse is a flat ~12×5 shape that persists |
| special | 0–2 | brace (spears), reload (crossbow), recoil (cannon) |

  That is about 9 drawn frames × 3 facings ≈ 27 cells per unit, about 220 for the 8 cards. Clash-scale frame
  economy, not Wargroove's.
- Stagger walk-frame phase per soldier, plus ±1 px position jitter (already in the design), so squads look alive
  without more frames.

### 3.3 Squad presentation
- **The headcount is the health bar.** Soldiers die visibly and leave corpses. Every squad has a **standard-bearer
  sprite** (the concept already shows one) with a large team-colour flag, 6×5 px of cloth.
- **One squad banner UI element, on demand.** Show a 12×2 px bar under a tiny sigil above the standard when the
  squad is hovered, selected, in combat or below 100 %. Use a TW-style lazy drain (the damaged chunk flashes white,
  then drains). Never show per-soldier bars.
- **Morale through motion first.** *Wavering*: the flag droops (an alternate frame) and soldiers lag their formation
  slots. *Broken*: soldiers turn their backs and run (the N facing plus a scatter offset), and the flag is gone.
  *Fervour* (drum call): the flag stands stiff, a 1 px gold glint pulses on weapons, and the drum-strip UI shows.
- **Selection** is a 1 px team-colour ellipse under each soldier of the selected squad, with no box.

### 3.4 Team colour for 20 players
- **Keep the reserved magenta ramp (SC/Wargroove method) and widen it.** Use 4 cloth tones (`3d0f3d 7a1f7a b82eb8
  f25ef2`) plus a **2-tone trim ramp** (a second reserved hue, e.g. cyan, for shield rims and flag stripes). Each
  player becomes a (primary, trim) pair.
- **Raise team-colour coverage to ≥ 20 % of a soldier's pixels** (the concept has about 10–15 %). Do it with a
  tabard plus the shield face, plus the whole flag on the standard bearer.
- **Palette: 10 primary hues × 2 trims = 20 players.** Use hues spaced through OKLab and pulled from Kelly's order,
  minus the greens and browns of the terrain and the steel greys: crimson, royal blue, mustard, violet, orange, teal,
  white, black, pink, lime. Trim is either **light (bone)** or **dark (black)**, worn on shield rim, flag stripe and
  sigil. Twin players (e.g. crimson/bone vs crimson/black) are never assigned adjacent keep slots.
- **Default view mode is relative colour, with absolute colour as an option** (AoE2 Friend-or-Foe, .io games):
  - *You* always get a reserved colour no one else uses, e.g. a gold cloth ramp.
  - The player under your cursor or in your fight gets their absolute colour, and so does the scoreboard.
  - Everyone else gets their absolute pair, darkened 10 % so your own troops always pop.
- **Heraldic sigil per player** (one of 20 simple 5×5 shapes: cross, chevron, tower, star…). It appears on the flag,
  the keep and the scoreboard, as a non-colour channel for colour-blind players. Test the 20 pairs under
  protan/deutan/tritan simulation, as AoE2 DE does.

### 3.5 Clumped melee (the blob)
- **Structure the melee in the sim.** Squads meet along a **front line** and soldiers occupy formation slots. Pair
  front-rank soldiers into **1v1 duels** (TW matched-combat lite): they stand 6–8 px apart facing each other and
  alternate attacks. Rear ranks wait, step forward when a slot frees, or shove. Never let enemy sprites overlap
  more than about 2 px.
- **Sort by y and keep a 1 px ground shadow** (a dark ellipse under the feet) so stacked bodies separate.
- **Tint the outline toward the team colour in melee only.** Use the darkest ramp step for the outline in place of
  near-black when a squad is engaged, which gives each sprite a coloured edge. Test it; drop it if it looks noisy.
- **Mute the losing side.** Broken or fleeing sprites desaturate 30 %, so the eye reads who is winning.
- Dust kicked up at the front line (a 3-frame puff, low alpha, sparse) makes the clash point readable from across
  the map.

### 3.6 Combat juice list (cheap enough to do at 1,200 entities)
1. Hit flash: the struck soldier goes pure white for 1 render frame (~33 ms at 30 fps).
2. 1 px knockback away from the attacker, returning over 3 frames.
3. Hit spark: 2–3 bone/red pixels for 3 frames at the weapon tip (pooled particles, budget ≤ 200).
4. Blood decals: a 2–4 px splat stamped into a terrain overlay at death. It fades over about 60 s and is capped per
   tile. This is the permanence rule.
5. Corpses persist for about 45 s, then sink to a dark smudge (AoE-style decay). Cap 300, and recycle the oldest.
6. Death fling: cannon and ogre kills throw the body 4–10 px in an arc with a spin frame.
7. Projectiles are visible: crossbow bolts are 3 px lines with a slight arc, and cannonballs get a shadow on the
   ground plus a dirt burst.
8. Local hit pause: big hits (ogre smash, cannon, knight charge contact) freeze only the *involved* sprites for
   60–80 ms. Never pause the game globally.
9. Screen shake only for events on *your* screen that involve *your* squad or keep (cannon fire, keep falling),
   ≤ 2 native px and ≤ 150 ms.
10. Knight charge: a dust trail plus an impact burst, and the front 2–3 enemies knocked back 4 px.
11. Audio does as much as vision (Bad North): layered clash loops scaled by the number of engaged soldiers, a death
    cry, and a distinct drum per drum-call success.
12. A flag falls when a squad dies: the standard tips over and stays as a decal-banner for a few seconds.

### 3.7 Roster archetypes and silhouette notes (Empire/Bretonnia-flavoured, original IP)
| Card | Silhouette key (must survive at 1×) | Avoid |
|---|---|---|
| Levy Spears | Tall vertical spear forest 4–6 px above the helmets; kettle helm (flat wide brim, 6 px); kite shield in team colour | Thin 1 px spears that vanish; use a 1 px shaft with a 2 px bright leaf tip |
| Crossbows | **Horizontal** T of the crossbow at chest height; wide-brimmed hat or sallet; pavise on their back in team colour; no shield in hand | Looking like spears when aiming up |
| Knights | Horse width; plume or crest above the helmet (2–3 px team colour); lance angled 45° forward on the charge; team-colour caparison is the biggest colour mass in the game | Leg spaghetti; keep 2 leg poses only |
| Flagellants | No helmet, bare pink-pale skin, hunched forward, flails overhead, ragged irregular spacing (formation jitter ×2); a hooded priest carries a tall icon-pole | Using team colour; only a rope sash and hood use the trim ramp |
| Ogre Mercs | 2× width, bare skin mass, small head, a huge club or cleaver; a team-colour loincloth plus belt plate | Reading as infantry: never place them inside an infantry block |
| Great Cannon | Long horizontal barrel plus 2 wheels; 2 crew with rammer and match; smoke puff | Making the barrel a thin line |
| Hedge Wizard | Pointed or floppy hat (triangle), long robe, staff with a 1 px glowing tip; spell VFX in a unique colour (amber/green), never a team hue | Looking like flagellants (both robed): the hat cone is the distinction |
| Rat-catchers | Smallest; hunched; a pole with dangling rats over the shoulder; a terrier sprite (4 px) running beside them; sacks | Looking like levy; no helmets, use flat caps |

Shared rules: every squad has a standard-bearer (all cards) and a drummer (only cards with a drum-call buff). Pick
a set of grey/tan/brown neutrals per card so two neutral bodies don't read identically. For example, levies are
hemp-tan, crossbows wear a red-brown gambeson, knights are bright steel, flagellants are skin-pale, and rat-catchers
are dark leather.

### 3.8 Sprite pipeline that works with an image-gen model
Image models are good at **designing** a character and bad at **holding it constant across frames**. That is our own
`units-3x.png` result, the community reports, and the stated open problem in the research. So use the model once per
unit for design, and make frames deterministic.

1. **Design master, 1 call per unit.** Generate a single large turnaround (S/E/N) at about 8× of a 16–24 px sprite
   on a flat key colour, from a style sheet that includes crops of `old-world-green-3x.png` as the reference.
   Reject until the silhouette test in §3.7 passes. This replaces the 18-cell-sheet prompt.
2. **Downsample to native and lock.** Use the existing OKLab nearest-palette quantise in `build_art.py`, then
   1 px selective outline, then a **manual or agent pixel-cleanup pass at 1×** on just 3 frames per unit. These 3
   idle frames are the only "art" that must be perfect.
3. **Derive the other frames, in order of preference:**
   - **(a) Paper-doll in code. Recommended for infantry, cheapest and most consistent.** Split the locked idle into
     layers with an auto-mask plus a hand fix: legs, torso, head, shield arm, weapon arm and weapon. Walk = swap 2 leg
     sprites plus a 1 px bob. Attack = weapon-layer offsets and a 1–2 step rotation, drawn as pre-rotated weapon
     sprites (avoid runtime rotation aliasing, per the Kingdom note). Death = a hand-pixelled corpse per class.
     Because there is no regeneration, there is no drift.
   - **(b) PixelLab `animate-with-skeleton` with the locked idle as init image and a forced palette.** Use it for
     anything organic (horse gallop, ogre swing). It works at ≤ 128 px, which fits. Budget a cleanup pass.
   - **(c) 3D route** (Tripo/Meshy → Mixamo rig → Blender ortho at 3/4 angle → pixelate) for the Cannon and Knights,
     if (a) and (b) fail. This is the AoE2/Dead Cells method, and it gives 8 facings for free, but it means
     maintaining a Blender step.
   - Avoid RD Animation for final frames: its sizes are fixed at 48 or 32 px and the reference is not an init image.
4. **Automated QA in `build_art.py`** (fail the bake on any of these):
   - The feet baseline is equal across all frames of a facing.
   - Height stays within ±1 px of the HEIGHT table.
   - Bounding-box IoU between consecutive frames is ≥ 0.6.
   - Team-ramp pixel share is between 18 % and 35 %.
   - At least 4 px or 6 px of size-class separation between classes.
   - No team-ramp pixels touching the outline.
   - It renders a **20-player contact sheet**: every unit in all 20 (primary, trim) pairs, in a mock melee, on all 3
     terrain scenes.
5. **Runtime (Wargroove method).** Store the atlas as palette indices with the team ramps in a known index range.
   On Canvas 2D, pre-bake one recoloured atlas per active player at match start: 20 × a small atlas, which is cheap,
   with no per-frame shader needed. Regenerate on view-mode toggle.

---

## Open questions for the team
- Do we accept relative colour as the default view? (Strongly recommended; absolute colour is unreadable at 20.)
- Should the outline tint toward team colour in melee? This needs an A/B on the mock-melee contact sheet.
- Paper-doll (code) vs PixelLab skeleton for infantry: prototype the Levy with both and compare on the contact sheet.
