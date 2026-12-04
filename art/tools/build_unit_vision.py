"""Bake the three unit line-ups and matched-combat study from the imagegen masters."""
import argparse
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps
from scipy import ndimage

import build_art as art

SHEETS = {
    "a": "3e6d9aa4-b072-4391-a8ff-92e2fcf74a87",
    "b": "2f2b4884-7a85-45d0-8670-392d483d6d46",
    "c": "8af5745e-99f1-4b2e-8733-07d694d831cb",
    "support": "6cb276cb-ee70-42bb-aa08-cdd75edf3641",
    "effects": "7fa0a761-e1f4-4087-bd76-13b779584b74",
    "finishes": "8ca29c1f-db2c-48ad-bb34-28086b4680e0",
    "retake3": "02316b94-ffc5-46a0-816c-9bd3ffe15886",
    "retake2": "c17f1e67-c79b-4219-bfbd-64b0f7fe22e6",
    "glyphs": "e2eb383c-285f-4941-960a-b9870801a4a1",
}
# Card order also indexes the heraldic device sheet.
CARDS = [
    (1, "Levy Spears", "Line", (11, 20)), (4, "Shieldwall", "Line", (12, 15)),
    (5, "Halberdiers", "Line", (15, 20)), (6, "Greatswords", "Line", (14, 20)),
    (7, "Flagellants", "Line", (13, 17)), (2, "Crossbows", "Shot", (15, 15)),
    (8, "Longbows", "Shot", (13, 19)), (9, "Handgunners", "Shot", (18, 15)),
    (3, "Knights", "Horse", (24, 21)), (10, "Outriders", "Horse", (19, 19)),
    (11, "Border Reivers", "Horse", (20, 22)), (12, "War Hounds", "Beast", (15, 9)),
    (13, "Ogre Mercs", "Big", (22, 22)), (14, "Troll Pack", "Big", (22, 21)),
    (23, "Rat-catchers", "Rogue", (15, 14)), (24, "Prospectors", "Rogue", (14, 17)),
    (15, "Great Cannon", "Engine", (25, 13)), (16, "Mortar", "Engine", (19, 14)),
    (17, "Siege Ram", "Engine", (30, 20)), (18, "Palisade & Bolt-thrower", "Engine", (29, 19)),
    (19, "Hedge Wizard", "Arcane", (13, 18)), (20, "Warrior Priest", "Arcane", (14, 16)),
    (21, "Witch Hunters", "Arcane", (17, 17)), (22, "Necromancer", "Arcane", (15, 17)),
]
SUPPORT = [
    ("Bearer", (21, 28)), ("Rammer", (12, 15)), ("Acolyte", (10, 14)), ("Undead", (9, 15)),
    ("Thrust", (21, 14)), ("Swing", (18, 16)), ("Fallen", (15, 5)), ("Terrier", (6, 5)),
]
EFFECTS = [
    ("Flame", (7, 12)), ("Dust", (7, 3)), ("Blood", (7, 3)), ("Bolt", (7, 3)),
    ("Pennant", (17, 9)), ("Icon", (4, 13)), ("Match", (12, 15)), ("Handler", (11, 15)),
]
CLEAR = art.CLEAR
KEY = art.KEY


def source(directory, key):
    named = directory / (key + ".png")
    return Image.open(named if named.exists() else directory / f"exec-{SHEETS[key]}.png").convert("RGBA")


def cell(sheet, column, row, cols, rows):
    w, h = sheet.size
    box = (round(w * column / cols), round(h * row / rows),
           round(w * (column + 1) / cols), round(h * (row + 1) / rows))
    return sheet.crop(box)


def make_sprite(frame, size, effect=False, projectile=False):
    data = np.array(frame)
    r, g, b = data[:, :, :3].astype(np.int16).transpose(2, 0, 1)
    matte = (g - r > 38) & (b - r > 38) & (g > 90) & (b > 90)
    data[:, :, 3] = np.where(matte, 0, 255)
    if not effect:
        # Ignore fragments across a cell boundary (e.g. the next fighter's boot).
        components, total = ndimage.label(~matte)
        if total:
            counts = np.bincount(components.ravel())
            data[:, :, 3][(components > 0) & (counts[components] < counts[1:].max()*.005)] = 0
    frame = Image.fromarray(data)
    x, y, right, bottom = frame.getbbox()
    frame = frame.crop((x, y, right, bottom))
    if projectile:
        # The outline occupies most of a two-row box. Sample its actual lit shaft
        # and head through the centre before baking the six native projectile pixels.
        middle = frame.height//2
        frame = frame.crop((0, middle-3, frame.width, middle+4))
    idx = art.indices(frame, sprite=not effect)
    if not effect:
        # The image generator puts red-violet wine in the requested magenta fabrics.
        # The locked palette's skin, iron, wood, and flame all lie outside this wedge.
        r, g, b = np.asarray(frame)[:, :, :3].astype(np.int16).transpose(2, 0, 1)
        dyed = (r > g * 1.24 + 4) & (b > g * 1.16 + 4) & (b > r * .33) & (idx != CLEAR)
        idx[dyed] = KEY + np.digitize(r[dyed], [65, 125, 212])
    grid = art.measure_grid(frame)
    sprite = art.bake(idx, size, grid, sprite=True)
    if not effect:
        # A dark outline can win a plurality against several adjacent skin or
        # steel tones even inside the body. Recover those interior materials
        # from their mean colour on the same snapped lattice; retain the rim.
        rgba = np.asarray(frame)
        snapped = np.stack([art.snap_if_regular(channel, grid, size, (0, 0))
                            for channel in rgba.transpose(2, 0, 1)], axis=-1)
        average = Image.fromarray(snapped).convert("RGBa").resize(size, art.BOX).convert("RGBA")
        alt = art.indices(average, sprite=True)
        inside = ndimage.binary_erosion(sprite != CLEAR)
        restore = inside & (sprite == 0) & (alt < KEY)
        sprite[restore] = alt[restore]
    return sprite


def read_art(directory):
    sprites = {}
    for name, specs in [
        (key, [(c[1], c[3]) for c in CARDS[i*8:(i+1)*8]]) for i, key in enumerate("abc")
    ] + [("support", SUPPORT), ("effects", EFFECTS)]:
        sheet = source(directory, name)
        for i, (key, size) in enumerate(specs):
            frame = cell(sheet, i % 4, i // 4, 4, 2)
            sprites[key] = make_sprite(frame, size, name == "effects" and i < 4)
    sizes = {name: size for _, name, _, size in CARDS} | dict(SUPPORT)
    replacements = {
        "retake3": ["Halberdiers", "Flagellants", "Crossbows", "Handgunners", "Outriders",
                    "War Hounds", "Ogre Mercs", "Troll Pack"],
        "retake2": ["Rat-catchers", "Prospectors", "Warrior Priest", "Witch Hunters",
                    "Necromancer", "Hedge Wizard", "Rammer"],
    }
    for master, names in replacements.items():
        sheet = source(directory, master)
        for i, name in enumerate(names):
            sprites[name] = make_sprite(cell(sheet, i % 4, i // 4, 4, 2), sizes[name])
    finishes = [("Crossbows", (17, 15)), ("Outriders", (19, 19)), ("Troll Pack", (22, 21)),
                ("Low spear", (21, 14)), ("High sword", (14, 20)), ("Recoil", (18, 15)),
                ("Level sword", (20, 16)), ("Bolt", (6, 1))]
    sheet = source(directory, "finishes")
    for i, (name, size) in enumerate(finishes):
        sprites[name] = make_sprite(cell(sheet, i%4, i//4, 4, 2), size, name == "Bolt", name == "Bolt")
    # Keep the inked silhouette in the largest cloth areas. The darkest folds
    # can use the shared brown-black ramp while the mid-tones remain swappable.
    troops = {c[1] for c in CARDS if c[2] != "Engine"} | {
        "Rammer", "Match", "Handler", "Acolyte", "Undead", "Thrust", "Swing",
        "Low spear", "High sword", "Level sword", "Recoil"}
    for name in troops:
        sprite = sprites[name]
        occupied = sprite != CLEAR
        dyed = occupied & (sprite >= KEY)
        budget = int(occupied.sum()*.35)
        excess = max(0, int(dyed.sum()) - budget)
        if excess:
            # Select in shade order, preferring existing outer and material edges.
            edge_distance = ndimage.distance_transform_edt(dyed)
            y, x = np.where(dyed & (sprite <= KEY+1))
            order = np.lexsort((x, y, edge_distance[y,x], sprite[y,x]))
            rank = order[:excess]
            sprite[y[rank], x[rank]] = np.where(sprite[y[rank], x[rank]] == KEY, 0, 2)
    return sprites


def glyphs(directory):
    sheet = source(directory, "glyphs").convert("L")
    # The glyphs were generated on unequal row pitches. These cuts run through
    # the actual white gutters, leaving both the spear stem and bow tip intact.
    cuts = [0, 284, 577, 808, sheet.height]
    glyph = []
    for i in range(24):
        row, col = divmod(i, 6)
        tile = sheet.crop((col * sheet.width // 6, cuts[row], (col+1)*sheet.width//6, cuts[row+1]))
        ink = ImageOps.invert(tile).point(lambda v: 255 if v >= 128 else 0)
        ink = ink.crop(ink.getbbox())
        # Each pennant has a fixed 5×5 device. Preserve fine negative features
        # such as the skull's eyes and separate the three palisade stakes.
        threshold = {3: 73, 5: 94, 13: 145, 15: 102, 19: 180, 23: 150}.get(i, 115)
        glyph_mask = np.asarray(ink.resize((5, 5), art.BOX)) >= threshold
        glyph.append(glyph_mask)
    return glyph


def paste(layer, sprite, x, y):
    h, w = sprite.shape
    area = layer[y:y+h, x:x+w]
    np.copyto(area, sprite, where=sprite != CLEAR)


def make_standard(sprites, glyph):
    result = sprites["Bearer"].copy()
    # Preserve the generated carrier and pole. Mount the generated swallowtail on its hoist.
    result[:13, 7:] = CLEAR
    paste(result, sprites["Pennant"], 4, 1)
    result[3:8, 6:11][glyph] = 0
    return result


def swap(sprite, team):
    result = sprite.copy()
    if team:
        mask = (sprite >= KEY) & (sprite != CLEAR)
        result[mask] = np.asarray(art.TEAM[team], np.uint8)[sprite[mask]-KEY]
    return result


def terrain():
    original = art.source(art.ART / "tools/.work", "old-world-green")
    return art.bake(art.indices(original, terrain=True), (640, 360), art.measure_grid(original))


def shadow_table():
    shade = (art.RGB.astype(float) * [.77, .77, .81]).astype(int) >> 3
    return art.color_lookup(False)[tuple(shade.T)]


SHADOW = shadow_table()


def actor(sprite, x, y, shadow=True):
    return (y, x, sprite, shadow)


def stamp_actors(ground, actors):
    bounds = []
    for y, x, sprite, has_shadow in sorted(actors, key=lambda a: a[0]):
        h, w = sprite.shape
        left, top = x-w//2, y-h
        ys, xs = np.where(sprite != CLEAR)
        bounds.append((left+xs.min(), top+ys.min(), left+xs.max()+1, top+ys.max()+1))
        if has_shadow:
            foot = np.where(sprite[-2:, :] != CLEAR)[1]
            if len(foot):
                a, b = left+foot.min()+1, left+foot.max()+2
                ground[y, a:b] = SHADOW[ground[y, a:b]]
                bounds.append((a, y, b, y+1))
        paste(ground, sprite, left, top)
    return [int(x) for x in (min(b[0] for b in bounds), min(b[1] for b in bounds),
                             max(b[2] for b in bounds), max(b[3] for b in bounds))]


def box(x1, y1, x2, y2):
    return {"x": x1, "y": y1, "width": x2-x1, "height": y2-y1}


def save(array, path, scale=1):
    img = art.rgba(array).convert("RGB")
    if scale != 1:
        img = img.resize((img.width*scale, img.height*scale), art.NEAREST)
    img.save(path, optimize=True)


def muster(key, family, x, y, sprites, standard):
    members = [actor(standard, x-13, y-4)]
    poses = [(5,-9), (-2,6), (15,8)]
    if family in {"Big", "Horse"}:
        members[0] = actor(standard, x-17, y-7)
        poses = [(2,-14), (-1,8), (23,0)]
    if family == "Engine":
        return members + [actor(sprites["Rammer"],x-7,y+8), actor(sprites["Match"],x+11,y-12),
                          actor(sprites[key],x+13,y+8)]
    entourage = {"Hedge Wizard": ["Acolyte", key, "Acolyte"],
                 "Warrior Priest": ["Acolyte", key, "Acolyte"],
                 "Necromancer": ["Undead", key, "Undead"],
                 "War Hounds": [key, "Handler", key]}
    types = entourage.get(key, [key]*3)
    if key == "Flagellants":
        priest = standard.copy()
        priest[-14:, :7] = CLEAR
        paste(priest, sprites["Acolyte"], 0, 14)
        icon_banner = np.full((31, priest.shape[1]), CLEAR, np.uint8)
        paste(icon_banner, priest, 0, 3)
        paste(icon_banner, sprites["Icon"][:5], 4, 0)
        members[0] = actor(icon_banner, x-13, y-4)
        poses = [(4, -11), (-4, 6), (16, 2)]
    for (dx, dy), kind in zip(poses, types):
        members.append(actor(sprites[kind], x+dx, y+dy))
    if key == "Rat-catchers":
        members.append(actor(sprites["Terrier"], x+24, y+8))
    return members


def roster(out, terrain_layer, sprites, marks):
    for plate, letter in enumerate("abc"):
        ground = terrain_layer.copy()
        squads = []
        for index, (number, name, family, size) in enumerate(CARDS[8*plate:8*plate+8]):
            i = plate*8+index
            col, row = index%4, index//4
            x, y = (120, 255, 395, 533)[col], (179, 263)[row]
            members = muster(name, family, x, y, sprites, make_standard(sprites, marks[i]))
            bounds = stamp_actors(ground, members)
            squads.append({"id": number, "card": name, "family": family, "bounds": box(*bounds),
                           "label": box(x-60, bounds[3]+4, x+60, bounds[3]+19),
                           "glyph": ["".join("1" if v else "0" for v in line) for line in marks[i]]})
        name = "roster-" + letter
        for suffix, array in [("", ground), ("-gold", swap(ground, "mustard"))]:
            save(array, out/(name+suffix+".png"))
            save(array, out/(name+suffix+"-3x.png"), 3)
        art.write_json(out/(name+".json"), {"image":name+".png","gold":name+"-gold.png",
                       "width":640,"height":360, "coordinates":"Native pixels from top left; right and bottom exclusive.",
                       "squads":squads})


def melee(out, terrain_layer, sprites, marks):
    ground = terrain_layer.copy()
    troops = []
    def add(name, x, y, team, mirror=False, shadow=True):
        sprite = swap(sprites[name], team)
        troops.append(actor(np.fliplr(sprite) if mirror else sprite, x, y, shadow))
    for x, y, team in [(281,163,"mustard"), (352,217,"crimson"), (317,265,"crimson")]:
        paste(ground, sprites["Blood"], x-2, y-2)
        paste(ground, swap(sprites["Fallen"], team), x-8, y-6)
    for x, y in [(315,147),(342,206)]:
        paste(ground, sprites["Blood"][:2, :5], x, y)
    for x, y in [(314,139),(320,160),(322,183),(331,203),(335,225),(342,247)]:
        paste(ground, sprites["Dust"], x-2, y-1)
    # Pivot offsets are relative to the two inward-facing torso edges in the
    # generated native frames (after mirroring crimson). Weapons can bridge the gap.
    files = [
        (308, 140, "Low spear", "High sword", 7), (312, 162, "Recoil", "Level sword", 6),
        (317, 183, "Thrust", "Swing", 8), (322, 205, "Low spear", "Greatswords", 6),
        (328, 227, "Levy Spears", "Level sword", 7), (334, 249, "Thrust", "High sword", 8),
    ]
    gold_edge = {"Thrust": 0, "Low spear": 1, "Recoil": 1, "Levy Spears": 5}
    red_edge = {"Swing": -2, "High sword": -6, "Level sword": -1, "Greatswords": -5}
    for x, y, spear, sword, gap in files:
        add(spear, x-gold_edge[spear], y, "mustard")
        add(sword, x+1+gap-red_edge[sword], y+1, "crimson", True)
    for x, y in [(276,153),(293,171),(285,191),(303,210),(298,228),(312,250)]:
        add("Levy Spears",x,y,"mustard")
    for x, y in [(344,146),(350,166),(353,191),(365,214),(363,235),(378,245)]:
        add("Greatswords",x,y,"crimson",True)
    for x, y in [(424,244),(439,237),(438,259),(456,252),(452,271),(469,265)]:
        add("Crossbows", x, y, "royal", True)
    for i, x, y, team in [(0,266,193,"mustard"), (3,382,197,"crimson"), (5,478,248,"royal")]:
        banner = swap(make_standard(sprites, marks[i]), team)
        troops.append(actor(banner, x, y))
        if team == "mustard":
            # Fire grows out of the flag's top/fly and leaves its charge legible.
            troops.extend([actor(sprites["Flame"], x+2, y-24, False),
                           actor(np.fliplr(sprites["Flame"])[2:, :],x+7,y-23,False)])
    stamp_actors(ground, troops)
    for x, y in [(308,141),(320,185),(331,228)]:
        paste(ground, sprites["Dust"][:, :5], x, y)
    for x, y in [(413,232),(408,247),(398,239),(389,221),(374,225)]:
        paste(ground, np.fliplr(sprites["Bolt"]),x,y)
    save(ground, out/"melee.png")
    for name, rect in [("north",(247,104,361,192)), ("south",(278,185,401,269)),
                       ("flank",(332,180,492,280))]:
        x1,y1,x2,y2=rect
        save(ground[y1:y2,x1:x2], out/f"melee-annotated-free-{name}-4x.png",4)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("sources", type=Path)
    parser.add_argument("--out", type=Path, default=art.ART/"vision/units")
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    sprites, marks = read_art(args.sources), glyphs(args.sources)
    for key, sprite in sprites.items():
        valid = sprite != CLEAR
        print(f"{key:24s} {100*np.count_nonzero(valid & (sprite >= KEY))/valid.sum():5.1f}%")
    ground = terrain()
    roster(args.out, ground, sprites, marks)
    melee(args.out, ground, sprites, marks)


if __name__ == "__main__":
    main()
