# abs.py <Name>…: Stärke je Spielweise absolut (Tore und xG Mannschaft 0 minus Gegner, dazu als Gegner gespiegelt), gemeinsame Spiele
import json,glob,sys,collections,math
W='/tmp/claude-0/s/856900208832/scratchpad/pr/s/';D={}
for n in sys.argv[1:]:
    D[n]={}
    for f in glob.glob(W+n+'-*.json'):
        k=f.split('/')[-1][len(n)+1:-5]
        for g in json.load(open(f)): D[n][k,g['i']]=(k.split('_')[0],g['geg'],g['tore'][0]-g['tore'][1],g['C'][0].get('xg',0)-g['C'][1].get('xg',0))
K=set.intersection(*[set(d) for d in D.values()]);print(len(K),'Spiele')
for n in D:
    T=collections.defaultdict(list)
    for k in K: a,b,t,x=D[n][k];T[a].append((t,x));T[b].append((-t,-x))
    se=lambda v:(sum((x-sum(v)/len(v))**2 for x in v)/len(v)/len(v))**.5
    print(f'{n:5}',' | '.join(f"{s} {sum(t for t,_ in v)/len(v):+.2f}±{se([t for t,_ in v]):.2f} (xG {sum(x for _,x in v)/len(v):+.2f})" for s,v in sorted(T.items(),key=lambda q:-sum(x for _,x in q[1])/len(q[1]))))
