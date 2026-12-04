# Map as a grid of screens (v2 map model)

Dan's direction (2026-12-04): the map is a set of **fixed, hand-painted 640×360 screens**, each like
`art/concepts/old-world-green.png`. Screens join through **exits** (roads, fords, bridges). There is no zoom and no
free scroll. The camera **flicks** from one screen to the next, as in Zelda or a Metroidvania. A **room-grid
minimap** shows where you are and what is notable.

This replaces the free-scrolling ring map in `docs/research/map-pacing.md` §3.1. Its pacing, comeback and victory
rules still apply.

## Grid: 8×8 = 64 screens (rule: there are always at least 2 non-keep screens between any two keeps)

Generated and checked by `tools/mapcheck.py`. `-` and `|` are open exits; everything else is walled.

```
K-a K K K K H K        K keep (20)        a corner-keep approach (4)
  | | | | | | |        H bandit hold (4)  o outskirt (20, ring 1)
H-o-o-o-o-o-o-a        m mine field (8)   S shrine (4)
  | | | | | |          C Crown (2x2)
K-o-m-S-m-m-o-K
  | | |   | |
K-o-m C-C-S-o-K
  | | | | | |
K-o-S-C-C m-o-K
  | |   | | |
K-o-m-m-S-m-o-K
  | | | | | |
a-o-o-o-o-o-o-H
| | | | | | |
K H K K K K a-K
```

- **Keep screens have exactly one exit**, leading to their private outskirt (ring 1). The four corner keeps go
  through an approach screen first. Keep-to-keep edges are always walled (cliffs, rivers, forest), so the shortest
  keep-to-keep path is keep → outskirt → outskirt → keep: 3 exits, 2 screens between.
- **Ring 1 (outskirts):** one per keep, joined by a ring road, each opening inward. A small private mine lives
  here.
- **Ring 2 (fields):** 8 shared mines and 4 shrines on a ring road. The shrines are the only bridges into the
  Crown.
- **Crown:** the 2×2 centre.
- **Distance to the Crown:** side keeps 3–4 screens, corner keeps 6. Corner keeps are safer but slower, so give
  them a richer outskirt mine and tune in the harness.
- **Scaling:** active sides = `clamp(ceil(N/5), 2, 4)`. Inactive sides' keeps, approaches and outskirts become
  Waste.

## Camera and navigation
- One screen is visible at a time. Arrow keys flick to the neighbouring screen, with a 150 ms slide. Clicking an
  exit chevron at the screen edge, or clicking a minimap cell, jumps there. `Home` returns to your keep. `Tab`
  cycles your armies and jumps to their screen. `Space` jumps to the newest alert.
- (`A S D F` stay reserved for War Cadence and `1–8` for musters, so the camera uses the arrow keys and the mouse.)
- An **exit chevron** at each open edge glows when something matters next door: crossed swords for a fight, your
  colour for your army arriving, a horn for your keep. This is the off-screen awareness tool.
- A squad crossing an exit leaves through the socket and appears at the matching socket on the neighbour. The
  simulation is one continuous world in which screen (c,r) covers world px [c·640, r·360]. Only the renderer
  thinks in screens.

## Minimap (room grid)
- 8×8 cells of 8×4 px with 1 px gutters, about 73×41 px, bottom left. Each cell shows:
  - its fill: who controls it (keep owner or shrine holder), or neutral parchment;
  - a glyph for shrines, mines and the Crown;
  - a pulsing pixel for an active fight;
  - your armies as gold pixels;
  - your current screen as a bone outline.
- Fog is per screen. Screens where you have a unit or a keep are live; the others show the last-known state,
  dimmed.

## Fog, netcode and simulation wins
- Interest management becomes per screen: a client receives full deltas for the screens it can see, plus about
  4 bytes per screen of minimap summary.
- Pathing is two-level: screen-to-screen over the exit graph (64 nodes), then local paths inside a screen.

## Scaling and the Blight
- Active sides = `clamp(ceil(N/5), 2, 4)`. A sealed side's keep screens become ash, and their exits are walled.
- Proposed Blight, ring by ring, for a clean battle-royale ending:
  - **10:00:** ring 0 burns. Keeps fall without losing Glory, and every lord re-founds a war camp in ring 1 or 2.
  - **12:00:** ring 1 burns.
  - **13:00:** ring 2 burns; only the 2×2 Crown remains.
  This is a design proposal for Dan to approve.

## Art pipeline per screen
1. A screen spec: type, the 4 socket kinds, features (keep site, shrine, river), and a seed.
2. Code paints a socket template: a 32 px edge band containing the road, ford or bridge at the exact socket, with
   the tree frame elsewhere.
3. The image model paints the whole screen with that template and crops of the concept as references.
4. Snap the result to the grid and palette. Re-paste the socket bands so neighbours line up exactly, then inpaint
   the seams.
5. Generate decals and props (keep states, shrine braziers, flags) separately as sprites, so state changes never
   require repainting a screen.
