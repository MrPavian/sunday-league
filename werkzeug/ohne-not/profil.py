# profil.py <Datei>...: Tempo nach Abstand zum Ball, mit/gegen den Ball, vor/hinter dem Ball
from richt import richt
import json,sys,numpy as np,collections
np.seterr(all='ignore')
def prof(F):
    A=collections.defaultdict(list)
    for f in F:
        G=json.load(open(f))
        for g in(map(richt,G) if isinstance(G,list) else [G]):
            T=np.array(g['T']);S=g['S'];n=len(T);t=np.array([s[0] for s in S]);hz=np.array([s[1] for s in S]);B=np.array([[np.nan if s[2] is None else s[2],np.nan if s[3] is None else s[3]] for s in S])
            X=np.array([[(p if p else [np.nan,np.nan]) for p in (s[4]+[None]*(n-len(s[4])))] for s in S],float);V=np.full(X.shape[:2],np.nan);w=(X[4:]-X[:-4])/.8;V[2:-2]=np.hypot(w[...,0],w[...,1]);bad=(t[4:]-t[:-4]>.9)|(hz[4:]!=hz[:-4]);V[2:-2][bad]=np.nan;V[V>11]=np.nan
            db=np.hypot(X[...,0]-B[:,None,0],X[...,1]-B[:,None,1]);i=np.nanargmin(np.where(np.isnan(db),1e9,db),1);nah=db[np.arange(len(S)),i]<=1.5;c=np.where(nah,T[i],-1)
            cur=-1;P=np.full(len(S),-1)
            for k in range(len(S)):
                if np.isnan(B[k,0]): cur=-1
                elif c[k]>=0: cur=c[k]
                P[k]=cur
            D={int(k):v for k,v in g['D'].items()}
            for a in(0,1):
                for j in np.where(T==a)[0]:
                    if any(D[h]['gk'][a]==j for h in D): continue
                    d=np.array([D[h]['dir'][a] if h in D else 1 for h in hz]);vorn=(X[:,j,0]-B[:,0])*d>0
                    for nm,m in(('mit',P==a),('gegen hinter Ball',(P==1-a)&~vorn),('gegen vor Ball',(P==1-a)&vorn)):
                        ok=m&~np.isnan(V[:,j])&~np.isnan(db[:,j]);A[nm].append(np.stack([db[ok,j],V[ok,j]]))
    return {k:np.concatenate(v,1) for k,v in A.items()}
E=[prof(a.split(',')) for a in sys.argv[1:]]
for nm in('mit','gegen hinter Ball','gegen vor Ball'):
    print(nm)
    for lo,hi in((0,5),(5,10),(10,15),(15,20),(20,30),(30,40),(40,99)):
        print(f'  {lo:2}-{hi:2} m '+'  |  '.join((lambda v:f'Mittel {v.mean():.1f}  90 % {np.percentile(v,90):.1f}  über 20 km/h {100*(v>5.5).mean():4.1f} %')(e[nm][1][(e[nm][0]>=lo)&(e[nm][0]<hi)]) for e in E))
