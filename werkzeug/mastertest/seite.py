import json,glob,os
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'seite')
for p in ['parkplatz','hinterhof','park','halle','ascheplatz','rasenplatz','sportplatz','grossfeld','grossfeld_tribuene']:
  g=[x for f in glob.glob(f'{D}/{p}-*.json') for x in json.load(open(f))]
  if not g: continue
  v=[(a+b)/2 for a,b,_ in g]; m=sum(v)/len(v); s=(sum((x-m)**2 for x in v)/(len(v)-1)/len(v))**.5
  print(p.ljust(12),f'{len(v)} Paare  Seite 0 minus Seite 1: {m:+.3f} ± {s:.3f} ({m/s:+.1f} SE)  Tore {sum(x[2] for x in g)/len(g):.2f}')
