"""Bake the Warhost art from the generated masters. Run with Python 3.12+, Pillow, NumPy and SciPy."""
import argparse
import io
import json
import math
import random
import zipfile
from functools import lru_cache
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps
from scipy import ndimage

ART = Path(__file__).resolve().parents[1]
HEX = """
201c20 323034 3c332b 554033 77513a 946344 ac7954 cf9c68 ead09d ebbb83
353a2b 454b31 5c5d39 767746 8b8e56 a1a16b b5a474 cfb887
373d4c 51525c 696b72 85868d a7a6aa c9c7c5 e5e0c9 505872 717a94 949eb8
394b49 596f69 69461a 9c691d ce9c3c f0c766
542632 842e38 ba4147 ec6960 2c344f 334b81 4c71b5 86a9db 98452c c46c33
3d0f3d 7a1f7a b82eb8 f25ef2
""".split()
RGB = np.array([tuple(bytes.fromhex(c)) for c in HEX], np.uint8)
KEY = 44
CLEAR = 255
NEAREST = Image.Resampling.NEAREST
BOX = Image.Resampling.BOX
# Standing height including carried equipment. A levy's helmet sits below its spear tip.
HEIGHT = {"levy-spears": 20, "crossbows": 15, "knights": 20, "flagellants": 15,
          "ogre-mercs": 24, "great-cannon": 20, "hedge-wizard": 17, "rat-catchers": 14}
LANDMARKS = ["keep-1", "keep-2", "keep-3", "keep-ruined", "war-banner", "shrine"]
SCENES = ["mud-rust", "old-world-green", "ashen-winter"]
TILES = ["grass", "mud", "road", "water", "forest-canopy", "cliff", "rocks", "field",
         "ruins", "bridge-ns", "shrine-base", "courtyard", "leaf-grass", "reeds", "scree", "stubble"]
TEAM = {"crimson": (34, 35, 36, 37), "royal": (38, 39, 40, 41), "mustard": (30, 31, 32, 33)}
PHASE = ["idle", "walk-1", "walk-2", "attack-1", "attack-2", "death"]
FACING = ["south", "east", "north", "west"]


def source(root, name):
    if root.is_dir():
        with Image.open(root / (name + ".png")) as image:
            return image.convert("RGBA")
    with zipfile.ZipFile(root) as archive:
        return Image.open(io.BytesIO(archive.read(name + ".png"))).convert("RGBA")


def rgba(indices):
    table = np.zeros((256, 4), np.uint8)
    table[:len(RGB), :3] = RGB
    table[:len(RGB), 3] = 255
    return Image.fromarray(table[indices])


def oklab(colors):
    rgb = (colors.astype(np.float32) / 255)
    linear = np.where(rgb <= .04045, rgb / 12.92, ((rgb + .055) / 1.055) ** 2.4)
    lms = np.cbrt(linear @ np.array([[.4122215,.2119035,.0883025], [.5363325,.6806995,.2817188],
                                     [.051446,.107397,.6299787]], np.float32))
    return lms @ np.array([[.2104543,1.9779985,.025904], [.7936178,-2.4285922,.7827718],
                           [-.004072,.4505937,-.8086758]], np.float32)


@lru_cache(None)
def color_lookup(sprite):
    # Material colours and heraldry use disjoint tables, including shaded cloth.
    allowed = list(range(34)) + [42, 43] if sprite else list(range(KEY))
    levels = np.arange(32) * 8 + 4
    samples = np.stack(np.meshgrid(levels, levels, levels, indexing="ij"), -1).reshape(-1,3)
    diff = oklab(samples)[:,None,:] - oklab(RGB[allowed])[None,:,:]
    return np.array(allowed, np.uint8)[np.argmin((diff * diff).sum(2), axis=1)].reshape(32,32,32)


def indices(image, sprite=False, terrain=False):
    a = np.asarray(image)
    color = a[:,:,:3].astype(np.int16)
    if terrain:
        # A small desaturation keeps foliage and plough furrows behind the troops.
        lum = color @ np.array([.30,.59,.11])
        color = (.9 * color + .1 * lum[:,:,None]).astype(np.int16)
    r,g,b = color.transpose(2,0,1)
    idx = color_lookup(sprite)[r >> 3, g >> 3, b >> 3]
    if sprite:
        cloth = (r > g * 1.3 + 4) & (b > g * 1.25 + 3) & (b > r * .48) & (r > b * .62)
        # A ramp in sRGB intensity, preserving the generated folds and lighting.
        value = np.maximum(r, b)
        idx[cloth] = KEY + np.digitize(value[cloth], [67, 120, 182])
    idx[a[:,:,3] < 175] = CLEAR
    return idx


def grid_axis(energy):
    # Frequency and phase of source edge energy. Ignore broad compositional changes.
    energy = np.maximum(0, energy - ndimage.gaussian_filter1d(energy, 3.0))
    pos = np.arange(len(energy)) + 1
    if not energy.sum():
        return (1., 0., 0.)
    periods = np.arange(2, 14.01, .1)
    coeff = np.exp((-2j * np.pi) * pos[None,:] / periods[:,None]) @ energy
    strength = np.abs(coeff) / energy.sum()
    i = np.argmax(strength)
    return periods[i], (-np.angle(coeff[i]) * periods[i] / (2 * np.pi)) % periods[i], strength[i]


def measure_grid(image):
    a = np.asarray(image).astype(np.int16)
    # Premultiply here so invisible RGB cannot contribute phase information.
    rgb = a[:,:,:3] * (a[:,:,3:] > 174)
    x = np.abs(np.diff(rgb[::5], axis=1)).mean((0,2))
    y = np.abs(np.diff(rgb[:,::5], axis=0)).mean((1,2))
    return grid_axis(x), grid_axis(y)


def snap_if_regular(idx, grid, target, origin):
    # Different sprites often have different source-grid origins. If the image has no
    # convincing global lattice, vote the original samples straight onto the game grid.
    h,w = idx.shape
    axes = []
    for size,out,offset,(period,phase,strength) in zip((w,h),target,origin,grid):
        if strength >= .20 and period <= size / out and size >= 3 * period:
            centers = np.arange((phase + period / 2 - offset) % period, size, period)
            axes.append(np.minimum(centers.astype(int), size-1))
        else:
            axes.append(np.arange(size))
    return idx[np.ix_(axes[1],axes[0])]


def bake(idx, size, grid, origin=(0,0), sprite=False):
    sample = snap_if_regular(idx, grid, size, origin)
    weights = []
    values = np.unique(sample)
    values = values[values != CLEAR]
    if not len(values):
        raise ValueError("Empty source frame")
    for value in values:
        mask = Image.fromarray((sample == value).astype(np.uint8) * 255)
        coverage = np.asarray(mask.resize(size, BOX)).astype(np.float32)
        if sprite and value >= KEY:
            coverage *= 1.35
        weights.append(coverage)
    winner = values[np.argmax(weights, axis=0)]
    if sprite:
        coverage = Image.fromarray((sample != CLEAR).astype(np.uint8)*255).resize(size, BOX)
        winner[np.asarray(coverage) < 85] = CLEAR
        # Only remove unconnected one-pixel flecks. Preserve thin shafts and blade tips.
        labels, _ = ndimage.label(winner != CLEAR, np.ones((3,3)))
        count = np.bincount(labels.ravel())
        winner[(labels > 0) & (count[labels] == 1)] = CLEAR
    return winner


def extract_sheet(image, columns, rows, checker=False):
    a = np.array(image)
    occupied = a[:,:,3] >= 175
    if checker:
        color = a[:,:,:3]
        background = (np.min(color,axis=2) > 177) & (np.ptp(color,axis=2) < 24)
        # Discard neutral checkerboard connected to the matte, retain enclosed plate glints.
        reached = ndimage.binary_propagation(~occupied, mask=~occupied | background)
        occupied &= ~reached
    labels, total = ndimage.label(occupied, np.ones((3,3)))
    counts = np.bincount(labels.ravel())
    boxes = ndimage.find_objects(labels)
    h,w = occupied.shape
    parts = {(r,c): [] for r in range(rows) for c in range(columns)}
    for label in range(1,total+1):
        if counts[label] < 50:
            continue
        y,x = boxes[label-1]
        row = min(rows-1, int((y.start+y.stop)*.5*rows/h))
        col = min(columns-1, int((x.start+x.stop)*.5*columns/w))
        parts[row,col].append(label)
    frames = {}
    for cell, ids in parts.items():
        if not ids:
            raise ValueError(f"Missing sprite at {cell}")
        largest = max(ids, key=lambda k: counts[k])
        by,bx = boxes[largest-1]
        # Keep detached pieces near the main figure (flail heads and staff sparks).
        ids = [k for k in ids if max(bx.start-boxes[k-1][1].stop, boxes[k-1][1].start-bx.stop,
                                     by.start-boxes[k-1][0].stop, boxes[k-1][0].start-by.stop) < 26]
        x0 = min(boxes[k-1][1].start for k in ids)
        x1 = max(boxes[k-1][1].stop for k in ids)
        y0 = min(boxes[k-1][0].start for k in ids)
        y1 = max(boxes[k-1][0].stop for k in ids)
        pixels = a[y0:y1,x0:x1].copy()
        pixels[:,:,3] = np.isin(labels[y0:y1,x0:x1], ids).astype(np.uint8)*255
        frames[cell] = (Image.fromarray(pixels), (x0,y0))
    return frames


def grid_report(grid):
    return [{"period": round(float(p),2), "phase":round(float(o),2),
             "confidence":round(float(s),3)} for p,o,s in grid]


def write_json(path, data):
    path.write_text(json.dumps(data,indent=2) + "\n")


def build_sprites(root, out, stats):
    frame_w,frame_h = 48,32
    sheet = np.full((4*frame_h*len(HEIGHT)+96, 6*frame_w+6*48), CLEAR,np.uint8)
    # Two characters per horizontal band, each facing occupies one row.
    sheet = sheet[:4*frame_h*math.ceil(len(HEIGHT)/2) + 96]
    images = {}
    frames = {}
    def add(name, sprite, x, y, w, h, anchor):
        assert sprite.shape == (h,w)
        sheet[y:y+h,x:x+w] = sprite
        frames[name] = {"rect":[x,y,w,h], "pivot":list(anchor)}
        images[name] = sprite
    for i,(name,height) in enumerate(HEIGHT.items()):
        image = source(root,name)
        grid = measure_grid(image)
        stats[name] = grid_report(grid)
        frameset = extract_sheet(image,6,3,checker=name=="knights")
        for row,direction in enumerate(FACING):
            original_row = 1 if direction=="west" else row
            base_h = frameset[original_row,0][0].height
            factor = height/base_h
            for column,phase in enumerate(PHASE):
                crop, origin = frameset[original_row,column]
                size = (max(1,round(crop.width*factor)), max(1,round(crop.height*factor)))
                sprite = bake(indices(crop,True),size,grid,origin,sprite=True)
                body = np.where(sprite[int(size[1]*.70):,:] != CLEAR)[1]
                foot = int(round(float(np.median(body)))) if phase!="death" else size[0]//2
                canvas = np.full((frame_h,frame_w),CLEAR,np.uint8)
                left = frame_w//2-foot
                top = 29-size[1]
                if top<0 or left<0 or left+size[0]>frame_w:
                    raise ValueError(f"Clipped {name}/{direction}/{phase}: {size}")
                canvas[top:29,left:left+size[0]] = sprite
                if direction=="west":
                    canvas = np.roll(np.fliplr(canvas),1,axis=1)
                x = ((i%2)*6 + column)*frame_w
                y = ((i//2)*4 + row)*frame_h
                add(f"{name}/{direction}/{phase}",canvas,x,y,frame_w,frame_h,(24,29))
    y = sheet.shape[0]-96
    image = source(root,"landmarks")
    grid = measure_grid(image)
    stats["landmarks"] = grid_report(grid)
    items = extract_sheet(image,3,2)
    for i,(name,height) in enumerate(zip(LANDMARKS,[48,56,68,42,24,32])):
        crop,origin = items[divmod(i,3)]
        size = (round(height*crop.width/crop.height),height)
        piece = bake(indices(crop,True), size,grid,origin,sprite=True)
        add(name,piece,i*96+(96-size[0])//2,y+76-height,*size,(size[0]//2,height))
    rgba(sheet).save(out/"sheets/units.png")
    atlas = {"image":"units.png", "origin":"top-left", "rectFormat":"[x,y,width,height]",
             "pivotFormat":"integer foot position from top left; y is exclusive",
             "teamRamp":["#"+c for c in HEX[KEY:]],
             "animations":{"idle":["idle"],"walk":["walk-1","walk-2"],
                           "attack":["attack-1","attack-2"],"death":["death"]},
             "directions":FACING,"units":list(HEIGHT),"objects":LANDMARKS,"frames":frames}
    write_json(out/"sheets/units.json",atlas)
    return images


def tile_edges(tile):
    tile = tile.copy()
    tile[:, -1] = tile[:, 0]
    tile[-1, :] = tile[0, :]
    return tile


def build_terrain(root, out, stats):
    image = source(root,"terrain-materials")
    grid = measure_grid(image)
    stats["terrain-materials"] = grid_report(grid)
    tiles = {}
    for i,name in enumerate(TILES):
        r,c = divmod(i,4)
        origin = (round(c*image.width/4), round(r*image.height/4))
        box = (*origin, round((c+1)*image.width/4), round((r+1)*image.height/4))
        idx = indices(image.crop(box),terrain=True)
        tiles[name] = bake(idx,(16,16),grid,origin)
        if name in ("grass","road","water","mud","field","forest-canopy","cliff","stubble","courtyard"):
            tiles[name] = tile_edges(tiles[name])
    tiles["bridge-ew"] = np.rot90(tiles["bridge-ns"])
    y,x = np.mgrid[:16,:16] - 7.5
    for material in ("road","water"):
        radius = 4.0 if material == "road" else 5.0
        for bits in range(16):
            mask = x*x + y*y <= radius*radius
            for i, arm in enumerate(((y<0)&(abs(x)<radius),(x>0)&(abs(y)<radius),
                                     (y>0)&(abs(x)<radius),(x<0)&(abs(y)<radius))):
                if bits & (1<<i):
                    mask |= arm
            suffix = "".join(ch for i,ch in enumerate("nesw") if bits & (1<<i)) or "isolated"
            tiles[material+"-"+suffix] = np.where(mask,tiles[material],tiles["grass"])
        # Water/road on one entire side, plus convex and concave corners, for wider areas.
        for k,ch in enumerate("nesw"):
            mask = np.rot90(y<0,-k)
            tiles[material+"-edge-"+ch] = np.where(mask,tiles[material],tiles["grass"])
        for k,ch in enumerate(("nw","ne","se","sw")):
            corner = np.rot90((x+8)**2 + (y+8)**2 < 64,-k)
            tiles[material+"-outer-"+ch] = np.where(corner,tiles[material],tiles["grass"])
            tiles[material+"-inner-"+ch] = np.where(corner,tiles["grass"],tiles[material])
    cols = 12
    rows = math.ceil(len(tiles)/cols)
    atlas = np.full((16*rows,16*cols),CLEAR,np.uint8)
    coords = {}
    for i,(name,tile) in enumerate(tiles.items()):
        r,c = divmod(i,cols)
        atlas[r*16:r*16+16,c*16:c*16+16] = tile
        coords[name] = [c,r]
    rgba(atlas).save(out/"sheets/terrain.png")
    write_json(out/"sheets/terrain.json", {"image":"terrain.png","tileSize":16,"grid":[cols,rows],
               "coordFormat":"[column,row], zero based, top-left",
               "networkSuffix":"Connected sides clockwise from north. edge/outer suffix names the material side; inner names the grass cutout.",
               "tiles":coords})


# Each entry places one staggered warband about a world-space centre at native resolution.
# Tuple: team, muster card, facing, centre x/y, files, ranks, action.
ARMIES = {
"mud-rust": [
    ("crimson","levy-spears","east",190,130,4,2,"walk"), ("crimson","crossbows","east",226,172,3,2,"attack"),
    ("crimson","levy-spears","east",302,192,4,2,"attack"), ("crimson","knights","east",240,229,3,2,"walk"),
    ("royal","levy-spears","west",350,195,4,2,"attack"), ("royal","crossbows","west",408,206,4,2,"attack"),
    ("royal","knights","west",467,172,3,2,"walk"), ("mustard","flagellants","south",370,120,3,2,"walk"),
    ("mustard","ogre-mercs","south",372,151,2,1,"walk")],
"old-world-green": [
    ("crimson","crossbows","east",171,183,4,2,"attack"), ("crimson","levy-spears","east",284,176,4,2,"attack"),
    ("crimson","knights","east",222,130,3,2,"walk"), ("crimson","great-cannon","east",129,209,2,1,"attack"),
    ("royal","levy-spears","west",331,180,4,2,"attack"), ("royal","crossbows","west",397,166,4,2,"attack"),
    ("royal","knights","west",437,128,3,2,"walk"), ("mustard","flagellants","north",337,249,4,2,"walk"),
    ("mustard","ogre-mercs","north",313,220,2,1,"attack"), ("mustard","hedge-wizard","north",371,266,1,1,"idle")],
"ashen-winter": [
    ("crimson","levy-spears","east",275,185,4,2,"attack"), ("crimson","crossbows","east",174,149,4,2,"attack"),
    ("crimson","knights","east",224,225,3,2,"walk"), ("crimson","great-cannon","east",129,166,2,1,"attack"),
    ("royal","knights","west",337,182,3,2,"attack"), ("royal","levy-spears","west",411,143,4,2,"walk"),
    ("royal","crossbows","west",438,208,4,2,"attack"), ("royal","rat-catchers","west",467,242,4,2,"walk"),
    ("crimson","ogre-mercs","east",269,157,2,1,"attack")]}
STANDARDS = {"mud-rust":[("crimson",163,139),("royal",450,198),("mustard",388,121)],
             "old-world-green":[("crimson",197,164),("royal",417,158),("mustard",349,264)],
             "ashen-winter":[("crimson",194,157),("royal",419,196)]}
FALLEN = {"mud-rust":[("crimson",329,207),("royal",308,177)],
          "old-world-green":[("royal",304,193),("crimson",320,168)],
          "ashen-winter":[("crimson",306,199),("royal",302,173)]}


def build_scenes(root, out, images, stats):
    shade = color_lookup(False)
    darker = (RGB[:KEY].astype(float) * [.77,.77,.81]).astype(int) >> 3
    shadow = shade[darker[:,0],darker[:,1],darker[:,2]]
    for i,scene in enumerate(SCENES):
        image = source(root,scene)
        grid = measure_grid(image)
        stats[scene] = grid_report(grid)
        ground = bake(indices(image,terrain=True),(640,360),grid)
        rng = random.Random(840+i)
        actors = []
        for team,unit,facing,cx,cy,files,ranks,action in ARMIES[scene]:
            dx,dy = (19,13) if unit in ("knights","ogre-mercs","great-cannon") else (12,10)
            for row in range(ranks):
                for col in range(files):
                    side = col-(files-1)/2
                    x = round(cx + side*dx + row*3 + rng.uniform(-2,2))
                    y = round(cy + (row-(ranks-1)/2)*dy + side*(2 if facing=="east" else -2)
                              + rng.uniform(-2,2))
                    phase = action if action=="idle" else f"{action}-{rng.randint(1,2)}"
                    if action=="attack" and rng.random()<.20:
                        phase="idle"
                    actors.append((y,x,team,f"{unit}/{facing}/{phase}"))
        actors += [(y,x,team,"war-banner") for team,x,y in STANDARDS[scene]]
        actors += [(y,x,team,"levy-spears/east/death") for team,x,y in FALLEN[scene]]
        for y,x,team,key in sorted(actors):
            sprite = images[key]
            h,w = sprite.shape
            sx,sy = (24,29) if "/" in key else (w//2,h)
            left,top = x-sx,y-sy
            # Flat contact shadow follows the feet's footprint and stays on palette.
            foot_pixels = np.where(sprite[max(0,sy-4):sy,:] != CLEAR)
            if len(foot_pixels[1]):
                a,b = int(foot_pixels[1].min()), int(foot_pixels[1].max())
                ground[y-1,left+a+1:left+b+3] = shadow[ground[y-1,left+a+1:left+b+3]]
                ground[y,left+a+2:left+b+2] = shadow[ground[y,left+a+2:left+b+2]]
            layer = ground[top:top+h,left:left+w]
            opaque = sprite != CLEAR
            swapped = sprite.copy()
            cloth = opaque & (sprite >= KEY)
            swapped[cloth] = np.array(TEAM[team])[sprite[cloth] - KEY]
            layer[opaque] = swapped[opaque]
        native = rgba(ground).convert("RGB")
        native.save(out/f"concepts/{scene}.png",optimize=True)
        native.resize((1920,1080),NEAREST).save(out/f"concepts/{scene}-3x.png",optimize=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--sources",type=Path,default=ART/"tools/generated-masters.zip")
    parser.add_argument("--out",type=Path,default=ART)
    args = parser.parse_args()
    for directory in ("concepts","sheets"):
        (args.out/directory).mkdir(parents=True,exist_ok=True)
    stats = {}
    sprites = build_sprites(args.sources,args.out,stats)
    build_terrain(args.sources,args.out,stats)
    build_scenes(args.sources,args.out,sprites,stats)
    Image.fromarray(RGB.reshape(1,-1,3)).save(args.out/"sheets/palette.png")
    for name,axes in stats.items():
        print(name, " / ".join(f"{a['period']:.1f}px ({a['confidence']:.2f})" for a in axes))


if __name__=="__main__":
    main()
