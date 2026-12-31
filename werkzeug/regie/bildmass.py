import json,sys
T={}
for l in sys.stdin:
    if not l.startswith('{'): print(l.strip()); continue
    r=json.loads(l)
    for k,s in r['S'].items():
        t=T.setdefault((r['platz'],*k.split('|')),{'n':0,'kinds':{},'nach':{}}); t['n']+=r['n']
        for a,b in s.items():
            if a in('kinds','nach'):
                for x,y in b.items(): t[a][x]=t[a].get(x,0)+y
            elif a=='laengste': t[a]=max(t.get(a,0),b)
            else: t[a]=t.get(a,0)+b
for (p,f,a),t in sorted(T.items()):
    n=t['n']; print(f"{p:10} {f:5} {a:12} Ball weg {100*t['weg']/t['spiel']:.2f} % (längste {t['laengste']/30:.1f} s), Rand {100*t['rand']/t['spiel']:.1f} %, näher {100*t['nah']/t['bilder']:.0f} %, je Spiel: Schnitte {t['schnitte']/n:.1f}, Hin und Her {t['pumpen']/n:.1f}", {x:round(y/n,1) for x,y in t['kinds'].items()} if f=='16:9' and a=='Regie' else '', '' if a=='heute' else sorted(((y,x) for x,y in t['nach'].items()),reverse=True)[:4])
