import json,glob,collections
N='/tmp/claude-0/s/856900208832/scratchpad/messen/kunst/'; G=collections.defaultdict(dict)
for f in glob.glob(N+'aus/*.jsonl')+glob.glob(N+'teil/*.jsonl'):
    for l in open(f): d=json.loads(l); G[(d['liga'],d['spiel'])][d['boden']]=d
for b in ('artificial','nurrollen','ohnerollen','rollenhalb','rollen21'):
    for L in (3,4,6,0):
        P=[g for (l,_),g in G.items() if (L==0 or l==L) and b in g and 'grass' in g]; n=len(P)
        if n<2: continue
        t=lambda x:x['h']+x['a']; d=[t(g[b])-t(g['grass']) for g in P]; m=sum(d)/n; s=(sum((x-m)**2 for x in d)/(n-1)/n)**.5
        k=lambda y,q:sum(q(t(g[y])) for g in P)*100/n
        print(b,'alle' if L==0 else L,n,f'Tore {sum(t(g[b]) for g in P)/n:.2f} gegen Rasen {m:+.2f} ± {s:.2f} | 0-1 {k(b,lambda x:x<2):.0f}% ({k("grass",lambda x:x<2):.0f}%) | 5+ {k(b,lambda x:x>4):.0f}% ({k("grass",lambda x:x>4):.0f}%) | Schüsse {sum(g[b]["shot"]-g["grass"]["shot"] for g in P)/n:+.1f} | Aus {sum(g[b]["out"]-g["grass"]["out"] for g in P)/n:+.1f}')
