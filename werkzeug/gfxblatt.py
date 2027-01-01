# gfxblatt.py <Ordner> <Ziel> <spec,…>: Zeilen = Szenen, Spalten = Varianten, halbe Größe
import sys,glob; from PIL import Image,ImageDraw
d,z,specs=sys.argv[1:4]; w=int(sys.argv[4]) if len(sys.argv)>4 else 960; h=w*9//16
rows=[sorted(glob.glob(f"{d}/{s.replace(':','_')}-*.png")) for s in specs.split(',')]
s=Image.new('RGB',(w*max(map(len,rows)),h*len(rows)))
for y,r in enumerate(rows):
    for x,f in enumerate(r):
        s.paste(Image.open(f).convert('RGB').resize((w,h),Image.LANCZOS),(w*x,h*y)); ImageDraw.Draw(s).text((w*x+8,h*y+6),f.split('-')[-1][:-4],fill=(255,255,0))
s.save(z)
