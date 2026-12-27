# lern.py <Seite> <Name>…: Wirkung des Lerneffekts je Halbzeit, Mannschaft 0 (greift auf Befehl über eine Seite an) und beide
import json,glob,sys,math
import numpy as np
z=sys.argv[1];ms=lambda v:f'{np.mean(v):.2f}±{np.std(v,ddof=1)/math.sqrt(len(v)):.2f}'
for n in sys.argv[2:]:
    G=[g for f in glob.glob(f'l/{n}_{z}_*.json') for g in json.load(open(f))];o=[]
    for h in(0,1):
        S=[g['H'][h][0] for g in G];A=[x for g in G for x in g['H'][h]]
        t=sum(x['n'] for x in S);o.append(f"{h+1}. Hz: links {100*sum(x['L'] for x in S)/t:.0f} %, {t/len(S):.0f} Aktionen vorn, xG {ms([x['xg'] for x in S])}")
    # wichtigster Mann der 1. Halbzeit: Anteil danach (beide Mannschaften)
    q=[];r=[]
    for g in G:
        for k in(0,1):
            a,b=g['H'][0][k],g['H'][1][k]
            if a['n']>5 and b['n']>5: i=max(a['by'],key=a['by'].get);q.append(b['by'].get(i,0)/b['n']);r.append(a['by'][i]/a['n'])
    print(f"{n:8} {len(G)} Spiele | {' | '.join(o)} | Tordifferenz {ms([g['tore'][0]-g['tore'][1] for g in G])}, Tore {np.mean([sum(g['tore']) for g in G]):.2f} | wichtigster Mann: 1. Hz {100*np.mean(r):.0f} %, 2. Hz {100*np.mean(q):.1f}±{100*np.std(q)/math.sqrt(len(q)):.1f} %")
