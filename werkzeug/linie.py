# linie.py: Verhältnis mit/ohne gemeinsame Linie, alte (aus) und neue Torwart-Regel (an); wie oft der Test grün wäre
import json,glob,random
random.seed(1);q=lambda S:(sum(r[1] for r in S)/sum(r[2] for r in S))/(sum(r[3] for r in S)/sum(r[4] for r in S));D={}
for v in('aus','an'):
    R=sorted(r for f in glob.glob(f'o/li_{v}_*_[0-3].json') for r in json.load(open(f)));D[v]={r[0]:r for r in R};B=[q(random.choices(R,k=len(R))) for _ in range(2000)];m=sum(B)/len(B)
    print(f'{v}: {len(R)} Spiele, Verhältnis {q(R):.3f} ± {(sum((x-m)**2 for x in B)/len(B))**.5:.3f}; Startwerte 901–996: {q([r for r in R if r[0]<997]) if any(r[0]<997 for r in R) else 0:.3f}, übrige {q([r for r in R if r[0]>=997]):.3f}')
    for k in(96,144,192): d=[q(random.choices(R,k=k)) for _ in range(3000)];print(f'   {k} Startwerte: grün bei < 0,95 {100*sum(x<.95 for x in d)/3000:.1f} %, < 0,97 {100*sum(x<.97 for x in d)/3000:.1f} %, < 1 {100*sum(x<1 for x in d)/3000:.1f} %')
K=[k for k in D['an'] if k in D['aus']];E=[];
for _ in range(2000): z=random.choices(K,k=len(K));E.append(q([D['an'][k] for k in z])-q([D['aus'][k] for k in z]))
m=sum(E)/len(E);print(f'Unterschied neu − alt, gepaart: {m:+.3f} ± {(sum((x-m)**2 for x in E)/len(E))**.5:.3f}')
