import json,glob,sys
from collections import Counter
for tag in sys.argv[1:]:
    G=[g for f in sorted(glob.glob(f'{tag}_*.json')) for g in json.load(open(f))]; n=len(G); S=[g['score'] for g in G]; t=[sum(s) for s in S]
    print(tag,n,'Tore',round(sum(t)/n,3),'0-1 Tor',sum(x<=1 for x in t),'5+',sum(x>=5 for x in t),'knapp',sum(abs(a-b)<=1 for a,b in S),'| Elfer',round(sum(g['pen'] for g in G)/n,3),'Rot',round(sum(g['red'] for g in G)/n,3),'Gelb',round(sum(g['gelb'] for g in G)/n,2),'Fouls',round(sum(g['foul'] for g in G)/n,2),'Abseits',round(sum(g['off'] for g in G)/n,2),'Dauer',round(sum(g['dauer'] for g in G)/n,1),'nicht fertig',sum(g['ende']!='ended' for g in G))
    C=[(g['seed'],c) for g in G for c in g['checks']]
    print('  Prüfungen',len(C),'je Spiel',round(len(C)/n,3),Counter((c['what'],c.get('ok')) for _,c in C),'Dauer',{w:[round(min(x),1),round(sum(x)/len(x),1),round(max(x),1)] for w in ('goal','foul') if (x:=[c['secs'] for _,c in C if c['what']==w])},'Schiri weg',sum(bool(c.get('weg')) for _,c in C))
    for s,c in C[:60]: print('   ',s,c['what'],round(c['t'],1),c.get('ok'),c['after'])
