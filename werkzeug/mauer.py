import json,glob,math,sys
pl,st,vs=sys.argv[1],sys.argv[2],sys.argv[3].split();L=lambda v:{r[0]:r for f in glob.glob(f'm/{pl}-{st}-{v}_*.json') for r in json.load(open(f))}
def ms(v): m=sum(v)/len(v);return m,math.sqrt(sum((x-m)**2 for x in v)/(len(v)-1)/len(v))
A=L(vs[0]);print(f'{pl}, {st} gegen alle anderen ({len(A)} Spiele): Tordifferenz, Chancenwert-Differenz, Tore : Gegentore, Schüsse')
for v in vs:
    B=L(v);K=[k for k in A if k in B];d=lambda r:r[1]-r[2];x=lambda r:r[3]-r[4]
    if not K: continue
    print(f'{v:11} {ms([d(B[k]) for k in K])[0]:+.2f}  {ms([x(B[k]) for k in K])[0]:+.2f}  {ms([B[k][1] for k in K])[0]:.2f} : {ms([B[k][2] for k in K])[0]:.2f}  {ms([B[k][5] for k in K])[0]:.1f} : {ms([B[k][6] for k in K])[0]:.1f}'+('' if v==vs[0] else '  gepaart Tore %+.2f ± %.2f'%ms([d(B[k])-d(A[k]) for k in K])+', Chancenwert %+.2f ± %.2f'%ms([x(B[k])-x(A[k]) for k in K])+f' (n={len(K)})'))
