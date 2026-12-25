# hol.py: echte Schüsse aufs Tor aus StatsBomb Open Data (WM 2022, EM 2024, Premier League 2015/16 – erste 100 Spiele); nur die Schüsse werden behalten
import json,urllib.request,os,sys
from concurrent.futures import ThreadPoolExecutor
B='https://raw.githubusercontent.com/statsbomb/open-data/master/data/'
def get(p):
    for k in range(4):
        try: return json.load(urllib.request.urlopen(B+p,timeout=60))
        except Exception as e: err=e
    raise err
ids=[]
for c,s,n in((43,106,99),(55,282,99),(2,27,100)): ids+=[m['match_id'] for m in sorted(get(f'matches/{c}/{s}.json'),key=lambda m:m['match_id'])][:n]
os.makedirs('echt',exist_ok=True)
def one(i):
    f=f'echt/{i}.json'
    if os.path.exists(f): return
    R=[]
    for e in get(f'events/{i}.json'):
        if e['type']['name']!='Shot' or e['period']>4: continue
        s=e['shot'];gk=[q['location'] for q in s.get('freeze_frame',[]) if not q['teammate'] and q['position']['name']=='Goalkeeper']
        R.append([e['location'],s['end_location'],s['outcome']['name'],s['type']['name'],s['body_part']['name'],gk[0] if gk else None,e['duration'],s['statsbomb_xg'],sum(1 for q in s.get('freeze_frame',[]) if not q['teammate'])])
    json.dump(R,open(f+'.t','w'));os.rename(f+'.t',f)
with ThreadPoolExecutor(3) as x: list(x.map(one,ids))
print(len(ids),'Spiele')
