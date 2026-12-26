# mitte.py <Name> …: Ist die Mitte zu? Bälle in der Mitte 25–60 m vor dem Tor, echt (360-Bilder) gegen Spiel
import json,glob,sys
from bild_h import D,seg,q
def show(t,R,n):
    print(t)
    for a,b in((40,60),(25,40)):
        V=[r for r in R if a<=r[0]<b and abs(r[1])<12];N_=len(V)
        if N_<20: continue
        m=lambda f:sum(map(f,V))/N_
        opp=lambda r:[o for o in r[6] if not o[2]]
        gs=lambda r:[o for o in opp(r) if o[0]<r[0]]
        frei=lambda r,p:min([D(p,o) for o in opp(r)] or [9])>2.5 and min([seg(o,r[:2],p) for o in opp(r)] or [9])>1.3
        fw=lambda r:[p for p in r[5] if r[0]-p[0]>4 and abs(p[1])<15 and D(p,r[:2])<25]
        wi=lambda r:[p for p in r[5] if p[0]<r[0]+6 and abs(p[1])>19]
        mid=lambda r:sum(abs(o[1])<12 and o[0]<r[0] and r[0]-o[0]<22 for o in opp(r))
        line=lambda r:sorted(o[0] for o in opp(r))
        z=lambda r:(lambda w:w[-2]-w[1] if len(w)>5 else None)(sorted(o[1] for o in gs(r)))
        zz=[x for x in map(z,V) if x is not None]
        P=[r for r in V if r[0]-r[2]>4];c=[r for r in P if abs(r[3])<15];w=[r for r in V if abs(r[3])>19]
        print(f'   {a}–{b} m ({N_/n:.1f} je Spiel): Gegner torseitig {m(lambda r:len(gs(r))):.1f}, davon im Mittelstreifen bis 22 m davor {m(mid):.1f}; Breite des Blocks {q(zz,.5):.0f} m; nächster Gegner {q([min([D(o,r[:2]) for o in opp(r)] or [30]) for r in V],.5):.1f} m; letzte Linie {q([line(r)[1] if len(line(r))>1 else 0 for r in V],.5):.0f} m vor dem Tor')
        print(f'      Mitspieler vorn in der Mitte {m(lambda r:len(fw(r))):.1f}, davon frei {m(lambda r:sum(frei(r,p) for p in fw(r))):.2f} (mind. einer {100*m(lambda r:any(frei(r,p) for p in fw(r))):.0f} %); Pass nach vorn durch die Mitte {100*len(c)/N_:.0f} % (an {100*sum(r[4] for r in c)/max(1,len(c)):.0f}), auf den Flügel {100*len(w)/N_:.0f} % (an {100*sum(r[4] for r in w)/max(1,len(w)):.0f}, {sum(r[0]-r[2] for r in w)/max(1,len(w)):+.0f} m), quer/zurück {100*sum(r[0]-r[2]<=4 and abs(r[3])<=19 for r in V)/N_:.0f} %')
E=[json.load(open(f)) for f in glob.glob('sb/*.json')];show('echt',[r for g in E for r in g],len(E))
for v in sys.argv[1:]:
    G=[g for f in glob.glob(f'b_{v}_[0-3].json') for g in json.load(open(f))];show(v,[r for g in G for r in g],len(G))
