import json,sys,collections
T=collections.defaultdict(collections.Counter);sp=0
for f in sys.argv[1:]:
    d=json.load(open(f));sp+=d.pop('sp')
    for k,v in d.items(): T[k].update(v)
S=lambda c:sum(c.values())
print(sp,'Spiele. Raumgewinn Mittelzone:',', '.join(f"{k} {v/S(T['m'])*100:.0f} % ({v/T['t'][k]:.1f} m/s, {T['t'][k]/S(T['t'])*100:.0f} % der Zeit)" for k,v in T['m'].most_common()))
print('Eintritte letztes Drittel:',', '.join(f"{k} {100*v/S(T['ein']):.0f} %" for k,v in T['ein'].most_common(10)))
for a in('Mitte','halb','außen'): q={k:v for k,v in T['pass'].items() if k.startswith(a+'>')};print(f"Pässe aus {a} ({sum(q.values())/sp:.0f} je Spiel):",', '.join(f"{k.split('>')[1]} {100*v/sum(q.values()):.0f} %" for k,v in sorted(q.items(),key=lambda t:-t[1])))
print('Ballgewinn:',', '.join(f"{k} {100*v/S(T['start']):.0f} %" for k,v in T['start'].most_common()))
