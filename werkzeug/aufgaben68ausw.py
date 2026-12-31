# Auswertung aufgaben68.sh: python3 -I aufgaben68ausw.py <Ordner>  (gepaart: gleicher Startwert, gleiche Seite, ohne Vorgabe)
import json,math,sys,glob,os,collections
R=collections.defaultdict(dict)
for f in sorted(glob.glob(sys.argv[1]+'/*.jsonl')):
    p,o,_=os.path.basename(f)[:-6].rsplit('_',2)
    for l in open(f): x=json.loads(l); R[p,o][x[0],x[1]]=x
def ms(v): m=sum(v)/len(v); return m,(math.sqrt(sum((x-m)**2 for x in v)/max(1,len(v)-1)/len(v)))
for (p,o),A in R.items():
    if o=='-': continue
    B=R[p,'-']; K=[k for k in A if k in B]
    if not K: continue
    a=[A[k] for k in K]; b=[B[k] for k in K]; n=len(K)
    d,s=ms([(x[2]-x[3])-(y[2]-y[3]) for x,y in zip(a,b)]); sh=ms([x[4]-y[4] for x,y in zip(a,b)]); sg=ms([x[5]-y[5] for x,y in zip(a,b)])
    S=lambda L,i:sum(x[i] for x in L)
    std=lambda name,i:f'{name} {S(b,i)/n:.2f}→{S(a,i)/n:.2f} je Spiel, Schuss {S(b,i+1)/max(1,S(b,i)):.0%}→{S(a,i+1)/max(1,S(a,i)):.0%}, Tor {S(b,i+2)/max(1,S(b,i)):.1%}→{S(a,i+2)/max(1,S(a,i)):.1%}'
    G=lambda L:f'{sum(x[2]+x[3] for x in L)/n:.2f} (0–1: {sum(x[2]+x[3]<2 for x in L)/n:.0%}, 5+: {sum(x[2]+x[3]>4 for x in L)/n:.0%})'
    print(f'{p:11}{o:13}{n:4} Spiele | Tordifferenz {d:+.2f}±{s:.2f} | Schüsse {sh[0]:+.2f}±{sh[1]:.2f}, Gegner {sg[0]:+.2f}±{sg[1]:.2f} | Tore {G(b)} → {G(a)}')
    print(f'{"":24}{std("Ecken",7)} | {std("Freistöße",10)} | {std("Elfmeter",13)} | Ballkontakte ihres Besten {S(b,16)/max(1,S(b,17)):.1%}→{S(a,16)/max(1,S(a,17)):.1%}')
