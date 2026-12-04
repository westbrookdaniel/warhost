# Warhost — Vision v2

This replaces the first-pass DESIGN.md, which is kept for history. Each section below copies what the research
found works best. The full evidence is in `docs/research/<area>.md`, and the mockups are in `mockups/v2/`.

**One line.** Twenty lords, one old-world march, fourteen minutes. You choose *what* to muster and *where* the
banner points, and your armies fight on their own. If you want, you can drum them into a frenzy.

## 1. Art: the concept is the target
- **Locked look:** `art/concepts/old-world-green.png`. It is true 640×360 pixel art with about 41 colours, soft
  low-contrast ground, roads drawn as strokes, and dense trees and props (*terrain.md*). We copy its approach, not
  just its look.
- **Native 640×360**, scaled up by whole numbers only (×2/×3/×4/×6), with the camera snapped to whole pixels.
  One art pixel is one buffer pixel everywhere.
- **The 16 px grid is for the simulation only.** No art edge follows it. Grid-shaped edges are why the old tile
  sheet looked sloppy. Songs of Conquest and RimWorld also keep the logic grid out of the art.
- **Map art is a baked megatexture.** A hand-authored layout (materials, roads and rivers as vectors, forest
  shapes, sites) is painted by code into a plain but correct base. The image model then restyles it in
  overlapping windows using crops of the concept, and the result is snapped back to the grid and palette and cut
  into 512² chunks.
- **Layer stack:** baked ground → changing ground marks (Blight, scorch, trampled mud) → props, buildings and
  units, sorted by height → tree crowns and roofs that dither out over squads → cloud shadows, then fog → one
  colour grade.
- **Palette:** about 48 colours. Terrain uses about 24 mid-tones. Saturated reds, blues and golds are kept for
  teams and units.
- **Automatic checks on every asset:** only palette colours, exact pixel grid, few stray single pixels, ground
  brightness in the concept's range, and a contrast test of units against the ground.

## 2. Units: readable at 15 px, in a 20-lord brawl
- **Size classes:** infantry 14–15 px (spears up to 20), mounted 18×18, big 20–22, engines 24 wide. Neighbouring
  classes differ by at least 4 px (*units.md*, following Samwise Didier: "bigger and bulkier for the top-down
  camera").
- **Silhouette first.** Each card has one shape key: the spear forest, the crossbow bar, a horse with a crest,
  hunched bare flagellants, double-bulk ogres, a pointed wizard hat.
- **Squad presentation:** soldier count is the health bar (as in Total War and Bad North). Each squad has a
  standard-bearer with a big pennant and a 5×5 class glyph. A thin bar with a slow drain appears only on hover,
  selection or damage. Morale shows through motion: the flag droops, then the soldiers run.
- **Team colour for 20 players:** a magenta key ramp plus a 2-tone trim ramp gives 10 hues × light/dark = 20 (the
  Warcraft III approach). Team colour must cover at least 20% of each soldier. The default is **relative colour**:
  you are always gold, your current enemy shows their true colour, and everyone else is slightly darkened. Each
  lord also has a heraldic sigil, so colour isn't the only cue.
- **Fixing the blob:** squads meet along a front, and front ranks pair into 1v1 duels 6–8 px apart. Add foot
  shadows, dust at the front line and a desaturated losing side.
- **Juice:** hit flash, knockback, corpses and blood that persist, visible bolts, and hit-pause and shake kept
  local to the fight and to your own screen.
- **Frames:** draw S, E and N, and mirror E for W. The whole squad shares one facing. About 9 frames per facing.
  The image model designs each unit once, and the frames are built from that design (a paper-doll rig, or a
  skeleton tool for horses and ogres). One-shot generated sheets drift from frame to frame, which our first sheet
  proved.

## 3. UI: sits back

**Chosen layout (2026-12-04): Console bars**, mocked up in `mockups/v2/bars.html#console`. Black bars sit *outside*
the 640×360 painting, so no art is ever covered. That makes the frame 640×432.
- **Top bar, 26 px, two rows.** Row 1: gold, the clock with its Blight fuse, and your rank with Glory. Row 2: the
  name of the current screen, the herald line, and the two nearest rivals.
- **Bottom bar, 46 px.** The room-grid minimap, the 8 muster busts, and the selected army with
  `MARCH HOLD RAID`.
- **Only in-world UI is drawn over the art:** squad labels, cadence pips, glory pops, hover tags and exit chevrons.
- **Scaling (decided):** taller frame. The art stays 640×360, the whole-number scale is chosen to fit 432 tall (2× at 1080p, 3× at 1440p, 4× at 4K), and any leftover space is black. The rules below still apply to the
  in-world elements.
- **Everything is frameless.** Gelatin Mono at 16 px em (7 px caps) with a 1 px ink outline, anchored to the edges
  with a 6 px margin. There are five HUD colours. Ornament lives in the 8×8 woodcut glyphs, not in boxes. This
  follows the Against the Storm lesson: going minimal must not mean going characterless.
- **Persistent elements:**
  - Gold at top left.
  - The clock at top centre, with a 1 px Blight fuse.
  - Top right: `#4 OF 20` plus only the two rivals nearest your rank (the generals.io idea).
  - A ghost minimap: ink linework, camera shown as corner ticks.
  - A muster line of 8 bare unit busts on a ground line. Colour rises from the feet up as you can afford each one,
    and a bust hops when it becomes affordable.
  - Readouts fade to 70% when idle.
- **The selection panel is gone.** The stance is a pose of the pennant (March streams forward, Hold is planted
  with stakes, Raid has a torch tied on). `MARCH HOLD RAID` appears beside the muster line only while something
  is selected. The cursor becomes a little flag.
- **Standings live in the world.** The top three keeps fly gold, silver and bronze finials. Hold `SPACE` for the
  war table: a parchment campaign map with the full 20-lord ledger.
- **Three notification tiers, no log:**
  - Personal: an edge pip plus a horn.
  - World: one herald line under the clock, at most one on screen.
  - Ambient: shown only in the world.
  Big moments get 2× text over a desaturated world.
- **Lobby is the map.** Open a link with a 4-letter code, and your heraldry pops onto a ruined slot. Play a sandbox
  warm-up while the host waits. Never require an account.
- **Onboarding:** three one-line prompts placed next to what they refer to (muster, plant banner, optional drum).
  Each disappears after the first success.

## 4. Micro: War Cadence (replaces the 4-lane strip)
- **Patapon-style call and response on a match-wide 120 BPM beat.** You drum a 4-beat phrase for one measure, and
  the army answers in the next. You never chase scrolling notes, so your eyes stay on the fight.
- **Controls:** the left hand plays A S D F (`DUM TAK KRA HO!`) and the right hand stays on the mouse.
- **Three phrases:** PRESS (attack), BRACE (defence) and SIGNATURE (only at full Fervour). Every unit uses the
  same three phrases; what changes is the effect. This follows Patapon's single drum language and Gears E-Day's
  per-weapon perks.
- **Fervour levels:** +10%, +20% and +30% ("War Fever", a burning banner, unlocks SIGNATURE). A miss drops one
  level and never resets to zero. A perfect run only gets you to Fever faster; it doesn't raise the ceiling.
  Windows are ±60/±130/±200 ms (NecroDancer widened its windows because "requiring accuracy is just frustrating").
- **On screen it is barely there:** 4 pips of 5×5 px above the banner, on the side away from the enemy. The beat
  is carried by sound and by the banner-bearer pumping the flag. Soldiers strike on the beat even when nobody
  drums (Hi-Fi Rush), so skill shows as bigger hits, not different timing.
- **Latency:** the client judges hits against a server-synced beat clock. The server checks plausibility and that
  your camera is on the fight. The army's answer is a whole measure later, so lag never shows.
- **Balance target:** 60 s of drumming is worth about one mid-tier card. Steady Hand mode (any key, on the beat)
  caps at +20% and covers touch and accessibility.

## 5. Map and pacing: The Five Marches
- **Layout:** 5 regions ("Marches") in a ring, 4 keep slots each. Mines and villages sit *between* slots, so
  neighbours fight early (the Northgard approach). There is one narrow ford per March border, 5 shrines on the
  middle ring plus 10 ruins, and the Crown hill in the centre with 3 bridges.
- **Distances in march-seconds:** bandits 15, a shared mine 20–30, the nearest shrine 45, a full map crossing
  about 150.
- **Scaling:** the number of open Marches is `clamp(ceil(N/4), 2, 5)`, so 2–4 lords share each region. Unused
  Marches start already burnt by the Blight with their fords sealed. The Blight's final size scales with the room.
- **Timeline** (`mockups/v2/pacing.png`):
  - Bandits at 0:20.
  - Shrines wake every 90 s from 2:00, announced 20 s ahead.
  - A bandit warlord at 4:30 and 9:30.
  - A bounty on the leader from 5:00.
  - Income ×1.5 at 6:00, Crown opens at 8:00.
  - The Blight steps in at 10:00, 11:30 and 13:00, with income ×2 at 10:00 and ×3 at 13:00.
  - About half of all Glory is earned after 10:00.
- **Nobody is knocked out.** A razed keep costs 25% of your Glory. You re-found at one of the 3 ruins farthest
  from whoever razed you, with a 30 s shield. Kill Glory is split by damage dealt (third parties can't snipe the
  last hit). Being ganged up on gives a defence bonus and a free spear squad. Lords in the bottom third get cheaper
  cards.
- **Victory:** most Glory at 14:00, with up to 30 s of overtime if the lead is close. From 10:00, a dominant
  leader can force an early end with a **Coronation**: hold the Crown uncontested for 45 s.

## 6. Choices and balance
- **Economy:** the keep pays 2 g/s and each mine 0.75. You start with 150 g, the bank caps at 400, and you can
  field 6 armies. A kill pays 20% of the dead squad's cost. That's one muster every 10–15 s.
- **Pool of 24 cards** (`balance.md` §3.2). Every combat card beats at least 2 cards and loses to at least 2.
  Counters are soft, about ×1.5, never immunities.
- **Hand = 3 core + 3 doctrine + 2 wild = 8.**
  - At the drop you pick 1 doctrine from 3 offered out of 6: Iron Company, Free Companies, Chivalric Order, Gunnery
    School, Grave Covenant, Mercenary Guild. Each is 3 cards plus a passive.
  - Then two 1-of-3 wild picks.
  - Muster Calls at 5:00 and 10:00 offer a swap, weighted toward counters to the room's most common doctrine.
  - Keep upgrades are three binary forks.
  - That makes about 900 starting hands from three 15-second picks.
- **Balance harness:** the deterministic server simulation runs headless.
  - A 24×24 duel matrix, 4-bot skirmishes, and nightly 20-bot rooms.
  - Scripted archetype bots plus evolved exploiters.
  - Gates:
    - Designed counters win 65–80%.
    - Every card is 5–15% of its holders' musters.
    - At least 4 of 6 doctrines stay viable.
    - First fight under 40 s; combat-idle time under 35%; no quiet stretch over 45 s.
    - The bottom half at 7:30 finishes top 3 5–15% of the time.

## 7. Netcode and hosting
- **Server-authoritative snapshots, not lockstep.** Under lockstep, the slowest browser stalls everyone, and
  browser maths isn't deterministic across engines. The simulation is still seeded and fixed-point, for replays and
  tests.
- **Rates:** 20 Hz simulation and snapshots; clients render about 100 ms behind (adaptive). Binary WebSocket on
  `Bun.serve`.
- **Per-player visibility:** a vision grid at 5 Hz. Each client gets deltas against the last state sent to it.
  Bandwidth: about 15/48/256 kbps for early, mid and worst case.
- **Latency hiding:** orders show instantly as a ghost banner plus a horn. Reconnects use a seat token and a full
  snapshot.
- **Hosting:** Railway, one replica, one region. Fly.io is the fallback if rooms ever outgrow one machine.
- **Open decision:** a redeploy kills live rooms, so either deploy only when no rooms are running, or set a long
  drain.

## Font
Gelatin Mono TTF only, in capitals, at 16 px or 32 px em. It's CC BY-SA 4.0, so the credits screen must credit it.
