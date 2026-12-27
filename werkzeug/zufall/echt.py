import json,sys,os,re
from collections import defaultdict
d=sys.argv[1]; L=defaultdict(list)
for f in sorted(os.listdir(d)):
    if not re.fullmatch(r'(de|en)\.\d_\d{4}-\d\d\.json',f): continue
    J=json.load(open(os.path.join(d,f))); M=J.get('matches') or [m for r in J.get('rounds',[]) for m in r.get('matches',[])]
    for m in M:
        s=m.get('score'); s=s.get('ft') if isinstance(s,dict) else [m.get('score1'),m.get('score2')]
        if s and len(s)==2 and all(isinstance(v,int) for v in s): L[f.split('_')[0]].append(tuple(s))
L['alle']=[x for k in list(L) for x in L[k]]
for k,S in L.items():
    n=len(S); D=[abs(a-b) for a,b in S]; T=[a+b for a,b in S]; p=lambda c:100*sum(c)/n
    print(f"{k:5s} {n:6d} Spiele  Tore {sum(T)/n:.2f}  0-1 {p(t<2 for t in T):.1f}  5+ {p(t>4 for t in T):.1f}  Remis {p(x==0 for x in D):.1f}  knapp {p(x<2 for x in D):.1f}  Abstand 2 {p(x==2 for x in D):.1f}  3+ {p(x>2 for x in D):.1f}")
