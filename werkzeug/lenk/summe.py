# summe.py <Ordner>…: Differenz je Fassung über alle Plätze zusammen
import json,glob,sys,collections
d=collections.defaultdict(dict)
for o in sys.argv[1:]:
    for f in glob.glob(o+'/*.json'):
        for r in json.load(open(f)): d[r[1]][(o,r[0])]=r
for v in sorted(d,key=lambda x:(x!='ohne',x)):
    k=sorted(set(d[v])&set(d['ohne'])); n=len(k)
    out=[]
    for name,g in (('Differenz',lambda r:r[2]-r[3]),('Tore',lambda r:r[2]),('Gegentore',lambda r:r[3]),('Gegnerschüsse',lambda r:r[5])):
        q=[g(d[v][x])-g(d['ohne'][x]) for x in k]; mu=sum(q)/n; se=(sum((x-mu)**2 for x in q)/(n-1)/n)**.5; out.append(f"{name} {mu:+.2f} ± {se:.2f}")
    R=lambda t:sum(x[6] for x in t)/sum(x[7] for x in t); a=[d[v][x] for x in k]; o=[d['ohne'][x] for x in k]; ra,ro=R(a),R(o); ma=sum(x[7] for x in a)/n; mo=sum(x[7] for x in o)/n
    q=[(x[6]-ra*x[7])/ma-(y[6]-ro*y[7])/mo for x,y in zip(a,o)]; se=(sum(x*x for x in q)/(n-1)/n)**.5  # Verhältnisschätzer, gepaart
    out.append(f"außen {100*(ra-ro):+.1f} ± {100*se:.1f} Punkte")
    print(f"{v:10} [{n}] "+' · '.join(out)+f"")
