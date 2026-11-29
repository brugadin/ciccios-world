"""Paint the lagoon's original cutout atlas. Requires Pillow and NumPy.

Run from any directory with python art/paint_wildlife.py. The illustrations are
constructed in a 256-unit square using filled contours, veins and layered
gouache colours, then filtered from a 3x supersampled painting surface.
"""

from contextlib import contextmanager
from math import cos, sin, sqrt, pi
from pathlib import Path
import random
import re

import numpy as np
from PIL import Image, ImageChops, ImageColor, ImageDraw


TILE = 256
SCALE = 3
SIZE = TILE * SCALE
DEST = Path(__file__).resolve().parent / "legacy-wildlife.png"


def rgb(value):
    return np.array(ImageColor.getrgb(value), dtype=float)


def mix(a, b, t):
    return tuple(np.round(rgb(a) * (1 - t) + rgb(b) * t).astype(int))


def points(path):
    """Read the absolute M/L/Q/C/Z subset used by these painted shapes."""
    tokens = re.findall(r"[MLQCZ]|[-+]?(?:\d*\.\d+|\d+)", path)
    output = []
    i = 0
    start = None
    x = y = 0
    while i < len(tokens):
        cmd = tokens[i]
        i += 1
        count = {"M": 2, "L": 2, "Q": 4, "C": 6, "Z": 0}[cmd]
        a = tuple(float(v) for v in tokens[i:i + count])
        i += count
        if cmd in "ML":
            x, y = a
            output.append((x, y))
            if cmd == "M":
                start = (x, y)
        elif cmd == "Z":
            output.append(start)
        else:
            x0, y0 = x, y
            x, y = a[-2:]
            p = np.array([(x0, y0), *zip(a[::2], a[1::2])])
            steps = max(5, min(75, int(np.linalg.norm(np.diff(p, axis=0), axis=1).sum() / 2)))
            u = np.linspace(0, 1, steps + 1)[1:, None]
            if cmd == "Q":
                curve = (1-u)**2*p[0] + 2*(1-u)*u*p[1] + u**2*p[2]
            else:
                curve = (1-u)**3*p[0] + 3*(1-u)**2*u*p[1] + 3*(1-u)*u**2*p[2] + u**3*p[3]
            output.extend(curve)
    return output


class Paint:
    def __init__(self, seed):
        self.im = Image.new("RGBA", (SIZE, SIZE))
        self.draw = ImageDraw.Draw(self.im)
        self.matrix = np.eye(3)
        self.rng = random.Random(seed)
        self.clip = None

    @contextmanager
    def transform(self, x, y, angle=0, sx=1, sy=None):
        a = angle * pi / 180
        sy = sx if sy is None else sy
        old = self.matrix
        self.matrix = old @ np.array([[cos(a)*sx,-sin(a)*sy,x],
                                      [sin(a)*sx, cos(a)*sy,y],[0,0,1]])
        try:
            yield
        finally:
            self.matrix = old

    def convert(self, polygon):
        a = np.asarray(polygon, dtype=float)
        out = (a @ self.matrix[:2,:2].T + self.matrix[:2,2]) * SCALE
        return [tuple(i) for i in np.rint(out).astype(int)]

    def mask(self, p):
        m = Image.new("L", self.im.size)
        ImageDraw.Draw(m).polygon(self.convert(self.poly(p)), fill=255)
        return m

    @staticmethod
    def poly(p):
        return points(p) if isinstance(p, str) else p

    @contextmanager
    def inside(self, p):
        old = self.clip
        mask = self.mask(p)
        self.clip = mask if old is None else ImageChops.multiply(mask, old)
        try:
            yield
        finally:
            self.clip = old

    def shape(self, p, light, shadow=None, alpha=255):
        coords = self.convert(self.poly(p))
        if len(coords) < 3:
            return
        if shadow is None and alpha == 255 and self.clip is None:
            self.draw.polygon(coords, fill=light)
            return
        box = (max(0,min(x for x,y in coords)),max(0,min(y for x,y in coords)),
               min(SIZE,max(x for x,y in coords)+1),min(SIZE,max(y for x,y in coords)+1))
        x0,y0,x1,y1 = box
        if x1 <= x0 or y1 <= y0:
            return
        w,h = x1-x0,y1-y0
        m = Image.new("L",(w,h))
        ImageDraw.Draw(m).polygon([(x-x0,y-y0) for x,y in coords],fill=alpha)
        if self.clip is not None:
            m = ImageChops.multiply(m, self.clip.crop(box))
        if shadow:
            yy,xx = np.ogrid[:h,:w]
            t = np.clip(.23*xx/max(1,w-1) + .77*yy/max(1,h-1),0,1)[...,None]
            blend = rgb(light)*(1-t) + rgb(shadow)*t
            patch = Image.fromarray(np.uint8(blend)).convert("RGBA")
        else:
            patch = Image.new("RGBA",(w,h),light)
        patch.putalpha(m)
        self.im.alpha_composite(patch,dest=(x0,y0))

    def line(self, p, color, width=1):
        coords = self.convert(self.poly(p))
        scale = sqrt(abs(np.linalg.det(self.matrix[:2,:2])))
        thick = max(1,round(width*SCALE*scale))
        if self.clip is None:
            self.draw.line(coords,fill=color,width=thick,joint="curve")
        else:
            m = Image.new("L",self.im.size)
            ImageDraw.Draw(m).line(coords,fill=255,width=thick,joint="curve")
            self.im.paste(color,(0,0),ImageChops.multiply(m,self.clip))

    def oval(self, x,y,rx,ry,light,shadow=None,angle=0,alpha=255):
        q = np.linspace(0,2*pi,45)
        a = angle*pi/180
        circle = np.column_stack([x+cos(a)*rx*np.cos(q)-sin(a)*ry*np.sin(q),
                                  y+sin(a)*rx*np.cos(q)+cos(a)*ry*np.sin(q)])
        self.shape(circle,light,shadow,alpha)

    def finish(self, seed):
        # Broad dry-brush fluctuations and fine pigment grain stay inside ink.
        a = np.asarray(self.im).copy()
        rng = np.random.default_rng(seed)
        broad = rng.uniform(67,191,(50,69)).astype("uint8")
        mottling = np.asarray(Image.fromarray(broad).resize((SIZE,SIZE),Image.Resampling.BICUBIC),
                             dtype=float)
        delta = ((mottling-128)*.058+rng.normal(0,1.65,(SIZE,SIZE)))[...,None]
        a[:,:,:3] = np.clip(a[:,:,:3]+delta,0,255)
        return Image.fromarray(a).resize((TILE,TILE),Image.Resampling.LANCZOS)


def blade(g, base, tip, width, top, bottom, mid, bend=0, nveins=5, jag=0):
    """Tapered folded leaf with an asymmetric rib and side-vein strokes."""
    base,tip = np.array(base,dtype=float),np.array(tip,dtype=float)
    d = tip-base
    length = np.linalg.norm(d)
    normal = np.array([-d[1],d[0]])/max(1,length)
    def rib(t):
        return base+d*t+normal*bend*(4*t*(1-t))
    def sides(t):
        t = np.asarray(t)
        return width*np.maximum(0,np.sin(t*pi))**.83*(1.10-.28*t)
    tt = np.linspace(0,1,39)
    spine = [rib(t) for t in tt]
    sidea = [rib(t)+normal*sides(t)*(1+.045*sin(t*9+1)-jag*(i%2))
             for i,t in enumerate(tt)]
    sideb = [rib(t)-normal*sides(t)*(.81+.09*sin(t*5)-jag*((i+1)%2))
             for i,t in enumerate(tt)]
    g.shape(sidea+list(reversed(sideb)),top,bottom)
    g.shape(spine+list(reversed(sideb)),mid,bottom)
    if width>8:
        for t in np.linspace(.18,.78,nveins):
            for sg in [-1,1]:
                q = t+.115
                arr = [rib(t),rib(t+.044)+normal*sides(q)*.36*sg,
                       rib(q)+normal*sides(q)*.77*sg]
                g.line(arr,mix(mid,top,.40) if sg>0 else mix(mid,bottom,.25),.64)
    g.line(spine[:-3],mix(mid,top,.59),max(.40,width*.039))


def frog(g):
    # Back pair of folded legs and blue flank band.
    g.shape("M 87 135 C 67 136 49 147 43 165 C 35 184 52 192 83 187 L 112 182 C 123 176 123 163 113 154 Z","#719c36","#344e37")
    g.shape("M 51 162 Q 47 178 66 181 Q 78 181 97 176 Q 67 193 48 184 Q 39 178 44 169 Z","#b3c64d","#5c8841")
    g.shape("M 148 139 C 162 149 165 163 167 176 Q 178 181 195 177 Q 198 183 185 187 Q 159 192 153 184 L 139 162 Z","#75ab67","#267c72")
    for xx,yy in [(190,181),(199,182),(194,187)]:
        g.line([(174,182),(183,184),(xx,yy)],"#ce762d",2.5)
        g.oval(xx,yy,3.1,1.9,"#eda547","#ba6029")
    g.shape("M 54 153 C 55 139 73 123 88 113 C 106 99 125 87 149 85 C 168 83 188 86 194 99 C 198 120 179 138 162 149 C 148 164 119 175 90 173 C 74 173 61 166 54 153 Z","#c8d856","#33895c")
    g.shape("M 73 157 C 100 154 132 140 155 117 C 169 116 175 121 176 128 Q 160 149 124 164 Q 91 179 73 166 Z","#3bafa1","#1c625f")
    for x,y in [(88,158),(100,154),(112,150),(125,143),(137,136)]:
        g.shape([(x,y),(x+7,y-3),(x+5,y+6),(x+2,y+9)],"#e5c75c","#c5b447")
    g.shape("M 68 147 C 88 129 122 111 143 108 Q 132 125 116 132 Q 86 145 68 153 Z","#d4da5a","#8fbd41")
    g.line("M 79 153 Q 106 148 139 122","#d9d665",1.7)
    # Long flexed thigh, shin and warm toe pads, nearest the viewer.
    g.shape("M 99 140 C 93 136 80 139 73 147 Q 56 159 49 173 Q 48 182 59 185 C 75 187 98 176 122 164 C 129 160 125 154 119 155 Q 117 147 114 145 Z","#b8c94d","#428a49")
    g.shape("M 60 176 Q 79 155 100 147 Q 82 150 74 155 Q 58 168 54 177 Z","#d4d975","#91b844")
    g.shape("M 57 180 Q 73 183 106 167 Q 120 158 125 160 Q 130 165 116 172 Q 91 188 83 190 Q 59 192 55 185 Z","#8fb849","#447f4d")
    g.line("M 81 187 Q 108 178 123 165","#d3ce68",1.4)
    for path in ["M 103 175 Q 94 186 82 192 L 68 192","M 101 177 Q 94 189 77 197 L 63 199","M 103 180 Q 96 192 85 200 L 76 205"]:
        g.line(path,"#c87931",2.8)
    for x,y,r in [(68,192,3.7),(63,199,4.2),(76,205,3.7)]:
        g.oval(x,y,r,2.4,"#f3b353","#ce752e",-8)
    # Slightly visible far eye and a low, soft jaw.
    g.oval(171,90,13,14,"#accd55","#598847",-12)
    g.oval(174,86.5,8,8,"#dc713e","#aa5136")
    g.shape("M 130 114 C 130 97 139 83 155 77 Q 172 71 185 82 C 195 84 213 94 220 103 Q 227 112 218 119 Q 204 131 183 133 Q 160 141 141 134 Z","#c6d554","#519751")
    g.shape("M 140 122 Q 173 131 213 116 Q 221 111 223 107 Q 227 113 218 122 Q 195 143 166 143 Q 151 141 140 133 Z","#f3d686","#b6b674")
    g.line("M 153 124 Q 178 131 201 121 Q 214 118 221 111","#53764a",1.55)
    g.shape("M 135 113 Q 138 83 159 78 Q 179 74 187 92 Q 173 85 163 89 Q 149 92 143 110 Z","#e3df72","#93b748")
    g.oval(171,98,16,17,"#92973b","#6a793b",-11)
    g.oval(172,97,13.5,14.8,"#fa7440","#b83032",-12)
    g.oval(173,98,4.6,11.5,"#492d32","#202e34",-6)
    g.oval(168.3,91,3.65,3.1,"#ffecd4")
    g.oval(178,104,1.35,1.1,"#f39559")
    g.line("M 156 95 Q 161 83 169 83 Q 181 82 185 92","#e5cc66",2.4)
    g.oval(215,105,1.9,1.55,"#6d8243")
    g.oval(200,106,2.1,1.2,"#e3d95c")
    for _ in range(23):
        x=g.rng.uniform(77,146)
        y=150-(x-77)*.61+g.rng.uniform(-9,1)
        g.oval(x,y,g.rng.uniform(.7,1.6),.6,"#e1dc74",angle=-30)
    # Slender front forearm, hand and spread toes.
    g.shape("M 150 135 Q 160 131 166 142 Q 174 154 178 168 Q 184 179 197 181 Q 200 184 194 186 Q 173 186 168 178 Q 158 161 150 154 Q 145 147 150 135 Z","#b2c653","#4e9a58")
    g.line("M 153 139 Q 160 139 166 153 L 175 174","#d7d86b",2.1)
    for x,y,b in [(216,183,204),(218,190,204),(211,197,201),(199,199,195)]:
        g.line([(190,182),(b,186),(x,y)],"#ce7832",2.7)
        g.oval(x,y,3.9,2.35,"#f4b559","#bd682c",12)


def crab(g):
    # Legs taper to calligraphic points, with hard highlights over their joints.
    for side in [-1,1]:
        for i in range(4):
            x=128+side*(42-i*2); y=145+i*4
            a=(x+side*(22+5*i),y-7+i*3)
            b=(x+side*(38+3*i),y+2+i*4)
            c=(x+side*(42+i),y+14+i*6)
            leg=[(x,y-5),a,(b[0]+side*2,b[1]),c,
                 (b[0]-side*3,b[1]+1),(a[0],a[1]+5),(x,y+5)]
            g.shape(leg,"#bb5a39","#713b37")
            g.line([(x+side*10,y-2),a,b],"#df9054",1.7)
    for side in [-1,1]:
        # Deliberately asymmetric open pincers.
        with g.transform(128,0,sx=side,sy=1):
            dy=7 if side<0 else 0
            with g.transform(0,dy, -3 if side<0 else 0):
                g.shape("M 42 140 Q 58 126 66 109 Q 71 104 77 111 Q 82 125 70 141 L 54 154 Z","#dd773f","#983e31")
                g.shape("M 64 120 Q 55 101 64 84 Q 71 73 76 74 Q 71 85 75 93 Q 80 84 83 78 Q 91 59 100 56 Q 95 66 95 75 Q 93 102 84 115 Q 75 128 64 120 Z","#f6a052","#bb493b")
                g.shape("M 68 104 Q 66 92 72 84 Q 71 94 77 99 Q 77 105 72 110 Z","#f0ae67","#dc7246")
                g.shape("M 79 97 Q 85 82 90 72 L 94 67 Q 91 89 84 99 Z","#ffd083","#d8784a")
                g.line("M 65 116 Q 73 122 80 115","#9d4134",1.5)
    g.shape("M 75 140 Q 80 118 100 116 Q 123 106 151 113 Q 174 114 183 129 L 188 136 L 184 143 L 188 147 L 181 153 L 181 159 Q 166 172 149 175 Q 130 179 107 174 Q 90 172 80 159 L 75 158 L 77 152 L 71 149 Z","#f09048","#ae4738")
    g.shape("M 78 144 Q 85 123 102 121 Q 122 111 150 117 Q 172 119 181 134 Q 164 128 155 130 Q 134 123 114 127 Q 94 126 78 145 Z","#f8b15f","#e77c46")
    g.shape("M 91 156 Q 111 164 127 163 Q 145 168 173 152 Q 161 173 134 174 Q 104 173 91 163 Z","#d26242","#a04538")
    for i in range(20):
        x=g.rng.uniform(91,172); y=g.rng.uniform(130,155)
        g.oval(x,y,g.rng.uniform(1.2,2.9),g.rng.uniform(.6,1.5),"#f6a05c",angle=-12)
    for x in [105,154]:
        g.shape([(x-4,127),(x-7,108),(x-5,103),(x,105),(x+5,125)],"#da8350","#884b39")
        g.oval(x-5,103,5.2,6.2,"#ffce76","#9a624a")
        g.oval(x-5.6,102,3.5,4.4,"#414642","#353831")
        g.oval(x-6.7,100,1.2,1.25,"#fff3c7")
    g.line("M 110 157 Q 126 164 143 157","#88463a",1.25)
    for x,side in [(115,-1),(142,1)]:
        g.line([(x,136),(x+side*7,126),(x+side*16,121)],"#cd7b45",1)


def dragonfly(g):
    with g.transform(-5,39,-16):
        wings=[
            ("M 146 132 C 146 117 145 85 154 59 C 158 46 166 38 170 44 C 176 68 166 103 153 133 Z",
             [(149,128),(154,100),(160,72),(169,48)],[(149,117),(157,95),(165,69)]),
            ("M 141 135 C 120 124 92 106 76 85 Q 65 70 73 70 C 98 76 127 98 143 123 Z",
             [(141,131),(123,113),(101,94),(75,73)],[(131,127),(115,112),(93,91)]),
            ("M 152 134 Q 181 111 202 107 L 210 108 Q 212 113 199 124 Q 178 141 151 144 Z",
             [(154,137),(171,129),(191,116),(205,110)],[(158,140),(178,134),(194,121)]),
            ("M 144 139 C 147 157 153 190 149 207 Q 145 218 141 208 C 132 193 131 157 138 139 Z",
             [(141,143),(140,164),(144,190),(146,207)],[(137,151),(138,175),(142,200)])
        ]
        # Transparent wings carry a discontinuous leading edge and inner veins.
        for path,main,inner in wings:
            g.shape(path,"#e6f8dc","#7ec6cc",155)
            g.line(main,"#6faaa5",1.6)
            g.line(inner,"#87b8b6",.85)
            g.line(main[2:],"#dceccf",1.5)
            with g.inside(path):
                for a,b in zip(main[1:],inner):
                    g.line([a,b],"#a4cbc1",.63)
        g.shape("M 44 133 Q 66 128 93 132 L 140 132 Q 151 129 164 132 Q 168 135 161 141 Q 153 146 140 140 Q 111 141 92 138 Q 68 137 45 138 L 36 135 Z","#6acbc1","#186991")
        for i in range(10):
            x=48+i*8
            g.line([(x,132),(x+2,137.7)],"#22637b",1.5)
            g.line([(x+3,132.3),(x+6.4,132.6)],"#8de3d6",1.25)
        g.oval(150,135,11,7,"#64d9d1","#23778d",-6)
        g.oval(162,135.1,6.4,6.1,"#278d9b","#12516d")
        g.oval(165,132.7,3.0,3.2,"#97dacc","#277e89")
        g.oval(161,129.5,2.8,2.7,"#a7e2c8","#518d82")
        g.line("M 147 140 Q 151 147 158 148","#526c61",.95)
        g.line("M 150 141 Q 155 145 162 145","#486b64",.85)
        g.line("M 144 131 Q 149 129 154 132","#c2ead0",1.45)


def fish(g, variant):
    palette=[
        ("#f6d562","#e99d34","#ab6a42","#58b8a1","#287f83","#f8dd83","#7e6341"),
        ("#ffae69","#f37747","#af4947","#f8dc9e","#d65748","#ffd58b","#885140"),
        ("#5dc4c9","#328eaa","#446a96","#fad276","#3b6c9f","#a3e1d0","#385666")
    ][variant]
    sun,base,shade,accent,cool,glint,ink=palette
    tall=[0,7,-5][variant]
    # Split tail and dorsal/anal fins lie behind the spindle-shaped trunk.
    g.shape("M 81 128 C 57 117 44 99 28 89 Q 23 87 27 101 Q 37 119 32 132 Q 28 147 21 160 Q 21 167 32 164 Q 56 154 81 143 Z",sun,cool)
    g.shape("M 28 94 Q 52 116 74 129 Q 55 125 37 117 Z",glint,base)
    g.shape("M 32 157 Q 58 137 75 135 Q 53 141 38 154 Z",base,shade)
    for n in range(4):
        g.line([(71,132+n*1.4),(47,119+n*6),(31,101+n*16)],mix(cool,base,.58),.78)
    g.shape([(88,109),(98,96),(105,87-tall),(111,89-tall),(119,78-tall),
             (124,83-tall),(132,72-tall),(135,81-tall),(145,76-tall),
             (146,84-tall),(156,79-tall),(159,89-tall),(170,88-tall),
             (173,102),(182,111),(174,118)],sun,cool)
    for i in range(5):
        xx=111+i*10
        g.line([(xx,91-tall+abs(i-2)*1.2),(xx+6,105)],shade,.8)
    g.shape("M 103 148 Q 118 169 116 184 Q 141 176 152 156 Z",accent,cool)
    g.shape("M 149 155 Q 160 173 159 180 Q 176 169 179 155 Z",sun,shade)
    body="M 66 132 C 85 124 93 105 116 98 C 145 86 175 94 191 105 Q 210 116 222 125 Q 230 127 235 131 Q 238 134 228 137 Q 226 140 231 141 Q 225 147 214 146 Q 197 161 174 166 Q 142 176 113 162 Q 90 149 68 141 Z"
    g.shape(body,sun,shade)
    with g.inside(body):
        g.shape("M 67 136 C 103 136 124 146 155 144 Q 197 145 225 132 L 238 139 Q 179 187 127 167 L 66 152 Z",base,glint)
        if variant==0:
            for i,(x,y) in enumerate([(95,106),(117,95),(142,92),(165,96)]):
                g.shape([(x,y),(x+8,y),(x+13,137+i%2*3),(x+7,133),(x+1,118)],accent,cool)
                g.line([(x+9,y+2),(x+14,119),(x+13,127)],glint,.85)
            g.line("M 76 137 Q 119 140 149 147 Q 183 149 201 139",glint,1.55)
        elif variant==1:
            for x in [97,133,169]:
                g.shape([(x,83),(x+8,82),(x+12,105),(x+7,121),(x+10,150),(x+18,169),
                         (x+9,169),(x+2,150),(x,127),(x+2,106)],ink,shade)
                g.shape([(x+2,82),(x+8,82),(x+10,106),(x+5,122),(x+9,149),
                         (x+14,171),(x+7,166),(x+2,146),(x+1,124),(x+4,106)],"#ffebbf",accent)
        else:
            g.shape("M 68 136 Q 119 126 146 120 Q 179 115 205 122 Q 179 122 149 131 Q 115 140 67 141 Z",accent,"#e8b15d")
            for i in range(25):
                x=g.rng.uniform(90,195); y=g.rng.uniform(103,128)
                g.oval(x,y,g.rng.uniform(1.0,2.4),1.1,"#a2dace")
        for _ in range(44):
            x=g.rng.uniform(97,187); y=g.rng.uniform(111,153)
            if variant!=1 or x%36>15:
                g.line([(x-1.8,y),(x,y+1),(x+2,y-.4)],mix(sun,base,.49),.62)
        g.shape("M 178 107 Q 188 129 175 149 Q 183 152 182 158 Q 199 148 199 131 Q 197 115 187 110 Z",base,shade,108)
    g.shape("M 154 134 Q 147 142 129 151 Q 143 154 157 145 Q 162 139 162 135 Z",glint,cool)
    g.line("M 135 149 Q 148 143 156 139",shade,.82)
    g.line("M 184 113 Q 194 128 186 139 Q 182 147 177 149",ink,1.55)
    g.oval(205,126.3,7.35,7.45,glint,base,-8)
    g.oval(205.7,125.5,4.95,5.5,ink,"#29424a")
    g.oval(207.5,123.4,1.6,1.7,"#fff6ce")
    g.line("M 216 141 Q 222 142 228 138",ink,1)
    g.line("M 116 101 Q 141 91 159 98",glint,1.25)


def lily_pad(g):
    outline="M 118 139 C 83 153 64 164 45 174 C 20 158 17 137 24 119 C 36 92 79 78 122 77 Q 148 74 175 81 Q 195 82 207 93 Q 233 107 236 130 Q 239 147 223 165 Q 212 179 183 188 Q 152 199 115 198 Q 80 196 53 181 Z"
    with g.transform(0,4):
        g.shape(outline,"#486a4a","#536c4e")
    g.shape(outline,"#a5b95f","#4a9274")
    with g.inside(outline):
        for a0,a1,c in [(168,198,"#96ad60"),(203,235,"#b5c66d"),(241,263,"#acc26d"),
                        (265,292,"#8eaf66"),(298,322,"#88aa63"),(326,349,"#90b46b"),
                        (5,27,"#76a771"),(31,60,"#80ae71"),(67,89,"#75a16c"),
                        (104,117,"#7cac72"),(126,141,"#7ca56a")]:
            q=np.radians(np.linspace(a0,a1,9))
            g.shape([(119,138)]+[(119+135*cos(a),138+74*sin(a)) for a in q],c,alpha=100)
        for i,a in enumerate([169,190,211,230,250,267,286,306,325,344,6,24,43,65,86,110,128,141]):
            rad=pi*a/180
            w,h=105,52
            dx=w*cos(rad);dy=h*sin(rad)
            r=((-dy*.025),(dx*.05))
            p=(118,138)
            pts=[(p[0]+t*dx+r[0]*sin(t*pi),p[1]+t*dy+r[1]*sin(t*pi)) for t in np.linspace(0,1,26)]
            g.line(pts,"#b2c37e" if i%3 else "#93b586",1.13 if i%2 else .85)
            for t in [.49,.68,.8]:
                pt=(p[0]+dx*t,p[1]+dy*t)
                q=rad+(.16 if i%2 else -.17)
                g.line([pt,(pt[0]+15*cos(q),pt[1]+8*sin(q))],"#a2b77d",.7)
        for _ in range(43):
            x=g.rng.uniform(31,226);y=g.rng.uniform(85,191)
            g.line([(x,y),(x+g.rng.uniform(.8,3.5),y+.28)],"#b0bf79",.55)
    g.line("M 24 117 Q 34 98 60 90 Q 83 79 109 79","#c9cf86",1.9)
    g.line("M 52 180 Q 84 161 119 140","#adbd78",1.6)
    for x,y,r in [(99,110,4.5),(92,115,2),(174,149,3.4),(135,171,2),(158,99,1.6)]:
        g.oval(x+.5,y+.9,r,r*.59,"#728e6b")
        g.oval(x,y,r*.85,r*.57,"#def2bf","#85b9a0")
        g.oval(x-r*.23,y-r*.22,r*.29,r*.15,"#f4f0cb")


def lotus(g):
    center=(126.,144.)
    # Draw near petals last so the open blossom has a readable cup.
    for ring,(count,radius,width,z,pal) in enumerate([
            (14,97,17,0,("#c47b91","#cd8394","#edb1aa")),
            (12,79,16,9,("#df93a5","#eaceb0","#ffe1ca")),
            (10,59,12,16,("#e8abb6","#ffdbbf","#fff0ce"))]):
        petals=[]
        for j in range(count):
            a=(j+.23+(ring%2)*.5)*2*pi/count
            x=center[0]+cos(a)*radius
            y=center[1]+sin(a)*radius*.46-z-14
            petals.append((y,a,np.array([x,y])))
        for _,a,tip in sorted(petals,key=lambda e:e[0]):
            start=np.array([center[0]+cos(a)*7,center[1]+sin(a)*4-ring*5])
            # Fan each petal away from its neighbour, with a folded pink edge.
            dd=tip-start
            ll=np.linalg.norm(dd)
            n=np.array([-dd[1],dd[0]])/ll
            t=np.linspace(0,1,27)
            bow=n*width*.18
            spine=[start+dd*q+bow*sin(q*pi) for q in t]
            half=[width*(max(0,sin(q*pi))**.91)*(1.08-.2*q) for q in t]
            aedge=[v+n*w for v,w in zip(spine,half)]
            bedge=[v-n*w*.77 for v,w in zip(spine,half)]
            g.shape(aedge+list(reversed(bedge)),pal[0],pal[2])
            g.shape(spine+list(reversed(bedge)),pal[2],pal[1])
            g.line([spine[i]+n*half[i]*.42 for i in range(4,23)],pal[1],.69)
            g.line([aedge[i] for i in range(11,25)],pal[2],1.05)
    g.oval(126,129,17,8.6,"#eab34e","#c48748")
    for _ in range(48):
        a=g.rng.random()*2*pi; r=sqrt(g.rng.random())
        x=126+14.8*cos(a)*r; y=128+6.7*sin(a)*r
        g.line([(x,y+1.8),(x+(x-126)*.05,y-2.3)],"#de9a45",1.2)
        g.oval(x,y-2.0,g.rng.uniform(.9,1.65),1.2,"#ffe59c")


def heliconia(g):
    # The scarlet bracts alternate along one leaning inflorescence.
    blade(g,(114,236),(43,112),14,"#537c52","#184d48","#427451",bend=-12,nveins=7)
    blade(g,(114,231),(184,106),20,"#497d52","#164c46","#5a8c56",bend=10,nveins=7)
    blade(g,(111,232),(82,144),13,"#477a51","#155348","#72a05c",bend=-9,nveins=5)
    g.shape("M 104 240 Q 127 162 124 114 Q 120 79 139 28 L 142 23 Q 129 79 129 115 Q 131 166 112 237 Z","#91a250","#40734d")
    g.line("M 109 230 Q 128 152 126 116 Q 124 85 134 49","#b4b95e",1.65)
    # Bracts have an outer vermilion wall, a rose shadow and a gold lip.
    shapes=[
        ("M 126 151 Q 110 146 96 127 Q 88 113 75 100 Q 76 112 86 126 Q 84 131 94 147 Q 103 161 123 166 Q 131 161 126 151 Z",
         "M 79 104 Q 90 112 100 126 Q 112 140 123 144 Q 109 144 99 137 Q 88 124 79 104 Z",
         "M 93 145 Q 108 157 124 155 L 124 162 Q 105 159 93 145 Z"),
        ("M 126 129 Q 133 111 151 101 Q 171 89 178 78 Q 178 91 166 107 Q 164 120 148 130 Q 137 140 126 142 Z",
         "M 132 121 Q 145 107 157 101 Q 172 90 177 81 Q 176 98 153 110 Q 140 117 132 126 Z",
         "M 131 135 Q 147 127 161 110 Q 156 129 129 140 Z"),
        ("M 125 109 Q 110 99 103 85 Q 95 68 84 57 Q 87 74 94 86 Q 94 96 104 109 Q 114 120 126 123 Z",
         "M 86 60 Q 96 68 104 84 Q 113 97 123 103 L 122 109 Q 106 101 99 88 Z",
         "M 102 104 Q 112 114 125 117 L 126 122 Q 111 118 102 104 Z"),
        ("M 127 91 Q 135 74 151 63 Q 160 55 165 45 Q 167 57 159 71 Q 156 83 144 93 Q 133 99 127 100 Z",
         "M 131 85 Q 138 74 152 64 Q 160 56 164 48 Q 163 64 150 72 Q 140 78 131 91 Z",
         "M 130 96 Q 145 89 155 76 Q 149 90 130 100 Z"),
        ("M 131 73 Q 119 63 115 48 Q 112 36 105 25 Q 115 31 123 46 Q 130 58 134 61 Z",
         "M 106 27 Q 116 32 123 45 L 129 56 Q 120 49 117 45 Z",
         "M 116 52 Q 124 63 132 65 L 132 70 Q 122 65 116 52 Z")]
    for i,(wall,lip,shade) in enumerate(shapes):
        g.shape(wall,"#ee704a","#b7434a" if i%2==0 else "#a94849")
        g.shape(shade,"#c54f47","#9d4142")
        g.shape(lip,"#ffbe68","#eb8250")
    g.shape("M 138 49 Q 136 23 146 12 Q 149 10 148 16 L 141 48 Z","#ced36c","#85a553")
    g.line("M 139 43 Q 141 22 146 16","#f0d775",1)


def monstera(g):
    # A single contour supplies open splits. The little interior fenestrations
    # are cut only after the leaf's folded-colour planes have been painted.
    g.shape("M 49 236 Q 61 209 84 188 L 124 137 L 130 137 Q 98 185 75 213 L 57 239 Z","#90a773","#376e61")
    outline="M 72 186 C 41 185 25 169 24 147 Q 37 151 66 150 Q 36 144 23 133 Q 16 122 17 111 Q 43 121 67 119 Q 35 111 21 99 Q 18 88 29 80 Q 53 97 83 100 Q 54 87 38 68 Q 39 57 54 51 Q 72 72 97 77 Q 78 63 73 43 Q 93 27 118 38 Q 125 46 127 63 Q 139 42 154 34 Q 184 18 215 27 Q 215 45 194 69 Q 187 77 180 80 Q 207 68 226 43 Q 238 67 225 88 Q 207 103 178 110 Q 206 109 226 97 Q 227 124 206 139 Q 181 144 157 144 Q 185 150 201 145 Q 185 170 161 176 Q 139 174 123 166 Q 140 181 154 185 Q 125 201 103 194 Q 90 191 82 182 Q 75 188 72 186 Z"
    g.shape(outline,"#588b71","#164e54")
    with g.inside(outline):
        g.shape("M 57 208 Q 97 157 132 119 Q 166 83 222 19 Q 190 84 145 140 Q 100 187 71 203 Z","#87a87d","#477b65")
        for i,(a,b,c) in enumerate([
                ((87,166),(56,170),(16,147)),((102,149),(58,149),(18,128)),((116,132),(66,125),(12,106)),
                ((133,114),(73,101),(22,77)),((148,96),(91,75),(46,49)),((162,77),(125,55),(98,31)),
                ((165,73),(179,45),(207,28)),((151,96),(187,87),(219,52)),((135,117),(181,115),(229,88)),
                ((119,136),(171,145),(211,130)),((104,155),(143,169),(183,160)),((89,172),(117,187),(151,189))]):
            v=np.array(a); e=np.array(c); mid=np.array(b); dy=-3 if i<6 else 3
            contour=[v,*[v*(1-t)**2+2*(1-t)*t*mid+t*t*e for t in np.linspace(.08,1,18)]]
            border=contour+list(reversed([p+np.array([0,dy])*(1-t) for p,t in zip(contour,np.linspace(0,1,len(contour)))]))
            g.shape(border,"#76a384","#427d70")
            g.line(contour,"#68977d",.82)
        g.line("M 75 184 Q 103 151 144 105 Q 181 65 208 32","#91aa82",2.05)
        for _ in range(60):
            x=g.rng.uniform(26,229); y=g.rng.uniform(33,189)
            g.line([(x,y),(x+g.rng.uniform(1.7,7),y+g.rng.uniform(-1,2))],"#589078",.6)
    # Narrow natural holes along the strong central rib.
    for x,y,rx,ry,a in [(138,84,6.2,2.5,-58),(104,117,7.3,2.6,20),
                        (153,109,6.7,2.2,-37),(96,143,5.7,1.9,20),(168,68,5,1.7,-60)]:
        g.oval(x+.7,y+1.2,rx+.8,ry+.3,"#87a483",angle=a)
        q=np.linspace(0,2*pi,40);m=a*pi/180
        poly=np.column_stack([x+cos(m)*rx*np.cos(q)-sin(m)*ry*np.sin(q),
                              y+sin(m)*rx*np.cos(q)+cos(m)*ry*np.sin(q)])
        g.draw.polygon(g.convert(poly),fill=(0,0,0,0))


def fern(g):
    start=np.array([37.,226.]); tip=np.array([212.,26.])
    def rib(t):
        return start+(tip-start)*t+np.array([28.,8.])*sin(t*pi)
    for i,t in enumerate(np.linspace(.08,.94,21)):
        pos=rib(t); taper=sin(t*pi)**.67
        for side in [-1,1]:
            target=pos+np.array([side*(41+16*t),side*(27+11*t)])*taper+np.array([11,-25])*taper
            if side<0: target=target+np.array([-7,3])*taper
            w=(3.4+3.0*taper)*(1.05-.2*t)
            pal=("#73a36d","#347663","#548e65") if side<0 else ("#58966c","#226962","#3f805c")
            if i%4==2:
                pal=("#83ac6f","#3c7b63","#639b69") if side<0 else ("#629c6a","#317561","#50885e")
            blade(g,pos,target,w,*pal,bend=side*(3+3*taper),nveins=0,jag=.10)
    g.line([rib(t) for t in np.linspace(0,1,50)],"#67946a",2.25)
    g.line([rib(t)+np.array([-.75,0]) for t in np.linspace(.02,.92,45)],"#a4b97c",.85)
    blade(g,rib(.93),tip+np.array([7,-8]),3.1,"#8bad76","#659767","#7caa70",bend=1)


def ginger(g):
    leaf_data=[
        ((120,221),(24,145),16,-14,("#4c8b6d","#205f60","#357a65")),
        ((129,220),(219,102),23,16,("#538f67","#205b54","#367c5f")),
        ((124,206),(54,63),20,-14,("#79a169","#28695b","#4d855f")),
        ((133,210),(168,28),22,-17,("#7fa573","#36755f","#63936a")),
        ((120,220),(22,99),21,8,("#639867","#296c59","#4e865e")),
        ((126,217),(229,167),16,-12,("#81a469","#33775b","#5c9062")),
        ((125,212),(94,25),19,16,("#7b9f62","#397959","#548b59")),
        ((132,215),(197,57),20,14,("#98af6f","#34745e","#609368")),
        ((126,224),(78,102),16,-7,("#5e995f","#296f54","#4d865b")),
        ((120,224),(135,72),18,14,("#9aac69","#417c5d","#54895e")),
        ((124,224),(186,158),13,5,("#75a065","#306e55","#588c5c"))]
    for base,tip,w,b,pal in leaf_data:
        blade(g,base,tip,w,*pal,bend=b,nveins=8)
    g.shape("M 113 225 Q 118 205 120 192 L 125 207 L 131 191 L 132 216 L 137 216 L 132 230 Z","#789660","#3e715b")


def hanging(g):
    for bx,by,ex,ey,bend,phase in [(107,11,53,187,-23,0),(123,7,137,238,23,1),
                                     (137,16,191,167,-21,2),(143,10,212,112,12,3)]:
        def stem(t):
            return np.array([bx+(ex-bx)*t+bend*sin(t*pi),by+(ey-by)*t])
        g.line([stem(t) for t in np.linspace(0,1,40)],"#496e52",1.9)
        for i,t in enumerate(np.linspace(.08,.89,13 if ey>170 else 9)):
            p=stem(t);sg=-1 if (i+phase)%2==0 else 1
            d=(1-t*.65)*(1.08+.19*sin(i*1.73))
            end=p+np.array([sg*26*d,26*d])
            pal=("#5e876a","#285c56","#42755d") if sg<0 else ("#7b976d","#32675b","#578360")
            blade(g,p,end,6.5*d,*pal,bend=sg*4*d,nveins=3)
        blade(g,stem(.87),stem(1)+np.array([3,4]),3.1,"#6f936d","#3b715e","#578762",bend=1)


def reeds(g, aquatic=False):
    origin=np.array([124.,220.])
    count=23 if aquatic else 34
    for i in range(count):
        length=g.rng.uniform(65,182)
        lean=g.rng.uniform(-.78,.8)
        root=origin+np.array([g.rng.uniform(-33,32),g.rng.uniform(-4,6)])
        tip=root+np.array([length*lean,-length*(1-abs(lean)*.44)])
        if aquatic:
            pal=g.rng.choice([("#72a98c","#287d77","#47988a"),("#71af99","#397f75","#569783"),
                              ("#8bb784","#4e8c6a","#76a379"),("#528f84","#20736e","#398777")])
        else:
            pal=g.rng.choice([("#8da36b","#4d7958","#648a5c"),("#acc077","#5a875d","#7b9d64"),
                              ("#6b9260","#376d52","#527f55"),("#97a25c","#53834e","#6c9255")])
        blade(g,root,tip,g.rng.uniform(2,5.8),*pal,bend=-lean*g.rng.uniform(8,33),nveins=0)
    if not aquatic:
        for x,y,delta in [(106,43,-12),(153,57,10),(85,83,-17)]:
            g.line([(121,221),(x+4,118),(x,y)],"#82925f",1.8)
            for k in range(13):
                t=k/13; xx=x+delta*(1-t)*.52; yy=y+t*30
                g.oval(xx+(-1 if k%2 else 1)*2.8,yy,g.rng.uniform(2,3.8),1.7,
                       "#c9ad76","#8d855b",angle=-32 if k%2 else 29)
    else:
        for x,y,r in [(102,133,2.3),(153,106,1.4),(137,92,2.0)]:
            g.oval(x,y,r,r,"#d5e9ce","#77ab99",alpha=180)


def plumeria(g):
    for base,tip,w in [((122,161),(34,66),12),((127,158),(223,101),19),
                        ((119,161),(56,209),14),((126,161),(153,36),14)]:
        blade(g,base,tip,w,"#75966b","#2e6454","#57815b",bend=9)
    for cx,cy,rad,rot in [(72,92,39,.18),(168,95,43,.42),(132,167,47,.75),(70,166,24,.03)]:
        for i in range(5):
            a=i*2*pi/5+rot
            with g.transform(cx,cy,a*180/pi,rad/40,rad/40*.86):
                g.shape("M 0 2 C -3 -4 -4 -11 -3 -19 C -3 -32 5 -43 12 -43 C 20 -43 27 -34 24 -23 C 21 -13 11 -5 0 2 Z","#fcf1ce","#c4ba9a")
                g.shape("M 0 1 Q -1 -14 8 -27 Q 6 -16 7 -12 Q 9 -9 13 -9 Q 7 -3 0 1 Z","#fff3bc","#e6b65c")
                g.line("M 0 0 Q 5 -13 14 -24","#f9e6ab",.85)
        g.oval(cx,cy,rad*.19,rad*.15,"#edca74","#dfad57")
        g.oval(cx+.3,cy+.8,rad*.065,rad*.05,"#d2964e")


def fit_tile(tile):
    # All types share the same anchor convention. The major painted axis
    # occupies 91% of its cell. Thin, low-alpha filter fringes are retained.
    bounds=tile.getchannel("A").point(lambda a: 255 if a>4 else 0).getbbox()
    l,t,r,b=bounds
    l=max(0,l-2);t=max(0,t-2);r=min(TILE,r+2);b=min(TILE,b+2)
    cut=tile.crop((l,t,r,b))
    ratio=235/max(cut.size)
    w,h=max(1,round(cut.width*ratio)),max(1,round(cut.height*ratio))
    cut=cut.resize((w,h),Image.Resampling.LANCZOS)
    output=Image.new("RGBA",(TILE,TILE))
    output.alpha_composite(cut,((TILE-w)//2,(TILE-h)//2))
    return output


def main():
    atlas=Image.new("RGBA",(4*TILE,4*TILE))
    subjects=[frog,crab,dragonfly,lambda g:fish(g,0),lambda g:fish(g,1),
              lambda g:fish(g,2),lily_pad,lotus,heliconia,monstera,fern,ginger,
              hanging,reeds,plumeria,lambda g:reeds(g,True)]
    for i,subject in enumerate(subjects):
        g=Paint(4071+i*23)
        subject(g)
        tile=fit_tile(g.finish(5101+i*41))
        atlas.alpha_composite(tile,((i%4)*TILE,(i//4)*TILE))
    DEST.parent.mkdir(parents=True,exist_ok=True)
    atlas.save(DEST,optimize=True)
    print(f"{DEST.name}  {atlas.width} x {atlas.height}  {DEST.stat().st_size:,} bytes")


if __name__=="__main__":
    main()
