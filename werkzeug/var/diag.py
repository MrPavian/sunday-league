import json,glob
G=[g for f in sorted(glob.glob('d_*.json')) for g in json.load(open(f))]; n=len(G); T=[t for g in G for t in g['goals']]; nc=[x for g in G for x in g['nc']]
print(n,'Spiele, Tore je Spiel',len(T)/n,'Elfer',sum(g['pen'] for g in G)/n,'Rot',sum(g['red'] for g in G)/n,'Fouls',sum(g['foul'] for g in G)/n)
print('Abseits übersehen',sum(len(g['miss']) for g in G),'davon Tor danach',[round(t['abs'],1) for t in T if t['abs'] is not None])
m=[t['mar'] for t in T if t.get('mar') is not None]; print('Tore mit Vorlage',len(m),'Schütze höchstens 1 m vor/hinter der Linie',sum(abs(x)<=1 for x in m),'≤0,5',sum(abs(x)<=.5 for x in m), sorted(round(x,2) for x in m if abs(x)<=1))
print('nicht gesehen',len(nc),'im Strafraum',sum(x['pen'] for x in nc),'Notbremse',sum(x['dogso'] for x in nc),'beides',sum(x['pen'] and x['dogso'] for x in nc),'grob >0,2',sum(x['serious']>0.2 for x in nc))
print('Strafraum-Arten',{k:sum(x['pen'] and x['kind']==k for x in nc) for k in set(x['kind'] for x in nc)})
print('Tor nach eigenem ungesehenem Foul (s)',sorted(round(t['foul'],1) for t in T if t['foul'] is not None and t['foul']<20))
