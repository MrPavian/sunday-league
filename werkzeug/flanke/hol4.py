# hol4.py: Standbilder (StatsBomb 360, WM 2022 und EM 2024, je 14 Spiele) bei Pässen aus dem Spiel 16,5–60 m vor dem Tor:
# [x0,z0,x1,z1,angekommen,[Mitspieler [x,z]…],[Gegner [x,z,Torwart]…]]
import json,os
exec(open('hol.py').read().split("os.makedirs")[0])
os.makedirs('sb',exist_ok=True)
def one(i):
    f=f'sb/{i}.json'
    if os.path.exists(f): return
    try: Z={z['event_uuid']:z['freeze_frame'] for z in get(f'three-sixty/{i}.json')}
    except Exception as e: print(i,e); return
    R=[];c=lambda l:[round((120-l[0])*.875,1),round((l[1]-40)*.85,1)]
    for e in get(f'events/{i}.json'):
        if e['period']>2 or e['type']['name']!='Pass' or e['pass'].get('type',{}).get('name','') in('Corner','Free Kick','Throw-in','Goal Kick','Kick Off') or e['id'] not in Z: continue
        a=c(e['location'])
        if not 16.5<a[0]<60: continue
        R.append([*a,*c(e['pass']['end_location']),int(not e['pass'].get('outcome')),[c(p['location']) for p in Z[e['id']] if p['teammate'] and not p['actor'] and not p['keeper']],[[*c(p['location']),int(p['keeper'])] for p in Z[e['id']] if not p['teammate']]])
    json.dump(R,open(f,'w'))
with ThreadPoolExecutor(4) as x: list(x.map(one,ids[:14]+ids[40:54]))
print(len(os.listdir('sb')))
