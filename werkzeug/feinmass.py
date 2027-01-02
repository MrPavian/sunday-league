# Feinaufteilung der größten Blöcke: python3 -I feinmass.py <Stand.json>
import json,sys,collections
S=lambda v: len(json.dumps(v,ensure_ascii=False,separators=(',',':')))
K=lambda n: round(n/1024,1)
c=json.load(open(sys.argv[1]))
def rows(name,lst):
    a=collections.Counter()
    for r in lst:
        if isinstance(r,dict):
            for k,v in r.items(): a[k]+=S(v)+len(k)+4
    print(f'{name}: {len(lst)} Einträge, {K(sum(a.values()))} KB:',', '.join(f'{k} {K(v)}' for k,v in a.most_common(14)))
rows('players',list(c['players'].values()))
rows('reviews',c.get('reviews',[]))
rows('leagues',[x for l in (c['leagues'].values() if isinstance(c['leagues'],dict) else c['leagues']) for x in (l if isinstance(l,list) else l.get('clubs',[l]))])
rows('history',c.get('history',[])); rows('pastClubs',c.get('pastClubs',[]))
rows('custom',c['custom'] if isinstance(c.get('custom'),list) else list((c.get('custom') or {}).values()))
rows('outside',c['outside'] if isinstance(c.get('outside'),list) else list((c.get('outside') or {}).values()))
m=c.get('meetings',{}); print('meetings',len(m),sum(map(len,m.values())),'Spiele, die vollsten',sorted(map(len,m.values()))[-5:])
cl={x['id'] for x in c['clubs']}
pl=c['players']; own=[i for x in c['clubs'] for i in x['squad']]; print('Spielerakten',len(pl),'in der Liga',len(own),'ohne Verein',len([k for k in pl if int(k) not in set(own)]))
print('Beispielakte',json.dumps(list(pl.values())[5],ensure_ascii=False)[:700])
print('Chronik',len(c['saga']['chronicle']),K(S(c['saga']['chronicle'])))
