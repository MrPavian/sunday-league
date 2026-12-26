import json,glob,sys
def show(t,G,f):
    R=[r for g in G for r in g];n=len(G)
    for a,b in((35,60),(16.5,35)):
        v=[r for r in R if a<=r[0]<b and r[1]>20.16]
        if v: m=lambda j:sum(map(j,v))/len(v);print(f'{t:6} Lauf außen {a}–{b} m: {len(v)/n*f:5.1f} je Spiel, Dauer {m(lambda r:r[4]):.1f} s, nach vorn {m(lambda r:r[0]-r[2]):+.1f} m, nach innen {m(lambda r:r[1]-r[3]):+.1f} m, endet außen {100*m(lambda r:r[3]>20.16):.0f} %')
show('echt',[json.load(open(f)) for f in glob.glob('ca/*.json')],80/171)
for v in sys.argv[1:]: show(v,[g for f in glob.glob(f'l_{v}_[0-3].json') for g in json.load(open(f))],1)
