import json,glob,sys
import numpy as np
from collections import Counter
for k in sys.argv[1:]:
    E=[e for f in glob.glob(f'/tmp/claude-0/s/856900208832/scratchpad/seit/w/{k}_*.json') for e in json.load(open(f))]
    for b,nm in enumerate(('links','Mitte','rechts')):
        e=[x for x in E if x['b']==b]
        if len(e)<20: continue
        g=lambda f:np.mean([f(x) for x in e]); c=Counter(x['ende'] for x in e)
        print(f"{k:12} Eintritt {nm:6} {len(e):4} | Schuss {100*g(lambda x:x.get('sch',0)>0):.0f} %, xG je Eintritt {g(lambda x:x.get('xg',0)):.3f}, Flanken {g(lambda x:x.get('fl',0)):.2f}, Pässe {g(lambda x:x.get('pa',0)):.1f}, Dauer {g(lambda x:x['t']):.1f} s | Mitspieler vor dem Ball {g(lambda x:x['vor']):.1f}, ≤ 12 m {g(lambda x:x['nah']):.1f}, Gegner davor {g(lambda x:x['geg']):.1f}, im Strafraum höchstens {g(lambda x:x.get('box',0)):.1f}, Tiefe {g(lambda x:x['tief']):.2f} | Ende: "+', '.join(f'{a} {100*n/len(e):.0f}' for a,n in c.most_common(6)))
