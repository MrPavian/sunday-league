# block.py <Name> …: Form des Blocks, Ball 25–60 m vor dem Tor; echt nur Bilder mit voller Breite; „Ballmitte“ |z|<12, „Ball außen“ |z|>20
import json,glob,sys
q=lambda v,p=.5:sorted(v)[int(p*len(v))] if v else 0
def show(t,R):
    print(t,len(R),'Bilder')
    for n,c in(('Ball Mitte 40–60',lambda r:abs(r[1])<12 and r[0]>=40),('Ball Mitte 25–40',lambda r:abs(r[1])<12 and r[0]<40),('Ball außen 40–60',lambda r:abs(r[1])>20 and r[0]>=40),('Ball außen 25–40',lambda r:abs(r[1])>20 and r[0]<40)):
        V=[r for r in R if c(r) and len(r[2])>=8]
        if len(V)<15: print('  ',n,len(V),'zu wenige');continue
        m=lambda f:sum(map(f,V))/len(V);sg=lambda r:1 if r[1]>=0 else -1
        d8=lambda r:sorted(r[2],key=lambda o:o[0])[:8]
        zs=lambda r:sorted(o[1]*sg(r) for o in d8(r))
        cz=lambda r:sum(zs(r))/8
        gs=lambda r,k:sum(o[0]<r[0]-k for o in r[2])
        l=lambda r:sorted(o[0] for o in r[2])
        print(f'   {n:17} {len(V):4} | die 8 tiefsten: Breite {q([zs(r)[-1]-zs(r)[0] for r in V]):4.1f} m, ohne die äußersten {q([zs(r)[-2]-zs(r)[1] for r in V]):4.1f} m, Mitte des Blocks {q([cz(r) for r in V]):+4.1f} m (Ball {q([abs(r[1]) for r in V]):.0f}) | hinter dem Ball {m(lambda r:gs(r,0)):.1f}, > 5 m {m(lambda r:gs(r,5)):.1f}, > 10 m {m(lambda r:gs(r,10)):.1f} | Kette (4 tiefste) {q([sum(l(r)[:4])/4 for r in V]):.0f} m, nächste 4 {q([sum(l(r)[4:8])/4 for r in V]):.0f} m | im Mittelstreifen vor dem Ball {m(lambda r:sum(abs(o[1])<12 and r[0]-22<o[0]<r[0] for o in r[2])):.1f}')
G=[json.load(open(f)) for f in glob.glob('br/*.json')];print(len(G),'echte Spiele,',sum(g[0] for g in G),'Pässe, davon volle Breite sichtbar',sum(len(g[1]) for g in G));show('echt',[r for g in G for r in g[1]])
for v in sys.argv[1:]: show(v,[[r[0],r[1],[[o[0],o[1]] for o in r[6] if not o[2]]] for f in glob.glob(f'b_{v}_[0-3].json') for g in json.load(open(f)) for r in g if r[0]>=25])
