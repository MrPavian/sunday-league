# bild.py <Name> …: Passlängen und Breite – stehen Mitspieler außen, sind sie frei, werden sie angespielt? echt (360-Bilder) gegen Spiel
import json,glob,math,sys
D=lambda a,b:math.hypot(a[0]-b[0],a[1]-b[1]);q=lambda v,p:sorted(v)[int(p*len(v))] if v else 0
def seg(o,a,b):
    dx,dz=b[0]-a[0],b[1]-a[1];L=dx*dx+dz*dz or 1;t=max(0,min(1,((o[0]-a[0])*dx+(o[1]-a[1])*dz)/L));return math.hypot(o[0]-a[0]-t*dx,o[1]-a[1]-t*dz)
def show(t,R,n):
    L=[D(r[:2],r[2:4]) for r in R];print(f'{t}: {len(R)/n:.0f} Pässe je Spiel 16,5–60 m vor dem Tor, Länge 25/50/75 % {q(L,.25):.0f}/{q(L,.5):.0f}/{q(L,.75):.0f} m, über 16 m {100*sum(x>16 for x in L)/len(L):.0f} %, angekommen {100*sum(r[4] for r in R)/len(R):.0f} %, davon über 16 m {100*sum(r[4] for r,x in zip(R,L) if x>16)/max(1,sum(x>16 for x in L)):.0f} %')
    for a,b in((40,60),(25,40),(16.5,25)):
        V=[r for r in R if a<=r[0]<b and abs(r[1])<9.15]
        if len(V)<20: continue
        W=[];fr=0;g=0;any_=0
        for r in V:
            w=[p for p in r[5] if abs(p[1])>20.16 and p[0]<r[0]+8];any_+=bool(w)
            f=[p for p in w if min([D(p,o) for o in r[6]] or [9])>2.5 and min([seg(o,r[:2],p) for o in r[6]] or [9])>1.3];fr+=bool(f);g+=abs(r[3])>20.16
            if r[5]: W.append(max(abs(p[1]) for p in r[5]))
        print(f'   Ball in der Mitte {a}–{b} m ({len(V)/n:.1f} je Spiel): Mitspieler auf dem Flügel da {100*any_/len(V):.0f} %, frei anspielbar {100*fr/len(V):.0f} %, Pass geht auf den Flügel {100*g/len(V):.0f} %; breitester Mitspieler (Median) {q(W,.5):.0f} m')
E=[json.load(open(f)) for f in glob.glob('sb/*.json')];show('echt',[r for g in E for r in g],len(E))
for v in sys.argv[1:]:
    G=[g for f in glob.glob(f'b_{v}_[0-3].json') for g in json.load(open(f))];show(v,[r for g in G for r in g],len(G))
