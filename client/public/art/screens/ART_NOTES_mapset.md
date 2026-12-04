# Warhost map paintings

The active board uses 31 native 640 × 360 paintings for 64 slots. The 20 keeps have two distinct paintings per exit direction. All 20 accept the existing keep sprite at foot pixel (135, 139). Each has a separate bandit camp. The outskirts use four private mining landscapes, two with a second painting for a southern ford. The four-way shared mines use two excavation designs. The existing sealed Waste supplies the burned state.

The overview is a 1∶4 nearest-neighbour reduction of the 64 final slot images with their runtime flips applied. The Crown stitch is the four native quarters at 1∶1. Both are clean terrain plates. Keep sprites, ownership flags, braziers and troops are drawn separately by the game.

## Paintings and slots

Slot numbers match `docs/screen_slots.json` and run from 0 at the northwest corner to 63 at the southeast corner. The two slot columns give the display orientation. Each image has a matching `-mask.png`.

| Painting | As painted | Mirrored | Visible landmark |
| --- | --- | --- | --- |
| `keep-e-1.png` | 0, 24, 40 | — | Ruined north wall and a southern tent camp |
| `keep-e-2.png` | 16, 32 | — | Stump line and ridge tents |
| `keep-n-1.png` | 56, 59, 61 | — | Canvas awning, cairn and streamside trees |
| `keep-n-2.png` | 58, 60 | — | Standing stone and wagon tent |
| `keep-s-1.png` | 2, 4, 7 | — | Dry-stone enclosure around two tents |
| `keep-s-2.png` | 3, 5 | — | Round hide tent and cooking tripod |
| `keep-w-1.png` | 23, 39, 63 | — | Flint wall and ochre tents |
| `keep-w-2.png` | 31, 47 | — | Cider press, apple trees and a tarp shelter |
| `approach-nw.png` | 15 | 62 | Timbered tollhouse built into a long estate wall |
| `approach-sw.png` | 1 | 48 | Slate-roofed stone arch at the bend |
| `hold-e.png` | 8 | 55 | Earthwork stockade and firepit |
| `hold-n.png` | 57 | — | Watchtower and tents in the southeast stockade |
| `hold-s.png` | 6 | — | Palisaded yard with a southern gate |
| `outskirt-1.png` | 33, 51 | — | Pollarded willows, winding gear and reed pool |
| `outskirt-1-ford.png` | 10, 13 | — | Willow pit with a southern stepping-stone crossing |
| `outskirt-2.png` | 17, 53 | 12, 38, 50 | Croft terraces and a hand-winch pit |
| `outskirt-3.png` | 30, 41 | 14, 52 | Ladder pit, pine and broken shale |
| `outskirt-3-ford.png` | 11 | — | Shale pit with a moss-banked southern ford |
| `outskirt-4.png` | 22, 49, 54 | 9, 25, 46 | Clay pit, handbarrow and hollow oak |
| `mine-ensw-1.png` | 18 | 21 | Benched iron pit and the northern ford |
| `mine-ensw-2.png` | 42 | 45 | Deep red workings and charcoal kiln |
| `mine-enw.png` | 20 | — | Lower quarry below pointed fencing |
| `mine-nsw.png` | 26 | 37 | Winding gear against the chalk cutting |
| `mine-esw.png` | 43 | — | Iron pit and a roofed ore shed |
| `shrine-s.png` | 19 | — | Old pillar, northern ford and southern plank bridge |
| `shrine-w.png` | 29 | 34 | Yew-shaded ring beside the timber footbridge |
| `shrine-n.png` | 44 | — | Low pillar, wayside cross and birches |
| `crown-nw.png` | 27 | — | Northern bridge, western side of the royal dais |
| `crown-ne.png` | 28 | — | Eastern bridge and the gold crown-stone |
| `crown-sw.png` | 35 | — | Western bridge and the throne foot |
| `crown-se.png` | 36 | — | Southern bridge and lower terraces |

## Game coordinates

Read `manifest.json` → `slots`. Image and mask filenames are relative to the manifest. Apply `flip` to both bitmaps. Feature and exit coordinates are already in display space. Pixels are zero-based with an upper-left origin. Horizontal reflection sends x to 639 − x. The centre sample of a north or south socket is therefore 320 on a native painting and 319 on a mirrored copy. Both lie in the same band. North and south use x = 308–331, east and west use y = 168–191. Each band extends 32 pixels into the painting.

`keepSite`, `refoundSite` and `mineFlag` are sprite feet. `pitMine` and `banditCamp` are landmark centres. `banditFort` identifies the stockade, `gatehouse` the arch and `shrineCentre` the pillar foot. Each shrine has eight separate `brazierAnchors`, indexed from the canonical painting and reflected with it. Each Crown quarter has a reachable `crownApproach`. The southwest quarter owns the throne foot and the northeast owns the crown-stone foot. White mask pixels are walkable. The bare keep pad remains available until the game places the keep.

## Painting and verification

The built-in image generator supplied the new paintings using the approved keep, mine, ruin, shrine and Crown as visual references. The briefs called for quiet olive pasture, upper-left light, a small camp and a clear sprite pad on each keep, distinct quarry layouts, and four offset bridges into one continuous hill. The Crown repaint replaced a smooth dark oval with broken rock shelves. Two ford approaches and the southern shrine bridge received separate watercourse repaints. The clay pit was repainted to connect its southern track to the mine.

The finishing script uses the existing pixel-grid bake and the 41 reference colours. Quantized masters live under `art/tools/mapset_sources/`. This keeps rebuilding independent of a model call. For the Crown, the builder registers the whole hill, repairs the retaining walls at the summit and then cuts the four quarters. The runtime and review directories contain byte-identical copies of every map painting, mask and manifest.

From the repository root, run `art/tools/.work/python art/tools/build_mapset.py check` to inspect the delivered files or `art/tools/.work/python art/tools/build_mapset.py build` to rebuild and check. The verifier reads all 64 slot specifications, detects the painted socket material, checks for extra tracks at the boundary, compares every boundary mask pixel, follows a five-pixel clearance through each opening, and checks both ends of every join. It also verifies post-flip feature positions, accessible feet, the palette and both stitches. The delivered set has 168 open sides, 88 closed sides and 84 two-way passages. Removing a painted opening, introducing one, and leaking a single mask pixel were each rejected in scratch checks.

## Weakest views

1. **Crown summit, slots 27, 28, 35 and 36.** The throne and stone read as a pair in the stitch. In a single room the throne sits at a corner, and the gold crown is a small accent, especially against the sunlit stone.
2. **Chalk mine, slots 26 and 37.** The pale cut face and large crane give this mine a strong identity. They also draw the eye away from the western or eastern approach beside it.
3. **Timbered gatehouse, slots 15 and 62.** The roof hides a short part of the northbound road. The ruts line up on both sides and the arch is traversable, but the direction takes a moment to read on arrival from the north.

The review used native paintings, 3× nearest-neighbour crops and composites with the existing keep, mine flag and braziers. Live camera transitions and squad movement were outside this art pass.
