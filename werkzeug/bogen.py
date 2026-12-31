import sys,os
from PIL import Image
O='/tmp/claude-0/s/856900208832/scratchpad/bew/polizei/'
for v in sys.argv[1:]:
    f=[O+f'{v}_{i}.png' for i in range(6) if os.path.exists(O+f'{v}_{i}.png')]
    W=Image.new('RGB',(2700,1120))
    for i,x in enumerate(f): W.paste(Image.open(x).convert('RGB'),((i%3)*900,(i//3)*560))
    W.save(O+v+'.png')
