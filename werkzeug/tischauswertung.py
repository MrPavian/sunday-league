# Frischer Schreibtisch alt gegen neu: python3 tischauswertung.py <Ordner>
import json,glob,sys,os
from collections import defaultdict
D=defaultdict(lambda: defaultdict(list)); err=0
for f in sorted(glob.glob(sys.argv[1]+'/*.json')):
    b,s,l,v=os.path.basename(f)[:-5].split('-'); j=json.load(open(f)); err+=len(j['fehler'])
    for t in j['tisch']: D[v][(t[1])].append(t)
    for r in j['rows']: D['r'+v][r['L']].append(r)
    D['k'+v][b].append(j)
def band(l): return '1' if l==1 else '2-4' if l<=4 else '5-8' if l<=8 else '9-10' if l<=10 else '11-12'
print('Fehler',err)
for v in '01':
    B=defaultdict(list); R=defaultdict(list)
    for l,t in D[v].items(): B[band(l)]+=t; B['alle']+=t
    for l,t in D['r'+v].items(): R[band(l)]+=t; R['alle']+=t
    print('NEU' if v=='1' else 'ALT')
    for k in ['1','2-4','5-8','9-10','11-12','alle']:
        t=B[k]
        if not t: continue
        n=len(t); a=[x[2] for x in t]; tot=sum(a); r=R[k]
        m=lambda q:sum(x[q] for x in r if isinstance(x.get(q),(int,float)))/max(1,len(r))
        print(f"  Liga {k:>5}: Wochen {n:5} Anliegen/Woche {tot/n:.2f} | leer {100*sum(x[2]+x[5]==0 for x in t)/n:3.0f} % | leer u. keine Runde/Presse {100*sum(x[2]+x[5]+x[6]+x[7]==0 for x in t)/n:3.0f} % | doppelt in Saison {100*sum(x[4] for x in t)/max(1,tot):3.0f} % | mit Gedächtnis {100*sum(x[3] for x in t)/max(1,tot):3.0f} % | Rückhalt {m('Rückhalt'):.0f} Stimmung {m('Stimmung'):.2f} KasseWL {m('KasseWL'):.0f} abgewählt {m('abgewählt'):.2f} Kader-Gegner {m('Kader')-m('Gegner'):+.1f} Platz-Saisons {len(r)}")
