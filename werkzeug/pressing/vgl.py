# vgl.py <Basis> <Name>...: gleiche Spiele, je Spielweise Basis -> Fassung; Tore/Chancenwert gepaart (beide Mannschaften zusammen und Differenz der Spielweise)
import json,glob,math,collections,sys;sys.path.insert(0,'.')
from gemeinsam import besitze,Q
from aus_teile import geo,su
ms=lambda v:(sum(v)/len(v),math.sqrt(sum((x-sum(v)/len(v))**2 for x in v)/(len(v)-1)/len(v)))
L=lambda n,s:{(g['i']):g for f in glob.glob(f's/{n}-{s}_*_*.json') for g in json.load(open(f))}
b=sys.argv[1];K=[0,1,3,4,5,6,11]
for n in sys.argv[2:]:
    print('==',n,'gegen',b);T=[[],[],[],[]]
    for s in ['ausgewogen','offensiv','konter','fluegel','kurzpass','pressing','mauern']:
        A,B=L(b,s),L(n,s);I=[i for i in A if i in B]
        if not I: continue
        def z(D):
            S=su([{**besitze(D[i]['P'])[0],**D[i]['C'][0]} for i in I]);g=geo(S,[v for i in I for v in D[i]['V'] if v['team']==0]);o=[Q[k][1](S) for k in K];return o+[g['Gegner ≤ 3 m am Ball, sein Drittel %'],g['Gegner ≤ 3 m am Ball, Mitte %'],g['Gegner ≤ 3 m am Ball, unser Drittel %']]
        x,y=z(A),z(B);N_=['PPDA','hohe Gew. %','Schuss danach %','zurück 5 s %','zurück 8 s %','Mitte 5 s %','Gegner schießt %','nah s. Drittel','nah Mitte','nah u. Drittel']
        print(f'{s} ({len(I)}): '+', '.join(f'{a} {u:.1f}→{w:.1f}' for a,u,w in zip(N_,x,y)))
        xg=lambda g,k:g['C'][k].get('xg',0);t=[[f(B[i])-f(A[i]) for i in I] for f in(lambda g:sum(g['tore']),lambda g:g['tore'][0]-g['tore'][1],lambda g:xg(g,0)+xg(g,1),lambda g:xg(g,0)-xg(g,1))]
        for a,c in zip(T,t): a+=c
        print('   Tore gesamt %+.2f ± %.2f | Tordifferenz %+.2f ± %.2f | Chancenwert gesamt %+.2f ± %.2f | Chancenwert-Differenz %+.2f ± %.2f'%sum((ms(c) for c in t),()))
    print('ALLE: Tore gesamt %+.2f ± %.2f | Tordifferenz %+.2f ± %.2f | Chancenwert gesamt %+.2f ± %.2f | Chancenwert-Differenz %+.2f ± %.2f'%sum((ms(c) for c in T),()))
