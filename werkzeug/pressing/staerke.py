# staerke.py <Basis> <Name>: Tordifferenz je Spielweise über alle gemeinsamen Spiele (als Mannschaft 0 und als Gegner), Verteilung der Ergebnisse, gepaarte Änderung
import json,glob,math,collections,sys
ST=['ausgewogen','offensiv','konter','fluegel','kurzpass','pressing','mauern']
ms=lambda v:(sum(v)/len(v),math.sqrt(sum((x-sum(v)/len(v))**2 for x in v)/(len(v)-1)/len(v)))
def lade(n): return {(s,g['i']):g for s in ST for f in glob.glob(f's/{n}-{s}_*_*.json') for g in json.load(open(f))}
xg=lambda g,k:g['C'][k].get('xg',0)
A,B=lade(sys.argv[1]),lade(sys.argv[2]);K=[k for k in A if k in B];print(len(K),'Paare')
for nm,G in((sys.argv[1],A),(sys.argv[2],B)):
    T=collections.defaultdict(list);X=collections.defaultdict(list)
    for k in K:
        g=G[k];d=g['tore'][0]-g['tore'][1];x=xg(g,0)-xg(g,1);T[k[0]].append(d);T[g['geg']].append(-d);X[k[0]].append(x);X[g['geg']].append(-x)
    print(nm,' | '.join('%s %+.2f±%.2f (xG %+.2f±%.2f)'%(s,*ms(T[s]),*ms(X[s])) for s in ST if len(T[s])>2))
    t=[sum(G[k]['tore']) for k in K];n=len(t);print('   Tore %.2f ±%.2f, 0-1 Tore %.1f %%, 5+ %.1f %%, unentschieden %.1f %%, Schüsse %.1f, Chancenwert %.2f'%(*ms(t),100*sum(x<2 for x in t)/n,100*sum(x>4 for x in t)/n,100*sum(G[k]['tore'][0]==G[k]['tore'][1] for k in K)/n,sum(c.get('sch',0) for k in K for c in G[k]['C'])/n,sum(xg(G[k],0)+xg(G[k],1) for k in K)/n))
D=collections.defaultdict(list)
for k in K: d=(B[k]['tore'][0]-B[k]['tore'][1])-(A[k]['tore'][0]-A[k]['tore'][1]);D[k[0]].append(d);D[A[k]['geg']].append(-d)
print('Änderung Tordifferenz',' | '.join('%s %+.2f±%.2f'%(s,*ms(D[s])) for s in ST if len(D[s])>2))
print('Tore gepaart %+.2f ± %.2f, Chancenwert %+.2f ± %.2f'%(*ms([sum(B[k]['tore'])-sum(A[k]['tore']) for k in K]),*ms([sum(xg(B[k],j)-xg(A[k],j) for j in(0,1)) for k in K])))
