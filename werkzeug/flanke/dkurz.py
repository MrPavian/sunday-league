# dkurz.py <Name> …: Kurzfassung von drittel.py – wie viel Spiel ist außen, wie viele Flanken?
import json,glob,sys
Q=lambda z:0 if abs(z)<9.15 else 1 if abs(z)<20.16 else 2
def show(t,G,f):
    n=len(G);R=[r for g in G for r in g];al=[r for r in R if r[1]<=35];e=[r for r in R if r[0]=='Pass' and r[1]>35 and r[3]<=35 and r[5]];W=[r for r in al if Q(r[2])==2];P=[r for r in W if r[0]=='Pass']
    s=lambda v,j,k:100*sum(Q(r[j])==k for r in v)/max(1,len(v));print(f'{t:6} {n:3} Sp. | Aktionen {len(al)/n*f:4.0f}: Mitte {s(al,2,0):2.0f} Halbraum {s(al,2,1):2.0f} Flügel {s(al,2,2):2.0f} % | Eintritte {len(e)/n*f:4.1f}, außen {s(e,4,2):2.0f} % | Flügel je Spiel 25–35 m {sum(r[1]>25 for r in W)/n*f:4.1f}, 16–25 m {sum(16.5<r[1]<=25 for r in W)/n*f:4.1f}, <16 m {sum(r[1]<=16.5 for r in W)/n*f:4.1f} | Flanken {sum(r[6] for r in R if r[0]=="Pass")/n*f:.1f} | Pässe außen an {100*sum(r[5] for r in P)/max(1,len(P)):.0f} % | Schüsse {sum(r[0]=="Shot" for r in R)/n*f:.1f}')
E=[[[('Shot' if r[0]=='Shot' else 'Pass' if r[0]=='Pass' else 'Verlust'),*r[1:6],r[10]] for r in json.load(open(f)) if (r[0] in('Pass','Shot','Dispossessed','Miscontrol') or (r[0]=='Dribble' and not r[5])) and r[9] not in('Corner','Free Kick','Throw-in','Goal Kick','Kick Off')] for f in glob.glob('dr/*.json')]
show('echt',E,80/171)
for v in sys.argv[1:]: show(v,[g['r'] for f in glob.glob(f'd_{v}_[0-3].json') for g in json.load(open(f))],1)
