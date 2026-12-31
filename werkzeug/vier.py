import sys
from PIL import Image
*fs,o=sys.argv[1:]; ims=[Image.open(f).convert('RGB') for f in fs]; w,h=ims[0].size; n=(len(ims)+1)//2
O=Image.new('RGB',(w*2,h*n))
for i,m in enumerate(ims): O.paste(m.resize((w,h)),((i%2)*w,(i//2)*h))
O.save(o)
