# Terrain & environment art — research

Goal: a fixed 20-player map that reads like `art/concepts/old-world-green.png`, built by an image model plus post-processing, drawn with Canvas 2D at 640×360.

## 0. What the target actually is (measured)

- `old-world-green.png` is a true 640×360 image, and the `-3x` file is an exact ×3 nearest-neighbour upscale.
- It uses **41 unique colours**. 7 colours cover 90% of the pixels and 21 cover 99%. One 140×50 px open-grass patch has 23 colours, dominated by `#8b8e56` (base), `#767746`, `#5c5d39`, `#454b31` and `#353a2b` (tufts and shadow), with the near-black `#201c20`/`#323034` as outline.
- The open-field luminance is flat: the median is 134 and the 5th percentile is 88. Contrast lives in the props (tree crowns, walls, keep), not in the ground.
- None of it is tiled. The paths are hand-drawn strokes of uneven width with a darker rut line. The grass is a near-flat base with scattered 3–6 px tufts, flower clumps and stones. Forest edges are overlapping crown sprites with dark undersides and cast shadow, not a "forest tile". Scale at native resolution: units are about 16 px tall, tree crowns 30–45 px across, the keep about 120×100, the path about 10–14 px wide.
- Why the current sheet (`art/tools/.work/terrain-3x.png`) fails, in contrast:
  - Material edges are 16 px blob masks (`build_art.py` builds circular or corner masks per 16 px tile), so every coastline is made of the same quarter-circles.
  - The swatches were generated at a different apparent pixel size than the concept, so the texel density doesn't match.
  - Materials are hard-switched with no rim, shadow or decal layer.
  - Each swatch is one repeating 16 px texture, so the grid shows through.

## 1. How the best games do it

**Songs of Conquest (Lavapotion).** [80.lv interview](https://80.lv/articles/mixing-2d-billboards-and-3d-environments-in-a-game/)
- The ground and cliffs are **3D meshes generated in code with marching squares** in chunks (the "Cartography" system), with UVs from projection. Trees, buildings and characters are **2D billboards**.
- The terrain is splat-mapped. The splat weights are baked into vertex colours and blended in a shader over a texture array of **128×128 px textures, about 16 per faction**. "Transitions… use the textures' alpha channels, which allows added noise", which is a height-blend that turns the edges ragged instead of smooth.
- Lighting is a real-time top-down-projected lightmap rendered from "lighting sprites" by a second camera, with cloud shadows, plus bloom, vignette, colour grading and DoF. Every animated environment item has exactly 8 frames at the same framerate.
- Pixel art is made in Aseprite and tiles in PyxelEdit. The team started as pure 2D pixel art and moved to 2.5D after prototypes ([Gamespace](https://gamespace.com/all-articles/news/songs-of-conquest-showed-off-art-style-evolution/)). Designer Carl Toftfelt says high-res pixel art is "a crazy amount of work" ([GameRant](https://gamerant.com/songs-of-conquest-interview-carl-toftfelt-history-early-access-development/)).
- Internal render resolution is **not published**.
- Warning: reviewers complain the style "greatly lowers the readability of objects and characters" ([GamePressure](https://www.gamepressure.com/songs-of-conquest/can-the-pixel-art-style-be-turned-off/za1142b)), which matters for an RTS with 1,200 sprites.

**Eastward (Pixpil).** [Game Developer](https://www.gamedeveloper.com/art/eastward-s-creators-share-insights-on-making-pixel-art-adventures)
- Assets are drawn in Aseprite, then **split by physical structure** (roof separate from walls).
- They are rebuilt in 3D, and each one's **bump map is hand-painted** so the custom engine (Maoi) can light them, with time of day, fog layers and sun beams.
- "A 3D game with a 2D perspective." Elevation lets the player pass behind buildings without being fully hidden.

**Sea of Stars (Sabotage).** A custom render pipeline for 2D pixel art with full dynamic lighting. One engineer worked on lighting from 2018. "All of the production, all of the assets that we make have to answer to the technical needs of the dynamic lighting" ([MobileSyrup](https://mobilesyrup.com/2023/09/11/sea-of-stars-level-design-sabotage-studio-thierry-boulanger-interview/)). Lesson: lighting decided up front dictates the asset format, and retrofitting it is costly.

**Hyper Light Drifter (Heart Machine).** The art is **480×270**: "very intentionally" low, because "it is pixel style, so why would we make it 1080p?" ([GamingBolt](https://gamingbolt.com/our-game-is-480p-yeah-its-low-resolution-and-very-intentionally-so); [Nintendo Life](https://www.nintendolife.com/news/2014/11/resolution_doesnt_matter_with_2d_games_says_hyper_light_drifter_developer)). 480×270 is ×4 to 1080p.

**Blasphemous (The Game Kitchen).** **640×360** native, so 1080p is a clean ×3. This comes from the community ([Steam thread citing PCGamingWiki](https://steamcommunity.com/app/774361/discussions/0/1629663905415486559)), not the developer. The team describes itself as "purist" about pixels ([Hollywood Reporter](https://www.hollywoodreporter.com/heat-vision/blasphemous-designer-purist-approach-games-pixel-art-style-1238370)).

**Children of Morta (Dead Mage).**
- "Relatively high-resolution pixel art" with hand-painted backgrounds, plus a **custom render pipeline** that adds lighting and post-processing to a standard 2D pixel pipeline ([postmortem](https://gamedeveloper.com/design/postmortem-children-of-morta)).
- The pixel art is stretched about 4× to HD "so our lighting could have a resolution as high as other normal 2D games" ([TechRaptor](https://techraptor.net/content/how-dead-mage-created-the-art-for-children-of-morta)), so lighting is **not** quantised to the art grid.

**Graveyard Keeper (Lazy Bear).** The most concrete cheap-lighting recipe found ([Game Developer](https://www.gamedeveloper.com/programming/graveyard-keeper-how-the-graphics-effects-are-made)):
- A time-of-day ambient gradient plus **10 LUTs** ("easy to make, easy to use, works really fast").
- Normal maps are made by painting light from 4 sides and merging them with a script.
- About **10 generic shadow sprites** (oval, thin, thick) are rotated in the vertex shader, with at most 4 shadows per object.
- Fog is horizontal cloud sprites, and tall sprite tops get less fog to fake altitude.
- Grass and wheat sway comes from a vertex shader that offsets x by y with a phase taken from position. Only some leaves in a crown animate.

**The Siege and the Sandfox.** Hand-painted normals on **32×32** tiles; the team says 16×16 is too small for meaningful volume. That took about 3 person-months, and "two 2k normal maps for practically the entire game world". Automatic normals "destroy the charm… too much of a shiny metallic look". Normals should sculpt big shapes, not detail ([Game Developer](https://gamedeveloper.com/art/adding-depth-to-2d-with-hand-drawn-normal-maps-in-i-the-siege-and-the-sandfox-i-); [80.lv](https://80.lv/articles/the-siege-and-the-sandfox-pixel-art-game-with-ue4/)).

**Octopath Traveler / HD-2D (Square Enix, UE4).**
- 2D pixel sprites sit on **mostly 3D backgrounds**. The team took its cue from PS1 games that put 2D characters on 3D or pre-rendered backgrounds.
- Fitting backgrounds to "paper-thin" sprites was the main difficulty ([Unreal spotlight](https://www.unrealengine.com/en-US/spotlights/octopath-traveler-s-hd-2d-art-style-and-story-make-for-a-jrpg-dream-come-true); [OT2 interview](https://www.unrealengine.com/developer-interviews/octopath-traveler-ii-builds-a-bigger-bolder-world-in-its-stunning-hd-2d-style)).
- Producers said sprites looked "lonely" on big screens, so they raised **tile variation and colour density** ([Nintendo Life on Triangle Strategy/HD-2D](https://www.nintendolife.com/news/2022/05/triangle-strategy-producers-talk-hd-2d-and-why-other-devs-havent-used-it)).
- The stated goal was art "that looks right whenever a screenshot is taken" ([Nintendo Life](https://www.nintendolife.com/news/2022/10/octopath-traveler-ii-devs-aimed-to-make-its-hd-2d-visuals-picture-perfect)).

**Stardew Valley.** **16×16** tiles, with maps built in Tiled. The layer stack is **Back** (ground and water), **Buildings** (collision), **Paths** (data), **Front** (drawn over actors who are north of it, e.g. tree tops) and **AlwaysFront** (always over actors, for foliage cover). Offset layers such as `Back-1` and `Back2` add art-only sub-layers, and collision lives only on the base layers ([SV wiki: Modding:Maps](https://stardewvalleywiki.com/Modding:Maps); [mapping](https://wiki.stardewvalley.net/Mapping)). This is the canonical tile-game separation of **art layers from logic layers**.

**RimWorld (Ludeon).** Natural terrain gets **soft faded borders** blended per cell by a shader, while man-made floors stay crisp. This is documented through mods that change it ([Workshop](https://steamcommunity.com/sharedfiles/filedetails/comments/2027252699)) and a community recreation ([godotshaders](https://godotshaders.com/shader/rimworld-style-tilemap-shader-with-tutorial-video/)). Ludeon has published no official write-up. The same idea, picking an alpha mask from the 8 neighbours, is Age of Empires II's "Blendomatic" ([openage docs](https://simonsan.github.io/openage-webdocs/sphinx/doc/media/blendomatic.html)).

**Wargroove (Chucklefish).** "High-resolution pixel art". The engine loads `.ase` files directly with per-frame timings and tags, and the game has about **15,000 frames**. Water reflects and distorts units, and the effects were tuned with the pixel artists "so they still look like pixel art". The palette swap had to work on every team colour ([Game Developer](https://gamedeveloper.com/design/an-inside-look-at-i-wargroove-s-i-wicked-design-choices)). Brice says pixel art is *not* cheaper than 3D. Native resolution and tile size are not published.

**Northgard (Shiro).** 3D with "lightly brushed", painterly textures ([bit-tech](https://www.bit-tech.net/reviews/gaming/pc/northgard-review/1/)). The map editor paints dirt, grass, forest-grass and cliff-rock materials per biome ([ModDB](https://www.moddb.com/news/major-update-northgard-map-editor)), so it is a splat-painted terrain with props on top. No technical talk was found.

**Kingdom Two Crowns and Stoneshard.** No primary technical sources found. Kingdom's water effect explanation shipped with the 2015 build ([Retronator](https://medium.com/retronator-magazine/the-fall-and-rise-of-kingdom-f6a3da699f0d)). Stoneshard's art came from historical illustration references and went through a full art rework ([GameBanshee, Update #33](https://gamebanshee.com/k448y)). Treat both as reference images only.

### Autotiling theory
- **Blob tileset** ([Boris the Brave](https://www.boristhebrave.com/2021/11/14/classification-of-tilesets/)): 8-neighbour masks give 256 cases, which reduce to **47** valid tiles, or **16** with rotation and mirroring.
- **Marching squares / corner Wang**: 4 corner bits give **16** tiles, or **6** with rotation and mirroring. **Edge Wang**: 16.
- **Dual grid** (popularised by Oskar Stålberg, ["Beyond Townscaper"](https://youtu.be/Uxeo9c-PX-w); [Jess::Codes](https://youtu.be/jEWFSv3ivTg); [Excalibur write-up](https://excaliburjs.com/blog/Dual%20Tilemap%20Autotiling%20Technique)): this is marching squares drawn on a grid **offset by half a cell**, so each visual tile's 4 corners sit on 4 logic-cell centres.
  - Logic stays a plain one-material-per-cell grid, so there are no "ambiguous" tiles.
  - The art is 16 tiles per material pair, or **5** unique shapes with rotation.
  - With more than 2 materials you either author pair sets (n² of them) or **stack one dual layer per material in priority order**, which is linear in the number of materials.
- Key point for Warhost: **47-blob versus dual-grid changes the tile count, not the look.** Either way the edge is quantised to 16 px, and that quantisation is what reads as "blobby". The look improves only when the edge mask has per-pixel noise, there are several variants per case, and a rim or shadow band is drawn over the seam (SoC's alpha-noise blend, RimWorld's fade).

### AI image generation for pixel art
- **Grid recovery.** Model "pixel art" is off-grid and anti-aliased. The standard fix ([jenissimo, dev.to](https://dev.to/jenissimo/how-to-tame-your-ai-pixel-art-3pk5); the `unfake` library on PyPI):
  1. **Detect scale** with Sobel edge profiles: peak spacing, then a histogram of the distances between peaks.
  2. **Find the phase** that maximises edge energy at the grid lines.
  3. **Quantise first** (Wu, to a small palette).
  4. **Downscale by dominant colour per block** if that colour beats the runner-up by more than 5%, otherwise take the mean. Plain nearest-neighbour "produces muddy edges and colour bleeding".
  5. **Re-quantise** after the downscale.

  Similar tools: [Pixel Snapper](https://help.scenario.com/articles/1753861053-pixel-snapper-the-essentials), [proper-pixel-art](https://pypi.org/project/proper-pixel-art/), [perfectPixel](https://github.com/harjeb/perfectPixel) and [fixelart](https://github.com/golota60/fixelart). All say heavily painterly output still needs hand touch-up.
- **Pixel-native models.** Retro Diffusion's RD Plus is trained at **≤256×256 native pixels** and accepts a palette image for strict colour adherence. RD Tile has single-tile, tile-variation, **tileset / tileset-advanced** ("blending textures to create smart transitions between materials"), tile-object and scene-object modes. It has **no palette strictness**, so it must be quantised afterwards ([Replicate readme](https://replicate.com/retro-diffusion/rd-tile/readme); [Scenario guide](https://help.scenario.com/en/articles/retro-diffusion-models-the-essentials/)).
- **Seamlessness.**
  - **Circular padding** in the convolutions makes output self-tiling, but it is best applied only in the late denoising steps to avoid a quality loss ([pattern-diffusion card](https://huggingface.co/Arrexel/pattern-diffusion)).
  - **Tiled Diffusion** produces many-to-many tileable sets ([arXiv 2412.15185](https://arxiv.org/html/2412.15185v4)).
  - **Seams between windows are fixed by inpainting** an overlap band.
  - None of these sources covers pixel art specifically, so grid snap and palette quantisation must follow them.
- **Whole-map generation.** No source shows a coherent one-shot image the size of a game map. Model output is about 1–2K px, which is only about 340–680 native pixels after a ×3 snap. Large maps therefore need **windowed generation with overlap plus inpainting**, guided by a layout image so gameplay features land where the sim expects them.
- **Texel density.** Mixing pixel sizes ("mixels") is the most-cited tell of amateur pixel art: pick one scale and size every asset to it ([Adobe](https://www.adobe.com/uk/products/firefly/discover/pixel-art-grid.html); [Relish](https://relishgames.com/journal/pixel-art-pipelines-best-tools-for-2026/); [yari-pixels](https://yari-pixels.github.io/Articles/mixels.html)).

## 2. Recurring patterns

1. **Logic grid ≠ art.** Every modern example separates the sim grid from what is drawn: Stardew's Buildings versus Back/Front, the dual grid's offset, SoC's marching-squares meshes over a cell map, Octopath's 3D under 2D. No shipped game here shows its logic grid in its terrain art.
2. **Ground is low-contrast and few-texture. Props carry the detail.** SoC uses about 16 small textures per faction, the concept's field spans about 4 values, and Octopath added density with props and variation, not busier ground. The readability complaints about SoC show what happens when the ground competes with the units.
3. **Edges are noisy blends, not shapes.** Alpha or height-noise splat edges (SoC), faded natural borders against crisp man-made ones (RimWorld), and Blendomatic masks. The transition band is where the art lives.
4. **A fixed layer stack:** ground material, then ground decals (ruts, tufts, flowers, scorch), then contact or cast shadows, then y-sorted props and units, then occluding canopy or roofs (Stardew Front/AlwaysFront, Eastward's split roofs), then weather, fog and light.
5. **Lighting sits on top of the pixels and is never auto-generated per pixel.** It is either hand-made (Siege & Sandfox and Eastward normals; Graveyard Keeper's 4-side paint) or a coarse multiply or LUT pass (SoC lightmap sprites, Graveyard Keeper's 10 LUTs and shadow sprites). The cheap pass gets most of the mood.
6. **Integer scale from a 16:9 base:** 480×270 (×4 to 1080p) or 640×360 (×3 to 1080p, ×2 to 720p, ×4 to 1440p, ×6 to 4K). Lighting can run at screen resolution (Children of Morta) while the art stays on the grid.
7. **Ambient motion is cheap and shader-driven,** not hand-animated: vertex sway with positional phase (Graveyard Keeper) and SoC's fixed 8-frame loops.
8. **High-fidelity pixel art is expensive**, as SoC, Wargroove and Siege & Sandfox all say. The winners spend that cost on a few materials and many reusable props, not on many terrains.
9. **AI pixel art needs a deterministic back end:** grid snap, then quantise to a fixed palette, then dominant-colour downscale, then re-quantise, then hand or automatic cleanup. Consistency comes from the shared palette and the shared grid, not from the prompt.

## 3. Recommendation for Warhost

### Resolution, grid, density
- **Native 640×360, integer scale only, camera snapped to whole native pixels, no runtime scaling or rotation of art.** The concept is already exactly this. A 480×270 base would enlarge units and shrink an RTS view that already has to show a lot.
- **Logic grid 16 px** (8 px if pathing needs it). It drives collision, pathing and build slots, and it **never shapes art edges**.
- **One art pixel equals one native pixel everywhere.** Units about 16 px, trees 30–45 px, the keep about 120×100, road width 10–14 px, tufts 3–6 px. Any generated asset whose detected pixel scale isn't exactly 1 after snapping is rejected.

### Palette
- Build a **master palette of about 48 colours** seeded from the concept's 41.
- Terrain gets **about 24** of them in a narrow mid-value band: grass base `#8b8e56`, tufts `#767746`/`#5c5d39`, shadow `#454b31`/`#353a2b`, plus earth, stone, water and blight ramps.
- Props add darker values and the shared near-black outline (`#201c20`).
- **Saturated reds, blues and yellows are reserved for team ramps and units.** Terrain may only use them as tiny poppy accents, at most 1–2 px each.
- Quantisation to this palette is mandatory for every asset, with no free colours.

### Map authoring: hybrid "baked megatexture"
The map is fixed, so tiles buy nothing at runtime. Bake the whole ground offline into one image, and keep props and canopy as sprites.
- **Size.** About 3072×3072 native px (192×192 cells) is a starting point to tune against keep spacing. 20 keeps on a ring of radius about 1,300 px sit about 400 px (two-thirds of a screen) apart.
- **Chunks.** Ship it as **512×512 indexed PNG chunks**, 36 in all and a few MB total. Draw only the visible chunks, at most 4 per frame at 640×360. Canvas 2D `drawImage` of pre-decoded `ImageBitmap`s is cheap. About 38 MB of RGBA once decoded: fine on desktop. On low-end mobile, decode only chunks near the camera.
- **Source of truth: `map/layout`**, a hand-authored, layered and versioned file (Tiled `.tmx`, or a small PNG set plus JSON). It holds:
  - a material-ID map at 16 px (grass, meadow, mud, field, track, road, ford, shallow water, deep water, scree, cobble);
  - vectors for roads, rivers, walls and forest outlines;
  - points for keep slots, shrines, mines, villages, camps and ruins.

  The sim reads this file directly, and the art is derived from it.

**Runtime layer stack** (Canvas 2D, back to front):
1. **Ground chunks (baked).** Material, edge blends, decals (ruts, tufts, stones, flowers), baked ambient occlusion under forest edges and walls, and baked static cast shadows from trees and buildings.
2. **Dynamic ground decals.** Blight creep, scorch, blood and trampled mud, drawn into a low-res mask and composited.
3. **Y-sorted sprites.** Props' trunks and bases, buildings, units and banners, each with a shared blob shadow (Graveyard Keeper style: about 6 generic shadow sprites).
4. **Canopy and roofs.** Tree crowns and building roofs as separate sprites, split the way Eastward splits them. When a squad you own or can see is under a crown, fade that crown with a 50% checker-dither cutout, never a full hide. **Units must never be invisible**: this is an RTS, and SoC's readability complaints are the warning.
5. **Atmosphere.** Cloud-shadow sprites drifting with `multiply`, the Blight tint, and fog of war.
6. **Grade.** A single time-of-match LUT or colour multiply, e.g. darker and redder as the Blight closes in. No normal maps: they cost about 3 person-months for Siege & Sandfox, risk the "shiny" look, and are poorly suited to Canvas 2D.

### Asset pipeline (image model plus post-processing)
1. **Lock the reference kit.** Extract the master palette from the concept. Cut 6–10 reference crops from the concept (grass field, path, forest edge, wall, stone, keep) to use as style references for every call.
2. **Materials.** For each of the roughly 11 ground materials, generate several **256×256 native seamless swatches**, either at native resolution (RD Tile style) or at ×4 and snapped.
   - Seamless means circular padding or a wrap-and-inpaint: offset by half, then inpaint the cross.
   - Then snap to the grid (Sobel scale and phase detection, dominant-colour downscale), quantise to the palette, and verify the tiling by wrap-diffing the edges.
   - Keep the swatches low-contrast. Reject any whose luminance spread exceeds the concept's (about p5 88 to p50 134 for grass).
3. **Blockout render** (deterministic code, in `build_art.py`):
   - Fill the materials from the swatches using **per-material dual-grid layers in priority order**, but with **per-pixel edges**: corner weights upsampled to 1 px, then perturbed by a height or noise texture per material (SoC's alpha-noise trick), then thresholded, with a 1–2 px darker rim on the "upper" material.
   - Roads and rivers are **stroked splines** with jittered width plus a rut or bank line, not tiles.
   - Scatter decals from a small sprite library by Poisson-disc sampling, with densities taken from the material.
   - The output is a correct but plain full map at native resolution.
4. **AI refinement in overlapping windows.**
   - Cut the blockout into windows of about 320×320 native with 64 px overlap, upscale ×3–4, and run the image model in **edit/img2img mode** at low to moderate strength.
   - Each call gets the concept crops as style references and a prompt per biome, plus a mask that protects gameplay-critical areas (roads, fords, keep slots).
   - Snap each result back to the grid and quantise it.
   - Merge the windows through a noisy seam that runs down the middle of each overlap. Re-inpaint any seam that fails a palette or edge-continuity check.
   - This is the "generate the whole map and slice it" approach done safely: the layout constrains it, it is local enough for the model's resolution limit, and it can be re-run per window.
5. **Props as sprites.**
   - Generate trees (crown and trunk as separate layers), bushes, rocks, wall runs, fences, ruins, shrines, mines, village houses and keep tiers (roof and walls separate) on a flat key colour.
   - Snap, quantise, add the near-black outline and key out the background.
   - Make about 8–12 variants per common prop, since repetition is what reads as "tileset".
   - Place them by the layout's forest polygons and points with Poisson jitter. Bake each prop's cast shadow and AO into the ground chunks, and keep the prop itself as a runtime sprite for y-sort and canopy fade.
6. **Hand pass.** Fix landmarks only (keeps, shrines, the centre) in Aseprite. The deterministic pipeline must stay re-runnable, so hand edits live in an overlay layer of patches that the build applies last.
7. **Automatic quality gates in the build.**
   - 100% palette compliance.
   - Detected pixel scale exactly 1.
   - Orphan single pixels below a threshold.
   - Ground luminance inside the band.
   - A **readability test**: composite every team ramp's unit sprites at random spots, measure the luminance and colour contrast against the ground, and fail if any falls below a floor.
   - Visual diff against concept crops at ×3 for a human review sheet.

What not to do:
- Don't keep the current 16 px blob-mask tiles.
- Don't generate whole screens and hand-place them as backgrounds. The map would drift from the sim and couldn't be regenerated.
- Don't add per-pixel normal-mapped lighting.
- Don't use any colour outside the master palette.
