"""Build fixed-screen socket guides and finish the model paintings on Warhost's native grid.

Use art/tools/.work/python art/tools/build_fixed_screens.py guides|screens|sprites|metadata|check SCRATCH.
The scratch directory contains the raw model paintings as <screen>.png.
"""
from pathlib import Path
import json
import sys
import math

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

import build_art as art

ROOT = art.ART
OUT = ROOT / 'vision/screens'
WORK = Path(sys.argv[2]) if len(sys.argv) > 2 else Path('.')
SIZE = (640, 360)
NEAR = Image.Resampling.NEAREST
REF = Image.open(ROOT / 'concepts/old-world-green.png').convert('RGB')
PALETTE = np.unique(np.asarray(REF).reshape(-1, 3), axis=0)
SOCKETS = {
    'keep-top': dict(W='road', E='road', S='ford'),
    'shrine': dict(W='road', E='road', N='ford', S='road'),
    'mine': dict(W='road', E='road', N='ford', S='road'),
    'ruin': dict(W='road', E='road', N='road', S='bridge'),
    'crown': dict(W='bridge', E='bridge', N='bridge', S='bridge'),
    'waste': {},
}
RECT = dict(W=(0,168,32,24), E=(608,168,32,24), N=(308,0,24,32), S=(308,328,24,32))


def socket_template(kind, vertical):
    """32px deep, 24px wide. Opposing edges use the same first row in world order."""
    y, x = np.indices((32,24))
    rng = np.random.default_rng({'road': 361, 'ford': 362, 'bridge': 363}[kind] + int(vertical))
    if kind == 'road':
        # Lift genuine cart-track and rut clusters out of the reference. Keep width consistent.
        ref = np.asarray(REF)
        strip = np.stack([ref[185 + round(1.1*math.sin(i/10)):202 + round(1.1*math.sin(i/10)), 29+i] for i in range(32)])
        bed = np.array(Image.fromarray(strip).resize((24,32),NEAR))
        edge = np.minimum(x,23-x)
        bed[(bed == [139,142,86]).all(2) & (edge>1)] = [161,161,107]
    elif kind == 'ford':
        bed = np.empty((32,24,3),np.uint8)
        bed[:] = (89,111,105)
        for _ in range(43):
            i,j = rng.integers(24),rng.integers(32)
            bed[j,i:min(24,i+rng.integers(2,6))] = [(57,75,73),(133,134,141),(161,161,107),(105,107,114)][rng.integers(4)]
    else:
        bed = np.empty((32,24,3),np.uint8)
        # Dark joints and narrow sunward plank lips read at the same width in both axes.
        for row in range(32):
            bed[row] = [(85,64,51),(148,99,68),(119,81,58),(119,81,58),(85,64,51)][row%5]
        bed[:,[0,23]] = (60,51,43)
        bed[:,[1,22]] = (148,99,68)
        for i,j in zip(rng.integers(3,20,30),rng.integers(0,32,30)):
            bed[j,i:i+2] = (85,64,51)
    return bed


def local_to_world(pixels,side):
    if side == 'N': return pixels
    if side == 'S': return pixels[::-1]
    p = np.swapaxes(pixels,0,1)
    return p if side == 'W' else p[:,::-1]


def guide(name):
    im = Image.new('RGB',SIZE,'#8b8e56' if name != 'waste' else '#696b72')
    d = ImageDraw.Draw(im)
    # This is a layout control image. The model supplies all scenery and landmarks.
    rng = np.random.default_rng(list(SOCKETS).index(name)+10)
    for side,length in [('N',640),('S',640),('W',360),('E',360)]:
        for p in range(0,length,9):
            if side in SOCKETS[name] and abs(p-length/2)<25: continue
            v = int(rng.integers(12,22))
            q = {'W':(3,p),'E':(636,p),'N':(p,5),'S':(p,356)}[side]
            d.ellipse((q[0]-v,q[1]-v,q[0]+v,q[1]+v),fill='#454b31' if name!='waste' else '#323034')
    if name == 'crown':
        d.rounded_rectangle((20,19,619,341),radius=85,fill='#596f69')
        d.rounded_rectangle((80,66,560,296),radius=88,fill='#8b8e56')
    paths = {'W':[(0,180),(36,180),(120,162),(202,173),(273,196)],
             'E':[(639,180),(605,180),(540,197),(442,207),(360,188),(273,196)],
             'N':[(320,0),(320,32),(296,85),(252,143),(273,196)],
             'S':[(320,359),(320,326),(355,281),(369,221),(360,188)]}
    for side,kind in SOCKETS[name].items():
        d.line(paths[side],fill='#a1a16b',width=16,joint='curve')
        if kind == 'ford':
            yy=22 if side=='N' else 337
            d.line([(280,yy-8),(310,yy+5),(338,yy),(363,yy+5)],fill='#596f69',width=12)
        x,y,w,h=RECT[side]
        im.paste(Image.fromarray(local_to_world(socket_template(kind,side in 'NS'),side)),(x,y))
    im.save(WORK/f'{name}-guide.png')


if __name__=='__main__' and sys.argv[1]=='guides':
    WORK.mkdir(exist_ok=True,parents=True)
    for name in SOCKETS: guide(name)

def lookup(allowed):
    levels = np.arange(32)*8 + 4
    cube = np.stack(np.meshgrid(levels,levels,levels,indexing='ij'),-1).reshape(-1,3)
    delta = art.oklab(cube)[:,None,:] - art.oklab(allowed)[None,:,:]
    return np.argmin((delta*delta).sum(2),axis=1).reshape(32,32,32).astype('uint8')


def native_screen(name):
    src = Image.open(WORK/f'{name}.png').convert('RGBA')
    palette = PALETTE
    cube = lookup(palette)
    color = np.asarray(src)[:,:,:3]
    r,g,b = (color>>3).transpose(2,0,1)
    # Majority vote in the source pixel lattice, no blended output pixels.
    grid = art.measure_grid(src)
    idx = art.bake(cube[r,g,b],SIZE,grid)
    im = Image.fromarray(palette[idx])
    im.save(WORK/f'{name}-native.png')
    return im


if __name__=='__main__' and sys.argv[1]=='native':
    for name in SOCKETS:
        if (WORK/f'{name}.png').exists(): native_screen(name)

# Native image measurements of the model-painted approaches: centre and half-width
# at the edge. Only a local window is registered; the landmark and midfield stay fixed.
ENTRANCES = {
    'keep-top': dict(W=(175,7),E=(177,7),S=(310,13)),
    'shrine': dict(W=(168,6),E=(168,6),N=(320,14),S=(316,7)),
    'mine': dict(W=(162,7),E=(162,7),N=(319,10),S=(298,8)),
    'ruin': dict(W=(171,7),E=(171,7),N=(320,7),S=(319,11)),
    'crown': dict(W=(170,9),E=(172,9),N=(320,11),S=(312,12)),
}


def edge_view(pixels, side):
    return {'N':pixels,'S':pixels[::-1],'W':pixels.swapaxes(0,1),'E':pixels[:,::-1].swapaxes(0,1)}[side]


def register(pixels, source_centre, half_width):
    depth = 89
    d,x = np.indices((depth,pixels.shape[1]))
    centre = (pixels.shape[1]-1)*.5
    tangent = x-centre
    side_fade = np.clip((94-np.abs(tangent))/61,0,1)
    strength = np.clip(1-(d-12)/76,0,1)
    strength = strength*strength*(3-2*strength)
    # Widen the narrow painted track near frame entry, preserving its flanking trees.
    stretch = np.clip(tangent/12,-1,1)*(half_width-12)
    lookup_x = x+(source_centre-centre+stretch)*side_fade*strength
    out = pixels.copy()
    out[:depth] = pixels[d,np.clip(np.rint(lookup_x).astype(int),0,pixels.shape[1]-1)]
    return out


def quilt(donor, scene, forced_donor, forced_scene):
    """Inpaint a patch boundary by minimum-error quilting using existing native pixels.

    Every interior pixel in the overlap takes its value from a painted exemplar.
    The minimum cut can curve around branches, stepping stones and rail posts.
    """
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import maximum_flow, breadth_first_order
    h,w=forced_donor.shape
    node=np.arange(h*w).reshape(h,w)
    err=np.abs(donor.astype('int32')-scene).sum(2)
    starts,ends,costs=[],[],[]
    def connect(a,b,c):
        starts.append(np.ravel(a)); ends.append(np.ravel(b)); costs.append(np.ravel(c))
    for a,b in [(np.s_[:-1,:],np.s_[1:,:]),(np.s_[:,:-1],np.s_[:,1:])]:
        cost=err[a]+err[b]+4
        connect(node[a],node[b],cost); connect(node[b],node[a],cost)
    source,sink=h*w,h*w+1
    for sel,terminal,outgoing in [(forced_donor,source,True),(forced_scene,sink,False)]:
        inner=node[sel]; outer=np.full(inner.shape,terminal)
        connect(outer if outgoing else inner,inner if outgoing else outer,np.full(inner.shape,1000000))
    graph=coo_matrix((np.concatenate(costs),(np.concatenate(starts),np.concatenate(ends))),
                     shape=(sink+1,sink+1)).tocsr()
    residual=graph-maximum_flow(graph,source,sink).flow
    residual.data[residual.data<=0]=0
    residual.eliminate_zeros()
    reachable=breadth_first_order(residual,source,return_predecessors=False)
    chosen=np.zeros(sink+1,bool); chosen[reachable]=True
    return np.where(chosen[:source].reshape(h,w,1),donor,scene)


def seal_crown_gaps(pixels):
    # Outer banks beyond the moat sometimes reach the canvas as grass. Close those
    # small gaps using canopy from the same edge and inpaint their inner margins.
    for side in 'NWES':
        edge=edge_view(pixels,side)
        ground=(edge[:5]==[139,142,86]).all(2).mean(0)>.32
        centre=len(ground)//2
        ground[centre-30:centre+30]=False
        dilated=ndimage.binary_dilation(ground,iterations=6)
        ranges=ndimage.find_objects(ndimage.label(dilated)[0])
        for (span,) in ranges:
            length=span.stop-span.start
            if length<12:continue
            width=length+14
            if span.start<7 or span.stop+7>edge.shape[1]:continue
            # Use the neighbouring woodland reference, which is already on this palette.
            donor=np.asarray(REF)[:23,185:185+width]
            if donor.shape[1]!=width:continue
            patch=edge[:23,span.start-7:span.stop+7]
            d,x=np.indices((23,width))
            pin=(d<5)&(x>=7)&(x<width-7)
            rim=(d==22)|(x==0)|(x==width-1)
            patch[:]=quilt(donor,patch,pin,rim)


def finish_screen(name, sources):
    im = sources[name].copy()
    if name == 'waste':
        # Align the northern gate with the closed socket too.
        view=edge_view(im,'N')
        d,x=np.indices(view.shape[:2])
        shift=41*np.sin(np.pi*x/(view.shape[1]-1))**2 * np.clip(1-d/105,0,1)**2
        view[:]=view[d,np.rint(x+shift).astype(int)]
    if name == 'crown': seal_crown_gaps(im)
    for side,kind in SOCKETS[name].items():
        view=edge_view(im,side)
        view[:] = register(view,*ENTRANCES[name][side])
        centre=view.shape[1]//2
        patch=view[:56,centre-48:centre+48]
        depth,tangent=np.indices(patch.shape[:2])
        lateral=abs(tangent-47.5)
        # Re-paste the 32px-deep band with the individual approach restored in
        # its interior. All rooms share the opening and the first two rows.
        # A larger forced rectangle would stamp a dead-end when two ruts curve
        # in opposite directions or a ford opens into a transverse stream.
        scene_band=patch[:32].copy()
        patch[:32,36:60]=socket_template(kind,side in 'NS')
        outer=(depth[:32]<2)&(lateral[:32]<12)
        reach=16 if kind=='ford' else 10
        inner=(depth[:32]>=reach)|(lateral[:32]>=17)
        # Patch quilting restores the painted rut, stepping stones and bridge
        # grain within the band while pinning its boundary material exactly.
        patch[:32]=quilt(patch[:32],scene_band,outer,inner)
        if kind=='ford':
            # Reuse little painted stepping-stone clusters in the otherwise
            # empty neck between the transverse stream and the screen edge.
            bank=sources['keep-top']
            locations={'keep-top':[(310,336,10,7,317,7)],
                       'shrine':[(301,340,10,5,311,8),(310,336,10,7,323,16)],
                       'mine':[(301,340,10,5,318,9)]}
            for sx,sy,w,h,world_x,from_edge in locations[name]:
                stone=bank[sy:sy+h,sx:sx+w]
                solid=np.ones((h,w),bool)
                for water in [(89,111,105),(57,75,73),(105,107,114),(81,82,92)]:
                    solid &= ~(stone==water).all(2)
                world_y=from_edge if side=='N' else SIZE[1]-from_edge-h
                target=im[world_y:world_y+h,world_x:world_x+w]
                target[solid]=stone[solid]
    return Image.fromarray(im)


def indexed(image):
    ref_palette=Image.new('P',(1,1))
    ref_palette.putpalette(PALETTE.tobytes())
    return image.quantize(palette=ref_palette,dither=Image.Dither.NONE)


def save_screens():
    OUT.mkdir(parents=True,exist_ok=True)
    src={n:np.array(native_screen(n)) for n in SOCKETS}
    for n in SOCKETS:
        im=indexed(finish_screen(n,src))
        im.save(OUT/f'{n}.png')
        im.resize((1920,1080),NEAR).save(OUT/f'{n}-3x.png')


if __name__=='__main__' and sys.argv[1]=='screens':
    save_screens()

def sprite_inputs(name, cols, rows):
    image=Image.open(WORK/f'{name}.png').convert('RGBA')
    if image.getextrema()[3][0]!=0: raise ValueError(f'{name} needs actual transparency')
    if name=='keeps':
        # The painted smoke is intentionally translucent in the master. Convert
        # its opacity to stepped smoke tones before the atlas silhouette cut.
        a=np.array(image)
        yy,xx=np.indices(a.shape[:2])
        plume=((yy<160)&(xx>850)&(xx<1150))|((yy>530)&(yy<790)&(xx>245)&(xx<500))
        neutral=np.ptp(a[:,:,:3].astype(int),axis=2)<34
        smoke=plume&neutral&(a[:,:,3]>=41)&(a[:,:,3]<235)
        a[:,:,:3][smoke]=np.array([(81,82,92),(105,107,114),(133,134,141)])[np.digitize(a[:,:,3][smoke],[90,140])]
        a[:,:,3][smoke]=255
        image=Image.fromarray(a)
    return art.extract_sheet(image,cols,rows)


def bake_sprite(item, width=None, height=None, size=None, keyed=False):
    crop,origin=item
    if not size:
        if width is None: width=max(1,round(crop.width*height/crop.height))
        if height is None: height=max(1,round(crop.height*width/crop.width))
        size=(width,height)
    idx=art.indices(crop,True)
    rgb=np.array(crop).astype('int16')
    if keyed:
        r,g,b,a=rgb.transpose(2,0,1)
        cloth=(r>g*1.3+6)&(b>g*1.35+3)&(b>r*.32)&(a>=175)
        if np.any(cloth):
            cuts=np.quantile(r[cloth],[.20,.54,.86])
            idx[cloth]=art.KEY+np.digitize(r[cloth],cuts)
    # For very small parts vote alpha separately so a pole survives a 20:1 reduction.
    baked=art.bake(idx,size,art.measure_grid(crop),origin,sprite=True)
    pix=np.array(art.rgba(baked))
    p=PALETTE
    lut=lookup(p)
    r,g,b=(pix[:,:,:3]>>3).transpose(2,0,1)
    allowed=~np.isin(baked,np.arange(art.KEY,art.KEY+4))
    pix[:,:,:3][allowed]=p[lut[r,g,b]][allowed]
    # Tiny fire tips, brass and highlighted threads otherwise lose their colour
    # when a dark support occupies most of the same output pixel.
    r0,g0,b0,alpha=rgb.transpose(2,0,1)
    fire=(r0>155)&(r0>g0*1.15)&(g0>b0*1.55)&(r0>b0*2.1)&(alpha>=175)
    hot=(r0>220)&(g0>155)&(b0<155)&(alpha>=175)
    def coverage(mask):
        return np.asarray(Image.fromarray(mask.astype('uint8')*255).resize(size,Image.Resampling.BOX))
    warm=coverage(fire); glow=coverage(hot)
    inside=pix[:,:,3]>0
    pix[:,:,:3][(warm>74)&inside]=[152,69,44]
    pix[:,:,:3][(warm>130)&inside]=[206,156,60]
    pix[:,:,:3][(glow>63)&inside]=[240,199,102]
    pix[:,:,:3][(glow>134)&inside]=[234,208,157]
    pix[pix[:,:,3]==0]=0
    return Image.fromarray(pix)


def write_json(path, data):
    path.write_text(json.dumps(data,indent=2)+'\n')


def sprite_atlas():
    OUT.mkdir(exist_ok=True,parents=True)
    keeps=sprite_inputs('keeps',2,2)
    props=sprite_inputs('props',4,2)
    standards=sprite_inputs('fervour',3,1)
    atlas=Image.new('RGBA',(512,540))
    frames={}
    def frame(name,img,at,pivot):
        x,y=at
        assert x>=0 and y>=0 and x+img.width<=atlas.width and y+img.height<=atlas.height
        atlas.alpha_composite(img,at)
        frames[name]=dict(rect=[x,y,img.width,img.height],pivot=list(pivot))
    flag=bake_sprite(props[0,3],height=22,keyed=True)
    finial=bake_sprite(props[0,2],size=(9,7))
    metals=np.array(finial)
    lum=metals[:,:,:3]@[.30,.59,.11]
    metal_mask=metals[:,:,3]>0
    values=lum[metal_mask]
    levels=np.digitize(lum,np.quantile(values,[.22,.45,.65,.83]))
    metals[:,:,:3]=np.array([list(bytes.fromhex(c)) for c in ['201c20','69461a','9c691d','ce9c3c','f0c766']])[levels]
    finial=Image.fromarray(metals)
    ranks=['plain','gold','silver','bronze']
    crowns={'gold':finial}
    for rank,ramp in [('silver',['201c20','51525c','85868d','a7a6aa','e5e0c9']),
                      ('bronze',['201c20','554033','946344','ac7954','cf9c68'])]:
        c=np.array(finial)
        lum=c[:,:,:3]@[.30,.59,.11]
        c[:,:,:3]=np.array([list(bytes.fromhex(k)) for k in ramp])[np.digitize(lum,[38,75,114,171])]
        crowns[rank]=Image.fromarray(c)
    damage=['clean','cracked-smoking','burning-breached','ruin']
    for col,state in enumerate(damage):
        body=bake_sprite(keeps[divmod(col,2)],width=103)
        # Same gate/foot pivot across all 16 combinations. Ruin flies a standard
        # from the surviving wall; its rank remains usable as gameplay state.
        pos=(12,114-body.height)
        pole_x=[48,48,36,36][col]
        pole_y=[38,38,41,68][col]
        for row,rank in enumerate(ranks):
            tile=Image.new('RGBA',(126,118))
            tile.alpha_composite(body,pos)
            tile.alpha_composite(flag,(pole_x,pole_y-flag.height))
            if rank in crowns:tile.alpha_composite(crowns[rank],(pole_x-3,pole_y-flag.height-4))
            frame(f'keep-{state}-{rank}',tile,(col*128,row*120),(63,114))
    # Keep each paired unlit/lit foot aligned even though the flame changes height.
    off=bake_sprite(props[0,0],width=10)
    on=bake_sprite(props[0,1],width=10)
    for i in range(8):
        for j,(state,sprite) in enumerate([('unlit',off),('lit',on)]):
            frame(f'brazier-{i+1}-{state}',sprite,(i*17+2,481+j*20),(sprite.width//2,sprite.height))
    for i,(name,height,foot) in enumerate([('march',20,1),('hold',21,4),('raid',24,4)]):
        sp=bake_sprite(props[1,i],height=height,keyed=True)
        frame('pennant-'+name,sp,(148+i*25,488),(foot,sp.height))
    frame('hoisted-team-flag',flag,(229,488),(1,flag.height))
    base=bake_sprite(standards[0,0],height=29,keyed=True)
    collar=bake_sprite(standards[0,1],size=(4,2))
    brass=np.array(collar)
    # The two-row band needs one lit pixel to count reliably over a dark shaft.
    brass[0,1]=[*bytes.fromhex('f0c766'),255]
    collar=Image.fromarray(brass)
    for n in range(4):
        item=base.copy()
        for j in range(n): item.alpha_composite(collar,(2,25-4*j))
        frame(f'fervour-{n}',item,(263+n*28,486),(4,item.height))
    burning=bake_sprite(standards[0,2],height=29,keyed=True)
    frame('war-fever',burning,(380,486),(4,burning.height))
    atlas.save(OUT/'diegetic.png')
    write_json(OUT/'diegetic.json',dict(image='diegetic.png',size=list(atlas.size),origin='top-left',
        rectFormat='[x,y,width,height]; right and bottom exclusive',pivotFormat='local foot position, y exclusive',
        teamRamp=['#'+v for v in art.HEX[art.KEY:art.KEY+4]],keepRanks=ranks,keepStates=damage,
        brazierOrder='1 at NNE, ascending clockwise; place at shrine-ring.brazierAnchors',
        frames=frames))


if __name__=='__main__' and sys.argv[1]=='sprites':
    sprite_atlas()

BRAZIERS = [[343,165],[374,176],[374,197],[343,207],
            [297,207],[266,197],[266,176],[297,165]]
FEATURES={
    'keep-top':{
        'keep-site':dict(rect=[76,105,117,36],foot=[135,139],spriteOrigin=[72,25],spriteRect=[72,25,126,118]),
        'bandit-camp':dict(rect=[482,36,100,60]),
    },
    'shrine':{
        'shrine-ring':dict(rect=[254,160,132,52],brazierAnchors=BRAZIERS,order='NNE first, clockwise'),
        'shrine-pillar':dict(rect=[310,149,18,42],foot=[320,189]),
    },
    'mine':{
        'pit-mine':dict(rect=[345,76,217,78]),'winch-headframe':dict(rect=[379,54,59,84]),
        'palisade':dict(rect=[348,64,162,44]),'hoisted-flag-site':dict(rect=[505,65,16,23],foot=[506,87]),
    },
    'ruin':{
        'broken-walls':dict(rect=[47,23,199,113]),'broken-gate':dict(rect=[168,45,32,24]),
        'refound-site':dict(rect=[88,84,103,31],foot=[141,114],spriteOrigin=[78,0],spriteRect=[78,0,126,118]),
        'crown-bridge':dict(rect=[307,323,26,37]),
    },
    'crown':{
        'hill':dict(rect=[194,88,229,126]),'old-throne':dict(rect=[289,81,47,55],foot=[311,132]),
        'crown-stone':dict(rect=[341,102,22,25],foot=[352,126]),
        'moat':dict(rect=[0,0,640,360],note='Annular watercourse. Use the walkable mask for its banks.'),
    },
    'waste':{
        'north-barricade':dict(rect=[281,3,84,45]),'south-barricade':dict(rect=[269,307,102,52]),
        'west-barricade':dict(rect=[0,149,55,69]),'east-barricade':dict(rect=[585,149,55,70]),
        'ember-stump-west':dict(rect=[126,247,68,40]),'ember-stump-east':dict(rect=[427,96,37,29]),
    },
}
PLACEMENT={'keep-top':([3,0],0),'shrine':([3,1],1),'mine':([2,1],1),
           'ruin':([3,2],2),'crown':([3,3],3),'waste':([3,0],0)}


def walkable(name,image):
    if name=='waste': return np.zeros((360,640),bool)
    a=np.array(image.convert('RGB'))
    # A local vote ignores isolated blades, ruts and decorative cracks, and
    # rejects dense canopy, mine cuts, rock faces and the deep river.
    score=np.zeros(a.shape[:2],dtype='float32')
    for colour,weight in [('8b8e56',1.),('a1a16b',1.),('767746',.46),('b5a474',.8)]:
        score[(a==list(bytes.fromhex(colour))).all(2)] = weight
    open_ground=ndimage.gaussian_filter(score,2.8)>.39
    open_ground=ndimage.binary_closing(open_ground,iterations=3)
    mask=Image.fromarray(open_ground)
    d=ImageDraw.Draw(mask)
    if name=='shrine':
        d.polygon([(308,24),(332,24),(329,38),(323,49),(307,48),(309,35)],fill=1)
        # The flat flagstones are traversable. Only actual prop feet collide.
        d.ellipse((255,162,385,212),fill=1)
        d.ellipse((311,181,328,190),fill=0)
        for x,y in BRAZIERS:d.ellipse((x-4,y-2,x+4,y+1),fill=0)
    elif name=='mine':
        # Stepping stones extend through the gravel bar to the head of the track.
        d.polygon([(308,24),(330,24),(326,37),(318,45),(310,44),(311,36)],fill=1)
    elif name=='ruin':
        d.polygon([(308,334),(331,334),(330,323),(327,316),(312,316),(309,323)],fill=1)
        # The two gaps in the fallen southern curtain lead onto the build pad.
        d.polygon([(121,118),(131,118),(135,141),(124,145)],fill=1)
        d.polygon([(149,113),(155,115),(159,137),(149,140)],fill=1)
    elif name=='crown':
        # Each timber deck continues past the 32px edge band to the raised bank.
        for side,depth in [('W',42),('E',41),('N',46),('S',53)]:
            x,y,w,h=RECT[side]
            if side=='W':box=(x,y,x+depth-1,y+h-1)
            if side=='E':box=(640-depth,y,639,y+h-1)
            if side=='N':box=(x,y,x+w-1,depth-1)
            if side=='S':box=(x,360-depth,x+w-1,359)
            d.rectangle(box,fill=1)
        d.ellipse((292,122,331,136),fill=0)
        d.ellipse((341,117,365,128),fill=0)
    result=np.array(mask).copy()
    for side in 'NWES':
        v=edge_view(result,side)
        mid=v.shape[1]//2
        # Taper the blocked margin into natural terrain just inside the screen.
        for depth in range(9):
            spread=12+depth*2
            v[depth,:mid-spread]=False;v[depth,mid+spread:]=False
        if side in SOCKETS[name]:
            v[:32,mid-12:mid+12]=True
        else:v[:8]=False
    labels,_=ndimage.label(result)
    sizes=np.bincount(labels.ravel());sizes[0]=0
    return labels==np.argmax(sizes)


def seam_test():
    keep=Image.open(OUT/'keep-top.png').convert('RGBA')
    shrine=Image.open(OUT/'shrine.png').convert('RGBA')
    # Centre keep has a real E->W and W->E join; no mirrored halves hide differences.
    sheet=Image.new('RGBA',(1920,720))
    for x in range(3):sheet.paste(keep,(640*x,0))
    sheet.paste(shrine,(640,360))
    sheet.save(OUT/'seam-test.png')


def save_metadata():
    data=dict(size=list(SIZE),units='native pixels',origin='top left',
              rectFormat='[x,y,width,height], right and bottom exclusive',
              maskEncoding='row-major alternating blocked/walkable run lengths starting with blocked; white PNG pixels are walkable. Runs may cross rows.',
              seamTest=dict(image='seam-test.png',top=['keep-top','keep-top','keep-top'],bottom=[None,'shrine',None]),
              screens={})
    for name,exits in SOCKETS.items():
        im=Image.open(OUT/f'{name}.png')
        mask=walkable(name,im)
        Image.fromarray(mask).save(OUT/f'{name}-mask.png')
        seq=mask.reshape(-1)
        breaks=np.flatnonzero(seq[1:]!=seq[:-1])+1
        runs=np.diff(np.r_[0,breaks,len(seq)]).tolist()
        if seq[0]:runs.insert(0,0)
        sockets={}
        for side in 'NWES':
            x,y,w,h=RECT[side]
            boundary=dict(W=[0,168,1,24],E=[639,168,1,24],N=[308,0,24,1],S=[308,359,24,1])[side]
            sockets[side]=dict(kind=exits.get(side,'wall-ash' if name=='waste' else 'forest'),
                               open=side in exits,rect=[x,y,w,h],edgeRect=boundary)
        pos,ring=PLACEMENT[name]
        data['screens'][name]=dict(image=name+'.png',upscale=name+'-3x.png',gridCell=pos,ring=ring,
                 variant='sealed' if name=='waste' else 'active',
                 exits=exits,sockets=sockets,features=FEATURES[name],
                 walkableMask=dict(png=name+'-mask.png',rle=runs))
    # Keep the long RLE vectors on one line each.
    import re
    content=json.dumps(data,indent=2)
    content=re.sub(r'\[\s*(-?\d+(?:,\s*-?\d+)*)\s*\]',lambda m:'['+re.sub(r',\s*',', ',m[1])+']',content)
    (OUT/'screens.json').write_text(content+'\n')
    seam_test()


if __name__=='__main__' and sys.argv[1]=='metadata':
    save_metadata()

def check_assets():
    metadata=json.loads((OUT/'screens.json').read_text())
    canonical={}
    allowed=set(map(tuple,PALETTE.tolist()))
    seam=np.array(Image.open(OUT/'seam-test.png'))
    for name,screen in metadata['screens'].items():
        im=Image.open(OUT/screen['image']).convert('RGB')
        pix=np.array(im)
        assert im.size==SIZE and set(map(tuple,np.unique(pix.reshape(-1,3),axis=0)))<=allowed
        large=np.array(Image.open(OUT/screen['upscale']).convert('RGB'))
        assert np.array_equal(large,pix.repeat(3,axis=0).repeat(3,axis=1))
        mask=np.array(Image.open(OUT/screen['walkableMask']['png'])).astype(bool)
        rle=screen['walkableMask']['rle']
        assert np.array_equal(np.repeat(np.arange(len(rle))%2,rle).reshape(mask.shape),mask)
        assert ndimage.label(mask)[1]==int(name!='waste'),f'{name} disconnected ground'
        if mask.any():
            wide_labels,_=ndimage.label(ndimage.distance_transform_edt(mask)>5)
            sizes=np.bincount(wide_labels.ravel());sizes[0]=0
            main_area=np.argmax(sizes)
        for side,socket in screen['sockets'].items():
            v=edge_view(mask,side);m=v.shape[1]//2
            expected=np.zeros(v.shape[1],bool)
            if socket['open']:
                expected[m-12:m+12]=True
                assert v[:32,m-12:m+12].all(),(name,side,'detached exit')
                assert edge_view(wide_labels,side)[8,m]==main_area,(name,side,'pinched approach')
                edge=edge_view(pix,side)[:2,m-12:m+12]
                key=socket['kind'],side in 'NS'
                assert np.array_equal(edge,canonical.setdefault(key,edge.copy())),(name,side,'material discontinuity')
            assert np.array_equal(v[0],expected),(name,side,'edge leak')
        if name in ['keep-top','shrine']:
            tiles=[seam[:360,640*i:640*i+640] for i in range(3)] if name=='keep-top' else [seam[360:,640:1280]]
            assert all(np.array_equal(tile[:,:,:3],pix) and tile[:,:,3].min()==255 for tile in tiles)
        for feat in screen['features'].values():
            x,y,w,h=feat['rect']; assert 0<=x<x+w<=640 and 0<=y<y+h<=360
        if name in ('keep-top','ruin'):
            site=screen['features']['keep-site' if name=='keep-top' else 'refound-site']
            x,y=site['foot']; assert mask[y,x],name
    spec=json.loads((OUT/'diegetic.json').read_text())
    atlas=np.array(Image.open(OUT/spec['image']))
    assert set(np.unique(atlas[:,:,3]))=={0,255}
    key_colours={tuple(bytes.fromhex(c[1:])) for c in spec['teamRamp']}
    opaque=atlas[:,:,3]==255
    colours=set(map(tuple,np.unique(atlas[:,:,:3][opaque],axis=0)))
    assert key_colours<=colours<=allowed|key_colours
    occupied=np.zeros(atlas.shape[:2],bool)
    for name,frame in spec['frames'].items():
        x,y,w,h=frame['rect'];sx,sy=frame['pivot']
        assert 0<=sx<w and 0<=sy<=h
        assert not occupied[y:y+h,x:x+w].any()
        occupied[y:y+h,x:x+w]=1
        item=atlas[y:y+h,x:x+w]
        assert item[:,:,3].any(),name
        if not name.startswith('brazier'):
            pixels=set(map(tuple,np.unique(item[:,:,:3][item[:,:,3]>0],axis=0)))
            assert pixels&key_colours,name
    assert len(spec['frames'])==41
    print('Verified six native paintings and 3x upscales, 19 sockets, six masks and RLEs, seam proof, 41 sprite frames.')


if __name__=='__main__' and sys.argv[1]=='check': check_assets()
