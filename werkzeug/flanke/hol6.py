# hol6.py: Abwehrblock echt, nur Bilder mit breiter Sicht: Sichtfeld deckt in der Tiefe zwischen Ball und Strafraum mindestens |z| ≤ 27 m.
# [x Ball, z Ball, [[x,z] Verteidiger ohne Torwart]]
import json,os
exec(open('hol.py').read().split("os.makedirs")[0])
os.makedirs('br',exist_ok=True)
def inside(P,x,y):
    c=False;n=len(P)
    for i in range(n):
        (x1,y1),(x2,y2)=P[i],P[i-1]
        if (y1>y)!=(y2>y) and x<(x2-x1)*(y-y1)/(y2-y1)+x1: c=not c
    return c
def one(i):
    f=f'br/{i}.json'
    if os.path.exists(f): return
    try: Z={z['event_uuid']:z for z in get(f'three-sixty/{i}.json')}
    except Exception as e: print(i,e); return
    R=[];tot=0
    for e in get(f'events/{i}.json'):
        if e['period']>2 or e['type']['name']!='Pass' or e['pass'].get('type',{}).get('name','') in('Corner','Free Kick','Throw-in','Goal Kick','Kick Off') or e['id'] not in Z: continue
        x=(120-e['location'][0])*.875;z=(e['location'][1]-40)*.85
        if not 25<=x<60: continue
        tot+=1;v=Z[e['id']]['visible_area'];P=list(zip(v[::2],v[1::2]))
        deep=max(6,x-24)
        if not all(inside(P,120-d/.875,40+s*27/.85) for d in(x-2,(x+deep)/2,deep) for s in(-1,1)): continue
        R.append([round(x,1),round(z,1),[[round((120-p['location'][0])*.875,1),round((p['location'][1]-40)*.85,1)] for p in Z[e['id']]['freeze_frame'] if not p['teammate'] and not p['keeper']]])
    json.dump([tot,R],open(f,'w'))
with ThreadPoolExecutor(4) as x: list(x.map(one,ids[:32]+ids[40:72]))
