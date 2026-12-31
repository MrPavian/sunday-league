# b.py <Platz> <NameA-BefehlA> <NameB-BefehlB>…: jede Fassung gepaart gegen die erste (Tordifferenz, Chancenwert-Differenz der Mannschaft 0)
import json,glob,sys,math
import numpy as np
pl=sys.argv[1];ms=lambda v:f'{np.mean(v):+.2f}±{np.std(v,ddof=1)/math.sqrt(len(v)):.2f}'
def L(k): n,b=k.split('/');return {g['i']:g for f in glob.glob(f'/tmp/claude-0/s/856900208832/scratchpad/seit/s/{n}-{pl}-{b}_*.json') for g in json.load(open(f))}
A=L(sys.argv[2])
for k in sys.argv[2:]:
    G=L(k);K=[i for i in G if i in A];S=[G[i]['T'][0] for i in K];O=[G[i]['T'][1] for i in K];td=lambda g:g['tore'][0]-g['tore'][1];xd=lambda g:g['T'][0]['xg']-g['T'][1]['xg']
    e=np.sum([x['ein'] for x in S],0);b=np.sum([x['ball'] for x in S],0)
    print(f"{pl:10} {k:16} {len(K):3} | Tore {np.mean([G[i]['tore'][0] for i in K]):.2f}:{np.mean([G[i]['tore'][1] for i in K]):.2f}, xG {np.mean([x['xg'] for x in S]):.2f}:{np.mean([x['xg'] for x in O]):.2f}, Schüsse {np.mean([x['sch'] for x in S]):.1f} | gegen Basis: Tore {ms([td(G[i])-td(A[i]) for i in K])}, xG {ms([xd(G[i])-xd(A[i]) for i in K])} | links/Mitte/rechts Eintritte {'/'.join(f'{100*x/max(1,e.sum()):.0f}' for x in e)} ({e.sum()/len(K):.0f} je Spiel), Ball vorn {'/'.join(f'{100*x/max(1,b.sum()):.0f}' for x in b)} | Stürmer {100*sum(x['st'] for x in S)/max(1,sum(x['stn'] for x in S)):.0f} % der Breite neben der Mitte, im Strafraum {sum(x['box'] for x in S)/max(1,sum(x['boxn'] for x in S)):.2f}")
