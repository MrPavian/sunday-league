# weg.py <Name=Muster>…: Angriffe, deren Ball die Marke 38 m vor dem Tor überschreitet: Wie viele Mitspieler (ohne Ballführenden) sind in 16,5/25/35 m Torentfernung, t Sekunden danach? Wie schnell kommt der Ball?
import json,glob,sys
import numpy as np
for arg in sys.argv[1:]:
    n,m=arg.split('=');T={k:[] for k in range(0,11,2)};weit=[];vor=[]
    for f in sorted(glob.glob(m)):
        echt=f.split('/')[-1][0]=='e'
        for g in [json.load(open(f))] if echt else json.load(open(f)):
            h=g['halb']
            for s in g['S']:
                r=s['r'];x=[None if q[1] is None else h-q[1] for q in r]
                k=next((i for i in range(1,len(r)) if x[i] is not None and x[i]<38 and x[i-1] is not None and x[i-1]>=38),None)
                if k is None: continue
                weit.append(len(r)-k)
                for d in T:
                    if k+d>=len(r) or x[k+d] is None or x[k+d]>42: continue
                    A=np.array([q[1:3] for q in r[k+d][3]]);D=np.array([q[1:3] for q in r[k+d][4]])
                    if len(A)<9 or len(D)<9: continue
                    b=np.array(r[k+d][1:3]);i=np.hypot(*(A-b).T).argmin();A=np.delete(A,i,0);z=h-A[:,0];L=np.sort(h-D[:,0])[1];w=abs(A[:,1])<20.16
                    T[d].append((x[k+d],((z<16.5)&w).sum(),(z<25).sum(),(z<35).sum(),((h-D[:,0]<16.5)&(abs(D[:,1])<20.16)).sum(),L,np.sort(z)[0]-L,np.sort(z)[:4].mean()))
    print(f'{n:7} {len(weit)} Angriffe, danach im Mittel {np.mean(weit):.1f} s Ballbesitz')
    for d,v in T.items():
        a=np.array(v).mean(0);print(f'   nach {d:2} s ({len(v):4}): Ball {a[0]:.0f} m, Mitspieler im Strafraum {a[1]:.2f}, < 25 m {a[2]:.1f}, < 35 m {a[3]:.1f} | Verteidiger im Strafraum {a[4]:.1f}, letzte Linie {a[5]:.1f} m, Vorderster {a[6]:+.1f} m zur Linie, vordere vier {a[7]:.1f} m')
