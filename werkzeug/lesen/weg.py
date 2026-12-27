# weg.py <Name=Muster>…: Wechsel der Ballbahn binnen 3 s (Ball in der mittleren Spielfeldzone), freie Außenspieler, gleiche Rechnung echt/Spiel
import json,glob,sys,collections
import numpy as np
L=lambda z:0 if abs(z)<11.33 else 1 if abs(z)<20.16 else 2
N3=['Mitte','Halbraum','außen']
for a in sys.argv[1:]:
    n,m=a.split('=');M=np.zeros((3,4));F=[];nah=[];ver=collections.Counter()
    for f in sorted(glob.glob(m)):
        echt=f.split('/')[-1][0]=='e'
        for g in [json.load(open(f))] if echt else json.load(open(f)):
            h=g['halb']
            for s in g['S']:
                r=[q for q in s['r'] if q[1] is not None and len(q[3])>=9 and len(q[4])>=9]
                for i,q in enumerate(r):
                    if not -h/3<q[1]<h/3: continue
                    k=L(q[2]);M[k,3 if i+3>=len(r) else L(r[i+3][2])]+=1
                    if k==0:
                        A=np.array([p[1:3] for p in q[3]]);D=np.array([p[1:3] for p in q[4]]);b=np.array(q[1:3]);W=np.hypot(*(A[:,None]-D[None]).transpose(2,0,1)).min(1);w=abs(A[:,1])>20.16;d=np.hypot(*(A-b).T)
                        v=w&(A[:,0]>b[0]-8)&(d<40);F.append((w.sum(),(v&(W>5)).sum(),(v&(W>5)&(A[:,0]>b[0]+2)).sum()))
                        if v.any(): nah.append((np.median(d[v]),np.median(W[v]),np.median(A[v,0]-b[0])))
    P=M/M.sum(1,keepdims=True)*100;F=np.array(F,float).mean(0);q=np.median(nah,0)
    print(f'{n:6}',' | '.join(f"{N3[k]} ({M[k].sum()/M.sum()*100:.0f} % der Zeit) → nach 3 s: Mitte {P[k,0]:.0f}, Halbraum {P[k,1]:.0f}, außen {P[k,2]:.0f}, Ball weg {P[k,3]:.0f} %" for k in range(3)))
    print(f'       Ball in der Mitte: {F[0]:.1f} Mitspieler außen, davon anspielbar und frei (> 5 m) {F[1]:.2f}, frei und weiter vorn {F[2]:.2f}; anspielbare Außen {q[0]:.0f} m entfernt, Gegner {q[1]:.1f} m, {q[2]:+.0f} m vor dem Ball')
