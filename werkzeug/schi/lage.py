import json,glob,sys
import numpy as np
P='/tmp/claude-0/s/856900208832/scratchpad/schi/g/'
for k in sys.argv[1:]:
    G=[g for f in glob.glob(f'{P}{k}_*.json') for g in json.load(open(f))]; d=np.concatenate([g['d'] for g in G]); v=np.concatenate([g['v'] for g in G]); F=[f for g in G for f in g['F']]; n=len(G)
    q=np.percentile(d,[10,50,90]); print(f"{k:22} {n} Spiele | Abstand Ball {d.mean():.1f} m (10/50/90 %: {q[0]:.0f}/{q[1]:.0f}/{q[2]:.0f}), Ball < 2 m {sum(g['weg'] for g in G)/60/n:.1f} s, Spieler < 0,7 m {sum(g['nah'] for g in G)/60/n:.1f} s je Spiel | Tempo höchstens {v.max():.1f} m/s, über 5 m/s {100*(v>5).mean():.0f} %, gelaufen {v.sum()/n:.0f} m")
    D=np.array([f['D'] for f in F]); see=np.array([f['u']!='no_call' for f in F]); b=np.array([f['blk']>0 for f in F]); w=np.array([f['w'] for f in F])
    print(f"  Foulszenen {len(F)/n:.1f} je Spiel, gesehen {100*see.mean():.0f} %, Pfiffe {sum(f['u']=='foul' for f in F)/n:.1f}, Vorteil {sum(f['u']=='advantage' for f in F)/n:.1f}, Karten {sum(g['karten'] for g in G)/n:.2f}, Elfmeter {sum(g['elf'] for g in G)/n:.2f} | Abstand {D.mean():.1f} m (10/50/90 %: {'/'.join(f'{x:.0f}' for x in np.percentile(D,[10,50,90]))}) | Sicht verdeckt {100*b.mean():.0f} %, schaut längs (< 20°) {100*(w<20).mean():.0f} %, beides frei {100*(~b&(w>=20)).mean():.0f} %")
    for lo,hi in ((0,5),(5,10),(10,15),(15,20),(20,99)):
        s=(D>=lo)&(D<hi)
        if s.sum()>4: print(f"    {lo:2}–{hi} m: {100*s.mean():.0f} % der Szenen, gesehen {100*see[s].mean():.0f} %, verdeckt {100*b[s].mean():.0f} %")
