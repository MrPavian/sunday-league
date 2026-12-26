# woher.py <Name>: je Spielweise eigene Angriffe und die des Gegners – Ballbesitze, Schüsse, Chancenwert nach Startort und Tempo (Ballbesitze aus spiel.mjs)
import json,glob,sys,collections
ST=['ausgewogen','offensiv','kurzpass','pressing','fluegel','konter','mauern'];n=sys.argv[1]
Z={s:[collections.Counter(),collections.Counter()] for s in ST};N=collections.Counter()
for f in glob.glob(f's/{n}-*.json'):
    s=f.split('-',1)[1].rsplit('_',2)[0]
    for g in json.load(open(f)):
        N[s]+=1;N[g['geg']]+=1
        for i,p in enumerate(g['P']):
            for st,k in((s,0),(g['geg'],1)):
                c=Z[st][0 if p['team']==k else 1];e=g['P'][i+1]['t0'] if i+1<len(g['P']) else p['t0']+5
                o='Standard' if p['set'] else 'eig. Drittel' if p['x']<35 else 'Mitte' if p['x']<70 else 'vorn'
                c['n']+=1;c['n '+o]+=1;c['dauer']+=max(0,e-p['t0']);c['box']+=p['strafraum'] is not None
                if p['schuss'] is not None:
                    c['sch']+=1;c['xg']+=p['xg'];c['xg '+o]+=p['xg'];c['s '+o]+=1
                    d=p['schuss']-p['t0'];w='schnell' if d<=15 and not p['set'] else 'lang';c['xg '+w]+=p['xg'];c['s '+w]+=1
R=[('Ballbesitze','n'),('… mit Schuss','sch'),('… im Strafraum','box'),('Zeit am Ball s','dauer'),('Chancenwert','xg'),(' nach Standard','xg Standard'),(' aus eig. Drittel','xg eig. Drittel'),(' aus der Mitte','xg Mitte'),(' vorn gewonnen','xg vorn'),(' schnell ≤ 15 s','xg schnell'),('Starts eig. Drittel','n eig. Drittel'),('Starts Mitte','n Mitte'),('Starts vorn','n vorn'),('Starts Standard','n Standard')]
for j,t in((0,'EIGENE ANGRIFFE'),(1,'ANGRIFFE DES GEGNERS')):
    print(f'{t:22}'+''.join(f'{s[:10]:>11}' for s in ST))
    for a,k in R: print(f'{a:22}'+''.join(f'{Z[s][j][k]/N[s]:11.2f}' for s in ST))
    print(f'{"xG je Schuss-Angriff":22}'+''.join(f'{Z[s][j]["xg"]/Z[s][j]["sch"]:11.3f}' for s in ST));print(f'{"Schuss je Angriff %":22}'+''.join(f'{100*Z[s][j]["sch"]/Z[s][j]["n"]:11.1f}' for s in ST))
print(f'{"Spiele":22}'+''.join(f'{N[s]:11d}' for s in ST))
