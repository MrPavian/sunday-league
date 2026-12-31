# stil.py <Basis> <Name>: Änderung je Spielweise (Tordifferenz, Chancenwert-Differenz), alte und neue Paarungen getrennt; dazu Verteilung
import json,glob,math,sys,collections
ST=['ausgewogen','offensiv','konter','fluegel','kurzpass','pressing','mauern'];P,Q=sys.argv[1:3]
ms=lambda v:(sum(v)/len(v),math.sqrt(sum((x-sum(v)/len(v))**2 for x in v)/(len(v)-1)/len(v)))
def lade(n): return {(f.split('-',1)[1].rsplit('_',2)[0],int(f.rsplit('_',2)[1]),g['i']):g for f in glob.glob(f's/{n}-*.json') for g in json.load(open(f))}
A,B=lade(P),lade(Q);xg=lambda g:g['C'][0].get('xg',0)-g['C'][1].get('xg',0);td=lambda g:g['tore'][0]-g['tore'][1];sx=lambda g:sum(c.get('xg',0) for c in g['C'])
for t,F in(('alte Paarungen',lambda k:k[1]<72),('neue Paarungen',lambda k:k[1]>=72),('alle',lambda k:True)):
    K=[k for k in A if k in B and F(k)]
    if len(K)<8: continue
    D,X=collections.defaultdict(list),collections.defaultdict(list)
    for k in K:
        d=td(B[k])-td(A[k]);x=xg(B[k])-xg(A[k]);g=A[k]['geg'];D[k[0]].append(d);D[g].append(-d);X[k[0]].append(x);X[g].append(-x)
    print(f'{t} ({len(K)}):',' | '.join('%s Tore %+.2f±%.2f xG %+.2f±%.2f (%d)'%(s,*ms(D[s]),*ms(X[s]),len(D[s])) for s in ST if len(D[s])>20))
    for nm,G in((P,A),(Q,B)):
        v=[sum(G[k]['tore']) for k in K];n=len(v);print(f"   {nm}: Tore {ms(v)[0]:.2f}, 0-1 {100*sum(x<2 for x in v)/n:.1f} %, 5+ {100*sum(x>4 for x in v)/n:.1f} %, unentsch. {100*sum(td(G[k])==0 for k in K)/n:.1f} %, xG {sum(map(lambda k:sx(G[k]),K))/n:.2f}, Schüsse {sum(c.get('sch',0) for k in K for c in G[k]['C'])/n:.1f}")
    print('   gepaart: Tore %+.2f ± %.2f, xG %+.2f ± %.2f'%(*ms([sum(B[k]['tore'])-sum(A[k]['tore']) for k in K]),*ms([sx(B[k])-sx(A[k]) for k in K])))
