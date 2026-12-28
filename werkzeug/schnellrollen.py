# schnellrollen.py <Ordner>: Wer trifft, legt auf, wird eingewechselt? (aus liga-*.jsonl)
import json,sys,glob,math
from collections import defaultdict
D=sys.argv[1]
sh=defaultdict(int); q=[defaultdict(lambda:[0,0.0]) for _ in range(2)]; roles=defaultdict(int); ng=na=0
for f in glob.glob(D+'/liga-*.jsonl'):
    for x in open(f):
        if not x.strip().endswith('}'): continue
        g=json.loads(x)
        for t in (0,1):
            ps=[p for p in g['p'] if p[-1]==t and p[0]!='gk']
            for r in ('def','mid','fwd'):
                grp=[p for p in ps if p[0]==r and p[2]>.5]
                if len(grp)<2: continue
                m=sum(p[1] for p in grp)/len(grp)
                for p in grp:
                    b=max(-3,min(3,round((p[1]-m)/8)))
                    for k,i in ((0,3),(1,4)): q[k][b][0]+=p[i] or 0; q[k][b][1]+=p[2]
            for p in ps:
                if p[2]<.97: sh[round(p[2]*10)/10]+=1; roles[(p[0],p[2]<.5)]+=1
            ng+=sum(p[3] or 0 for p in ps); na+=sum(p[4] or 0 for p in ps)
print('Vorlagen je Tor',round(na/ng,2)); print('Anteil Spielzeit bei Ein-/Ausgewechselten',dict(sorted(sh.items()))); print(dict(roles))
for k,n in ((0,'Tore'),(1,'Vorlagen')): print(n,'je Spiel nach Abstand zum Schnitt der Position (Stufen von 8 Punkten):',{b*8:round(v[0]/v[1],3) for b,v in sorted(q[k].items())})
