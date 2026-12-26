# teile.py <Basis> <Name> …: gepaart über gemeinsame Spiele ab Start 8000: Chancenwert, Schüsse, Kopfbälle, Kopfballtore, Tore, Ecken (im Ordner w ausführen)
import json,glob,math,re,sys
def L(v):
    D={}
    for f in glob.glob(f'o/{v}_*_[0-3].json'):
        m=re.fullmatch(rf'o/{re.escape(v)}_(\d+)_(\d)\.json',f)
        if m and int(m[1])>=8000:
            for k,g in enumerate(json.load(open(f))): D[int(m[1])+int(m[2])+4*k]=g
    return D
A=L(sys.argv[1]);F=(('Chancenwert',lambda g:g[9]),('Schüsse',lambda g:g[8]),('Kopfbälle',lambda g:g[-3]),('Kopftore',lambda g:g[-2]),('Tore',lambda g:g[0]+g[1]),('Ecken',lambda g:g[-1]),('Ballbes.',lambda g:g[-4]))
for v in sys.argv[2:]:
    B=L(v);K=[i for i in B if i in A and i<int(8192)];o=[]
    for n,f in F: x=[f(B[i])-f(A[i]) for i in K];m=sum(x)/len(x);o.append(f'{n} {m:+.2f} ± {math.sqrt(sum((y-m)**2 for y in x)/len(x)/(len(x)-1)):.2f}')
    print(f'{v:6} {len(K)} | '+' | '.join(o))
