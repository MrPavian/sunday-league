# regel.py bau <decide.js>: Zeilennummer an jeden Auftrag hängen (nur Messkopie) | regel.py zeig <Name> <decide.js>
import sys,re,json,glob
from collections import defaultdict
if sys.argv[1]=='bau':
    L=open(sys.argv[2]).read().split('\n')
    for i,l in enumerate(L):
        l=re.sub(r"p\.pending = \{",f"p.lastL = {i+1}, p.pending = {{",l);l=re.sub(r"p\.pending = crossInto\(m, p, oppGoal\)",f"p.lastL = {i+1}, p.pending = crossInto(m, p, oppGoal)",l);L[i]=l
    open(sys.argv[2],'w').write('\n'.join(L));sys.exit()
v,src=sys.argv[2:4];S=open(src).read().split('\n');R=[r for f in glob.glob(f'r_{v}_[0-3].json') for g in json.load(open(f)) for r in g];n=sum(len(json.load(open(f))) for f in glob.glob(f'r_{v}_[0-3].json'))
def name(l):
    if not l: return 'andere Datei / ohne'
    k=l-1
    while k>0 and not S[k].strip().startswith('//'): k-=1
    while k>0 and S[k-1].strip().startswith('//'): k-=1
    return f'{l}: '+S[k].strip()[3:72]
for t,c in(('Mitte 25–40 m',lambda r:25<=r[1]<40 and abs(r[2])<9.15),('Mitte 40–60 m',lambda r:40<=r[1]<60 and abs(r[2])<9.15),('Flügel 16,5–35 m',lambda r:16.5<=r[1]<35 and abs(r[2])>20.16),('Flügel 35–60 m',lambda r:35<=r[1]<60 and abs(r[2])>20.16)):
    V=[r for r in R if c(r)];D=defaultdict(list)
    for r in V: D[r[0]].append(r)
    print(f'{t}: {len(V)/n:.1f} Aktionen je Spiel')
    for l,x in sorted(D.items(),key=lambda k:-len(k[1]))[:9]:
        P=[r for r in x if r[7]=='P'];print(f'   {100*len(x)/len(V):3.0f} %  Schuss {100*(len(x)-len(P))/len(x):3.0f}  → Flügel {100*sum(abs(r[4])>20.16 for r in P)/max(1,len(P)):3.0f} %  vor {sum(r[1]-r[3] for r in P)/max(1,len(P)):+5.1f} m  an {100*sum(r[5] for r in P)/max(1,len(P)):3.0f} %  | {name(l)}')
