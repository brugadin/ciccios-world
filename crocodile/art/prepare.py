"""Prepare the animation cels, painted bank, relief meshes and water lookup.

Run with Pillow and NumPy. The build uses the committed results in assets/.
The lagoon is assembled from the individual paintings in this folder.
"""
from pathlib import Path
import json
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps

HERE = Path(__file__).resolve().parent
OUT = HERE.parent / "assets"
OUT.mkdir(exist_ok=True)
LANCZOS = Image.Resampling.LANCZOS


def artwork(key):
    return Image.open(HERE / (key + "-master.png")).convert("RGBA")


def trim(im, pad=4, threshold=19):
    box = im.getchannel("A").point(lambda a: 255 if a > threshold else 0).getbbox()
    left, top, right, bottom = box
    return im.crop((max(0,left-pad), max(0,top-pad),
                    min(im.width,right+pad), min(im.height,bottom+pad)))


def normalize_alpha(im, floor=7, gain=1.04):
    im = im.copy()
    im.putalpha(im.getchannel("A").point(lambda x: max(0,min(255,(x-floor)*gain))))
    return im


def fitted(im, w, h):
    scale = min(w/im.width, h/im.height)
    return im.resize((round(im.width*scale), round(im.height*scale)), LANCZOS)


def horizontal_remap(im, dest, source, size):
    w,h=size
    yy = np.linspace(0,im.height-1,h)
    xx = np.interp(np.linspace(0,1,w),dest,source)*(im.width-1)
    # Resample the transparent artwork in premultiplied space for clean edges.
    a = np.asarray(im.convert("RGBa"),dtype=np.float32)
    x0 = xx.astype(int); x1 = np.minimum(x0+1,im.width-1)
    dx = (xx-x0)[None,:,None]
    row = a[:,x0]*(1-dx)+a[:,x1]*dx
    y0=yy.astype(int); y1=np.minimum(y0+1,im.height-1)
    dy=(yy-y0)[:,None,None]
    return Image.fromarray(np.uint8(row[y0]*(1-dy)+row[y1]*dy),"RGBa").convert("RGBA")


def relief_mesh(im, nx, ny, kind):
    """Omit transparent grid cells. Distance to the outline gives the front a curved section."""
    a=np.array(im.getchannel("A"))
    nodes=[]; idx=[]; seen={}
    def vertex(i,j):
        key=(i,j)
        if key in seen: return seen[key]
        u,v=i/nx,j/ny
        col=a[:,min(round(u*(im.width-1)),im.width-1)]>75
        rows=np.flatnonzero(col)
        cross=0
        if len(rows) and rows[-1]>rows[0]:
            s=(v*(im.height-1)-rows[0])/(rows[-1]-rows[0])
            cross=math.sqrt(max(0,1-(2*s-1)**2))
        across=max(0, math.sin(math.pi*u))**.52
        if kind=="hero":
            across*=.30+.70*min(1,u*2.2)
        index=len(nodes)//3
        nodes.extend((round(u,5), round(v,5), round(cross*across,4)))
        seen[key]=index
        return index
    cells=np.asarray(im.getchannel("A").resize((nx,ny),Image.Resampling.BOX))
    # A one-cell guard preserves soft edge coverage and tooth cutouts.
    cells=np.asarray(Image.fromarray(cells).filter(ImageFilter.MaxFilter(3)))
    for j in range(ny):
        for i in range(nx):
            if cells[j,i]<3: continue
            tl,tr,bl,br=vertex(i,j),vertex(i+1,j),vertex(i,j+1),vertex(i+1,j+1)
            idx.extend((tl,bl,tr,tr,bl,br))
    return {"vertices":nodes,"indices":idx}


def water_lookup():
    n=256; rng=np.random.default_rng(2042)
    yy,xx=np.mgrid[:n,:n]/n
    def smooth_periodic(k):
        vals=rng.random((k,k)); x=xx*k;y=yy*k
        i=x.astype(int); j=y.astype(int); fx=x-i;fy=y-j
        fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy)
        return (vals[j,i]*(1-fx)+vals[j,(i+1)%k]*fx)*(1-fy)+(vals[(j+1)%k,i]*(1-fx)+vals[(j+1)%k,(i+1)%k]*fx)*fy
    field=.64*smooth_periodic(6)+.25*smooth_periodic(17)+.11*smooth_periodic(39)
    ribbons=.5+.5*np.sin(2*np.pi*(yy*6+1.28*field+.28*np.sin(2*np.pi*xx*2)))
    # Two nearest periodic seeds yield broken, tapered shafts of caustic light.
    pts=rng.random((29,2)); dist=[]
    for x,y in pts:
        dx=abs((xx+.032*np.sin(yy*math.tau*2)-x+.5)%1-.5)
        dy=abs((yy+.026*np.sin(xx*math.tau*3)-y+.5)%1-.5)
        dist.append(np.sqrt(dx*dx+dy*dy))
    two=np.partition(np.array(dist),1,axis=0)
    ridge=np.clip(1-(two[1]-two[0])/.026,0,1)**1.6
    channels=[field,ribbons,ridge,.65*smooth_periodic(15)+.35*smooth_periodic(39)]
    Image.fromarray(np.uint8(np.clip(np.stack(channels,-1),0,1)*255)).save(OUT/"water-field.png")


def warm_fish(im):
    a=np.asarray(im,dtype=np.float32)/255
    r,g,b=a[:,:,0],a[:,:,1],a[:,:,2]
    cool=np.clip((b-r+.045)*5,0,1)*np.clip((b-np.minimum(g,r*1.7)) * 9,0,1)
    val=np.clip(.21*r+.52*g+.27*b,0,1)
    scales=np.stack((.54+.51*val,.145+.55*val,.103+.24*val),-1)
    rgb=a[:,:,:3]*(1-cool[:,:,None])+scales*cool[:,:,None]
    fins=np.clip((r-b-.24)*3,0,1)*np.clip((r-g+.07)*2.0,0,1)
    rgb[:,:,1]*=1-.51*fins
    rgba=np.dstack((np.clip(rgb,0,1),a[:,:,3]))
    return Image.fromarray(np.uint8(rgba*255))


def rim_light(im):
    a=np.asarray(im.getchannel("A"),dtype=float)/255
    h,w=a.shape
    under=np.pad(a,((0,5),(0,4)),mode='constant')
    glow=np.maximum.reduce((under[1:h+1,1:w+1],under[3:h+3,2:w+2],under[4:h+4,2:w+2]))
    yy,xx=np.mgrid[:h,:w]
    energy=(.23+.74*(xx/w)**.7)*(.89+.11*np.sin(xx*.06+yy*.015))
    layer=Image.new("RGBA",im.size,(238,250,198,0))
    layer.putalpha(Image.fromarray(np.uint8(glow*energy*255)))
    return Image.alpha_composite(layer,im)


def reframe_foliage(im):
    im=im.convert("RGBa")
    dest=np.linspace(0,1,1536)
    result=Image.new("RGBa",(1536,864))
    im=im.resize((im.width,864),LANCZOS)
    for y in range(864):
        t=y/863
        mid=math.exp(-((t-.40)/.31)**2)
        foot=math.exp(-((t-.83)/.14)**2)
        destmarks=[0,.135-.069*mid+.036*foot,.342-.112*mid+.046*foot,.51-.055*mid,.66,.83,1]
        s=np.interp(dest,destmarks,[0,.075,.24,.46,.67,.85,1])*(im.width-1)
        i=s.astype(int);dx=(s-i)[:,None]
        row=np.asarray(im.crop((0,y,im.width,y+1)),dtype=float)[0]
        data=np.uint8(row[i]*(1-dx)+row[np.minimum(i+1,im.width-1)]*dx)
        result.paste(Image.fromarray(data[None,:,:],"RGBa"),(0,y))
    return result.convert("RGBA")


def main():
    bank=normalize_alpha(artwork("bank").crop((0,0,1774,604)),10,1.07)
    bank=horizontal_remap(bank,[0,.30,.48,.553,.622,.686,1],[0,.16,.395,.465,.64,.78,1],(1536,396))
    bank.save(OUT/"bank.webp",quality=93,method=6,alpha_quality=100)
    ba=np.array(bank.getchannel("A"))
    shore=[round((np.flatnonzero(ba[:,min(bank.width-1,round(i*(bank.width-1)/255))]>130)[-1]+1)/bank.height,4) for i in range(256)]
    shore_image=Image.new("RGB",(256,1))
    shore_image.putdata([(round(v*255),0,0) for v in shore]);shore_image.save(OUT/"shore.png")
    floor=artwork("floor").convert("RGB").resize((1536,864),LANCZOS)
    floor.save(OUT/"floor.webp",quality=91,method=6)
    frame=reframe_foliage(normalize_alpha(artwork("frame"),5,1.04))
    frame.save(OUT/"frame.webp",quality=90,method=6,alpha_quality=100)
    hero=rim_light(fitted(trim(normalize_alpha(artwork("hero"),8,1.06)),1168,440))
    hero.save(OUT/"hero.webp",quality=96,method=6,alpha_quality=100)
    wake=fitted(trim(normalize_alpha(artwork("wake"),8,1.07),6),1024,360)
    wake.save(OUT/"wake.webp",quality=95,method=6,alpha_quality=100)
    sheet=artwork("islands")
    boxes={"stone":(0,20,811,489),"crab":(824,23,1517,499),
           "lotus":(15,511,766,1000),"frog":(773,503,1536,1008)}
    objects={k:trim(normalize_alpha(sheet.crop(box),12,1.12),4,26) for k,box in boxes.items()}
    objects["leaper"]=trim(normalize_alpha(artwork("leaper"),8,1.06))
    objects["coral"]=warm_fish(objects["leaper"])
    if (HERE/"outcrop-master.png").exists():
        objects["outcrop"]=trim(normalize_alpha(artwork("outcrop"),9,1.07))
    legacy=Image.open(HERE/"legacy-wildlife.png").convert("RGBA")
    for k,i in {"dragonfly":2,"schoolBlue":3,"schoolRed":4,"schoolGold":5,"pad":6,"reeds":13}.items():
        x,y=i%4*256,i//4*256
        objects[k]=trim(legacy.crop((x,y,x+256,y+256)),2,12)
    slots={"stone":(2,2,722,362),"crab":(724,2,458,308),"lotus":(1188,2,342,237),
           "frog":(1188,246,342,230),"leaper":(2,370,530,250),"dragonfly":(548,370,216,168),
           "schoolBlue":(766,376,202,152),"schoolRed":(975,376,202,152),
           "schoolGold":(765,542,198,150),"pad":(976,542,198,125),"reeds":(1265,492,195,216),
           "coral":(550,691,270,134),"outcrop":(2,638,536,294)}
    atlas=Image.new("RGBA",(1536,940))
    rects={}
    for key,(x,y,w,h) in slots.items():
        tile=fitted(objects[key],w-6,h-6); atlas.alpha_composite(tile,(x+3,y+3))
        rects[key]=[round((x+3.5)/atlas.width,7),round((y+3.5)/atlas.height,7),
                    round((tile.width-1)/atlas.width,7),round((tile.height-1)/atlas.height,7)]
    atlas.save(OUT/"cast.webp",quality=95,method=6,alpha_quality=100)
    meshes={"hero":relief_mesh(hero,84,32,"hero"),"stone":relief_mesh(objects["stone"],36,19,"stone")}
    if "outcrop" in objects:
        meshes["outcrop"]=relief_mesh(objects["outcrop"],42,23,"stone")
    meta={"rects":rects,"ratios":{k:round(v.width/v.height,4) for k,v in objects.items()},
          "heroRatio":round(hero.width/hero.height,4),"shore":shore,"meshes":meshes}
    (OUT/"layout.json").write_text(json.dumps(meta,separators=(",",":")),encoding="utf-8")
    water_lookup()
    print("Prepared",len(rects),"atlas regions and",
          sum(len(m["indices"])//3 for m in meshes.values()),"relief triangles")

if __name__=="__main__":
    main()
