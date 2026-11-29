"""Prepare playable fauna and interface cels from the lagoon plates.
Run after prepare.py when changing the habitat. The game build uses assets/.
"""
import colorsys
import json
import math
from pathlib import Path
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter
import numpy as np

HERE = Path(__file__).resolve().parent
OUT = HERE.parent / "assets"
ICONS = OUT / "icons"
ICONS.mkdir(exist_ok=True)
L = Image.Resampling.LANCZOS

def cut(im):
    alpha = im.getchannel('A')
    return im.crop(alpha.point(lambda v: 255 if v > 15 else 0).getbbox() or (0,0,*im.size))

def painting(name):
    return Image.open(HERE / (name+'-master.png')).convert('RGBA')

def path(start, curves):
    pts=[start]
    for a,b,c in curves:
        p=pts[-1]
        for j in range(1,17):
            u=j/16;v=1-u
            pts.append(tuple(v**3*p[k]+3*v*v*u*a[k]+3*v*u*u*b[k]+u**3*c[k] for k in (0,1)))
    return pts

def animal(kind):
    S=3
    im=Image.new('RGBA',(220*S,120*S));d=ImageDraw.Draw(im)
    def coord(pts):return [(round(x*S),round(y*S)) for x,y in pts]
    def stroke(pts,color,w):d.line(coord(pts),fill=color,width=max(1,round(w*S)),joint='curve')
    def fill(p,curves,col,edge=None):
        pts=path(p,curves);d.polygon(coord(pts),fill=col)
        if edge:stroke(pts+[p],edge,2.1)
    def line(p,curves,col,w):stroke(path(p,curves),col,w)
    def oval(box,col,edge=None,width=1):
        d.ellipse(tuple(round(c*S) for c in box),fill=col,outline=edge,width=round(width*S))
    if kind=='tadpole':
        fill((11,51), [((35,63),(39,95),(80,82)),((104,76),(103,58),(130,59)),((120,68),(114,97),(79,100)),((37,104),(28,77),(11,51))], '#83b482','#355d59')
        line((18,62), [((46,90),(55,103),(86,86)),((102,77),(116,64),(130,64))],'#457f71',3)
        fill((92,85), [((109,75),(109,54),(127,44)),((151,28),(183,36),(194,52)),((209,70),(193,86),(175,94)),((144,104),(121,88),(109,88)),((98,89),(97,90),(92,85))], '#648c54','#294e48')
        fill((118,69), [((126,42),(146,38),(169,42)),((184,45),(193,52),(196,61)),((184,61),(176,60),(166,66)),((149,76),(133,77),(118,69))], '#a3be65')
        fill((143,87), [((161,86),(180,79),(195,69)),((195,84),(173,94),(157,93)),((149,94),(146,90),(143,87))], '#d9cf80')
        oval((159,34,179,53),'#e9d88e','#4c674b',1.8);oval((165,36,176,49),'#263f37')
        oval((177,47,198,68),'#ffedb3','#516b42',1.8);oval((184,49,195,62),'#273c31');oval((189,50,192,53),'#fff7cc')
        line((181,73),[((185,76),(190,74),(192,72))],'#3d583e',1.5)
        for x,y in [(139,54),(149,49),(153,60),(131,61),(122,72)]:oval((x,y,x+3,y+2),'#d0ce82')
    else:
        for i in range(5):
            x=97+11*i
            line((x,69),[((x+1,85),(x-6,89),(x-11,88))],'#754f51',3)
            line((x,68),[((x+1,82),(x-6,86),(x-10,86))],'#f4ad78',1.8)
        fill((28,91), [((31,69),(43,65),(57,66)),((74,67),(72,77),(68,82)),((55,85),(45,94),(28,91))], '#ea906a','#844f59')
        fill((32,99), [((39,84),(51,78),(64,76)),((70,78),(72,85),(66,90)),((53,95),(46,103),(32,99))], '#f2ab79','#844f59')
        fill((56,78), [((52,52),(79,30),(115,31)),((139,31),(156,43),(166,48)),((180,51),(191,40),(201,38)),((197,47),(186,56),(183,63)),((176,77),(158,83),(137,75)),((111,62),(87,56),(73,73)),((68,80),(62,83),(56,78))], '#e38b67','#744653')
        fill((66,57), [((85,28),(117,31),(137,40)),((145,43),(152,49),(155,54)),((128,47),(118,45),(99,47)),((87,48),(77,50),(66,57))], '#ffd59a')
        for j in range(5):
            x=68+j*14;y=57-14*math.sin((j+.2)*.65)
            line((x,y),[((x+1,y+3),(x+5,y+12),(x+1,y+19))],'#bd655b',2)
            line((x+3,y-1),[((x+5,y+3),(x+7,y+8),(x+6,y+11))],'#fbb781',1.5)
        line((163,47),[((176,14),(197,18),(215,31))],'#f4bb80',2.1)
        line((159,48),[((162,26),(179,11),(197,12))],'#ffd393',1.6)
        oval((150,36,164,50),'#fff1c3','#6d4948',1.2);oval((155,38,162,46),'#453b38');oval((158,38,160,40),'#fff9db')
    return cut(im).resize((320,round(cut(im).height/cut(im).width*320)),L)

def gold_fish(src):
    im=cut(src).resize((480,round(cut(src).height*480/cut(src).width)),L)
    arr=np.array(im);rgb=arr[:,:,:3].astype(float)/255
    for row in range(arr.shape[0]):
        for col in range(arr.shape[1]):
            if not arr[row,col,3]:continue
            r,g,b=rgb[row,col]
            h,s,v=colorsys.rgb_to_hsv(r,g,b)
            if .42<h<.80 and s>.26:
                h=.106+.066*(1-v);s=min(.91,.44+s*.56);v=.22+.77*v
            elif .02<h<.17 and s>.44:
                h=.036+.07*v;s*=.90
            arr[row,col,:3]=[int(x*255) for x in colorsys.hsv_to_rgb(h,s,v)]
    return Image.fromarray(arr)

def icon(key,im):
    pic=cut(im);pic.thumbnail((224,170),L);pic.save(ICONS/(key+'.webp'),quality=94,method=6)

def main():
    layout=json.loads((OUT/'layout.json').read_text())
    base=Image.open(OUT/'cast.webp').convert('RGBA')
    w,h=base.size
    atlas=Image.new('RGBA',(w,h+470));atlas.alpha_composite(base)
    signs={}
    for key,rect in layout['rects'].items():
        x,y,rw,rh=rect
        signs[key]=base.crop((round(x*w),round(y*h),round((x+rw)*w),round((y+rh)*h)))
        rect[1]*=h/atlas.height;rect[3]*=h/atlas.height
    frog=painting('islands').crop((773,503,1536,1008))
    outline=[(93,142),(137,136),(114,119),(103,105),(101,95),(107,90),(119,88),(138,94),
        (146,100),(145,86),(128,76),(115,62),(114,37),(120,19),(135,12),(151,16),(159,28),
        (172,30),(183,21),(202,23),(212,39),(214,54),(233,63),(245,80),(250,100),
        (265,94),(282,91),(290,96),(287,113),(279,130),(260,150),(250,156),(276,155),
        (286,158),(286,164),(279,166),(285,171),(282,175),(273,174),(263,170),
        (273,176),(269,180),(259,178),(242,167),(222,162),(211,166),(215,177),(221,178),
        (222,185),(216,188),(208,185),(201,176),(194,181),(191,188),(184,191),(180,188),
        (181,181),(188,170),(178,172),(170,179),(163,180),(160,176),(165,170),(176,166),
        (199,156),(204,144),(180,148),(165,147),(158,155),(177,159),(179,164),(171,168),
        (158,166),(154,176),(149,180),(144,177),(145,167),(130,171),(123,173),(119,170),
        (122,164),(143,157),(144,149),(127,149),(111,152),(105,158),(99,157),
        (97,152),(92,153),(89,149)]
    mask=Image.new('L',frog.size)
    ImageDraw.Draw(mask).polygon([(2*x,2*y) for x,y in outline],fill=255)
    frog.putalpha(Image.fromarray(np.minimum(np.asarray(frog.getchannel('A')),np.asarray(mask.filter(ImageFilter.GaussianBlur(.85))))))
    frog=cut(frog)
    new={'tadpole':animal('tadpole'),'shrimp':animal('shrimp'),'froglet':frog,'sunfin':gold_fish(painting('leaper'))}
    for key,x,box in [('tadpole',3,(312,205)),('shrimp',322,(335,210)),('froglet',667,(345,246)),('sunfin',1024,(500,267))]:
        item=new[key].copy();item.thumbnail(box,L);y=h+8
        atlas.alpha_composite(item,(x,y))
        layout['rects'][key]=[(x+.5)/w,(y+.5)/atlas.height,(item.width-1)/w,(item.height-1)/atlas.height]
        layout['ratios'][key]=round(item.width/item.height,5);signs[key]=item
    # A clear pale belly and coral fins stay legible through the water pass.
    minnow=cut(painting('leaper')).resize((265,135),L)
    arr=np.array(minnow); colors=arr[:,:,:3].astype(float)/255
    for iy,ix in np.argwhere(arr[:,:,3]>0):
        hue,sat,val=colorsys.rgb_to_hsv(*colors[iy,ix])
        if .43<hue<.78 and sat>.28:
            hue=.035+.072*val;sat=.46+.34*sat;val=.43+.57*val
        elif .018<hue<.17 and sat>.4:
            hue=.004+.037*val
        arr[iy,ix,:3]=[int(255*v) for v in colorsys.hsv_to_rgb(hue,sat,val)]
    minnow=Image.fromarray(arr);x,y=8,h+308
    atlas.alpha_composite(minnow,(x,y));signs['minnowPaint']=minnow
    layout['rects']['minnowPaint']=[(x+.5)/w,(y+.5)/atlas.height,(minnow.width-1)/w,(minnow.height-1)/atlas.height]
    layout['ratios']['minnowPaint']=minnow.width/minnow.height
    atlas.save(OUT/'fauna.webp',quality=94,method=6,alpha_quality=100)
    layout['meshes'].pop('hero',None)
    (OUT/'game-layout.json').write_text(json.dumps(layout,separators=(',',':')))
    for k in ('minnowPaint','tadpole','shrimp','froglet','sunfin','coral','crab','leaper','schoolBlue','dragonfly'):icon(k,signs[k])
    hero=painting('hero')
    icon('portrait',hero.crop((1450,0,2152,480)))
    icon('croc',hero)
if __name__=='__main__':main()
