"""Export every unit/support/effect sprite from the vision masters into one game atlas (magenta key ramp kept)."""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image
import build_art as art
import build_unit_vision as uv

src = Path(sys.argv[1]); out = art.ART.parent / 'client/public/art'
out.mkdir(parents=True, exist_ok=True)
sprites = uv.read_art(src)
marks = uv.glyphs(src)
items = [(k, v) for k, v in sprites.items()] + [('glyph:' + str(k), v) for k, v in (marks.items() if isinstance(marks, dict) else enumerate(marks))]
pad = 1; W = 512; x = y = rowh = 0; rects = {}
for k, a in items:
    h, w = a.shape[:2]
    if x + w + pad > W: x = 0; y += rowh + pad; rowh = 0
    rects[k] = [x, y, w, h]; x += w + pad; rowh = max(rowh, h)
H = y + rowh
atlas = np.zeros((H, W, 4), np.uint8)
for k, a in items:
    X, Y, w, h = rects[k]
    if a.ndim == 2 and a.dtype == bool:
        rgba = np.zeros((h, w, 4), np.uint8); rgba[a] = (234, 223, 198, 255)
    elif a.ndim == 2:
        rgba = np.zeros((h, w, 4), np.uint8)
        m = a != art.CLEAR
        rgba[m, :3] = art.RGB[a[m]]; rgba[m, 3] = 255
    else:
        rgba = a
    atlas[Y:Y+h, X:X+w] = rgba
Image.fromarray(atlas).save(out / 'units.png', optimize=True)
json.dump({'image': 'units.png', 'rects': rects, 'key': ['#3d0f3d', '#7a1f7a', '#b82eb8', '#f25ef2']}, open(out / 'units.json', 'w'), indent=1)
print(len(rects), 'sprites', W, H)
