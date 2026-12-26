# erg.py <Basis> <Name>...: Kennzahlen (neg.py) und Ergebnisse gepaart gegen die Basis
import json,glob,sys,math
from multiprocessing import Pool
from neg import alle
K=[('AmBall5ja','Mitspieler ≤5 m am eigenen Ballf. %',10),('Ziel_mit','gleicher Fleck (mit)',1.3),('Pos_mit_med','vom Platz m (mit)',8.5),('schnellFern_mit','rennt fern % (mit)',1.2),('Tempo_mit','Tempo mit',2.2),('Geg5_2','2 Gegner ≤5 m %',12),('GegPaare5','Vert.-Paare <5 m',.73),('Ziel_geg','gleicher Fleck (geg)',3.5),('Pos_geg_med','vom Platz m (geg)',6.2),('schnellFern_geg','rennt fern % (geg)',1.3),('Tempo_geg','Tempo gegen',2.36),('Laenge','Länge mit m',34),('Kehren','Kehren/min',.02)]
ms=lambda v:(sum(v)/len(v),math.sqrt(sum((x-sum(v)/len(v))**2 for x in v)/(len(v)-1)/len(v)))
F=[sorted(glob.glob(f'b/{n}_*_?.json')) for n in sys.argv[1:]]
with Pool(4) as p: E=p.map(alle,F)
print(' '*38+f'{"echt":>8}'+''.join(f'{n[:9]:>10}' for n in sys.argv[1:]))
for k,t,r in K: print(f'{t:38}{r:8.2f}'+''.join(f'{e[k]:10.2f}' for e in E))
S=[{g['i']:g for f in x for g in json.load(open(f))} for x in F]
for n,s in zip(sys.argv[1:],S):
    v=list(s.values());print(f"{n:12} {len(v)} Spiele: Tore {ms([sum(g['tore']) for g in v])[0]:.2f}, Schüsse {ms([sum(g['sch']) for g in v])[0]:.1f}, Chancenwert {ms([sum(g['xg']) for g in v])[0]:.2f}, Pässe {ms([sum(g['ps']) for g in v])[0]:.0f}, Kraft am Ende {ms([g['kraft'] for g in v])[0]:.2f}"+('' if s is S[0] else (lambda I:' | gegen Basis: Tore %+.2f ± %.2f, Chancenwert %+.2f ± %.2f'%(ms([sum(s[i]['tore'])-sum(S[0][i]['tore']) for i in I])+ms([sum(s[i]['xg'])-sum(S[0][i]['xg']) for i in I])))([i for i in s if i in S[0]])))
