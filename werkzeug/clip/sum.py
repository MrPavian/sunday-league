import json,sys,glob
from collections import defaultdict,Counter
A=defaultdict(dict); N={}
for f in sorted(glob.glob(sys.argv[1])):
    r=json.load(open(f)); v=f.split('_',1)[1][:-5][:26]; N[v]=r['samples']
    for k,e in r['S'].items():
        if k.startswith('NAH'): continue
        A[k][v]=(e['n'],e['max'],e['ex'])
want=sys.argv[2].split(',')
for k in sorted(A,key=lambda k:(k.split('|')[0],-sum(x[0] for x in A[k].values()))):
    if k.split('|')[0] not in want: continue
    t=sum(x[0] for x in A[k].values()); mv=max(A[k],key=lambda v:A[k][v][1]); print(f"{k}  n={t} max {100*A[k][mv][1]:.0f} cm | {' '.join(f'{v}:{x[0]}' for v,x in A[k].items())} | {mv}: {A[k][mv][2]}"[:330])
if 'Z' in want:
    for f in sorted(glob.glob(sys.argv[1])):
        r=json.load(open(f)); c=Counter((z[0],z[1],z[2]) for z in r['Z']); print('--',f,'Zuschauer-Befunde',len(r['Z']),'von',r['crowd'])
        for k,v in c.most_common(9): print('    ',v,k,[z[3:] for z in r['Z'] if tuple(z[:3])==k][:3])
