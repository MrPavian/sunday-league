# kontakt.py <Name> …
import json,glob,sys
q=lambda v,p=.5:sorted(v)[int(p*len(v))] if v else 0
for v in sys.argv[1:]:
    G=[g for f in glob.glob(f'c_{v}_[0-3].json') for g in json.load(open(f))];n=len(G);C=[r for g in G for r in g['C']];P=sum(g['play'] for g in G)/n
    print(f'== {v}: {n} Spiele, {P:.0f} s Spielzeit; Kontakte {len(C)/n:.0f} je Spiel, am Ballführer {sum(r[4] for r in C)/n:.0f}')
    for nm,X in(('am Ball',[r for r in C if r[4]]),('ohne Ball',[r for r in C if not r[4]])):
        for a,b in((-9,1),(1,3),(3,5),(5,20)):
            Y=[r for r in X if a<=r[1]<b and r[6] is not None and not r[10]]
            if len(Y)<5: continue
            print(f'  {nm:9} Aufprall {a:>2}–{b:<2} m/s: {len(Y)/n:5.1f} je Spiel | Tempo A {q([r[2] for r in Y]):.1f} → {q([r[6] for r in Y]):.1f}, B {q([r[3] for r in Y]):.1f} → {q([r[7] for r in Y]):.1f} | A verliert >1,5 m/s {100*sum(r[2]-r[6]>1.5 for r in Y)/len(Y):3.0f} % | Ball bei A nach 1,5 s {100*sum(r[8] or 0 for r in Y)/len(Y):3.0f} % | Foul {100*sum(r[9] for r in Y)/len(Y):.0f} %')
    K=[r for r in C if r[4] and not r[10] and r[8] is not None]
    for a,b in((-1,-.1),(-.1,.1),(.1,1)):
        Y=[r for r in K if a<=r[5]<b];print(f'  Körper A−B {a}…{b}: {len(Y)} Kontakte am Ball, Ball behalten {100*sum(r[8] for r in Y)/max(1,len(Y)):.0f} %')
    from collections import Counter
    E=Counter()
    for g in G: E.update(g['ev'])
    print('  Ereignisse je Spiel:',', '.join(f'{k} {c/n:.1f}' for k,c in E.most_common() if c/n>=.2 and any(w in k for w in('foul','tackle','poke','steal','injury','header','shield','dribb','lost','beaten','slip','trick','duel'))))
