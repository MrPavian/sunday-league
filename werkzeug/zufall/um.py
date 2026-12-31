import sys,glob
from collections import defaultdict
R=defaultdict(dict)
for f in glob.glob('um_?_*.log'):
    for l in open(f):
        p=l.split()
        if len(p)==4: R[p[0]][int(p[1])]=(float(p[2]),float(p[3]))
for o,D in sorted(R.items()):
    for n in (8,16,24,48):
        X=[D[s] for s in range(1,n+1)]; print('mit GRAZE' if o=='1' else 'ohne     ',n,'Spiele: mit Umstellung %.2f, ohne %.2f (Summe %.1f / %.1f), näher dran in %d'%(sum(a for a,b in X)/n,sum(b for a,b in X)/n,sum(a for a,b in X),sum(b for a,b in X),sum(a<b for a,b in X)))
print('verschieden bei Startwert',[s for s in sorted(R['0']) if R['0'][s]!=R['1'].get(s)])
