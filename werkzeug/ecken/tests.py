# tests.py: Wirkung der drei Befehle mit alter/neuer Ecke, und wie oft der Test bei n Spielen grundlos scheitert (Ziehen mit Zurücklegen)
import json,glob,random,math
random.seed(1)
def lade(a,e): return sorted(r for f in glob.glob(f'tst/{a}_{e}_*.json') for r in json.load(open(f)))
def v(R): o=sum(r[1] for r in R);n=sum(r[2] for r in R);return n/o
def se(R): X=[v([random.choice(R) for _ in R]) for _ in range(2000)];m=sum(X)/len(X);return math.sqrt(sum((x-m)**2 for x in X)/len(X))
for a,t,n0,grenze in(('sicher',lambda q:q>1.07,14,1.07),('tief',lambda q:q>1.07,14,1.07),('frei',lambda q:q<.5,4,.5)):
    for e in(0,1):
        R=lade(a,e);F=lambda n,g:100*sum(not g(v([random.choice(R) for _ in range(n)])) for _ in range(4000))/4000
        # wirkungslos: aus/an je Spiel zufällig vertauscht
        W=lambda n,g:100*sum(g(v([(0,*random.sample(random.choice(R)[1:],2)) for _ in range(n)])) for _ in range(4000))/4000
        print(a,'Ecke','neu' if e else 'alt',len(R),'Spiele: aus',sum(r[1] for r in R),'an',sum(r[2] for r in R),'= %.1f %% ± %.1f'%(100*(v(R)-1),100*se(R)),'| Test-Spiele jetzt %.3f'%v(R[:n0]),'| scheitert grundlos bei',', '.join(f'{n}: {F(n,t):.0f} %' for n in((n0,20,24,28,36) if a!='frei' else(4,6,8,12))),'| wirkungslos rutscht durch',', '.join(f'{n}: {W(n,t):.1f} %' for n in((n0,24,28) if a!='frei' else(4,8))),'| erste n:',' '.join(f'{n}={v(R[:n]):.3f}' for n in((14,20,24,28,36,48) if a!='frei' else(4,6,8,12,24))))
