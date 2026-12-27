# hoehe.py <Name=Muster>…: Ballbesitz, Ball in der mittleren Zone: mittlere Höhe der Mannschaft zum Ball nach Dauer des Ballbesitzes; Tempo des Balls nach vorn; letzte Linie des Gegners
import json,glob,sys
import numpy as np
for a in sys.argv[1:]:
    n,m=a.split('=');R=[];V=[]
    for f in sorted(glob.glob(m)):
        echt=f.split('/')[-1][0]=='e'
        for g in [json.load(open(f))] if echt else json.load(open(f)):
            h=g['halb']
            for s in g['S']:
                r=[q for q in s['r'] if q[1] is not None and len(q[3])>=9 and len(q[4])>=9]
                for i,q in enumerate(r):
                    if not -h/3<q[1]<h/3: continue
                    x=np.sort([p[1] for p in q[3]]);d=np.sort([p[1] for p in q[4]])[::-1];R.append((i,x.mean()-q[1],x[:4].mean()-q[1],x[-3:].mean()-q[1],d[1]-q[1],(x>q[1]+1).sum(),(d>q[1]).sum(),q[1]))
                    if i+3<len(r): V.append((i,(r[i+3][1]-q[1])/3))
    R=np.array(R,float);V=np.array(V,float)
    print(n)
    for lo,hi in((1,3),(3,6),(6,10),(10,20),(20,99)):
        q=R[(R[:,0]>=lo)&(R[:,0]<hi)];v=V[(V[:,0]>=lo)&(V[:,0]<hi)]
        if len(q)>20: b=q.mean(0);print(f'   {lo:2}-{hi:2} s Besitz ({100*len(q)/len(R):3.0f} %): Mannschaft im Mittel {b[1]:+5.1f} m, hintere vier {b[2]:+5.1f}, vordere drei {b[3]:+5.1f} | Mitspieler vor dem Ball {b[5]:.1f}, Gegner hinter dem Ball {b[6]:.1f} | gegnerische letzte Linie {b[4]:+5.1f} m | Ball {v[:,1].mean():+.1f} m/s nach vorn')
