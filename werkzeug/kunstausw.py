import json,glob,sys,collections,math
G=collections.defaultdict(dict)
for f in glob.glob(sys.argv[1]+'/*.jsonl'):
    for l in open(f):
        d=json.loads(l); G[(d['liga'],d['spiel'])][d['boden']]=d
for L in (3,4,6):
    P=[g for (l,_),g in G.items() if l==L and len(g)==2]
    if not P: continue
    n=len(P)
    for b in ('grass','artificial'):
        T=[g[b]['h']+g[b]['a'] for g in P]; print(L,b,n,'Tore %.2f'%(sum(T)/n),'0-1 Tore %.0f%%'%(100*sum(t<2 for t in T)/n),'5+ %.0f%%'%(100*sum(t>4 for t in T)/n),'H/U/A '+'/'.join('%.0f'%(100*sum(c(g[b]['h'],g[b]['a']) for g in P)/n) for c in (lambda h,a:h>a,lambda h,a:h==a,lambda h,a:h<a)),*('%s %.1f'%(k,sum(g[b][k] for g in P)/n) for k in ('shot','pass','out','injury')))
    d=[g['artificial']['h']+g['artificial']['a']-g['grass']['h']-g['grass']['a'] for g in P]; m=sum(d)/n; print('   Unterschied Tore %+.2f ± %.2f'%(m,math.sqrt(sum((x-m)**2 for x in d)/max(1,n-1)/n)))
