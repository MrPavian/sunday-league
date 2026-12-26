# paar.py <Basis> <Name>…: gleiche Paarungen (Starts 0/24/48), Torverteilung und gepaarte Änderung mit Standardfehler
import json,glob,math,sys
ms=lambda v:(sum(v)/len(v),math.sqrt(sum((x-sum(v)/len(v))**2 for x in v)/(len(v)-1)/len(v)))
def lade(n):
    D={}
    for f in glob.glob(f's/{n}-*.json'):
        key=f.split('-',1)[1]
        if key.rsplit('_',2)[1] not in('0','24','48'): continue
        for i,g in enumerate(json.load(open(f))): D[key,i]=g
    return D
B=lade(sys.argv[1]);M={'0-1 Tore':lambda t:sum(t)<2,'5+ Tore':lambda t:sum(t)>4,'6+ Tore':lambda t:sum(t)>5,'unentsch.':lambda t:t[0]==t[1],'1 Tor Abst.':lambda t:abs(t[0]-t[1])==1,'4+ Abst.':lambda t:abs(t[0]-t[1])>3}
for n in sys.argv[1:]:
    D=lade(n);K=sorted(set(B)&set(D));T=[D[k]['tore'] for k in K];print(n,len(K),'Tore %.2f±%.2f'%ms([sum(t) for t in T]),'gepaart %+.2f±%.2f'%ms([sum(D[k]['tore'])-sum(B[k]['tore']) for k in K]) if n!=sys.argv[1] else '')
    print('   ',' | '.join(f'{m} {100*sum(map(c,T))/len(T):.1f}'+('' if n==sys.argv[1] else ' (%+.1f±%.1f)'%tuple(100*x for x in ms([c(D[k]['tore'])-c(B[k]['tore']) for k in K]))) for m,c in M.items()))
