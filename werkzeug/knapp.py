# knapp.py: Auswertung von o/knapp_*.txt, je Stand; gepaart über die Startwerte. Fehlerbalken: Bootstrap über Startwerte.
import random,sys
random.seed(1)
D={d:{(l.split()[0],int(l.split()[1])):list(map(int,l.split()[2:])) for l in open(f'o/knapp_{d}.txt')} for d in ('vor','take')}
def boot(rows,f):
    v=[f([random.choice(rows) for _ in rows]) for _ in range(2000)]; v=[x for x in v if x is not None]; m=sum(v)/len(v); return (sum((x-m)**2 for x in v)/len(v))**.5
s=lambda r,i:sum(x[i] for x in r)
for t in ('tempo','aussen'):
    K=sorted(k for k in D['vor'] if k[0]==t and k in D['take'])
    for d in ('vor','take'):
        r=[D[d][k] for k in K]; n=len(r)
        if not n: continue
        if t=='tempo': f=lambda q: s(q,1)/s(q,0) if s(q,0) else None; print(t,d,n,'Spiele: Steilpässe je Spiel ohne/mit Befehlswirkung %.2f / %.2f'%(s(r,0)/n,s(r,1)/n),'Verhältnis %.2f ± %.2f'%(f(r),boot(r,f)))
        else: f=lambda q: s(q,3)/s(q,1) if s(q,1) else None; print(t,d,n,'Spiele: Flanken je Spiel %.2f / %.2f, ins Leere %.2f / %.2f'%tuple(s(r,i)/n for i in (0,2,1,3)),'Verhältnis %.2f ± %.2f'%(f(r),boot(r,f)))
