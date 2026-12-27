import json,glob,sys
from collections import Counter
for v in sys.argv[1:]:
    n=0;R=[];F=[];T=[]
    for f in sorted(glob.glob(v+'_?.json')):
        d=json.load(open(f)); n+=d['n']; R+=d['rows']; F+=d.get('flags',[]); T+=d.get('tore',[])
    K=[r for r in R if r.get('mar') is not None]
    print(v,n,'Abseits',round(len(R)/n,2),'übersehen',round(sum(r['miss'] for r in R)/len(R),3),'klar (>1,5 m) übersehen',sum(r['miss'] and r['mar']>1.5 for r in K),'von',sum(r['mar']>1.5 for r in K),'knapp',sum(r['miss'] and r['mar']<=1.5 for r in K),'von',sum(r['mar']<=1.5 for r in K),'Tore danach',sum(r['goal']>0 for r in R),'Fahnen',Counter((f['art'],f['elf']) for f in F),'Tore',round(sum(map(sum,T))/n,2) if T else '')
