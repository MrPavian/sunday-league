# aussen.py <Name> …: Lage und Pass des Mannes am Flügel (|z| > 20 m), echt (360-Bilder) gegen Spiel
import json,glob,math,sys
from bild_h import D,seg,q
def show(t,R,n):
    print(t)
    for a,b in((35,60),(16.5,35)):
        V=[r for r in R if a<=r[0]<b and abs(r[1])>20.16]
        if len(V)<20: continue
        m=lambda f:sum(map(f,V))/len(V)
        frei=lambda r,p:min([D(p,o) for o in r[6]] or [9])>2.5 and min([seg(o,r[:2],p) for o in r[6]] or [9])>1.3
        near=lambda r,k:sum(D(p,r[:2])<k for p in r[5]);opp=lambda r,k:sum(D(o,r[:2])<k for o in r[6])
        beh=lambda r:any(p[0]>r[0]+1 and D(p,r[:2])<20 and frei(r,p) for p in r[5]);sid=lambda r:any(abs(p[1])>17 and p[1]*r[1]>0 and D(p,r[:2])<20 for p in r[5])
        dx=lambda r:r[0]-r[2];L=[D(r[:2],r[2:4]) for r in V]
        art=lambda r:'zurück' if dx(r)<-2 else 'quer' if dx(r)<=2 else 'vor'
        k={x:[r for r in V if art(r)==x] for x in('vor','quer','zurück')}
        print(f'   Ball außen {a}–{b} m ({len(V)/n:.1f} je Spiel): Mitspieler bis 10/15/20 m {m(lambda r:near(r,10)):.1f}/{m(lambda r:near(r,15)):.1f}/{m(lambda r:near(r,20)):.1f}, Gegner bis 5/10 m {m(lambda r:opp(r,5)):.1f}/{m(lambda r:opp(r,10)):.1f}, nächster Gegner {q([min([D(o,r[:2]) for o in r[6]] or [30]) for r in V],.5):.1f} m; freier Mann bis 20 m {100*m(lambda r:any(D(p,r[:2])<20 and frei(r,p) for p in r[5])):.0f} %, hinter dem Ball {100*m(beh):.0f} %, zweiter Mann auf demselben Flügel {100*m(sid):.0f} %')
        print('      Pässe: '+', '.join(f'{x} {100*len(v)/len(V):.0f} % (an {100*sum(r[4] for r in v)/max(1,len(v)):.0f})' for x,v in k.items())+f'; Länge Median {q(L,.5):.0f} m; bleibt außen {100*m(lambda r:abs(r[3])>20.16):.0f} %; Pass zum freien Mann (Ziel ≤ 3 m daneben) {100*m(lambda r:any(D(p,r[2:4])<3 and frei(r,p) for p in r[5])):.0f} %')
E=[json.load(open(f)) for f in glob.glob('sb/*.json')];show('echt',[r for g in E for r in g],len(E))
for v in sys.argv[1:]:
    G=[g for f in glob.glob(f'b_{v}_[0-3].json') for g in json.load(open(f))];show(v,[r for g in G for r in g],len(G))
