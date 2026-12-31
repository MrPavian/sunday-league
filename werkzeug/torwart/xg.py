# xg.py <Name> …: Chancenwert gegen Tore, gesamt und nach Fünfteln der Vorhersage, Fuß/Kopf, innerhalb/außerhalb; nötige Verschiebung (Logit)
import json,glob,math,sys
for v in sys.argv[1:]:
    R=[r for f in glob.glob(f'{v}_*[0-3].json') for r in json.load(open(f))];n=len(R);g=lambda S:sum(r[-1]=='Goal' for r in S);x=lambda S:sum(r[12] for r in S)
    sp=sum(len(json.load(open(f))) for f in glob.glob(f'{v}_*.spiele'))
    print(f'{v}: {sp} Spiele, Abschlüsse je Spiel {n/sp:.1f}, Tore {g(R)/sp:.2f}, Chancenwert {x(R)/sp:.2f}, Verhältnis {g(R)/x(R):.2f} ± {g(R)**.5/x(R):.2f}')
    S=sorted(R,key=lambda r:r[12]);print('   Fünftel (vorhergesagt → getroffen): '+'  '.join(f'{x(q)/len(q):.2f} → {g(q)/len(q):.2f}' for q in [S[i*n//5:(i+1)*n//5] for i in range(5)]))
    d=lambda r:math.hypot(r[0],r[1])
    for t,q in(('Fuß bis 11 m',[r for r in R if not r[10] and d(r)<11]),('Fuß 11–16,5 m',[r for r in R if not r[10] and 11<=d(r)<16.5]),('Fuß 16,5–22 m',[r for r in R if not r[10] and 16.5<=d(r)<22]),('Fuß ab 22 m',[r for r in R if not r[10] and d(r)>=22]),('Kopf',[r for r in R if r[10]])): print(f'   {t:14} je Spiel {len(q)/sp:4.1f}  Chancenwert {x(q)/len(q):.3f}  Tore je Abschluss {g(q)/len(q):.3f} ± {(g(q)**.5)/len(q):.3f}')
    lo,hi=-2,2
    for _ in range(40):
        m=(lo+hi)/2;s=sum(1/(1+math.exp(-(math.log(max(1e-3,r[12])/(1-r[12]))+m))) for r in R)
        if s<g(R): lo=m
        else: hi=m
    print(f'   nötige Verschiebung {m:+.2f}')
