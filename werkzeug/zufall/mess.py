import json,glob,sys,math
from collections import Counter
# Merkmale wie Lames 2018; Abstände und Zeitfenster hier selbst gewählt, weil die Definitionen nicht frei lesbar sind
ECHT={'Abwehr legt vor':22.5,'Fernschuss':13.1,'Abpraller':9.5,'Pfosten/Latte':5.2,'abgefälscht':4.8,'Torwart dran':2.5,'mind. eins':47.0}
def merk(t):
    K=t['K']; me=t['team']; r=set()
    S=[i for i,k in enumerate(K) if k['art'] in('shot','header') and k.get('team')==me]
    if t['og']: r.add('Abwehr legt vor')
    if not S: return r,None
    i=S[-1]; s=K[i]; nach=K[i+1:]; vor=[k for k in K[:i] if s['t']-k['t']<=3]
    if any(k['art'] in('block','deflected') for k in nach): r.add('abgefälscht')
    if any(k['art'] in('post','bar') for k in nach): r.add('Pfosten/Latte')
    if any(k['art']=='save' or (k['art']=='ball' and k.get('gk') and k.get('team')!=me) for k in nach): r.add('Torwart dran')
    d=math.hypot(t['hl']-abs(s['x']),s['z'])
    if s['art']=='shot' and (t['hl']-abs(s['x'])>16.5 or abs(s['z'])>20.16): r.add('Fernschuss') # außerhalb des Strafraums (Annahme)
    if any(k['art'] in('post','bar','save') or (k['art']=='block') for k in vor) and any(k['art'] in('shot','header') and k.get('team')==me for k in vor): r.add('Abpraller')
    # Der letzte Ball vor der Ballführung des Torschützen kam vom Gegner (ohne dass dieser ihn hatte abspielen wollen: kein Zweikampf)
    B=[k for k in K[:i] if k['art']=='ball' and k.get('id')!=s.get('id')]
    if B and B[-1].get('team')==1-me and B[-1]['a'] in('pass','header','block','dribble','tackle','save') and s['t']-B[-1]['t']<=4: r.add('Abwehr legt vor')
    return r,d
for tag in sys.argv[1:]:
    G=[g for f in glob.glob(tag+'_*.json') for g in json.load(open(f))]; T=[t for g in G for t in g['tore']]; n=len(T); C=Counter(); D=[]
    for t in T:
        r,d=merk(t); C.update(r); C['mind. eins']+=bool(r); D+= [d] if d else []
    N=len(G); print(f"{tag}: {N} Spiele, {n} Tore ({n/N:.2f}), je Spiel Schüsse {sum(g['schuss'] for g in G)/N:.1f}, Blocks {sum(g['block'] for g in G)/N:.1f}, Paraden {sum(g['save'] for g in G)/N:.1f}, gestreift {sum(g.get('streif',0) for g in G)/N:.2f}, Pfosten/Latte {sum(g['post'] for g in G)/N:.2f}")
    for k,e in ECHT.items(): p=C[k]/n; print(f"   {k:16s} {100*p:5.1f} ± {196*math.sqrt(p*(1-p)/n):.1f} %   echt {e}")
    D.sort(); print('   Schussweite der Tore: Mitte',round(D[len(D)//2],1),'m, ab 16,5 m',round(100*sum(d>=16.5 for d in D)/n,1),'%, ab 20 m',round(100*sum(d>=20 for d in D)/n,1),'%, ab 25 m',round(100*sum(d>=25 for d in D)/n,1),'%'); T=[sum(g['score']) for g in G]; print('   0-1',round(100*sum(x<2 for x in T)/N),'5+',round(100*sum(x>4 for x in T)/N,1),'knapp',round(100*sum(abs(g['score'][0]-g['score'][1])<2 for g in G)/N))
