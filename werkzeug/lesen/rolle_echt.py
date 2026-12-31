# Stellung je Position beim eigenen Ballbesitz: Ball mittlere Zone und mittlerer Streifen (|z| < 11,33), ab 3 s Ballbesitz
import json,glob,collections
import numpy as np
W='/tmp/claude-0/s/856900208832/scratchpad/sk/';R=collections.defaultdict(list)
G={'LB':'Außenverteidiger','RB':'Außenverteidiger','LWB':'Außenverteidiger','RWB':'Außenverteidiger','LCB':'Innenverteidiger','RCB':'Innenverteidiger','CB':'Innenverteidiger','LM':'Außen vorn','RM':'Außen vorn','LW':'Außen vorn','RW':'Außen vorn','LF':'Außen vorn','RF':'Außen vorn','DM':'Zentrale','LDM':'Zentrale','RDM':'Zentrale','CM':'Zentrale','LCM':'Zentrale','RCM':'Zentrale','AM':'Zentrale vorn','LAM':'Zentrale vorn','RAM':'Zentrale vorn','CF':'Stürmer'}
for f in glob.glob(W+'e_*.json'):
    I=f.split('_')[-1][:-5];P={p['id']:G.get(p['player_role']['acronym'],p['player_role']['acronym']) for p in json.load(open(W+I+'_m.json'))['players']};g=json.load(open(f));h=g['halb']
    for s in g['S']:
        for q in s['r'][3:]:
            if q[1] is None or not -h/3<q[1]<h/3 or abs(q[2])>11.33: continue
            for i,x,z,e in q[3]: R[P[i]].append((x-q[1],abs(z),x+h))
for k,v in sorted(R.items(),key=lambda t:np.median([a[0] for a in t[1]])): v=np.array(v);print(f'echt  {k:18} {np.median(v[:,0]):+5.0f} m zum Ball, {np.median(v[:,1]):4.0f} m neben der Mitte ({100*(v[:,1]>20.16).mean():.0f} % ganz außen), {100*(v[:,0]>2).mean():.0f} % vor dem Ball ({len(v)})')
