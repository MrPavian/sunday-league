# Verteilung der Tore je Variante: vert.py <Ordner> <Variante…>
import json,sys,glob,collections
for v in sys.argv[2:]:
    t=[z['tore'] for f in sorted(glob.glob(f'{sys.argv[1]}/{glob.escape(v)}-[0-9]*.json')) for z in json.load(open(f))]
    n=len(t); m=sum(t)/n; sd=(sum((x-m)**2 for x in t)/n)**.5
    print(f"{v:28} n={n} Tore {m:.2f} ±{sd/n**.5:.2f} | 0: {100*sum(x==0 for x in t)/n:.0f} % · 1–2: {100*sum(1<=x<=2 for x in t)/n:.0f} % · 3–4: {100*sum(3<=x<=4 for x in t)/n:.0f} % · 5+: {100*sum(x>=5 for x in t)/n:.0f} %")
