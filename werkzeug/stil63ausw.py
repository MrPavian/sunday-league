# python3 -I stil63ausw.py <Dateien>  (Name: <Spielweise>[_…].jsonl)
import json,math,sys,os,collections
R=collections.defaultdict(list)
for f in sys.argv[1:]: R[os.path.basename(f).split('_')[0]]+=[json.loads(l) for l in open(f)]
ms=lambda v:(sum(v)/len(v), (sum((x-sum(v)/len(v))**2 for x in v)/max(1,len(v)-1)/len(v))**.5)
for k,L in R.items():
    d=[x[3]-x[4] for x in L]; m,s=ms(d); n=len(L); a=lambda i:sum(x[i] for x in L)/n
    print(f"{k:15}{n:4} Spiele | Tordifferenz {m:+.2f} ± {s:.2f} | Tore {a(3):.2f}:{a(4):.2f} | Schüsse {a(5):.1f}:{a(6):.1f} | Ballbesitz {a(7):.0%} | Kraft am Ende {a(8):.2f}/{a(9):.2f} | S/U/N {sum(x>0 for x in d)/n:.0%}/{sum(x==0 for x in d)/n:.0%}/{sum(x<0 for x in d)/n:.0%} | 0–1 Tore {sum(x[3]+x[4]<2 for x in L)/n:.0%}, 5+ {sum(x[3]+x[4]>4 for x in L)/n:.0%}")
    if len(sys.argv)<8:
        B=collections.defaultdict(list); [B[x[1]].append(x[3]-x[4]) for x in L]; print('   ', ', '.join(f'{b} {ms(v)[0]:+.2f}' for b,v in B.items()))
