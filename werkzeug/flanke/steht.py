import json,glob,sys
v=sys.argv[1];R=[r for f in glob.glob(f's_{v}_*.json') for g in json.load(open(f)) for r in g];q=lambda v:sorted(v)[len(v)//2] if v else 0
print(v,len(R),'Pässe aus der Mitte, 25–60 m vor dem Tor; x = m vor dem eigenen Tor')
for a,b in((40,60),(25,40)):
    for t0,t1 in((0,3),(3,6),(6,10),(10,99)):
        V=[r for r in R if a<=r[0]<b and t0<=r[1]<t1]
        if len(V)<20: continue
        P=lambda ro,j:[p[j] for r in V for p in r[2] if p[0]==ro and p[2] in('zone','mark') and p[6]!=0]
        al=lambda ro:[p[3] for r in V for p in r[2] if p[0]==ro]
        print(f'  Ball {a}–{b} m, {t0}–{t1} s nach Ballgewinn: {100*len(V)/sum(a<=r[0]<b for r in R):3.0f} % der Pässe | hinter dem Ball {sum(sum(p[3]<r[0] for p in r[2]) for r in V)/len(V):.1f}, wenn alle auf Soll {sum(sum((p[5] if p[2] in("zone","mark") else p[3])<r[0] for p in r[2]) for r in V)/len(V):.1f} | Mittelfeld steht {q(P("mid",3)):.0f} soll {q(P("mid",5)):.0f} m, Abwehr {q(P("def",3)):.0f}/{q(P("def",5)):.0f}, Sturm {q(P("fwd",3)):.0f}/{q(P("fwd",5)):.0f}; Ball {q([r[0] for r in V]):.0f} m')
