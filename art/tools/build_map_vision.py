"""Build guides and bake map vision images from the built-in image model's masters.

Run using art/tools/.work/python build_map_vision.py <step> <scratch-directory>.
The scratch directory holds model input guides, generated masters and review crops.
"""
from pathlib import Path
import json
import math
import random
import sys

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

import build_art as art

WORK = Path(sys.argv[2])
OUT = art.ART / 'vision/map'
REF = art.ART / 'concepts/old-world-green.png'
COL = art.HEX
N = Image.Resampling.NEAREST


def polar(radius, angle):
    a = math.radians(angle)
    return (round(256 + radius*math.cos(a)), round(256 + radius*math.sin(a)))


def coords(points):
    return [(p['x'], p['y']) for p in points]


def site(name, pos, **attrs):
    return dict(id=name, x=pos[0], y=pos[1], **attrs)


def curve(points, count=180):
    from scipy.interpolate import CubicSpline
    pts = np.asarray(points)
    length = np.r_[0, np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))]
    samples = CubicSpline(length, pts, bc_type='natural')(np.linspace(0, length[-1], count))
    return [tuple(map(int, np.round(v))) for v in samples]


def overview_guide():
    size = 512
    y, x = np.indices((size,size))
    a = np.arctan2(y-256, x-256)
    r = np.hypot(x-256, y-256)
    boundary = 227+3*np.sin(9*a)+2*np.sin(17*a+0.4)+2*np.sin(28*a)
    idx = np.full((size,size), 14, 'uint8')
    idx[r>boundary] = 12
    idx[r>boundary+6] = 19
    rng = np.random.default_rng(726)
    idx[(r>boundary+10)&(ndimage.gaussian_filter(rng.random((size,size)),4)>.499)] = 1
    g = art.rgba(idx).convert('RGB')
    d = ImageDraw.Draw(g)
    data = dict(size=[512,512], units='native overview pixels', origin='top left', anchor='centre of depicted footprint', orientation='north up; March 1 north, numbered clockwise', keeps=[], mines=[], villages=[], shrines=[], ruins=[], fords=[], bridges=[], crown=site('crown',(256,256)))
    def line(points, width, c):
        d.line(points, fill='#'+COL[c],width=width,joint='curve')
    def road(points, width=4):
        line(points,width+2,12)
        line(points,width,16)
    for i in range(5):
        a = -90+72*i
        # Each objective has a unique labelled base coordinate shared by both maps.
        def add(group, desc, radius, offset, **extra):
            data[group].append(site(f'm{i+1}-{desc}',polar(radius,a+offset),march=i+1,**extra))
        for j,off in enumerate([-24,-8,8,24]):
            add('keeps',f'keep-{j+1}',204,off)
        for j,off in enumerate([-16,16]):
            add('mines',f'mine-{j+1}',164,off)
        add('villages','village',166,0)
        add('shrines','shrine',101,0)
        for j,off in enumerate([-16,16]):
            add('ruins',f'ruin-{j+1}',78,off)
        add('fords','ford',163,36,between=[i+1,(i+1)%5+1])
        # Separate March borders terminate at rocky inner headwaters.
        points = curve([polar(114,a+36),polar(130,a+34),polar(147,a+37),polar(163,a+36),polar(183,a+34),polar(204,a+37),polar(238,a+36),polar(291,a+37)])
        for w,c in ((12,11),(9,28),(5,29)):
            line(points,w,c)
        road(curve([polar(163,a+36+dlt) for dlt in (-36,-27,-18,-8,0,8,18,28,36)]),3)
        for off in (-24,-8,8,24):
            road(curve([polar(204,a+off),polar(189,a+off*.94),polar(179,a+off*.85),polar(163,a+off*.84)]),3)
        for sign in (-1,1):
            road(curve([polar(164,a+sign*18),polar(146,a+sign*16),polar(130,a+sign*12),polar(106,a+sign*3),polar(101,a)]),3)
        road(curve([polar(100,a+j) for j in range(0,73,9)]),3)
        for side in (-1,1):
            road(curve([polar(100,a+side*10),polar(86,a+side*12),polar(78,a+side*16)]),2)
    for w,c in ((102,11),(97,28),(86,29),(69,11),(63,20),(56,13)):
        d.ellipse([256-w//2,256-w//2,256+w//2,256+w//2],fill='#'+COL[c])
    for j,a in enumerate((-90,30,150)):
        data['bridges'].append(site(f'crown-bridge-{j+1}',polar(43,a)))
        road(curve([polar(100,a),polar(72,a+5),polar(49,a),polar(29,a),polar(15,a+5)]),4)
    g.save(WORK/'overview-guide.png')
    art.write_json(WORK/'layout.json',data)


def ground_guides():
    w,h=640,360
    rng=random.Random(763)
    ref = Image.open(REF).convert('RGB')
    base = Image.new('RGB',(w,h),'#'+COL[14])
    # Sparse irregular clusters sampled from clear areas of the actual reference.
    patches = [ref.crop(b) for b in [(258,112,272,122),(409,238,427,248),(461,155,474,165),(436,258,453,267),(205,239,226,250),(67,219,79,229)]]
    for _ in range(260):
        patch=rng.choice(patches)
        pix=np.asarray(patch)
        valid=np.isin(pix[:,:,0],[0x76,0x5c,0x45])
        if valid.mean()<.32:
            base.paste(patch,(rng.randrange(w),rng.randrange(h)),Image.fromarray(valid))
    grass = base.copy()
    d=ImageDraw.Draw(base)
    field=[(425,11),(575,0),(604,24),(559,90),(441,105),(419,79)]
    d.polygon(field,fill='#'+COL[16])
    mask=Image.new('1',(w,h));ImageDraw.Draw(mask).polygon(field,fill=1)
    furrows=base.copy();fd=ImageDraw.Draw(furrows)
    for xx in range(352,630,8):
        fd.line([(xx,113),(xx+66,0)],fill='#'+COL[13],width=2)
    base.paste(furrows,mask=mask)
    river=curve([(308,-10),(298,43),(309,91),(346,136),(356,170),(345,206),(325,230),(315,263),(334,300),(367,337),(372,370)])
    for width, color in [(44,12),(39,11),(34,28),(24,29)]:
        d.line(river,fill='#'+COL[color],width=width,joint='curve')
    roads=curve([(-10,252),(74,237),(152,205),(226,191),(289,183),(353,171),(418,175),(495,156),(555,136),(652,129)])
    d.line(roads,fill='#'+COL[13],width=16,joint='curve')
    d.line(roads,fill='#'+COL[16],width=12,joint='curve')
    d.line([(x,y+2) for x,y in roads],fill='#'+COL[13],width=1)
    for _ in range(65):
        xx=rng.randrange(336,375); yy=rng.randrange(163,177)
        d.line((xx,yy,xx+rng.randrange(1,4),yy),fill='#'+COL[rng.choice([21,12,29,15])])
    crossing=base.copy()
    # Keep footprint is a reserved level grass clearing. Mark its corners in stone.
    for x,y in [(70,116),(159,113),(165,154),(72,155)]:
        d.rectangle((x,y,x+4,y+2),fill='#'+COL[20])
    woods=[(0,0),(228,0),(237,12),(207,39),(168,38),(140,50),(89,43),(65,65),(15,83),(0,81)]
    hedge=[(640,228),(624,231),(601,257),(592,281),(550,296),(543,318),(483,340),(472,360),(640,360)]
    for pts in (woods,hedge):
        d.polygon([(x+4,y+7) for x,y in pts],fill='#'+COL[10])
        d.polygon(pts,fill='#'+COL[11])
    shadows=base.copy()
    for bounds in [(0,0,239,83),(470,225,640,360)]:
        poly=woods if bounds[0]==0 else hedge
        forest=Image.new('1',(w,h));ImageDraw.Draw(forest).polygon(poly,fill=1)
        for _ in range(240):
            x,y=rng.randrange(bounds[0],bounds[2]),rng.randrange(bounds[1],bounds[3])
            if forest.getpixel((x,y)):
                s=rng.randrange(10,21)
                d.ellipse((x-s,y-s//2,x+s,y+s//2),fill='#'+COL[rng.choice([10,11,12,13])])
    for name,im in [('grass',grass),('material',crossing),('shadow',shadows),('guide',base)]:
        im.save(WORK/f'ground-{name}.png')
    for side,x in [('west',0),('east',288)]:
        base.crop((x,0,x+352,360)).resize((1056,1080),N).save(WORK/f'{side}-guide.png')


if __name__ == '__main__' and sys.argv[1]=='guides':
    WORK.mkdir(exist_ok=True,parents=True)
    overview_guide()
    ground_guides()
