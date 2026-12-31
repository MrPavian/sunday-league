# strafraum.py <Name> …: Anteil Strafraumschüsse ohne/mit BOX_PLAY, Unterschied, und wie oft der Test mit k Startwerten grün wäre (Ziehen mit Zurücklegen)
import json,glob,sys,random
random.seed(1)
for v in sys.argv[1:]:
    R=sorted(r for f in glob.glob(f'o/sr_{v}_[0-3].json') for r in json.load(open(f)))
    q=lambda S:(sum(r[1] for r in S)/sum(r[2] for r in S),sum(r[3] for r in S)/sum(r[4] for r in S))
    a,b=q(R);B=[(lambda z:z[1]-z[0])(q(random.choices(R,k=len(R)))) for _ in range(2000)];m=sum(B)/len(B);se=(sum((x-m)**2 for x in B)/len(B))**.5
    print(f'{v}: {len(R)} Spiele, ohne {100*a:.1f} %, mit {100*b:.1f} %, Unterschied {100*(b-a):+.1f} ± {100*se:.1f}; Test 4500–4507: {[round(100*x,1) for x in q(R[:8])]}')
    for k in(8,16,24,32,48):
        d=[(lambda z:z[1]-z[0])(q(random.choices(R,k=k))) for _ in range(4000)];print(f'   {k} Startwerte: grün bei > +5 Punkte {100*sum(x>.05 for x in d)/4000:.1f} %, bei > 0 {100*sum(x>0 for x in d)/4000:.1f} %')
