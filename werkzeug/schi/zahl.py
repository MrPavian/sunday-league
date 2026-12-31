import json,glob,sys
import numpy as np
P='/tmp/claude-0/s/856900208832/scratchpad/schi/g/'; ms=lambda v:f'{np.mean(v):.2f} ± {np.std(v,ddof=1)/len(v)**.5:.2f}'
for k in sys.argv[1:]:
    G=[g for f in glob.glob(f'{P}{k}_*.json') for g in json.load(open(f))]; F=[f for g in G for f in g['F']]; c=lambda u:ms([sum(f['u']==u for f in g['F']) for g in G]); see=[f['u']!='no_call' for f in F]
    bl=[f['u']!='no_call' for f in F if f['blk']]; print(f"{k:18} {len(G)} | Szenen {len(F)/len(G):.1f}, gesehen {100*np.mean(see):.0f} % (verdeckt {100*np.mean(bl) if bl else 0:.0f} %) | Pfiffe {c('foul')}, Vorteil {c('advantage')}, Karten {ms([g['karten'] for g in G])}, Elfmeter {ms([g['elf'] for g in G])}")
