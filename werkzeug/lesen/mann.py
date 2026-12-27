# mann.py <Name=Muster>…: Wie sehr läuft das Spiel über einzelne Leute? Ballführender = nächster Angreifer zum Ball (≤ 2 m, 1 Hz), Ball in der gegnerischen Hälfte.
import json,glob,sys,collections,random
import numpy as np
for a in sys.argv[1:]:
    n,m=a.split('=');T=[];D=[];Zu=[];rng=np.random.default_rng(1)
    for f in sorted(glob.glob(m)):
        echt=f.split('/')[-1][0]=='e'
        for g in [json.load(open(f))] if echt else json.load(open(f)):
            C=collections.defaultdict(list)
            for s in g['S']:
                last=None
                for q in s['r']:
                    if q[1] is None or q[1]<0 or not q[3]: continue
                    d=[(np.hypot(p[1]-q[1],p[2]-q[2]),p[0]) for p in q[3]];w,i=min(d)
                    if w<=2 and i!=last: C[s['att']].append(i);last=i
            for k,v in C.items():
                if len(v)<12: continue
                c=collections.Counter(v).most_common();T.append(c[0][1]/len(v));D.append(sum(x[1] for x in c[:3])/len(v));h=len(v)//2;p1=collections.Counter(v[:h]).most_common(1)[0][0];Zu.append((collections.Counter(v[h:])[p1]/(len(v)-h)))
                L=len(v)
    print(f'{n:6} {len(T)} Mannschaften: Ballaktionen vorn beim häufigsten Mann {100*np.mean(T):.0f} %, bei den drei häufigsten {100*np.mean(D):.0f} % | wer in der 1. Hälfte vorn lag, hat danach {100*np.mean(Zu):.0f} % (Zufall 10)')
