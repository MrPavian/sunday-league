# Fassungen des Sonderbewachers über alle Plätze: python3 -I bewacherausw.py <Ordner>
import json,math,sys,glob,os,collections
R=collections.defaultdict(dict)
for f in glob.glob(sys.argv[1]+'/*.jsonl'):
    p,o,_=os.path.basename(f)[:-6].rsplit('_',2)
    for l in open(f): x=json.loads(l); R[p,o][x[0],x[1]]=x
def ms(v): m=sum(v)/len(v); return f'{m:+.2f}±{math.sqrt(sum((x-m)**2 for x in v)/(len(v)-1)/len(v)):.2f}'
for o in ('watch-star','watch-star-paar','watch-star-haelfte','watch-star-beides','watch-star-sturm','watch-star-nah'):
    for ps in (['grossfeld'],['sportplatz'],['rasenplatz'],['grossfeld','sportplatz','rasenplatz']):
        P=[(R[p,o][k],R[p,'-'][k]) for p in ps for k in R[p,o] if k in R[p,'-']]; n=len(P)
        if not n: continue
        t=lambda i,j: sum(q[i][16] for q in P)/sum(q[i][17] for q in P)
        g=lambda i:f'{sum(q[i][2]+q[i][3] for q in P)/n:.2f} (0–1 {sum(q[i][2]+q[i][3]<2 for q in P)/n:.0%}, 5+ {sum(q[i][2]+q[i][3]>4 for q in P)/n:.0%})'
        print(f'{o[11:] or "alt":8} {ps[0] if len(ps)==1 else "alle":11}{n:4} | Tordiff {ms([(a[2]-a[3])-(b[2]-b[3]) for a,b in P])} | Gegentore {ms([a[3]-b[3] for a,b in P])} | Schüsse {ms([a[4]-b[4] for a,b in P])} Gegner {ms([a[5]-b[5] for a,b in P])} | Tore {g(1)} → {g(0)} | Kontakte {t(1,0):.1%} → {t(0,0):.1%}')
