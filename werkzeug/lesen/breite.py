# breite.py <Name=Muster>…: gleiche Rechnung für SkillCorner (e_*.json) und Spiel (g_*.json), 1 Hz, Ballbesitz ab 1 s: Wo ist der Ball quer zum Feld? Wie breit steht die angreifende Mannschaft?
import json,glob,sys,collections
import numpy as np
for a in sys.argv[1:]:
    n,m=a.split('=');Z=collections.defaultdict(list);E=[];B=collections.defaultdict(list);St=collections.defaultdict(list);V=[]
    for f in sorted(glob.glob(m)):
        echt=f.split('/')[-1][0]=='e'
        for g in [json.load(open(f))] if echt else json.load(open(f)):
            h=g['halb']
            for s in g['S']:
                r=[q for q in s['r'] if q[1] is not None and len(q[3])>=9];st=None
                for i,q in enumerate(r):
                    zone='hinten' if q[1]<-h/3 else 'Mitte' if q[1]<h/3 else 'vorn'
                    Z[zone].append(abs(q[2]));z=np.array([p[2] for p in q[3]]);B[zone].append((z.max()-z.min(),(abs(z)>20.16).sum(),(abs(z)<11.33).sum()))
                    if i and q[1]>h/3 and r[i-1][1]<=h/3: E.append(abs(q[2]));St[s.get('stil') or 'alle'].append(abs(q[2]))
                    if i and abs(q[2]-r[i-1][2])>0: V.append(abs(q[2]-r[i-1][2]))
    f=lambda v:100*np.mean(np.array(v)<11.33);w=lambda v:100*np.mean(np.array(v)>20.16)
    print(f'{n:6} Eintritt ins letzte Drittel: Mitte {f(E):.0f} %, ganz außen (neben dem Strafraum) {w(E):.0f} % ({len(E)}) | quer je Sekunde {np.mean(V):.1f} m')
    for k in('hinten','Mitte','vorn'): b=np.array(B[k],float).mean(0);print(f'    Ball {k:6}: in der Mitte {f(Z[k]):.0f} %, ganz außen {w(Z[k]):.0f} % | Mannschaft {b[0]:.0f} m breit, {b[1]:.1f} Spieler ganz außen, {b[2]:.1f} im mittleren Streifen')
    if len(St)>1: print('    Eintritt Mitte je Gegner-Spielweise:',', '.join(f'{k} {f(v):.0f} %' for k,v in sorted(St.items())))
