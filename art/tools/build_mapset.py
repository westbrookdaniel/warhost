"""Finish the 8x8 painted Warhost map. Run with art/tools/.work/python.

bake NAME ORIGINAL quantizes an individual model painting into a reusable native
master. build uses only the checked-in native masters and the original screen set.
check rereads the two published copies, manifest, masks and review stitches.
"""

import argparse
from functools import lru_cache
import json
from pathlib import Path
import shutil

import numpy as np
from PIL import Image, ImageDraw, ImageOps
from scipy import ndimage

import build_art as art
import build_fixed_screens as fixed

BASE = Path(__file__).resolve().parents[2]
SRC = BASE / "art/tools/mapset_sources"
VISION = BASE / "art/vision/screens"
PUBLIC = BASE / "client/public/art/screens"
SPEC = BASE / "docs/screen_slots.json"
W, H = fixed.SIZE
OPPOSITE = dict(n="s", s="n", w="e", e="w")
FLIP = dict(n="n", s="s", w="e", e="w")
SOCKET_CENTRE = dict(n=(320, 0), s=(320, 359), e=(639, 180), w=(0, 180))
GRASS = [139, 142, 86]


def bake(name, original):
    source = Image.open(original).convert("RGBA")
    size = (1280, 720) if name == "crown-hill" else (W, H)
    colours = fixed.lookup(fixed.PALETTE)
    rgb = np.asarray(source)[:, :, :3]
    if name == "crown-hill":
        # Keep sunlit turf on the olive ramp when the master is close to the
        # quantizer boundary. Darker rocks and woodland retain their values.
        a = rgb.astype(np.int16)
        r, g, b = a.transpose(2, 0, 1)
        weight = (
            np.clip((g - 91) / 28, 0, 1)
            * np.clip((r - b - 17) / 18, 0, 1)
            * np.clip((g - b - 12) / 20, 0, 1)
            * np.clip((r - g + 24) / 14, 0, 1)
        )
        rgb = np.clip(a + np.rint(weight[:, :, None] * 7), 0, 255).astype("uint8")
    r, g, b = (rgb >> 3).transpose(2, 0, 1)
    pixels = art.bake(colours[r, g, b], size, art.measure_grid(source))
    save_painting(fixed.PALETTE[pixels], SRC / (name + ".png"))


def save_painting(pixels, path):
    fixed.indexed(Image.fromarray(pixels)).save(path)


@lru_cache(None)
def master(name):
    path = SRC / (name + ".png")
    if not path.exists():
        path = VISION / (name + ".png")
    return np.array(Image.open(path).convert("RGB"))


def edge(data, side):
    return fixed.edge_view(data, side.upper())


# Each entrance measurement is the centre of the road on the native master.
# A ford/bridge override replaces its material, always keeping the original road inland.
PAINTINGS = {}


def painting(name, source, entrances, features, materials=None):
    PAINTINGS[name] = (source, entrances, features, materials or {})


for direction, measurements in {
    "s": [(258, (534, 73)), (320, (533, 261))],
    "n": [(319, (521, 178)), (322, (527, 261))],
    "e": [(176, (509, 279)), (178, (541, 64))],
    "w": [(173, (534, 81)), (180, (529, 279))],
}.items():
    for variant, (entrance, camp) in enumerate(measurements, 1):
        suffix = f"{direction}-{variant}"
        painting(
            "keep-" + suffix,
            "demesne-" + suffix,
            {direction: entrance},
            dict(keepSite=(135, 139), banditCamp=camp, refoundSite=(135, 139)),
        )

painting(
    "approach-sw",
    "gate-sw",
    dict(s=318, w=170),
    dict(gatehouse=(320, 173), refoundSite=(184, 252)),
)
painting(
    "approach-nw",
    "gate-nw",
    dict(n=296, w=178),
    dict(gatehouse=(310, 103), refoundSite=(411, 215)),
)
for direction, entrance, fort, site in [
    ("e", 179, (182, 160), (423, 137)),
    ("s", 316, (387, 100), (186, 170)),
    ("n", 319, (529, 266), (170, 170)),
]:
    painting(
        "hold-" + direction,
        "stockade-" + direction,
        {direction: entrance},
        dict(banditFort=fort, banditCamp=fort, refoundSite=site),
    )

for n, source, entrances, pit, flag, site in [
    (1, "out-sedge", (320, 177, 320, 179), (105, 176), (146, 173), (472, 137)),
    (2, "out-croft", (320, 182, 320, 181), (432, 241), (458, 259), (185, 252)),
    (3, "out-scree", (320, 179, 320, 179), (502, 83), (472, 95), (441, 247)),
    (4, "out-peat", (320, 181, 320, 178), (152, 274), (206, 311), (436, 225)),
]:
    entries = dict(zip("nesw", entrances))
    features = dict(pitMine=pit, mineFlag=flag, refoundSite=site)
    painting(f"outskirt-{n}", source, entries, features)
    if n in (1, 3):
        painting(
            f"outskirt-{n}-ford",
            source.replace("out-", "ford-"),
            entries,
            features,
            dict(s="ford"),
        )

for n, source, entrances, pit, flag, site, mats in [
    (
        "ensw-1",
        "mine",
        dict(n=320, e=180, s=320, w=180),
        (450, 112),
        (556, 104),
        (180, 242),
        dict(n="ford"),
    ),
    (
        "ensw-2",
        "iron-2",
        dict(n=330, e=177, s=318, w=179),
        (175, 113),
        (298, 180),
        (461, 279),
        {},
    ),
    (
        "enw",
        "iron-enw",
        dict(n=318, e=178, w=180),
        (206, 255),
        (310, 211),
        (478, 251),
        {},
    ),
    (
        "nsw",
        "iron-nsw",
        dict(n=315, s=315, w=179),
        (464, 194),
        (484, 290),
        (150, 116),
        {},
    ),
    (
        "esw",
        "iron-esw",
        dict(e=178, s=319, w=178),
        (147, 112),
        (270, 145),
        (443, 244),
        {},
    ),
]:
    painting(
        "mine-" + n,
        source,
        entrances,
        dict(pitMine=pit, mineFlag=flag, refoundSite=site),
        mats,
    )


def ring(cx, cy, rx, ry):
    # Begin just east of north to keep the lit northern bowl clear of the pillar.
    return [
        (round(cx + rx * np.cos(a)), round(cy + ry * np.sin(a)))
        for a in np.deg2rad(np.arange(-67.5, 292.5, 45))
    ]


painting(
    "shrine-s",
    "chapel-s",
    dict(n=320, e=180, s=320, w=180),
    dict(
        shrineCentre=(320, 189), brazierAnchors=fixed.BRAZIERS, refoundSite=(493, 256)
    ),
    dict(s="bridge", n="ford"),
)
painting(
    "shrine-w",
    "chapel-w",
    dict(n=324, e=173, s=318, w=172),
    dict(
        shrineCentre=(171, 121),
        brazierAnchors=ring(170, 121, 50, 16),
        refoundSite=(454, 272),
    ),
    dict(w="bridge"),
)
painting(
    "shrine-n",
    "chapel-n",
    dict(n=319, e=177, s=318, w=178),
    dict(
        shrineCentre=(442, 263),
        brazierAnchors=ring(440, 257, 73, 28),
        refoundSite=(172, 231),
    ),
    dict(n="bridge"),
)

CROWN = {
    "crown-nw": ((0, 0), dict(n="bridge", e="road", s="road"), (548, 319)),
    "crown-ne": ((640, 0), dict(e="bridge", w="road", s="road"), (84, 310)),
    "crown-sw": ((0, 360), dict(w="bridge", n="road", e="road"), (523, 94)),
    "crown-se": ((640, 360), dict(s="bridge", n="road", w="road"), (84, 109)),
}


def align(view, centre, hold=10):
    # A monotone piecewise warp prevents duplicate entrances when the model
    # painted the road more than a track width from its guide.
    h, w = view.shape[:2]
    m = w // 2
    depth = min(h, hold + 90)
    d, t = np.indices((depth, w))
    fade = np.clip(1 - (d - hold) / 86, 0, 1)
    width = min(m, 95 + 2 * abs(centre - m))
    strength = (
        np.clip(1 - np.maximum(0, abs(t - m) - 35) / width, 0, 1)
        * fade
        * fade
        * (3 - 2 * fade)
    )
    u = np.rint(t + (centre - m) * strength).astype(int)
    view[:depth] = view[d, u]


def signature(kind, side):
    if kind == "road":
        road = edge(master("out-croft"), "n" if side in "ns" else "w")
        centre = road.shape[1] // 2
        bed = road[2:4, centre - 12 : centre + 12].copy()
    else:
        bed = fixed.socket_template(kind, side in "ns")[:2].copy()
    # North/south joins can meet a horizontally mirrored tile.
    if side in "ns":
        bed[:, 12:] = bed[:, :12][:, ::-1]
    return bed


def widen_shrine_deck(view, side):
    # The shrine's weathered planks were narrower than the Crown's cart-width
    # decks. Register both timber rails over the width of the walkable band.
    half, end = {"n": (8, 37), "s": (8, 36), "w": (9, 45)}[side]
    d, t = np.indices((end + 16, view.shape[1]))
    axis = (view.shape[1] - 1) / 2
    x = t - axis
    fade = np.clip((end + 11 - d) / 14, 0, 1)
    offset = (
        np.clip(x / 12, -1, 1) * (half - 12) * np.clip((49 - abs(x)) / 33, 0, 1) * fade
    )
    view[: len(d)] = view[d, np.rint(t + offset).astype(int)]


def pin_material(view, side, kind):
    m = view.shape[1] // 2
    view[:2, m - 12 : m + 12] = signature(kind, side)


def open_gate(view, name):
    # Continue this painting's own wheel ruts through the gate leaf. The
    # source rows are immediately inland and already have the right lighting.
    length, end_offset = {
        "keep-e-1": (28, 2),
        "keep-e-2": (29, 4),
        "keep-s-1": (24, -8),
        "keep-s-2": (28, -3),
        "keep-n-1": (25, 1),
        "keep-n-2": (16, 1),
    }[name]
    mid = view.shape[1] // 2
    dst = view[: length + 10, mid - 22 : mid + 23]
    d, t = np.indices(dst.shape[:2])
    along = length + 9 + np.arange(dst.shape[0]) // 2
    ink = view[along, mid - 30 : mid + 31]
    rut = (ink == [161, 161, 107]).all(2) | (ink == [181, 164, 116]).all(2)
    centres = np.array(
        [
            np.median(np.flatnonzero(row)) - 30 if row.any() else end_offset
            for row in rut
        ]
    )
    centres = ndimage.median_filter(centres, size=5)
    target = end_offset * np.minimum(1, d / length)
    across = t - 22 - target
    dx = np.rint(
        across * (0.82 + 0.18 * np.minimum(1, d / length)) + centres[d]
    ).astype(int)
    donor = view[along[d], mid + dx]
    force = (abs(across) < 12) & (d <= length - 3)
    rim = (d == dst.shape[0] - 1) | (abs(t - 22) > 20)
    dst[:] = fixed.quilt(donor, dst, force, rim)


def close_grass_gaps(view, donor, opened):
    # Seal broad gaps beside an entrance using closed woodland from the same
    # orientation. The graph cut follows clusters in both banks.
    w = view.shape[1]
    m = w // 2
    plain = np.zeros((6, w), bool)
    for c in [GRASS, [161, 161, 107], [181, 164, 116]]:
        plain |= (view[:6] == c).all(2)
    holes = ndimage.uniform_filter1d(plain.mean(0), 7) > 0.47
    if opened:
        holes[m - 34 : m + 34] = False
    for (seg,) in ndimage.find_objects(ndimage.label(holes)[0]):
        if seg.stop - seg.start < 8:
            continue
        a, b = max(0, seg.start - 28), min(w, seg.stop + 28)
        dst = view[:58, a:b]
        d, t = np.indices(dst.shape[:2])
        tangent = t + a
        shape = (
            1
            - (
                (tangent - (seg.start + seg.stop - 1) * 0.5)
                / ((seg.stop - seg.start) * 0.5 + 14)
            )
            ** 2
        )
        fixed_in = d < np.maximum(0, shape) * (21 + 4 * np.sin(tangent / 7))
        fixed_out = (d == 57) | (tangent < a + 1) | (tangent >= b - 1)
        if opened:
            fixed_out |= abs(tangent - (m - 0.5)) < 12
        dst[:] = fixed.quilt(donor[:58, a:b], dst, fixed_in & ~fixed_out, fixed_out)


def finish(name):
    source, entrances, features, materials = PAINTINGS[name]
    pixels = master(source).copy()
    # Use different woodland banks when tightening the natural openings.
    border = "alder" if name.startswith(("keep", "approach")) else "chalk"
    for side in "nesw":
        view = edge(pixels, side)
        if side in entrances:
            align(
                view,
                entrances[side],
                114 if name == "approach-nw" and side == "n" else 10,
            )
            kind = materials.get(side, "road")
            if name in (
                "keep-e-1",
                "keep-e-2",
                "keep-s-1",
                "keep-s-2",
                "keep-n-1",
                "keep-n-2",
            ):
                open_gate(view, name)
            if kind == "bridge":
                widen_shrine_deck(view, side)
            pin_material(view, side, kind)
        close_grass_gaps(view, edge(master(border), side), side in entrances)
    return pixels


def summit_walls(whole):
    # The painter left three breaks where faint summit paths crossed the
    # internal screen boundaries. Extend the existing retaining walls into
    # the royal plinth, using the stone laid on the same slope.
    for left, right, donor_x in [(477, 608, 344), (685, 800, 802)]:
        dst = whole[339:382, left:right]
        donor = whole[339:382, donor_x : donor_x + right - left].copy()
        y, x = np.indices(dst.shape[:2])
        core = (y >= 14) & (y <= 27) & (x >= 5) & (x < right - left - 5)
        rim = (y == 0) | (y == 42) | (x == 0) | (x == right - left - 1)
        dst[:] = fixed.quilt(donor, dst, core, rim)
    dst = whole[362:411, 621:660]
    donor = whole[411:460, 621:660].copy()
    y, x = np.indices(dst.shape[:2])
    core = (x >= 14) & (x <= 23) & (y >= 4) & (y <= 44)
    rim = (x == 0) | (x == 38) | (y == 0) | (y == 48)
    dst[:] = fixed.quilt(donor, dst, core, rim)


def crown_tiles():
    # Register the whole mosaic before cutting it, so the wall stays a single
    # continuous painted object through all four rooms.
    raw = master("crown-hill")
    yy, xx = np.indices(raw.shape[:2])
    sx = np.interp(xx, [0, 320, 639.5, 960, 1279], [0, 310, 643, 959, 1279])
    sy = np.interp(yy, [0, 180, 359.5, 540, 719], [0, 172, 348, 536, 719])
    # Let the top step of the shared dais cross the centre of the stitch.
    sy -= 14 * np.exp(-(((xx - 645) / 81) ** 4) - ((yy - 360) / 69) ** 4)
    whole = raw[np.rint(sy).astype(int), np.rint(sx).astype(int)].copy()
    summit_walls(whole)
    result = {}
    for name, ((x, y), mats, anchor) in CROWN.items():
        pix = whole[y : y + H, x : x + W].copy()
        for side, kind in mats.items():
            view = edge(pix, side)
            if kind == "bridge":
                measured = {
                    "crown-nw": 330,
                    "crown-ne": 186,
                    "crown-sw": 183,
                    "crown-se": 315,
                }[name]
                align(view, measured, 77)
            pin_material(view, side, kind)
        result[name] = pix
    return result


def ground_mask(pixels):
    score = np.zeros(pixels.shape[:2], np.float32)
    for c, weight in [("8b8e56", 1), ("a1a16b", 1), ("767746", 0.50), ("b5a474", 0.80)]:
        score[(pixels == list(bytes.fromhex(c))).all(2)] = weight
    return ndimage.binary_closing(
        ndimage.gaussian_filter(score, 2.8) > 0.39, iterations=3
    )


def walkable(name, pixels, mats, features):
    ground = Image.fromarray(ground_mask(pixels))
    draw = ImageDraw.Draw(ground)
    if "shrineCentre" in features:
        x, y = features["shrineCentre"]
        anchors = np.array(features["brazierAnchors"])
        x0, y0 = anchors.min(0)
        x1, y1 = anchors.max(0)
        draw.ellipse((x0 - 5, y0 - 3, x1 + 5, y1 + 3), fill=1)
        draw.ellipse((x - 5, y - 3, x + 5, y + 1), fill=0)
        for x, y in anchors:
            draw.ellipse((x - 3, y - 2, x + 3, y + 1), fill=0)
    if name == "approach-nw":
        # The roof hides an open carriageway from the elevated camera.
        draw.line(
            [(320, 23), (317, 42), (313, 67), (311, 102), (311, 127)], fill=1, width=15
        )
    if name in ("shrine-s", "mine-ensw-1"):
        draw.polygon([(308, 24), (331, 24), (327, 39), (314, 47), (308, 45)], fill=1)
    mask = np.asarray(ground).copy()
    for side in "nesw":
        v = edge(mask, side)
        m = v.shape[1] // 2
        for d in range(10):
            v[d, : m - 12 - 2 * d] = False
            v[d, m + 12 + 2 * d :] = False
        if side not in mats:
            v[:8] = False
            continue
        depth = 32
        if name.startswith("crown") and mats[side] == "bridge":
            depth = {"n": 80, "s": 87, "w": 80, "e": 88}[side]
        elif name in ("shrine-w", "shrine-n", "shrine-s") and mats[side] == "bridge":
            depth = {"w": 47, "n": 44, "s": 49}[side]
        elif mats[side] == "ford":
            depth = 39
        v[:depth, m - 12 : m + 12] = True
    labels, _ = ndimage.label(mask)
    counts = np.bincount(labels.ravel())
    counts[0] = 0
    return labels == counts.argmax()


# The four banks of the central island align with the four adjacent shrines.
GROUPS = {
    "keep-s-1": [2, 4, 7],
    "keep-s-2": [3, 5],
    "keep-n-1": [56, 59, 61],
    "keep-n-2": [58, 60],
    "keep-e-1": [0, 24, 40],
    "keep-e-2": [16, 32],
    "keep-w-1": [23, 39, 63],
    "keep-w-2": [31, 47],
    "approach-sw": [1, 48],
    "approach-nw": [15, 62],
    "hold-s": [6],
    "hold-e": [8, 55],
    "hold-n": [57],
    "outskirt-1": [33, 51],
    "outskirt-1-ford": [10, 13],
    "outskirt-2": [12, 17, 38, 50, 53],
    "outskirt-3": [14, 30, 41, 52],
    "outskirt-3-ford": [11],
    "outskirt-4": [9, 22, 25, 46, 49, 54],
    "mine-ensw-1": [18, 21],
    "mine-ensw-2": [42, 45],
    "mine-enw": [20],
    "mine-nsw": [26, 37],
    "mine-esw": [43],
    "shrine-s": [19],
    "shrine-w": [29, 34],
    "shrine-n": [44],
    "crown-nw": [27],
    "crown-ne": [28],
    "crown-sw": [35],
    "crown-se": [36],
}
MIRRORED = {9, 12, 14, 21, 25, 34, 37, 38, 45, 46, 48, 50, 52, 55, 62}


def point(xy, flip=False):
    x, y = xy
    return {"x": int(W - 1 - x if flip else x), "y": int(y)}


def describe(name):
    if name in CROWN:
        _, mats, anchor = CROWN[name]
        features = dict(crownApproach=anchor)
        if name == "crown-sw":
            features["oldThrone"] = (624, 5)
        if name == "crown-ne":
            features["crownStone"] = (35, 354)
        return mats, features
    _, entrances, features, materials = PAINTINGS[name]
    return {s: materials.get(s, "road") for s in entrances}, features


def row(name, slot):
    flip = slot in MIRRORED
    mats, features = describe(name)
    return dict(
        slot=slot,
        image=name + ".png",
        mask=name + "-mask.png",
        flip=flip,
        exits={
            FLIP[s] if flip else s: {**point(SOCKET_CENTRE[s], flip), "kind": k}
            for s, k in mats.items()
        },
        features={
            k: (
                [point(p, flip) for p in xy]
                if k == "brazierAnchors"
                else point(xy, flip)
            )
            for k, xy in features.items()
        },
    )


def build():
    docs = json.loads(SPEC.read_text())
    crown = crown_tiles()
    rows = []
    overview = Image.new("RGB", (1280, 720))
    throne = Image.new("RGB", (1280, 720))
    for name, ids in GROUPS.items():
        pix = crown[name] if name in crown else finish(name)
        mats, features = describe(name)
        mask = walkable(name, pix, mats, features)
        ip = VISION / (name + ".png")
        mp = VISION / (name + "-mask.png")
        save_painting(pix, ip)
        Image.fromarray(mask).save(mp)
        for path in (ip, mp):
            shutil.copyfile(path, PUBLIC / path.name)
        im = Image.fromarray(pix)
        for slot in ids:
            item = row(name, slot)
            rows.append(item)
            x, y = docs[slot]["col"], docs[slot]["row"]
            pic = ImageOps.mirror(im) if item["flip"] else im
            overview.paste(
                pic.resize((160, 90), Image.Resampling.NEAREST), (x * 160, y * 90)
            )
            if name in crown:
                throne.paste(pic, ((x - 3) * 640, (y - 3) * 360))
    manifest = dict(size=[W, H], slots=sorted(rows, key=lambda s: s["slot"]))
    (VISION / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n")
    shutil.copyfile(VISION / "manifest.json", PUBLIC / "manifest.json")
    overview.save(VISION / "map-overview.png")
    throne.save(VISION / "crown-stitch.png")


def require(test, label):
    if not test:
        raise ValueError(label)


def published(name):
    path = PUBLIC / name
    require(
        path.read_bytes() == (VISION / name).read_bytes(),
        f"{name}: two published copies differ",
    )
    return path


@lru_cache(None)
def read_tile(image, mask, flip):
    im = Image.open(published(image)).convert("RGB")
    bm = Image.open(published(mask))
    require(im.size == bm.size == (W, H), f"{image}: wrong dimensions")
    require(bm.mode == "1", f"{mask}: expected a binary mask")
    swatches = im.getcolors(maxcolors=len(fixed.PALETTE))
    require(
        swatches is not None
        and {rgb for _, rgb in swatches} <= set(map(tuple, fixed.PALETTE)),
        f"{image}: off-palette colour",
    )
    if flip:
        im, bm = ImageOps.mirror(im), ImageOps.mirror(bm)
    pix, mask = np.array(im), np.array(bm)
    require(ndimage.label(mask)[1] == 1, f"{image}: isolated walkable island")
    clearance = ndimage.distance_transform_edt(mask)
    lb, _ = ndimage.label(clearance > 5)
    counts = np.bincount(lb.ravel())
    counts[0] = 0
    return pix, mask, lb == counts.argmax()


def inspect_edge(pixels, mask, wide, side, expected, where):
    v = edge(mask, side)
    g = edge(pixels, side)
    mid = v.shape[1] // 2
    strip = slice(mid - 12, mid + 12)
    painted = [
        k
        for k in ("road", "ford", "bridge")
        if np.array_equal(g[:2, strip], signature(k, side))
    ]
    allowed = [] if expected is None else [expected["kind"]]
    require(
        painted == allowed, f"{where}: painted socket {painted}, expected {allowed}"
    )
    boundary = np.zeros(v.shape[1], bool)
    if expected is not None:
        boundary[strip] = True
        require(v[:32, strip].all(), f"{where}: interrupted mask in 32px band")
        require(
            edge(wide, side)[8, mid], f"{where}: approach detached at 5px clearance"
        )
        x, y = expected["x"], expected["y"]
        require(
            mask[y, x] and ((x in (0, W - 1)) if side in "we" else (y in (0, H - 1))),
            f"{where}: misplaced arrival point",
        )
        # Independently check the near-edge paint extends into the room. Road
        # ruts are warm grey/olive, fords water and stone, and bridges timber.
        samples = g[3:29, mid - 15 : mid + 15]
        materials = {
            "road": ["a1a16b", "b5a474"],
            "ford": ["596f69", "394b49"],
            "bridge": ["77513a", "554033", "946344", "3c332b"],
        }
        hits = np.zeros(samples.shape[:2], bool)
        for c in materials[allowed[0]]:
            hits |= (samples == list(bytes.fromhex(c))).all(2)
        require(hits.sum() >= 10, f"{where}: {allowed[0]} stops at the edge")
    require(
        np.array_equal(v[0], boundary), f"{where}: mask has an extra or missing opening"
    )
    # Look for another road even when its author did not mark it in the mask.
    # Native rut colours must be accompanied by a continuous grassy corridor
    # through these first rows to distinguish them from mottling on the rocks.
    samples = g[:8]
    grass = (samples == GRASS).all(2)
    ruts = (samples == [161, 161, 107]).all(2) | (samples == [181, 164, 116]).all(2)
    meadow = ndimage.uniform_filter1d((grass | ruts).mean(0), 11)
    track = ndimage.uniform_filter1d(ruts.mean(0), 11)
    extra = (meadow > 0.79) & (track > 0.25)
    if expected:
        extra[mid - 25 : mid + 25] = False
    require(
        not extra.any(),
        f"{where}: unmarked painted track at tangent {np.flatnonzero(extra).tolist()}",
    )


def check():
    manifest = json.loads(published("manifest.json").read_text())
    specs = json.loads(SPEC.read_text())
    rows = manifest["slots"]
    require(
        manifest["size"] == [W, H] and len(rows) == len(specs) == 64,
        "wrong number or size of slots",
    )
    require(
        [r["slot"] for r in rows] == list(range(64)),
        "missing, duplicated, or unordered slot",
    )
    overview = Image.open(VISION / "map-overview.png").convert("RGB")
    crown = Image.open(VISION / "crown-stitch.png").convert("RGB")
    require(overview.size == crown.size == (1280, 720), "wrong review stitch size")
    names = {}
    opened = 0
    for r, spec in zip(rows, specs, strict=True):
        i = r["slot"]
        name = Path(r["image"]).stem
        flip = r["flip"]
        require(
            i == spec["slot"] == 8 * spec["row"] + spec["col"],
            f"slot {i}: grid mismatch",
        )
        require(
            isinstance(flip, bool) and name.startswith(spec["kind"] + "-"),
            f"slot {i}: incorrect art family",
        )
        require(r["mask"] == name + "-mask.png", f"slot {i}: incorrect mask reference")
        require(
            set(r["exits"]) == set(spec["exits"]),
            f"slot {i}: manifest disagrees with screen_slots.json",
        )
        # The slot spec is the authority for the graph. Art master annotations
        # independently specify the exact native (pre-flip) feature locations.
        mats, features = describe(name)
        pix, mask, wide = read_tile(r["image"], r["mask"], flip)
        for side in "nesw":
            where = f"slot {i} {name} {side}"
            expected = r["exits"].get(side)
            inspect_edge(pix, mask, wide, side, expected, where)
            if expected is None:
                continue
            opened += 1
            src = FLIP[side] if flip else side
            require(
                expected == {**point(SOCKET_CENTRE[src], flip), "kind": mats[src]},
                where + " arrival coordinate/material",
            )
            j = i + dict(n=-8, s=8, w=-1, e=1)[side]
            require(
                0 <= j < 64 and OPPOSITE[side] in rows[j]["exits"],
                where + " missing neighbour",
            )
            neighbour = rows[j]
            opp = OPPOSITE[side]
            require(
                expected["kind"] == neighbour["exits"][opp]["kind"],
                where + " material seam",
            )
            q = read_tile(neighbour["image"], neighbour["mask"], neighbour["flip"])[0]
            a, b = edge(pix, side), edge(q, opp)
            mid = a.shape[1] // 2
            require(
                np.array_equal(a[:2, mid - 12 : mid + 12], b[:2, mid - 12 : mid + 12]),
                where + " pixel seam",
            )
            if {spec["kind"], specs[j]["kind"]} == {"crown", "shrine"}:
                require(expected["kind"] == "bridge", where + " missing shrine bridge")
        require(r["features"].keys() == features.keys(), f"slot {i}: missing feature")
        for key, native in features.items():
            locs = native if key == "brazierAnchors" else [native]
            out = (
                r["features"][key] if key == "brazierAnchors" else [r["features"][key]]
            )
            require(len(locs) == len(out), f"slot {i}: {key} count")
            for (sx, sy), dest in zip(locs, out, strict=True):
                x, y = dest["x"], dest["y"]
                require(
                    0 <= x < W
                    and 0 <= y < H
                    and sy == y
                    and sx == (W - 1 - x if flip else x),
                    f"slot {i}: wrong {key} anchor",
                )
                if key in ("keepSite", "refoundSite", "mineFlag", "crownApproach"):
                    require(wide[y, x], f"slot {i}: {key} inaccessible")
        if spec["kind"] == "keep":
            require(
                r["features"]["keepSite"] == {"x": 135, "y": 139},
                f"slot {i}: keep foot moved",
            )
        im = Image.fromarray(pix)
        col, row_index = spec["col"], spec["row"]
        small = overview.crop(
            (col * 160, row_index * 90, (col + 1) * 160, (row_index + 1) * 90)
        )
        require(
            small.tobytes() == im.resize((160, 90), Image.Resampling.NEAREST).tobytes(),
            f"slot {i}: overview mismatch",
        )
        if spec["kind"] == "crown":
            x, y = (col - 3) * W, (row_index - 3) * H
            require(
                crown.crop((x, y, x + W, y + H)).tobytes() == im.tobytes(),
                f"slot {i}: crown stitch mismatch",
            )
        names.setdefault((spec["kind"], "".join(sorted(spec["exits"]))), set()).add(
            name
        )
    for side in "nesw":
        require(len(names["keep", side]) >= 2, f"fewer than two {side} keeps")
    require(
        len(names["outskirt", "ensw"]) >= 3 and len(names["mine", "ensw"]) >= 2,
        "missing landscape variants",
    )
    print(
        f"PASS: {len(rows)} slots, {len(set(r['image'] for r in rows))} native paintings and masks, "
        f"{opened}/256 open edges, {256 - opened} closed, {opened // 2} joined passages, "
        "5px clearance, feature coordinates, exact palette, both publication copies and both stitches."
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="task", required=True)
    p = sub.add_parser("bake")
    p.add_argument("name")
    p.add_argument("original", type=Path)
    sub.add_parser("build")
    sub.add_parser("check")
    args = parser.parse_args()
    if args.task == "bake":
        bake(args.name, args.original)
    elif args.task == "build":
        build()
        check()
    else:
        check()


if __name__ == "__main__":
    main()
