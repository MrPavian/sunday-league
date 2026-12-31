# hol.py: Flanken, Ecken und Freistöße in den Strafraum mit erstem Kontakt aus StatsBomb Open Data (WM 2022, EM 2024, Premier League 2015/16)
import json,urllib.request,os
from concurrent.futures import ThreadPoolExecutor
B='https://raw.githubusercontent.com/statsbomb/open-data/master/data/'
def get(p):
    for k in range(4):
        try: return json.load(urllib.request.urlopen(B+p,timeout=60))
        except Exception as e: err=e
    raise err
ids=[]
for c,s,n in((43,106,40),(55,282,40),(2,27,40)): ids+=[m['match_id'] for m in sorted(get(f'matches/{c}/{s}.json'),key=lambda m:m['match_id'])][:n]
os.makedirs('echt',exist_ok=True)
SKIP={'Pressure','Ball Receipt*','Camera On','Camera off','Injury Stoppage','Tactical Shift','Substitution','Player On','Player Off'}
def body(e):
    t=e['type']['name']
    if t=='Shot': return e['shot']['body_part']['name']
    if t=='Pass': return e['pass'].get('body_part',{}).get('name')
    if t=='Clearance': return 'Head' if e.get('clearance',{}).get('head') or e.get('clearance',{}).get('body_part',{}).get('name')=='Head' else 'Foot'
    if t=='Goal Keeper': return e['goalkeeper'].get('type',{}).get('name')
def one(i):
    f=f'echt/{i}.json'
    if os.path.exists(f): return
    E=[e for e in get(f'events/{i}.json') if e['period']<=2];R=[];S=[]
    ts=lambda e:e['minute']*60+e['second']+float('0.'+e['timestamp'].split('.')[1])
    for k,e in enumerate(E):
        if e['type']['name']=='Shot': S.append([e['shot']['body_part']['name'],e['shot']['type']['name'],e['shot']['outcome']['name'],e['location'],e['shot'].get('key_pass_id') and 1,e['play_pattern']['name']])
        if e['type']['name']!='Pass': continue
        p=e['pass'];art=p.get('type',{}).get('name','Open');x,z=p['end_location'];box=x>102 and 18<z<62
        if not (p.get('cross') or (art in('Corner','Free Kick','Throw-in') and box and p['height']['name']!='Ground Pass')): continue
        n=None
        for q in E[k+1:k+12]:
            t=q['type']['name']
            if t in SKIP or (t=='Duel' and q.get('duel',{}).get('type',{}).get('name')=='Aerial Lost'): continue
            n=[t,int(q['team']['id']==e['team']['id']),body(q),q.get('location'),round(ts(q)-ts(e),2),q.get('shot',{}).get('outcome',{}).get('name')];break
        R.append([e['location'],p['end_location'],p['height']['name'],art,p.get('outcome',{}).get('name'),e.get('duration'),n,int(bool(p.get('cross')))])
    json.dump({'poss':max(e['possession'] for e in E),'fl':R,'sh':S},open(f+'.t','w'));os.rename(f+'.t',f)
with ThreadPoolExecutor(3) as x: list(x.map(one,ids))
print(len(ids),'Spiele')
