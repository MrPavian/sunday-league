# dir.py: W2 gegen V1 und jede Fassung gegen den alten Befehl, nur gemeinsame Spiele (Seite und Startwert gleich), normale und geschwächte Gegner zusammen
import json,glob,math
import numpy as np
P='/tmp/claude-0/s/856900208832/scratchpad/seit/s/'
def L(n):
    r={}
    for w in ('','s'):
        for b in ('side.left','side.right'):
            for f in glob.glob(f'{P}{w}{n}-grossfeld-{b}_*.json'):
                for g in json.load(open(f)): r[(w,b,g['i'])]=g
    return r
D={n:L(n) for n in ('A','V1','W2','oTragen')}
ms=lambda v:f'{np.mean(v):+.2f} ± {np.std(v,ddof=1)/math.sqrt(len(v)):.2f}'
for x,y in (('W2','V1'),('W2','oTragen'),('V1','A'),('W2','A'),('oTragen','A')):
    K=[k for k in D[x] if k in D[y]];d=lambda f:ms([f(D[x][k])-f(D[y][k]) for k in K])
    print(x,'gegen',y,len(K),'| Tordifferenz',d(lambda g:g['tore'][0]-g['tore'][1]),'| Chancenwert',d(lambda g:g['T'][0]['xg']-g['T'][1]['xg']),'| Schüsse',d(lambda g:g['T'][0]['sch']),'| Tore beider',d(lambda g:sum(g['tore'])))
for n in D:
    T=[sum(g['tore']) for g in D[n].values()];print(n,len(T),'0–1 Tore %.0f %%, 5+ %.0f %%, Unentschieden %.0f %%'%(100*np.mean([t<=1 for t in T]),100*np.mean([t>=5 for t in T]),100*np.mean([g['tore'][0]==g['tore'][1] for g in D[n].values()])))
