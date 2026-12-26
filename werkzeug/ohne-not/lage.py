# lage.py <Datei,..> ...: Wer steht im eigenen Ballbesitz vor/hinter dem Ball, wie weit wandern die Linien mit dem Ball (Steigung), echt gegen Spiel
from richt import richt
import json,sys,numpy as np,collections
np.seterr(all='ignore')
def lies(F):
    Z=collections.defaultdict(list)
    for f in F:
        G=json.load(open(f))
        for g in(map(richt,G) if isinstance(G,list) else [G]):
            T=np.array(g['T']);S=g['S'];n=len(T);D={int(k):v for k,v in g['D'].items()};cur=-1;t0=0
            for k,s in enumerate(S):
                if s[2] is None: cur=-1;continue
                X=np.array([(p if p else [np.nan,np.nan]) for p in (s[4]+[None]*(n-len(s[4])))],float);B=np.array([s[2],s[3]]);d=np.hypot(*(X-B).T);i=int(np.nanargmin(d))
                if d[i]<=1.5 and T[i]!=cur: cur=int(T[i]);t0=s[0]
                if cur<0 or k%5 or s[1] not in D: continue
                for a,nm in((cur,'mit'),(1-cur,'geg')):
                    dr=D[s[1]]['dir'][a];I=[j for j in np.where(T==a)[0] if j!=D[s[1]]['gk'][a] and not np.isnan(X[j,0])]
                    if len(I)<9: continue
                    x=np.sort(X[I,0]*dr);b=B[0]*dr;Z[nm].append([b,(x>b+1).sum(),x[:4].mean(),x[4:-3].mean(),x[-3:].mean(),x.mean(),s[0]-t0])
    return {k:np.array(v) for k,v in Z.items()}
E=[lies(a.split(',')) for a in sys.argv[1:]]
for nm in('mit','geg'):
    print('MIT DEM BALL' if nm=='mit' else 'GEGEN DEN BALL')
    for e in E:
        z=e[nm];print('   Spieler vor dem Ball: '+', '.join(f'{n} {z[(z[:,0]>=lo)&(z[:,0]<hi)][:,1].mean():.1f}' for n,lo,hi in(('eig. Drittel',-60,-17.5),('Mitte',-17.5,17.5),('letztes',17.5,60)))+'  | Linien (4 hinten / Mitte / 3 vorn) bei Ball Mitte: '+' / '.join(f'{z[abs(z[:,0])<10][:,c].mean():+.1f}' for c in(2,3,4))+'  | je 10 m Ball wandern sie '+' / '.join(f'{10*np.polyfit(z[:,0],z[:,c],1)[0]:.1f}' for c in(2,3,4))+' m')
a=[e for e in E]
for e in E: m,g=e['mit'],e['geg'];f=lambda z,c:z[(abs(z[:,0])<10)][:,c].mean();print('Sprung mit → gegen den Ball bei Ball Mitte (hinten/Mitte/vorn): '+' / '.join(f'{f(m,c)-f(g,c):+.1f} m' for c in(2,3,4)))
print('Ball ±17,5 m um die Mitte, nach Dauer des Ballbesitzes: hinten / Mitte / vorn, Spieler vor dem Ball')
for nm in('mit','geg'):
    for lo,hi in((0,2),(2,4),(4,7),(7,12),(12,99)):
        print(f'  {nm} {lo:2}-{hi:2} s '+'  |  '.join((lambda q:f'n {len(q):5}  '+' / '.join(f'{(q[:,c]-q[:,0]).mean():+6.1f}' for c in(2,3,4))+f' (zum Ball)  vor dem Ball {q[:,1].mean():.1f}')(e[nm][(abs(e[nm][:,0])<17.5)&(e[nm][:,6]>=lo)&(e[nm][:,6]<hi)]) for e in E))
