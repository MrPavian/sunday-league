# hol2.py: alle Freistöße (Ort, Ziel, Höhe, Schuss) und Fouls derselben 120 Spiele
import json,os
exec(open('hol.py').read().split("os.makedirs")[0])
os.makedirs('fk',exist_ok=True)
def one(i):
    f=f'fk/{i}.json'
    if os.path.exists(f): return
    R=[];fo=0
    for e in get(f'events/{i}.json'):
        if e['period']>2: continue
        if e['type']['name']=='Foul Committed': fo+=1
        if e['type']['name']=='Pass' and e['pass'].get('type',{}).get('name')=='Free Kick': R.append([e['location'],e['pass']['end_location'],e['pass']['height']['name'],'P'])
        if e['type']['name']=='Shot' and e['shot']['type']['name']=='Free Kick': R.append([e['location'],e['shot']['end_location'][:2],'','S'])
    json.dump([fo,R],open(f,'w'))
with ThreadPoolExecutor(3) as x: list(x.map(one,ids))
import glob
G=[json.load(open(f)) for f in glob.glob('fk/*.json')];n=len(G);k=80/171
print(n,'Spiele, Fouls je Spiel %.1f (auf 80 Ballbesitze %.1f), Freistöße %.1f'%(sum(g[0] for g in G)/n,sum(g[0] for g in G)/n*k,sum(len(g[1]) for g in G)/n))
R=[r for g in G for r in g[1]]
for lo,hi in((0,18),(18,25),(25,35),(35,45),(45,52.5),(52.5,75),(75,105)):
    for t,a,b in(('Mitte',0,14),('Halbfeld',14,34.1)):
        v=[r for r in R if lo<=(120-r[0][0])*.875<hi and a<=abs(r[0][1]-40)*.85<b]
        if not v: continue
        box=lambda r:r[1][0]>102 and 18<r[1][1]<62
        print(f'  {lo:4}-{hi:4} m vor der Grundlinie, {t:8}: {len(v)/n*k:.2f} je 80 Ballbesitze | Schuss {100*sum(r[3]=="S" for r in v)/len(v):3.0f} % hoch in den Strafraum {100*sum(r[3]=="P" and r[2]!="Ground Pass" and box(r) for r in v)/len(v):3.0f} % flach/kurz {100*sum(r[3]=="P" and not(r[2]!="Ground Pass" and box(r)) for r in v)/len(v):3.0f} %')
