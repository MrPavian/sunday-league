# kette.py <Name> …: Kette Flanke → erster Kontakt → Kopfball, echt (StatsBomb, 120 Spiele, auf 80 Ballbesitze umgerechnet) gegen Spiel
import json,glob,math,sys
from collections import Counter
E=[json.load(open(f)) for f in glob.glob('echt/*.json')];P=sum(g['poss'] for g in E);nE=len(E);k80=80/ (P/nE)
def art(r): return {'Corner':'Ecke','Free Kick':'Freistoß','Throw-in':'Einwurf'}.get(r[3],'Spiel')
def kontakt(r):
    n=r[6]
    if r[4]=='Out' or n is None or n[4]>4: return 'aus/keiner'
    t,at,b=n[0],n[1],n[2]
    if t=='Goal Keeper' or b=='Keeper Arm': return 'Torwart'
    if at: return 'Ang Kopf Schuss' if t=='Shot' and b=='Head' else 'Ang Kopf sonst' if b=='Head' else 'Ang Fuß Schuss' if t=='Shot' else 'Ang Fuß sonst'
    return 'Abw Kopf' if b=='Head' else 'Abw Fuß'
KS=['Ang Kopf Schuss','Ang Kopf sonst','Ang Fuß Schuss','Ang Fuß sonst','Abw Kopf','Abw Fuß','Torwart','aus/keiner']
def zeile(t,L,sp,f=1):
    c=Counter(L);n=max(1,len(L));print(f'  {t:22} {len(L)/sp*f:5.2f} je Spiel | '+'  '.join(f'{k} {100*c[k]/n:3.0f}%' for k in KS))
print(f'echt: {nE} Spiele, {P/nE:.0f} Ballbesitze je Spiel; Zahlen auf 80 Ballbesitze umgerechnet (× {k80:.2f})')
R=[r for g in E for r in g['fl']];hoch=lambda r:r[2]!='Ground Pass'
for a in('Spiel','Ecke','Freistoß'):
    zeile(a+' hoch',[kontakt(r) for r in R if art(r)==a and hoch(r)],nE,k80)
zeile('Spiel flach',[kontakt(r) for r in R if art(r)=='Spiel' and not hoch(r)],nE,k80)
H=[s for g in E for s in g['sh'] if s[0]=='Head'];d=lambda s:math.hypot((120-s[3][0])*105/120,(s[3][1]-40)*68/80)
print(f'  Kopfbälle aufs Tor {len(H)/nE*k80:.2f} (je 90 min {len(H)/nE:.1f}), Tore {sum(s[2]=="Goal" for s in H)/nE*k80:.3f}, Tor je Kopfball {100*sum(s[2]=="Goal" for s in H)/len(H):.0f} %, Entfernung Median {sorted(map(d,H))[len(H)//2]:.1f} m, nach Spielzug: '+', '.join(f'{k} {100*v/len(H):.0f}%' for k,v in Counter(s[5] for s in H).most_common(5)))
sx=[(120-r[0][0])*105/120 for r in R if art(r)=='Spiel'];sz=[abs(r[0][1]-40)*68/80 for r in R if art(r)=='Spiel'];q=lambda v,p:sorted(v)[int(p*len(v))]
print(f'  Flanken aus dem Spiel: Abstand Grundlinie {q(sx,.25):.0f}/{q(sx,.5):.0f}/{q(sx,.75):.0f} m, seitlich {q(sz,.25):.0f}/{q(sz,.5):.0f}/{q(sz,.75):.0f} m')
for v in sys.argv[1:]:
    G=[g for f in glob.glob(f'k_{v}_[0-3].json') for g in json.load(open(f))];n=len(G);F=[r for g in G for r in g['f']]
    def ks(r):
        k,at=r[4],r[5]
        if k=='Torwart': return 'Torwart'
        if k in('aus','keiner','neu'): return 'aus/keiner'
        if k=='Kopf Tor': return 'Ang Kopf Schuss' if at else 'Abw Kopf'
        if k.startswith('Kopf'): return 'Ang Kopf sonst' if at else 'Abw Kopf'
        if k in('Fuß Tor','Fuß shoot','Tor direkt'): return 'Ang Fuß Schuss' if at else 'Abw Fuß'
        return 'Ang Fuß sonst' if at else 'Abw Fuß'
    print(f'{v}: {n} Spiele, {sum(g["poss"] for g in G)/n:.0f} Ballbesitze, Tore {sum(g["tore"] for g in G)/n:.2f}')
    ar=lambda r:{'corner':'Ecke','freekick':'Freistoß','Spiel':'Spiel'}.get(r[0],'sonst')
    for a in('Spiel','Ecke','Freistoß','sonst'):
        L=[ks(r) for r in F if ar(r)==a and r[1]!='flach']
        if L: zeile(a+' hoch',L,n)
    zeile('Spiel flach',[ks(r) for r in F if r[0]=='Spiel' and r[1]=='flach'],n)
    S=[r for r in F if ar(r)=='Spiel' and r[1]!='flach'];print('  gestreift (Ang, Spiel/Ecke): %.0f/%.0f %%; Angreifer/Verteidiger im Strafraum Spiel %.1f/%.1f, Ecke %.1f/%.1f'%(*[100*sum(r[4]=='Kopf gestreift' and r[5] for r in F if ar(r)==a)/max(1,sum(ar(r)==a for r in F)) for a in('Spiel','Ecke')],*[sum(r[j] for r in F if ar(r)==a)/max(1,sum(ar(r)==a for r in F)) for a in('Spiel','Ecke') for j in(8,9)]))
    K=[r for g in G for r in g['k']];print(f'  Kopfbälle aufs Tor {len(K)/n:.2f} ± {(len(K))**.5/n:.2f}, Tore {sum(r[4] for r in K)/n:.3f} ± {sum(r[4] for r in K)**.5/n:.3f}, Entfernung Median {sorted(r[0] for r in K)[len(K)//2]:.1f} m, Herkunft: '+', '.join(f'{k} {100*c/len(K):.0f}%' for k,c in Counter(r[1] for r in K).most_common(6)))
    sx=[r[2] for r in S];sz=[r[3] for r in S];print(f'  Flanken aus dem Spiel: Abstand Grundlinie {q(sx,.25):.0f}/{q(sx,.5):.0f}/{q(sx,.75):.0f} m, seitlich {q(sz,.25):.0f}/{q(sz,.5):.0f}/{q(sz,.75):.0f} m')
