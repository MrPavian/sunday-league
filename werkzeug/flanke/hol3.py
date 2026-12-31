# hol3.py: Ballaktionen im Angriffsdrittel (ab 35 m vor der Grundlinie) derselben 120 Spiele: [Art, x0, z0, x1, z1, angekommen, Gegnerdruck, Sekunde, Ballbesitz]
import json,os
exec(open('hol.py').read().split("os.makedirs")[0])
os.makedirs('dr',exist_ok=True)
def one(i):
    f=f'dr/{i}.json'
    if os.path.exists(f): return
    R=[]
    for e in get(f'events/{i}.json'):
        if e['period']>2: continue
        t=e['type']['name']
        if t not in('Pass','Carry','Shot','Dribble','Dispossessed','Miscontrol'): continue
        x0,z0=(120-e['location'][0])*.875,(e['location'][1]-40)*.85
        en=e.get('pass',{}).get('end_location') or e.get('carry',{}).get('end_location') or e['location'];x1,z1=(120-en[0])*.875,(en[1]-40)*.85
        if x0>35 and x1>35: continue
        ok=0 if t in('Dispossessed','Miscontrol') or (t=='Pass' and e['pass'].get('outcome')) or (t=='Dribble' and e['dribble']['outcome']['name']!='Complete') else 1
        a=e.get('pass',{}).get('type',{}).get('name','');R.append([t,round(x0,1),round(z0,1),round(x1,1),round(z1,1),ok,int(e.get('under_pressure',False)),e['minute']*60+e['second'],e['possession'],a,int(bool(e.get('pass',{}).get('cross')))])
    json.dump(R,open(f,'w'))
with ThreadPoolExecutor(3) as x: list(x.map(one,ids))
print('ok')
