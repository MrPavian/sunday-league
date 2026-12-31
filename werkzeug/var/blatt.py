import sys
from PIL import Image, ImageDraw, ImageFont
v=sys.argv[1]; F=[l for l in open(v+'.txt').read().split('\n') if l]; f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',20)
W=640; rows=[]
for n in F:
    a=Image.open(n+'.png').convert('RGB'); b=Image.open(n+'_nah.png').convert('RGB'); h=int(a.height*W/a.width); hb=int(b.height*W/b.width)
    rows.append((n,a.resize((W,h)),b.resize((W,hb),Image.NEAREST)))
H=max(r[1].height for r in rows)+26; k=(len(rows)+1)//2
o=Image.new('RGB',(W*4,H*k),(28,30,34)); d=ImageDraw.Draw(o)
for i,(n,a,b) in enumerate(rows):
    x=(i%2)*2*W; y=(i//2)*H; d.text((x+6,y+2),n.split('_',2)[2],fill=(255,255,255),font=f); o.paste(a,(x,y+26)); o.paste(b,(x+W,y+26))
o.save(v+'_blatt.png'); print(o.size)
