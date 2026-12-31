# Fassungen des Sonderbewachers gegen einen breiteren Vergleich: je Startwert und Seite das Mittel aus „ohne“, drei Ecken und Schützen (alle ohne messbare Wirkung).
# python3 -I bewacherausw2.py <messen-Ordner>
import json,math,sys,glob,os,collections
M=sys.argv[1]; R=collections.defaultdict(dict)
for f in [f for d in ('p68','p68b','p68c') for f in glob.glob(f'{M}/{d}/aus/*.jsonl')]:
    p,o,_=os.path.basename(f)[:-6].rsplit('_',2)
    for l in open(f): x=json.loads(l); R[p,o][x[0],x[1]]=x
C=('-','corner-near','corner-far','corner-short','takers')
def ms(v): m=sum(v)/len(v); return f'{m:+.2f}±{math.sqrt(sum((x-m)**2 for x in v)/(len(v)-1)/len(v)):.2f}'
def dist(L): n=len(L); return f'{sum(L)/n:.2f} (0–1 {sum(x<2 for x in L)/n:.0%}, 5+ {sum(x>4 for x in L)/n:.0%})'
for ps in (['grossfeld'],['sportplatz'],['rasenplatz'],['grossfeld','sportplatz','rasenplatz']):
    for o in ('watch-star','watch-star-paar','watch-star-haelfte','watch-star-beides','watch-star-sturm','watch-star-nah'):
        P=[(R[p,o][k],[R[p,c][k] for c in C if k in R[p,c]]) for p in ps for k in R[p,o] if k in R[p,'-']]; n=len(P)
        if n<2: continue
        d=lambda f: ms([f(a)-sum(map(f,b))/len(b) for a,b in P])
        print(f'{ps[0] if len(ps)==1 else "alle":11}{o[11:] or "alt":8}{n:4} | Tordiff {d(lambda x:x[2]-x[3])} | Tore {d(lambda x:x[2])} | Gegentore {d(lambda x:x[3])} | Schüsse {d(lambda x:x[4])} Gegner {d(lambda x:x[5])} | Tore je Spiel {dist([x[2]+x[3] for a,b in P for x in b])} → {dist([a[2]+a[3] for a,b in P])}')
