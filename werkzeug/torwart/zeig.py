import json,glob
R=sum((json.load(open(f)) for f in sorted(glob.glob('r_[0-3].json'))),[]);D={tuple(r[:6]):r for r in R};n=R[0][6]
p=lambda r:f'{100*r[7]/r[6]:3.0f}'
print(f'Tore in % ({n} Schüsse je Feld, ±2,5), 20 m/s, 0,5 m hoch, Torwart 0,6. Spalten: Ziel kurz −0,9 −0,5 | Mitte | lang 0,5 0,9')
for w in(0,30,60):
    for d in(6,11,16,22,28): q=[D[(d,w,z,.5,20,.6)] for z in(-.9,-.5,0,.5,.9)];print(f'{w:2}° {d:2} m |',' '.join(p(r) for r in q),'| daneben',' '.join(str(r[10]) for r in q),'| gefangen %',' '.join(f'{100*r[8]/r[6]:.0f}' for r in q),'| steht',q[0][11],'m vor der Linie, seitlich',q[0][12])
for b in((11,0,.5),(16,30,.9),(22,0,.9)):
    print(b,'Höhe .15/.5/1.2/1.8/2.2:',' '.join(p(D[(*b,h,20,.6)]) for h in(.15,.5,1.2,1.8,2.2)),'| Tempo 12/16/20/24/28:',' '.join(p(D[(*b,.5,v,.6)]) for v in(12,16,20,24,28)),'| Torwart .3/.45/.6/.75/.95:',' '.join(p(D[(*b,.5,20,k)]) for k in(.3,.45,.6,.75,.95)))
