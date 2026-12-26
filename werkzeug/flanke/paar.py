# paar.py <Basis> <Name> …: gepaarter Unterschied aus der Kette (gleiche Spiele)
import json,glob,math,sys
L=lambda v:{g['i']:g for f in glob.glob(f'k_{v}_[0-3].json') for g in json.load(open(f))}
A=L(sys.argv[1])
F={'Tore':lambda g:g['tore'],'Kopfbälle':lambda g:len(g['k']),'Kopftore':lambda g:sum(r[4] for r in g['k']),'Flanken Spiel':lambda g:sum(r[0]=='Spiel' for r in g['f']),'Ecken':lambda g:sum(r[0]=='corner' for r in g['f']),'Ballbesitze':lambda g:g['poss']}
for v in sys.argv[2:]:
    B=L(v);K=[i for i in B if i in A];o=[]
    for k,f in F.items():
        x=[f(B[i])-f(A[i]) for i in K];m=sum(x)/len(x);o.append(f'{k} {sum(f(B[i]) for i in K)/len(K):.2f} ({m:+.2f} ± {math.sqrt(sum((y-m)**2 for y in x)/len(x)/(len(x)-1)):.2f})')
    print(f'{v:8} {len(K)} Spiele | '+' | '.join(o))
