# aus.py <Ordner>…: je Platz und Fassung Tore, Gegentore, Differenz gegen „ohne“ (gepaart, ± Standardfehler), Schüsse, Anteil der Gegnerangriffe über außen
import json,glob,sys,re,collections
for o in sys.argv[1:]:
    d=collections.defaultdict(dict)
    for f in glob.glob(o+'/*.json'):
        for r in json.load(open(f)): d[r[1]][r[0]]=r
    print(o.split('/')[-1])
    for v in sorted(d,key=lambda x:(x!='ohne',x)):
        k=sorted(set(d[v])&set(d['ohne'])); n=len(k)
        if not n: continue
        a=lambda i:sum(d[v][x][i] for x in k)/n
        q=[(d[v][x][2]-d[v][x][3])-(d['ohne'][x][2]-d['ohne'][x][3]) for x in k]; mu=sum(q)/n; se=(sum((x-mu)**2 for x in q)/max(1,n-1)/n)**.5
        print(f"  {v:10} [{n}] {a(2):.2f}:{a(3):.2f} · Differenz {mu:+.2f} ± {se:.2f} · Schüsse {a(4):.1f}:{a(5):.1f} · außen {100*sum(d[v][x][6] for x in k)/max(1,sum(d[v][x][7] for x in k)):.0f} %")
