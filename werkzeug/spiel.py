# spiel.py <Name A> [<Name B>] [ab=<Start>] [bis=<Start>]: Verteilung je Fassung, gepaarter Unterschied, Tordifferenz je Spielweise
import json,glob,sys,math,re
N=[a for a in sys.argv[1:] if '=' not in a];K=dict(a.split('=') for a in sys.argv[1:] if '=' in a);lo=int(K.get('ab',0));hi=int(K.get('bis',1e9))
def L(v):
    D={}
    for f in glob.glob(f'o/{v}_*_[0-3].json'):
        m=re.fullmatch(rf'o/{re.escape(v)}_(\d+)_(\d)\.json',f)
        if m and lo<=int(m[1])<=hi:
            for k,g in enumerate(json.load(open(f))): D[int(m[1])+int(m[2])+4*k]=g
    return D
def ms(x): m=sum(x)/len(x);return m,math.sqrt(sum((y-m)**2 for y in x)/max(1,len(x)-1)/len(x))
D={v:L(v) for v in N}
F=[('Tore',lambda g:g[0]+g[1],1),('0:0 %',lambda g:g[0]+g[1]==0,100),('0/1 Tor %',lambda g:g[0]+g[1]<=1,100),('Remis %',lambda g:g[0]==g[1],100),('5+ Tore %',lambda g:g[0]+g[1]>=5,100),('Abstand 3+ %',lambda g:abs(g[0]-g[1])>=3,100),('Außenseiter siegt %',lambda g:(g[0]-g[1])*(g[4]-g[5])<0,100),('Pässe',lambda g:g[6],1),('Passquote %',lambda g:g[7]/max(1,g[6]),100),('Schüsse',lambda g:g[8],1),('Chancenwert',lambda g:g[9],1),('Schüsse 4+ Pässe je Spiel',lambda g:g[10],1)]
for v in N: print(v,len(D[v]),'Spiele')
both=sorted(set.intersection(*(set(d) for d in D.values())))
for n,f,s in F:
    o=f'{n:26}'
    for v in N: m,e=ms([s*float(f(D[v][i])) for i in D[v]]);o+=f' {m:7.2f} ± {e:.2f} |'
    if len(N)==2: m,e=ms([s*(float(f(D[N[1]][i]))-float(f(D[N[0]][i]))) for i in both]);o+=f' gepaart {m:+.2f} ± {e:.2f}'
    print(o)
for v in N: s=sum(g[8] for g in D[v].values());print(v,'Anteil Schüsse nach 4+ Pässen %.1f %%'%(100*sum(g[10] for g in D[v].values())/s))
print('Tordifferenz je Spielweise')
for st in ('ausgewogen','offensiv','konter','fluegel','kurzpass','pressing','mauern'):
    def td(v): return {(i,k):g[k]-g[1-k] for i,g in D[v].items() for k in(0,1) if g[2+k]==st and g[3-k]!=st}
    T=[td(v) for v in N];o=f'{st:12} n={len(T[0]):4}'
    for t in T: m,e=ms(list(t.values()));o+=f' {m:+.2f} ± {e:.2f} |'
    if len(N)==2: q=[T[1][k]-T[0][k] for k in T[0] if k in T[1]];m,e=ms(q);o+=f' gepaart {m:+.2f} ± {e:.2f}'
    print(o)
