# holen.py <Teil von 6>: StatsBomb Open Data, Premier League 2015/16 (competition 2, season 27), jedes 2. Spiel; je Spiel nur die nötigen Felder nach sb/<id>.json
import json,sys,os,urllib.request,time
B='https://raw.githubusercontent.com/statsbomb/open-data/master/data/'
def get(u):
    for k in range(4):
        try: return json.load(urllib.request.urlopen(B+u,timeout=60))
        except Exception as e:
            if k==3: raise
            time.sleep(2**k)
if not os.path.exists('spiele.json'): json.dump(get('matches/2/27.json'),open(f'spiele{sys.argv[1]}.tmp','w'));os.replace(f'spiele{sys.argv[1]}.tmp','spiele.json')
M=sorted(json.load(open('spiele.json')),key=lambda m:(m['match_date'],m['match_id']))
W=[m for i,m in enumerate(M) if i%2==0]
for m in W[int(sys.argv[1])::6]:
    f=f"sb/{m['match_id']}.json"
    if os.path.exists(f): continue
    E=[]
    for e in get(f"events/{m['match_id']}.json"):
        t=e['type']['name'];h,mi,s=e['timestamp'].split(':');ex={}
        for k in ('pass','duel','interception','ball_receipt','shot','foul_committed','ball_recovery','dribble','goalkeeper','clearance'):
            if k in e:
                d=e[k];ex={a:(b['name'] if isinstance(b,dict) and 'name' in b else b) for a,b in d.items() if a in('type','outcome','end_location','height','length','recovery_failure','offensive','cross','statsbomb_xg')}
        E.append([e['period'],int(h)*3600+int(mi)*60+float(s),e['possession'],e['possession_team']['name'],e['team']['name'],t,e.get('location'),e['play_pattern']['name'],bool(e.get('under_pressure')),bool(e.get('counterpress')),ex,e.get('duration',0)])
    json.dump({'home':m['home_team']['home_team_name'],'away':m['away_team']['away_team_name'],'score':[m['home_score'],m['away_score']],'ev':E},open(f+'.tmp','w'));os.replace(f+'.tmp',f)
