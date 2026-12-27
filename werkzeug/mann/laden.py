# laden.py <id>…: SkillCorner-Laufdaten auf 1 Hz verdichten -> e_<id>.json. Je Ballbesitz (Spielphasen derselben Mannschaft ohne Lücke) Zeilen
# [t, bx, bz, [[id,x,z,erkannt]… Angreifer], [[…] Verteidiger]], Angriff immer nach +x, ohne Torhüter. Große Datei wird danach gelöscht.
import csv,json,os,sys,urllib.request
B='SkillCorner/opendata/master/data/matches/'
def hol(u,z):
    if not os.path.exists(z): urllib.request.urlretrieve(u,z)
for I in sys.argv[1:]:
    if os.path.exists(f'e_{I}.json'): continue
    hol(f'https://raw.githubusercontent.com/{B}{I}/{I}_match.json',f'{I}_m.json');hol(f'https://raw.githubusercontent.com/{B}{I}/{I}_phases_of_play.csv',f'{I}_p.csv');hol(f'https://media.githubusercontent.com/media/{B}{I}/{I}_tracking_extrapolated.jsonl',f'{I}_t.jsonl')
    M=json.load(open(f'{I}_m.json'));T=[M['home_team']['id'],M['away_team']['id']];P={p['id']:(T.index(p['team_id']),p['player_role']['acronym']) for p in M['players']}
    S=[]
    for r in csv.DictReader(open(f'{I}_p.csv')):
        a,b,k=int(r['frame_start']),int(r['frame_end']),T.index(int(r['team_in_possession_id']));side=1 if r['attacking_side']=='left_to_right' else -1
        if S and S[-1][2]==k and a-S[-1][1]<=2 and S[-1][3]==side: S[-1][1]=b
        else: S.append([a,b,k,side])
    want={}
    for n,(a,b,k,s) in enumerate(S):
        for f in range(a,b+1,10): want.setdefault(f,[]).append(n)
    rows=[[] for _ in S]
    for l in open(f'{I}_t.jsonl'):
        f=int(l[10:l.index(',')])
        if f not in want: continue
        d=json.loads(l)
        for n in want[f]:
            a,b,k,s=S[n];A=[];D=[]
            for q in d['player_data']:
                t,r=P[q['player_id']]
                if r=='GK': continue
                (A if t==k else D).append([q['player_id'],round(q['x']*s,2),round(q['y']*s,2),int(q['is_detected'])])
            bd=d['ball_data'];rows[n].append([f/10,None if bd['x'] is None else round(bd['x']*s,2),None if bd['y'] is None else round(bd['y']*s,2),A,D])
    json.dump({'teams':[M['home_team']['short_name'],M['away_team']['short_name']],'halb':M['pitch_length']/2,'S':[{'att':S[n][2],'r':rows[n]} for n in range(len(S)) if len(rows[n])>3]},open(f'e_{I}.json','w'))
    os.remove(f'{I}_t.jsonl');print(I,len(S),'Ballbesitze',sum(len(r) for r in rows),'Zeilen')
