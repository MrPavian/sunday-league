# xgfit.py <Vorsatz>: Chancenwert-Modell (Logit) aus Spielschüssen auf dem Großfeld; Merkmale Winkel, Abstand/10, Kopf, Gegner in der Bahn, Torwart neben der Bahn
import json,glob,sys,math
import numpy as np
R=[r for f in glob.glob(sys.argv[1]+'*_[0-3].json') for r in json.load(open(f)) if r[13]];X=np.array([[1]+r[13] for r in R],float);y=np.array([r[-1]=='Goal' for r in R],float);sp=np.array([r[8] for r in R])
def fit(X,y):
    b=np.zeros(X.shape[1])
    for _ in range(50):
        p=1/(1+np.exp(-X@b));H=X.T@(X*(p*(1-p))[:,None])+1e-6*np.eye(len(b));b=b+np.linalg.solve(H,X.T@(y-p))
    return b,np.sqrt(np.diag(np.linalg.inv(H)))
ll=lambda p,y:-np.mean(y*np.log(p)+(1-y)*np.log(1-p));P=lambda X,b:1/(1+np.exp(-X@b))
T=sp%2==0;b,_=fit(X[T],y[T]);old=np.clip(np.array([r[12] for r in R]),1e-3,.999)
print(len(R),'Schüsse',int(y.sum()),'Tore; Gegenprobe (andere Hälfte der Spiele): Verlust neu %.4f, alt %.4f, nur Mittelwert %.4f'%(ll(P(X[~T],b),y[~T]),ll(old[~T],y[~T]),ll(np.full((~T).sum(),y[T].mean()),y[~T])))
b2,se=fit(X,y)
for n,v,s in zip(('base','angle','dist','head','block','keeperOff'),b2,se): print(f'  {n:10} {v:+.2f} ± {s:.2f}')
q=P(X[~T],b);o=np.argsort(q);print('  Fünftel Gegenprobe:','  '.join(f'{q[i].mean():.3f} → {y[~T][i].mean():.3f}' for i in np.array_split(o,5)))
print('Teilmodelle (Verlust Gegenprobe):')
for t,c in(('Abstand, Kopf, Gegner',[0,2,3,4]),('+ Torwart',[0,2,3,4,5]),('+ Winkel',[0,1,2,3,4])):
    b,_=fit(X[T][:,c],y[T]);q=P(X[~T][:,c],b);b2,se=fit(X[:,c],y);o=np.argsort(q);print(f'  {t:24}{ll(q,y[~T]):.4f}  '+' '.join(f'{v:+.2f}±{s:.2f}' for v,s in zip(b2,se)),' Fünftel',' '.join(f'{q[i].mean():.3f}→{y[~T][i].mean():.3f}' for i in np.array_split(o,5)))
q=P(X[:,[0,2,3,4]],fit(X[:,[0,2,3,4]],y)[0]);d=X[:,2]*10;h=X[:,3]>0
for n,k in(('bis 11 m',(d<11)&~h),('11–16,5',(d>=11)&(d<16.5)&~h),('16,5–22',(d>=16.5)&(d<22)&~h),('ab 22',(d>=22)&~h),('Kopf',h)): print(f'  {n:9} n={k.sum():4} neu {q[k].mean():.3f} alt {old[k].mean():.3f} getroffen {y[k].mean():.3f}')
print('Summe je Spiel: neu %.2f alt %.2f Tore %.2f'%(q.sum()/384,old.sum()/384,y.sum()/384))
