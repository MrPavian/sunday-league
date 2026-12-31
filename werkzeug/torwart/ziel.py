# ziel.py [s-Vorsatz …]: Wohin gehen Schüsse aufs Tor (|z| auf der Linie, m), Abstand Torwart–Schussbahn, Ausgang; echt gegen Spiel
import json,glob,math,sys
E=[]
for f in glob.glob('echt/*.json'):
    for r in json.load(open(f)):
        if r[3]!='Open Play' or r[4]=='Head' or not r[5]: continue
        x,z=(120-r[0][0])*105/120,(r[0][1]-40)*68/80;gx,gz=(120-r[5][0])*105/120,(r[5][1]-40)*68/80
        zl=None if r[1][0]-r[0][0]<.5 else ((r[0][1]+(r[1][1]-r[0][1])*(120-r[0][0])/(r[1][0]-r[0][0]))-40)*3.66/4
        E.append((x,z,gx,gz,zl,{'Goal':'Goal','Saved':'Saved'}.get(r[2],'Other'),None))
def spiel(v):
    S=[]
    for f in glob.glob(f'{v}_*[0-3].json'):
        for r in json.load(open(f)):
            if r[4] is not None and not r[10]: S.append((r[0],r[1],r[2],r[3],r[4],r[-1],r[6]))
    return S
def gap(q):
    x,z,gx,gz,zl=q[:5];dx,dz=x,zl-z;L=math.hypot(dx,dz) or 1;return abs((x-gx)*dz-(gz-z)*dx)/L
def show(n,Q):
    on=[q for q in Q if q[4] is not None and q[5]!='Other'];N=len(on)
    if not N: return
    g=lambda v:sum(q[5]=='Goal' for q in v)
    o=f'{n:22} Schüsse {len(Q):5} aufs Tor {100*sum(q[5]!="Other" for q in Q)/len(Q):3.0f} % Quote {100*g(on)/N:3.0f} %'
    o+=' | |z| 0–1,2/–2,4/–3,7/außen % '+' '.join(f'{100*sum(a<=abs(q[4])<b for q in on)/N:3.0f}' for a,b in((0,1.2),(1.2,2.4),(2.4,3.7),(3.7,99)))
    b=[(0,.5),(.5,1),(1,1.5),(1.5,2.5),(2.5,99)];w=[[q for q in on if a<=gap(q)<c] for a,c in b]
    o+=' | Abstand TW 0/0,5/1/1,5/2,5+ Anteil '+' '.join(f'{100*len(v)/N:3.0f}' for v in w)+' Quote '+' '.join(f'{100*g(v)/len(v):3.0f}' if len(v)>5 else '  –' for v in w)
    print(o)
    o=' '*22+' Quote nach Entfernung 0–8/8–13/13–18/18–24/24+: '
    for a,c in((0,8),(8,13),(13,18),(18,24),(24,50)):
        v=[q for q in on if a<=math.hypot(q[0],q[1])<c];o+=f'{100*g(v)/max(1,len(v)):3.0f} (n {len(v)})  '
    k=sorted(on,key=lambda q:q[6] or 0);t=[k[i*N//3:(i+1)*N//3] for i in range(3)]
    if on[0][6] is not None: o+=' | Torwartwert-Drittel '+' '.join(f'{sum(q[6] for q in v)/len(v):.2f}:{100*g(v)/len(v):.0f}' for v in t)
    print(o)
if __name__=='__main__':
    show('echt',E)
    for v in sys.argv[1:]: show(v,spiel(v))
