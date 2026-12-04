"""Rebuild the four-pose shore wildlife sheet with the lagoon's gouache brushes."""
from pathlib import Path

from PIL import Image, ImageDraw
from paint_wildlife import Paint


ASSETS = Path(__file__).resolve().parents[1] / "assets"
CELL = (192, 144)


def plover(g, frame):
    # A chest band, orange legs, and a pale brow read clearly at thumbnail scale.
    flying = frame >= 2
    for i, x in enumerate((116, 144)):
        offset = (-1 if i else 1) * (8 if frame == 1 else -4)
        if flying:
            g.line([(x,145), (x-8,157), (x-23,162)], "#76503b", 4)
        else:
            g.line([(x,145), (x+offset,174), (x+offset-3,194)], "#79513b", 5)
            g.line([(x+offset-3,193),(x+offset+8,193)], "#db9d55", 3)
    g.shape("M 24 126 L 85 117 Q 108 104 131 103 Q 145 79 170 80 Q 193 80 202 100 Q 207 119 188 130 Q 178 148 156 155 Q 112 172 82 145 Z","#fff2cf","#c7bc93")
    g.shape("M 24 126 L 81 110 Q 111 97 135 104 Q 152 77 176 81 Q 193 82 201 97 Q 180 92 164 99 Q 150 110 144 123 Q 107 133 65 132 Z","#ce9a5c","#856e56")
    g.shape("M 143 122 Q 162 122 185 106 L 195 113 Q 180 136 151 141 Z","#534d49","#363d47")
    g.line("M 84 145 Q 109 162 141 156 Q 176 151 187 131","#897d65",2)
    g.shape("M 167 95 Q 183 87 197 98 L 197 102 Q 184 97 169 105 Z","#fff4d7")
    g.oval(187,103,5.6,5.8,"#f7d789")
    g.oval(187,103,3.8,4,"#283036");g.oval(188,102,1,1,"#fff9df")
    g.shape("M 200 104 Q 216 105 225 110 L 202 113 Z","#504a42","#302e2e")
    if not flying:
        g.shape("M 62 126 Q 104 97 146 111 Q 142 131 117 140 Q 88 146 55 139 L 77 133 Z","#c2935c","#705f52")
        for i in range(4):
            g.line([(79+i*10,131),(94+i*9,126),(101+i*8,122)],"#d8b27e",2.5)
    else:
        wing = ("M 85 121 Q 90 76 57 42 Q 81 45 100 61 L 90 42 Q 124 59 140 103 Q 142 121 124 131 Z"
                if frame == 2 else "M 83 120 Q 116 116 143 112 Q 138 142 115 159 L 89 177 L 100 152 L 79 165 L 90 141 Z")
        g.shape(wing,"#ddab70","#71645b")
        with g.inside(wing):
            for x in range(77,138,10):
                g.line([(x,50),(x+12,105),(x-12,174)],"#efc991",2)


def tortoise(g, frame):
    tucked = frame == 3
    if not tucked:
        for i, x in enumerate((68,155,90,170)):
            step = (frame-1)*(5 if i%2 else -5)
            g.oval(x+step,168 if i<2 else 176,12,16,"#9f9e58","#546a4e",angle=12-step)
        g.shape("M 157 151 Q 178 152 188 144 Q 196 132 211 135 Q 228 137 229 149 Q 227 161 207 161 Q 194 171 166 171 Z","#b9b66b","#7c8b54")
        g.oval(215,145,5.5,5.3,"#f1d189")
        g.oval(216,145,4.1,4.2,"#293e33");g.oval(217,144,1.3,1.3,"#fff9d8")
        g.line("M 217 154 Q 223 155 228 151","#717449",1.3)
    g.shape("M 30 157 Q 35 108 72 88 Q 106 67 141 85 Q 177 97 191 152 Q 191 169 174 172 Q 121 186 63 174 Q 32 169 30 157 Z","#bcac64","#5a6950")
    g.shape("M 37 151 Q 43 114 75 94 Q 106 79 139 91 Q 174 106 182 148 Q 135 171 73 162 Z","#d5b661","#687c49")
    g.shape("M 80 96 Q 102 83 126 88 L 112 105 L 85 109 Z","#e0c779","#a8a15b")
    g.shape("M 119 111 L 132 93 Q 149 96 158 119 L 136 127 Z","#b49753","#85874c")
    g.line("M 30 157 Q 35 108 72 88 Q 106 67 141 85 Q 177 97 191 152","#625f40",2.4)
    for path in [
        "M 32 145 L 66 138 L 82 113 L 78 92",
        "M 66 138 L 81 158 M 82 113 L 113 108 L 131 86",
        "M 113 108 L 133 131 L 119 159 M 133 131 L 163 123 L 175 135",
        "M 164 123 L 153 97"]:
        g.line(path,"#65754b",3.9)
        g.line(path,"#cebe77",1.1)
    g.line("M 35 155 Q 106 179 186 153","#dac98a",5)
    g.line("M 40 162 Q 108 185 181 161","#706b4f",3)
    if tucked:
        g.oval(181,158,8,7,"#777a53","#53654b")
        g.oval(184,156,2,2,"#343c37")


def capybara(g, frame):
    # Blunt muzzle, tiny round ear and low-set limbs give the largest visitor its silhouette.
    gait = (-1, 0, 1, 0)[frame]
    for i,(x,y) in enumerate(((77,152),(162,149),(66,159),(156,158))):
        foot=x+(7 if i%2 else -7)*gait
        shade="#735640" if i<2 else "#946849"
        g.shape([(x-11,y),(x+10,y-2),(x+9,y+15),(foot+2,179),(foot+12,184),(foot+12,188),(foot-8,188),(foot-11,180)],shade,"#5b5141")
    body="M 28 136 Q 29 107 51 90 Q 79 70 115 77 Q 147 80 164 89 Q 179 84 200 92 Q 215 96 220 107 L 233 125 Q 239 138 228 145 Q 214 154 192 147 Q 184 162 157 169 Q 131 174 102 170 Q 68 177 44 164 Q 27 154 28 136 Z"
    g.shape(body,"#dda968","#876047")
    with g.inside(body):
        g.shape("M 17 135 Q 39 85 89 83 Q 116 82 143 93 Q 132 100 106 98 Q 71 96 54 116 Q 37 128 17 135 Z","#deb681","#b98b60")
        g.shape("M 48 152 Q 88 165 114 154 Q 136 145 157 148 Q 176 150 187 133 Q 183 174 141 180 L 43 184 Z","#b38a60","#856a4c")
        for i in range(64):
            x=g.rng.uniform(37,177);y=g.rng.uniform(90,158)
            g.line([(x,y),(x-4,y+2),(x-7,y+6)],g.rng.choice(["#bc956c","#cfa978","#997555"]),1.35)
    g.line(body,"#70523b",2)
    g.line("M 42 100 Q 66 71 110 77","#f3c685",2.8)
    g.line("M 165 144 Q 173 156 185 147","#8c6448",1.7)
    g.line("M 200 101 Q 205 100 209 104","#e3b681",3.3)
    g.oval(174,89,10,12,"#bc875b","#795a49",angle=-17)
    g.oval(175,88,5.4,6.6,"#8d6351","#684e45",angle=-17)
    g.shape("M 205 114 Q 223 109 229 121 Q 239 131 232 139 Q 224 147 211 143 Q 203 139 202 126 Z","#c89a6a","#926e51")
    g.oval(202,109,5.3,5.1,"#624b3c")
    g.oval(202,109,4,4.4,"#292e28");g.oval(203,108,1.6,1.3,"#fff5ce")
    g.oval(229,125,4.1,2.7,"#594c40",angle=10)
    g.line("M 212 137 Q 222 141 231 135","#665544",1.8)
    for i in range(3):g.line([(214,133+i*2),(205-i,134+i*4)],"#d1ac7d",1.2)


def main():
    sheet=Image.new("RGBA",(CELL[0]*4,CELL[1]*4))
    def shadow(frame,row,rx,y):
        tile=Image.new("RGBA",CELL)
        brush=ImageDraw.Draw(tile)
        for n in range(4):
            w=rx*(1-n*.15)
            brush.ellipse((96-w,y-5+n,96+w,y+5-n),fill=(83,65,41,20+6*n))
        sheet.alpha_composite(tile,(frame*CELL[0],row*CELL[1]))
    crab=Image.open(ASSETS/"icons"/"crab.webp").convert("RGBA")
    crab.thumbnail((158,91),Image.Resampling.LANCZOS)
    for frame in range(3):
        # Tiny alternating lateral steps leave the ground anchor in place.
        height=crab.height+(-2,1,2,0)[frame]
        sprite=crab.resize((crab.width,height),Image.Resampling.LANCZOS)
        shadow(frame,0,45,128)
        sheet.alpha_composite(sprite,(frame*CELL[0]+(CELL[0]-sprite.width)//2,round(CELL[1]*.90)-height))
    # A warm double crescent at the feet of the nearest edible shore crab.
    # Its contrasting rim remains readable against bright sand.
    marker=Image.new("RGBA",CELL)
    brush=ImageDraw.Draw(marker)
    for start,end in ((-62,62),(118,242)):
        for width,color in ((9,"#996a36"),(6,"#fff4bf"),(2,"#f8b548")):
            brush.arc((18,42,174,103),start,end,fill=color,width=width)
    sheet.alpha_composite(marker,(3*CELL[0],0))
    for row,paint in enumerate((plover,tortoise,capybara),1):
        for frame in range(4):
            g=Paint(332+row)
            paint(g,frame)
            tile=g.finish(930+row).crop((0,20,256,212)).resize(CELL,Image.Resampling.LANCZOS)
            if row!=1 or frame<2:
                shadow(frame,row,(30,57,65)[row-1],(131,126,126)[row-1])
            sheet.alpha_composite(tile,(frame*CELL[0],row*CELL[1]))
    sheet.save(ASSETS/"shore-wildlife.webp",quality=94,method=6,alpha_quality=100)


if __name__=="__main__":
    main()
