import json,glob,sys
from collections import Counter
v=sys.argv[1];R=[r for f in glob.glob(f'z_{v}_*.json') for g in json.load(open(f)) for r in g];q=lambda v,p=.5:sorted(v)[int(p*len(v))] if v else 0
for ro in('mid','fwd','def'):
    A=[r for r in R if r[0]==ro and r[1]<15]
    for a,b in((0,1),(1,2),(2,4),(4,7),(7,10),(10,15)):
        V=[r for r in A if a<=r[1]<b];W=[r for r in V if r[2]>6]
        if len(W)<30: continue
        print(f'  {ro} {a:2}–{b} s: Rückstand Median {q([r[2] for r in V]):+5.1f} m; > 6 m zurück {100*len(W)/len(V):3.0f} %, deren Tempo zum Tor {q([r[7] for r in W],.25):.1f}/{q([r[7] for r in W]):.1f}/{q([r[7] for r in W],.75):.1f} m/s, Kraft {q([r[5] for r in W]):.2f}, unter 0,35: {100*sum(r[5]<=.35 for r in W)/len(W):.0f} %; Auftrag '+', '.join(f'{k} {100*c/len(W):.0f}' for k,c in Counter(r[6] for r in W).most_common(3)))
