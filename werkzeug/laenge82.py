# Lautdauern einzelner Wörter im Modell. python -I laenge82.py <tiny-voca-de> <Gewichte> Gruppe Text …
import sys, os, json, math, numpy as np
os.environ['TINY_VOCA_FRONTEND']='de'; os.environ['TINY_VOCA_DE_REVISION']='3'; sys.path.insert(0, sys.argv[1]+'/src')
from tiny_voca.text import phonemize, SYMBOLS
import onnxruntime as ort
m=json.load(open(sys.argv[2]+'/tiny-voca-de.json')); s=ort.InferenceSession(sys.argv[2]+'/tiny-voca-de.onnx'); one=lambda v: np.array([v],np.float32)
for t in sys.argv[3:]:
    p=phonemize(t); a,d=s.run(['audio','durations'],{'tokens':np.array([p.ids],np.int64),'stress':np.array([p.stress],np.int64),'voice':np.array([1],np.int64),'speed':one(1.03),'pitch_shift':one(0.05),'pitch_range':one(1),'style':np.array([m['styles'].index('serious')],np.int64)})
    k=0; out=[]
    for i,f in zip(p.ids,d[0]):
        n=int(f)*m['hop']; seg=a[0][k:k+n]; k+=n; out.append(f"{SYMBOLS[i]}:{n/24:.0f}ms/{np.sqrt(np.mean(seg**2)) if n else 0:.2f}")
    print(t,'|',' '.join(out),'| gesamt',len(a[0])/24000, k/24000)
