# zust.py <Name=Muster>…: Zustellen vorn (Ball im Drittel des Ballbesitzers, ab 3 s, aus dem Spiel): Abstand des nächsten Gegners zu den Anspielstationen (< 25 m), Druck am Ball, Verteiler je Mannschaft und Spiel bzw. Spielweise
import json,glob,sys,collections
import numpy as np
for arg in sys.argv[1:]:
    n,m=arg.split('=');G=collections.defaultdict(list)
    for f in sorted(glob.glob(m)):
        echt=f.split('/')[-1][0]=='e'
        for g in [json.load(open(f))] if echt else json.load(open(f)):
            h=g['halb']
            for s in g['S']:
                key=f"{g['teams'][1-s['att']]}|{f}" if echt else s['stil']
                for r in s['r'][3:]:
                    if r[1] is None or r[1]>-h/3 or len(r[3])<9 or len(r[4])<9: continue
                    A=np.array([q[1:3] for q in r[3]]);D=np.array([q[1:3] for q in r[4]]);b=np.array(r[1:3]);W=np.hypot(*(A[:,None]-D[None]).transpose(2,0,1)).min(1);db=np.hypot(*(A-b).T);k=db.argmin();x=[W[i] for i in range(len(A)) if i!=k and db[i]<25]
                    if x: G[key].append((np.median(x),np.mean([v<=4 for v in x]),np.hypot(*(D-b).T).min(),(D[:,0]<b[0]+25).sum()))
    a=lambda v:np.mean(v,0);F=lambda z:f'Abstand {z[0]:.1f} m, zugestellt (≤ 4 m) {100*z[1]:.0f} %, nächster am Ball {z[2]:.1f} m, Gegner bis 25 m vor dem Ball {z[3]:.1f}'
    print(f'{n:7}',F(a([x for v in G.values() for x in v])))
    if len(G)>10:
        Z=np.array([a(v) for v in G.values() if len(v)>30]);print('   je Mannschaft (%d):'%len(Z),' | '.join(f'{p}. %: {np.percentile(Z[:,0],p):.1f} m, zugestellt {100*np.percentile(Z[:,1],100-p):.0f} %' for p in(5,25,50,75,95)))
    else: [print(f'   {k:11}',F(a(v))) for k,v in sorted(G.items(),key=lambda t:a(t[1])[0])]
