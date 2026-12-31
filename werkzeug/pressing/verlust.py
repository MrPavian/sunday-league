# verlust.py <Name> [gewinner]: (mit gewinner: nach der Spielweise dessen, der den Ball gewinnt)
# Ballverluste je Spielweise nach Zone (x vom eigenen Tor): Lage im Augenblick des Verlusts und was der Gegner daraus macht
import json,glob,sys,collections
ST=['ausgewogen','offensiv','kurzpass','pressing','fluegel','konter','mauern'];n=sys.argv[1];Z=collections.defaultdict(collections.Counter);N=collections.Counter()
for f in glob.glob(f's/{n}-*.json'):
    s=f.split('-',1)[1].rsplit('_',2)[0]
    for g in json.load(open(f)):
        N[s]+=1;N[g['geg']]+=1;B={round(p['t0'],3):p for p in g['P']}
        for v in g['V']:
            st=s if (v['team']==0)!=(len(sys.argv)>2) else g['geg'];z='eig' if v['x']<35 else 'mit' if v['x']<70 else 'vorn';c=Z[st,z];c['n']+=1
            for k in('hinten','vorn','kette','nah0'): c[k]+=v[k]
            if len(v['near'])>2: c['n5']+=1;c['adv1']+=v['adv'][0];c['adv5']+=v['adv'][2];c['near1']+=v['near'][0];c['near5']+=v['near'][2];c['z5']+=v['n10'][2]
            p=B.get(round(v['t0'],3))
            if p: c['p']+=1;c['s']+=p['schuss'] is not None and p['schuss']-p['t0']<=15;c['xg']+=p['xg']
for z,t in(('eig','Verlust im eigenen Drittel'),('mit','Verlust in der Mitte'),('vorn','Verlust vorn')):
    print(f'{t:30}'+''.join(f'{s[:10]:>11}' for s in ST))
    for a,h in(('Verluste je Spiel',lambda c,s:c['n']/N[s]),('eigene hinter dem Ball',lambda c,s:c['hinten']/c['n']),('Gegner vor dem Ball',lambda c,s:c['vorn']/c['n']),('letzte zwei, m vom Tor',lambda c,s:c['kette']/c['n']),('Nächster nach 1 s, m',lambda c,s:c['near1']/c['n5']),('Nächster nach 5 s, m',lambda c,s:c['near5']/c['n5']),('≤ 10 m am Ball nach 5 s',lambda c,s:c['z5']/c['n5']),('Raumgewinn Gegner 5 s, m',lambda c,s:c['adv5']/c['n5']),('Schuss binnen 15 s %',lambda c,s:100*c['s']/c['p']),('Chancenwert je 100',lambda c,s:100*c['xg']/c['p']),('Chancenwert je Spiel',lambda c,s:c['xg']/N[s])): print(f'  {a:28}'+''.join(f'{h(Z[s,z],s):11.2f}' for s in ST))
