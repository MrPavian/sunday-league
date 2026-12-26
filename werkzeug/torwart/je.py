# je.py <Name> …: je Spiel Tore, Fußtore, Kopfballtore, Ecken, Schüsse, Kopfbälle; gepaart gegen den ersten Namen
import json,glob,math,sys
def L(v):
    M={r[0]:[r[1]+r[2],0,0,r[3],0,0,0] for f in glob.glob(f'{v}_*.spiele') for r in json.load(open(f))}
    for f in glob.glob(f'{v}_*[0-3].json'):
        for r in json.load(open(f)):
            m=M[r[8]];h=r[10];m[5 if h else 4]+=1
            if r[-1]=='Goal': m[2 if h else 1]+=1
            if h and r[-1]!='Other': m[6]+=1
    return M
def ms(x): m=sum(x)/len(x);return m,math.sqrt(sum((y-m)**2 for y in x)/max(1,len(x)-1)/len(x))
A=None
for v in sys.argv[1:]:
    M=L(v);A=A or M;K=[k for k in M if k in A];o=f'{v:12} n={len(M):4}'
    for i,n in enumerate(('Tore','Fuß','Kopf','Ecken','Schüsse','Kopfbälle','davon aufs Tor')):
        m,e=ms([M[k][i] for k in M]);d,f=ms([M[k][i]-A[k][i] for k in K]);o+=f' | {n} {m:.2f}'+(f' ({d:+.2f} ± {f:.2f})' if M is not A else f' ± {e:.2f}')
    print(o)
