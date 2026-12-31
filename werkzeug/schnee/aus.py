# aus.py <Ordner> [Grund]: Mittel je Variante und gepaarte Differenz zu „ohne“ in Standardfehlern
import json,glob,sys,re,collections
o=sys.argv[1]; g=sys.argv[2] if len(sys.argv)>2 else 'ohne'; d=collections.defaultdict(dict)
for f in glob.glob(o+'/*.json'):
    v,t=re.match(r'(.*)-(\d+)\.json',f.split('/')[-1]).groups()
    for i,z in enumerate(json.load(open(f))): d[v][(int(t),i)]=z
for v in sorted(d,key=lambda x:(x!=g,x)):
    k=sorted(set(d[v])&set(d[g])); n=len(k); zeile=[]
    for m in d[g][k[0]]:
        a=sum(d[v][x][m] for x in k)/n; q=[d[v][x][m]-d[g][x][m] for x in k]; mu=sum(q)/n; se=(sum((x-mu)**2 for x in q)/(n-1)/n)**.5
        zeile.append(f"{m} {a:.3g}"+('' if v==g else f" ({mu/se if se else 0:+.1f})"))
    print(f"{v} [{n}]: "+' · '.join(zeile))
