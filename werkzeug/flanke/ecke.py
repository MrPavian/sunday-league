# ecke.py <Name> …: hohe Ecken – erster Kontakt, Kopfbälle, Tore binnen 8 s
import json,glob,sys
for v in sys.argv[1:]:
    G=[g for f in glob.glob(f'k_{v}_[0-3].json') for g in json.load(open(f))];n=len(G);F=[r for g in G for r in g['f'] if r[0]=='corner' and r[1]!='flach'];p=lambda c:100*sum(map(c,F))/len(F);K=[r for g in G for r in g['k'] if 'corner' in r[1]]
    print(f'{v:6} {n} Sp., {len(F)} hohe Ecken | Torwart {p(lambda r:r[4]=="Torwart"):3.0f} %  Ang. Kopf aufs Tor {p(lambda r:r[4]=="Kopf Tor" and r[5]):3.0f}  Ang. sonst {p(lambda r:r[4].startswith("Kopf") and r[4]!="Kopf Tor" and r[5]):3.0f}  Abwehr {p(lambda r:not r[5] and r[4] not in("Torwart","aus","keiner","neu")):3.0f}  keiner/aus {p(lambda r:r[4] in("aus","keiner","neu")):3.0f} | Tor binnen 8 s {p(lambda r:r[10]):4.1f} % | Kopfbälle aus und nach Ecken {len(K)/n:.2f} je Spiel, Tore {sum(r[4] for r in K)/n:.3f}')
print('echt   Torwart 12, Ang. Kopf aufs Tor 17, Ang. sonst 2, Abwehr 54, aus 1')
