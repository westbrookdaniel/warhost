# Warhost fixed screens

The six paintings are 640 × 360. Each has a 1920 × 1080 nearest-neighbour copy and a native binary walkability PNG. The locked Old World Green painting supplied every terrain colour. The sprite atlas also uses the four magenta heraldry colours.

## Placement

| Screen | Example grid cell (column, row) | North | East | South | West |
| --- | --- | --- | --- | --- | --- |
| Northern keep | 3, 0 | Forest | Road | Ford | Road |
| Northern shrine | 3, 1 | Ford | Road | Road | Road |
| Iron mine | 2, 1 | Ford | Road | Road | Road |
| Northern ruin | 3, 2 | Road | Road | Bridge | Road |
| Crown hill | 3, 3 | Bridge | Bridge | Bridge | Bridge |
| Sealed March | 3, 0 variant | Wall | Wall | Wall | Wall |

The mine and ruin use northern approaches. The waste represents a fully sealed keep cell, so its mask is black throughout. The five active screens are examples for five distinct cells. The waste is an alternative state of one cell.

Use `screens.json` for each feature's native bounds. The keep and re-founding sites also specify a foot pivot and a top-left sprite origin. All keep combinations share the same 126 × 118 frame and foot pivot. The shrine has eight independent positions on its stone ring. Position 1 sits slightly east of north so the pillar leaves the flame visible. Positions advance clockwise.

The transparent atlas contains 16 keep combinations, 16 brazier frames for the eight sockets, three warband stances, four Fervour counts, War Fever and the hoisted team flag. Each pair of braziers uses the same iron casting. Replace the four exact RGB keys in the order recorded in `diegetic.json`. Coordinates and pivots are in native pixels. A keep sprite is a dynamic obstruction when placed. Its empty site's mask describes the bare ground.

## Seams and pathing

West and east cover y 168 through 191 inclusive. North and south cover x 308 through 331 inclusive. Each band runs 32 pixels into the screen. The native coordinate and rect convention is top-left with exclusive right and bottom edges.

The guide builder draws the route and the exact 32 × 24 material band before generation. In the finishing pass it measures the model's painted entrance, moves the approach locally into registration, and pastes the original socket material back. Minimum-error patch quilting inpaints the overlap with the actual painted approach while protecting the first two rows of material. This preserves bent ruts, water banks and timber grain. Small stepping stones in the fords come from the generated keep brook. All 24 boundary pixels match a neighbour of the same material and orientation bit for bit.

The seam proof uses three unmirrored copies of the northern keep. The centre copy meets the shrine below it. This exercises a true east-to-west join as well as the south-to-north ford. Foliage silhouettes can change across the flick between rooms.

White pixels in each mask are traversable. The JSON also contains a row-major run-length encoding of the same mask. The masks use local ground colour coverage with corrections for the ford gravel bar, Crown bridges, ruined wall breaches and shrine prop feet. Every active exit reaches the same connected area. After a five-pixel clearance margin is applied, every active exit still reaches the main area. Squad formation, congestion and in-game camera transitions still need a playtest.

## Visual assessment

The mine reads at native size because the eye can follow the bucket from the winch down into two cut-stone benches. The shrine's eight positions remain distinct with lit and cold bowls mixed. A keep placed at the supplied pivot clears the main road, and a re-founded keep fits inside the broken curtain. The first mine looked like a tunnel entrance and the first Blight retained live green pasture. Both were regenerated.

Three issues stand out after inspecting the paintings at native size and 3×.

1. The keep and ruin repeat a similar east–west cart track and a crooked tree in the lower-right corner. Those similarities are conspicuous on consecutive flicks.
2. The Crown's four bridges read immediately, but the small gold crown on the summit is easier to miss than the throne at 1×.
3. Gold and bronze keep finials are distinguishable side by side. Their small warm highlights make rank harder to identify on an isolated keep at 1×.

## Effort for the 49 active cells

My estimate is **30–50 artist hours**, assuming this pipeline and the current art direction. This is an estimate for art production and inspection. Network, gameplay integration and live playtesting require separate time.

| Family | Cells | Suggested distinct paintings | Reuse |
| --- | ---: | ---: | --- |
| Keeps | 20 | 4 | One base approach per side. Shift the camp, wall, build site and foreground silhouettes between neighbours. |
| Bandit holds | 4 | 2 | Two camp layouts, with edge routes and watchtowers repainted for each corner. |
| Shrines | 4 | 2 | Reuse pillar scale, bowl sprites and capture logic. Move the ford to the correct side. |
| Mines | 8 | 3 | Vary excavation profile, gantry placement and fence shape. Reuse ownership flag. |
| Villages | 4 | 2 | Two street plans with local roof and orchard variations. Reuse ownership flag. |
| Ruins | 8 | 3 | Two layouts for Crown-facing approaches and one for diagonal sites. Only the four cardinal neighbours have a Crown bridge. |
| Crown | 1 | 1 | Unique four-bridge island. |
| **Total** | **49** | **17** | **32 derivatives** |

Allow 60–90 minutes per distinct painting, 15–30 minutes per derivative, and 5–8 hours for a joined review of the 84 shared edges and landmark placements. Keeping the five active examples here leaves roughly **25–42 hours**. The sealed March can serve multiple inactive cells with variations in barricades, ash and cinder placement. Bespoke burned versions of every individual cell would add work.

Horizontal mirroring can reuse open ground or a road bend. Mirroring a complete screen reverses the light on trees and buildings, so repaint those props and regenerate the mask and anchors. A quarter-turn changes the aspect ratio and tilts all the architecture. Use a new edge guide for north–south variants.

## Rebuild and verification

The builder uses the project's grid measurement and dominant-colour bake from `build_art.py`. For terrain it restricts quantisation to the 41 colours actually present in the reference. Smoke becomes stepped opaque colours so it survives the atlas's alpha cut. Full-resolution model originals stay in the local image-generation cache. The working copies for this run are in `/tmp/warhost-fixed-screens`.

Run from the repository root with a scratch directory containing the nine selected model masters. The `check` step reads only the delivered files.

```sh
art/tools/.work/python art/tools/build_fixed_screens.py guides /tmp/warhost-fixed-screens
art/tools/.work/python art/tools/build_fixed_screens.py screens /tmp/warhost-fixed-screens
art/tools/.work/python art/tools/build_fixed_screens.py sprites /tmp/warhost-fixed-screens
art/tools/.work/python art/tools/build_fixed_screens.py metadata /tmp/warhost-fixed-screens
art/tools/.work/python art/tools/build_fixed_screens.py check /tmp/warhost-fixed-screens
```

The checker verifies 19 open sockets, closed boundaries, edge material equality, all six 3× pixel copies, mask connectivity and JSON-to-PNG reconstruction, the seam image's contents, and atlas alpha, palette, frame bounds and pivots.

Local originals are in `~/.codex/generated_images/01a23e77-799b-7632-9f52-ab2a8a9c42b6/`. The scratch name is the filename the builder expects.

| Scratch name | Cached original |
| --- | --- |
| keep-top.png | exec-0ce9f901-293d-435e-bdda-c4fd25f9cbaa.png |
| shrine.png | exec-8c4f4345-0086-416e-b4a8-5bfedb315b74.png |
| mine.png | exec-b874aff1-d81a-4aa6-ad55-96b1da4c222d.png |
| ruin.png | exec-6bb15cd2-abf1-423d-bc95-3bebc5577dc0.png |
| crown.png | exec-42b722c9-7d71-4813-a8e0-c35b6943aa6b.png |
| waste.png | exec-23bf1682-5af3-4115-8f90-63d96ab7e8a8.png |
| keeps.png | exec-a0a23ec1-241c-43f3-a51e-51b43fd81c1d.png |
| props.png | exec-cb3f35b8-e4b6-4e76-80ef-9a5bcd6c88ee.png |
| fervour.png | exec-2d7814ba-8f3b-41e2-b2e4-72f17edb2e6e.png |

## Image-generation prompts

The built-in image generator received the complete locked concept and the corresponding 640 × 360 layout guide for each first-pass painting. Each call joined the common prompt below to its individual screen brief. The sprite calls received the locked concept and requested real alpha transparency. The two repaint calls received the first native bake for their respective screen.

### Common painting prompt

> Use case: style-transfer. Image 1 is the locked finished pixel-art style and scale reference. Image 2 is a crude 640x360 topological guide only. Paint a new fully finished wide 16:9 orthographic three-quarter 1995 strategy game screen. Exactly match Image 1's small broken clusters, upper-left light, irregular black recesses, jagged outlines, mottled rounded oak crowns 30–45 native pixels wide, and especially its huge absolutely flat unspeckled #8b8e56 moss meadow and very sparse little #767746 grass ticks. Use the same distant camera and pixel density, the playable ground takes at least 55%. Strong organic asymmetry. Angular editorial pixel art, never smooth or photoreal. No units, figures, creatures, HUD, selection rings, heraldry, lettering, border, or labels. Render scenery all the way to the picture edges. Follow the SECOND image where each narrow road meets the midpoint of the frame. Every other edge is blocked by trees, rocky banks or wall. Road and ford openings 24 native pixels broad at the edge, continuing inwards for ~32px before tapering into twin ruts. Use guide as topology only; draw natural weathered track curves, differently shaped copses and original landmark arrangements. Avoid outlining the playable area like a rectangular arena.

### keep-top

> Northern March keep clearing. West and east exits at the exact halfway height are a through cart track. South exit at exact middle is a shallow stony ford: the last 32px are water with stepping stones in desaturated blue-green, and the beck flows laterally between rocky banks. North side wholly closed. Leave the upper-left field (roughly x=110..240 y=55..160) open flat grass to receive a future 116x100 tower sprite. No keep in the image and no foundation outline. Small bandit encampment near upper RIGHT edge, just two tawny patched hide shelters, logs and cold fire. Crooked grey drystone boundary near north. Dark olive oaks, sparse poppies, the reference's light flat grass dominates. No banners.

### shrine

> The northern shrine of the Fields. Horizontal through road W–E, a north-edge shallow slate-green ford with submerged stones for the first 32 native pixels, south-edge dry road. Mid-screen landmark at (320,167) is a single ancient narrow ashlar pillar with a hollow bowl, no fire, in a broad low elliptical mossy flagstone ring about 100x46 pixels. Leave the rim of the ring empty: exactly eight braziers will be placed as separate game sprites. Roads bend naturally around the circle, no perfect radial crossroads. Leaning yew and shattered hedge wall partly shade the upper left, sparse buttercups at lower edge. The stone circle and its pillar should be the only major object in the meadow.

### mine

> A small medieval iron drift and pit mine on the RIGHT half, visually distinctive from the shrine. Eroded grey and umber oval excavation with an unmistakable dark recess, an A-frame oak winch with visible wheel and rope, two short fence sections of pointed palisade on the right bank, spoil heap and a mine cart. Landmark assembly around (423,120) no larger than ~155x90 native px. Roads W and E at y=180, shallow wet stony ford at north x=320 and dry road south x=320. Keep a clear open pasture with only sparse prop accents on the left. Road elbows around mine, no shrine or keep. Rich rocky shelf at the far right woodland edge.

### ruin

> A derelict northern approach to the Crown. W and E roads and a N road. S exit a single 24 native pixel timber plank bridge, running precisely down into the bottom centre margin, spanning a laterally flowing dull blue-green river at the south border. A re-founding clearing of intact flat worn grass around x=190..310,y=83..170 beside a partly fallen grey stone curtain wall, a lonely broken gate arch and a low, heavily overgrown corner tower. Preserve space to place a new keep there. Broken wall segments with gaps, never full occupied castle. Thick woods hug edges. Asymmetrical placement; do not sprinkle rubble over the whole field.

### crown

> The centre Crown hill. Exactly four timber plank bridge causeways, one at each cardinal edge midpoint, ALL with a continuous wood deck from the frame edge across a dark slate-green moat to the central island. Timber planks, no stone paths at screen edges. Natural irregular river banks, no artificial rectangular moats. A low stepped rocky green hill in the interior. A carved old stone throne and a separate regalia stone with a golden open crown on the summit around (320,147). No castle. Restrained quiet sage grassy terraces for units with four traversable approaches. Narrow dark water at the periphery and a few willows and broken walls along outer corners. Ancient, desolate former seat of power. No soldiers or banners.

### waste

> A sealed Blighted March. All four edge midpoint routes blocked by collapsed iron-bound barricades of heavy blackened timber and masonry. No open exit. Include the four blockages at exact cardinal midpoints. A broad field of flat cold ash where hints of an old track fade in the centre. A few wandering cinder red-orange embers, ruined hedgerow, thin charred bare trees, blackened stumps, scarce surviving dull moss. Use the reference's exact scale, recess outlines, small deliberate detail clusters and density. Low contrast grey/olive ash plain holds calm broad space, with warm accents on a couple of smouldering stumps. No flames across the whole field, no lava, no units.

### Mine repaint

> Use case: precise-object-edit. This is a finished Warhost 640x360 game screen. Preserve EXACTLY the canvas, road network and edge sockets, dark oak frame, upper-left lighting, open olive #8b8e56 meadow and camera distance. Edit the RIGHT HAND landmark. Remove the current cave mouth under the hill. Replace that whole mine complex with a visually unmistakeable OPEN PIT quarry: excavated oval hole about 155x67 native pixels with two stepped polygonal terraces of cut cool grey bedrock, rust-red ore veins, a dark shovelled floor visibly lower than the grass, a short gently sloping ramp into the left of the hollow, a stout wooden A-frame hoist above the lip with pulley wheel and hanging ore bucket in front of the recessed floor. A short pointed palisade barricades the upper rim, a few spoil heaps around the edge. Do not build a tunnel portal. Keep the entire mine centred about x=442 y=110 above the E-W road with its bottom near y=154. Also replace the conspicuous skeleton tree in lower right with a low irregular grey outcrop and one scrubby hawthorn bush instead. Terrain is pixel art where one tree is 35px wide. Match all other pixel clusters to this art, restrained values, no painterly blending. No units or text, no flag, no HUD. Preserve low-density foreground meadow and original roads. Full-bleed 16:9.

### Waste repaint

> Use case: precise-object-edit. Edit this supplied 640x360 native pixel-art screen into the same place AFTER a catastrophic fire. The green pasture must visibly become a field of COLD GREY ASH (#696b72, #51525c, #85868d), NOT olive. Remove the living canopy, green grass, green tufts, red flowers, ALL intact buildings, banners, green leaves. Replace with black skeletal trunks, pale ash lanes, ruin foundations and a few visible small glowing vermilion coals, using the same tiny 1990s strategy-game pixel clusters and camera. Walled exits: on left and right edge at 50% height; at exact horizontal 50% on top and bottom place a collapsed stone and charred wooden barricade, not away from the middle. Close the rest of the edge with charred snags, broken stone and ash banks. Dark near black silhouettes against calm cool grey ash. The field should be unmistakably different from a grassy keep screen. Cinder-streak at most 5% of the middle, keep most ground quiet/flat. Exactly one environment, complete edge-to-edge 16:9 screen, absolutely no figures, UI, text or interface. Separate ground clusters carefully, no heavy atmospheric haze, no film grain.

### keeps

> Use case: stylized-concept. Production-ready TRANSPARENT sprite sheet for this exact 640x360 pixel RTS. Reference is style and camera ONLY: copy the squat, small, grey square battlement tower, roofed brown timber side annexes, arched gate, and broken pixel linework of the keep at top left. Evenly spaced 2 columns by 2 rows, four large stand-alone isolated sprites (no other objects, no extra icons or text). Front gate facing lower left, upper-left light, terse one-native-pixel outlines. Each occupies the SAME fixed architectural footprint; same height, camera, orientation, proportions, stone scale. Left top CLEAN intact keep. Right top SAME KEEP visibly cracked with thin grey smoke from upper battlements. Left bottom SAME KEEP burning with a major breach in its front wall, collapsed roof, orange-yellow flame. Right bottom SAME KEEP now a cold ruin, walls cut to a third their height and grey rubble, no fire. No flags, no poles, no grass bases, no thrown shadows on a background, no decorative tiles, no characters. All four fit fully with transparent gutters and margins, separate silhouettes. A 16px soldier would reach roughly halfway up the gate. It will be downsampled to about 110px across per keep. Output actual alpha transparency.

### props

> Use case: stylized-concept. Transparent sprite sheet, four columns x TWO rows, exactly eight separate objects centered individually, no labels, generous empty transparent gutters between each cell. Reference image shows target medieval 1990s game pixel art and oblique aerial perspective. Consistent small chunky pixel clusters, upper-left daylight, black/brown outline and earthy shadows. All flags' fabric is deliberately MAGENTA PURPLE with dark magenta shadows, no other fabric hue, no lettering or symbols; no figures. Top row left-to-right: (1) an unlit medieval squat iron tripod brazier bowl filled with black coals, no flames; (2) the identical tripod brazier lit with a vivid controlled yellow-orange flame; (3) a tiny freestanding GOLD three-point crown viewed straight-on obliquely as a banner-pole finial, broad recognizable royal silhouette with a dark outline and gold highlights; (4) a simple upright wooden mine ownership flagpole, with a fully hoisted magenta rectangular flag streaming right. Bottom row left-to-right (1) March warband standard, leaning forward to right with a sharply streaming horizontal magenta pennant; (2) stationary upright Hold pennant hanging down with three pointed wooden stakes in its feet; (3) Raid pennant with a SEPARATE visibly lit orange torch tied to its pole; (4) a burning magenta War Fever long battle banner on an upright pole, top and fly edge aflame. No scenery, no rock slabs under objects, no pedestal, no panels. These objects must each fit entirely into a cell, no elements touching others. Actual transparent background.

### fervour

> Use case: stylized-concept. Actual transparent game sprite triptych. Three isolated objects in a single horizontal row with broad generous gutters. Reference is for 1995 Warhost pixel scale and lighting. 1 left: a single fully visible, upright unadorned medieval standard pole with a crossbar and long split-tail MAGENTA cloth hanging right of the upright shaft. Blank cloth with creases in magenta light/shadow, absolutely NO emblems or markings. The lower half of the wooden shaft is bare, exposed and long, there is room to attach bands to the bare shaft. 2 middle: one isolated tiny brass band or collar for wrapping that wooden pole, a short, broad cylindrical gold-brass clip with one upper-left pale yellow highlight and black outline, visibly wider than tall. 3 right: an identical copy of the left long magenta standard, same cloth and torn swallowtail silhouette, but visibly burning with bright orange and gold flames through fabric and fly edge. Objects shown upright seen from the front at slight oblique top-down RTS angle. Neutral wood, near-black 1px outlines, bold economical pixel clusters, light from upper left. No ground, text, labels, letters, base, markings, human figure, frame or background. Entire objects visible.
