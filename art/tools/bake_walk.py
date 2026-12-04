"""Bake per-slot walkable masks (post-flip) from manifest.json into walk.json as RLE (blocked/walkable runs, row-major)."""
import json
from pathlib import Path
from PIL import Image, ImageOps
d = Path(__file__).resolve().parents[2] / 'client/public/art/screens'
man = json.load(open(d / 'manifest.json'))['slots']
out = {}
for s in man:
    im = Image.open(d / s['mask']).convert('L')
    if s['flip']: im = ImageOps.mirror(im)
    px = list(im.getdata()); runs = []; cur = 0; n = 0
    for v in px:
        w = 1 if v > 127 else 0
        if w != cur: runs.append(n); n = 0; cur = w
        n += 1
    runs.append(n)
    out[s['slot']] = runs
json.dump(out, open(d / 'walk.json', 'w'))
print('baked', len(out))
