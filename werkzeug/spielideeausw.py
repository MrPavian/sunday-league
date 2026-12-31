# Auswertung spielidee.sh: python3 -I spielideeausw.py <Ordner>
import json,math,sys,glob,os,collections
R=collections.defaultdict(list)
for f in sorted(glob.glob(sys.argv[1]+'/*.jsonl')):
    p,s,k,_=os.path.basename(f)[:-6].split('_'); R[p,s,k]+= [json.loads(l) for l in open(f)]
def ms(v): m=sum(v)/len(v); return f'{m:+.2f}±{math.sqrt(sum((x-m)**2 for x in v)/(len(v)-1)/len(v)):.2f}'
for p,s,k in R:
    if k=='-': continue
    B={x[0]:x for x in R[p,s,'-']}; V=[(x,B[x[0]]) for x in R[p,s,k] if x[0] in B]
    if not V: continue
    side=lambda b,t,i,j: b[i] if t==0 else b[j]
    d=[(x[2]-x[3])-(side(b,x[1],2,3)-side(b,x[1],3,2)) for x,b in V]; sh=[(x[4]-side(b,x[1],4,5)) for x,b in V]
    g=[x[2]+x[3] for x,_ in V]; b0=[b[2]+b[3] for b in B.values()]; q=lambda L: sum(x[8] for x in L)/max(1,sum(x[7] for x in L))
    f=lambda L:f'{sum(L)/len(L):.2f} Tore, 0/1 {sum(x<2 for x in L)/len(L):.0%}, 5+ {sum(x>4 for x in L)/len(L):.0%}'
    print(f'{p:11}{s:9} zu {k}: {len(V)} Spiele, Tordifferenz {ms(d)}, Schüsse {ms(sh)}, Pässe an {q(B.values()):.0%} → {q([x for x,_ in V]):.0%} | vorher {f(b0)} | {f(g)}')
