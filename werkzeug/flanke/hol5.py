# hol5.py: echte Läufe mit Ball (Carry ≥ 1 s) ab 60 m vor dem Tor, 28 Spiele wie hol4
import json,os
exec(open('hol.py').read().split("os.makedirs")[0])
os.makedirs('ca',exist_ok=True)
def one(i):
    f=f'ca/{i}.json'
    if os.path.exists(f): return
    R=[]
    for e in get(f'events/{i}.json'):
        if e['type']['name']=='Carry' and e.get('duration',0)>=1 and e['period']<3:
            a,b=e['location'],e['carry']['end_location'];R.append([round((120-a[0])*.875,1),round(abs(a[1]-40)*.85,1),round((120-b[0])*.875,1),round(abs(b[1]-40)*.85,1),round(e['duration'],1)])
    json.dump(R,open(f,'w'))
with ThreadPoolExecutor(4) as x: list(x.map(one,ids[:14]+ids[40:54]))
