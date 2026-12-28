# schnellfit.py <Ordner>: Schnellspiel aus den voll gerechneten Spielen einmessen (liga-*.jsonl von ligaspiele.mjs)
import json,sys,glob,math,os
from collections import defaultdict
D=sys.argv[1]
def pois(k,l): return math.exp(-l)*l**k/math.factorial(k)
for f in sorted(glob.glob(D+'/liga-*.jsonl'),key=lambda x:int(x.split('-')[-1][:-6])):
    G=[json.loads(x) for x in open(f) if x.strip().endswith('}')]
    n=len(G); l=G[0]['l']
    # Größte Wahrscheinlichkeit: lam_h=exp(a+h+k*d), lam_a=exp(a-k*d)
    a=math.log(max(.1,sum(sum(g['r']) for g in G)/n/2)); h=.2; k=.02
    for it in range(60):
        g0=g1=g2=0; H=[[0]*3 for _ in range(3)]
        for g in G:
            d=g['sh']-g['sa']
            for y,x in ((g['r'][0],(1,1,d)),(g['r'][1],(1,0,-d))):
                m=math.exp(a*x[0]+h*x[1]+k*x[2]); r=y-m
                g0+=r*x[0]; g1+=r*x[1]; g2+=r*x[2]
                for i in range(3):
                    for j in range(3): H[i][j]+=m*x[i]*x[j]
        M=[H[i]+[[g0,g1,g2][i]] for i in range(3)]
        for i in range(3):
            p=M[i][i]; M[i]=[v/p for v in M[i]]
            for j in range(3):
                if j!=i: q=M[j][i]; M[j]=[u-q*v for u,v in zip(M[j],M[i])]
        a+=M[0][3]; h+=M[1][3]; k+=M[2][3]
    chi=0; dr=ed=0; hist=defaultdict(int); mh=defaultdict(float); cov=0
    for g in G:
        d=g['sh']-g['sa']; lh=math.exp(a+h+k*d); la=math.exp(a-k*d)
        chi+=(g['r'][0]-lh)**2/lh+(g['r'][1]-la)**2/la; cov+=(g['r'][0]-lh)*(g['r'][1]-la)/math.sqrt(lh*la)
        dr+=g['r'][0]==g['r'][1]; ed+=sum(pois(i,lh)*pois(i,la) for i in range(12)); hist[min(8,sum(g['r']))]+=1
        for t in range(40): mh[min(8,t)]+=pois(t,lh+la)
    sd=[g['sh']-g['sa'] for g in G]
    print(f"L{l}: n={n} Tore {sum(sum(g['r']) for g in G)/n:.2f} (Heim {sum(g['r'][0] for g in G)/n:.2f} Gast {sum(g['r'][1] for g in G)/n:.2f}) a={math.exp(a):.3f} h={h:.3f}±{H[1][1]**-.5:.3f} k={k:.4f}±{H[2][2]**-.5:.4f} Streuung/Poisson={chi/(2*n):.2f} Zusammenhang={cov/n:.2f} Remis {dr/n:.2f}/{ed/n:.2f} sd(d)={ (sum(x*x for x in sd)/n)**.5:.1f} Stärke {sum(g['sh'] for g in G)/n:.0f}")
    print('   Tore gesamt  echt', [round(hist[i]/n*100) for i in range(9)], 'Poisson', [round(mh[i]/n*100) for i in range(9)])
    if len(sys.argv)>2:
        R=defaultdict(lambda:[0]*14); subs=defaultdict(int)
        for g in G:
            tm=defaultdict(list)
            for p in g['p']: tm[p[-1]].append(p)
            for t,ps in tm.items(): subs[len(ps)]+=1
            for p in g['p']:
                r=R[p[0]]; r[0]+=1
                for i in range(1,14): r[i]+=p[i] or 0
        print('   eingesetzt je Mannschaft', dict(sorted(subs.items())))
        for role,r in sorted(R.items()): s=r[2]; print(f"   {role:4} n={r[0]:5} Anteil {r[2]/r[0]:.2f} | je 90: Tore {r[3]/s:.3f} Vorl {r[4]/s:.3f} Zweik {r[5]/s:.2f} Parad {r[6]/s:.2f} Block {r[7]/s:.2f} Kopf {r[8]/s:.2f} Luftl {r[9]/s:.2f} Foul {r[10]/s:.2f} ET {r[11]/s:.3f} Gelb {r[12]/s:.3f} Rot {r[13]/s:.4f}")
