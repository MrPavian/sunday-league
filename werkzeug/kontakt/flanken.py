import json,glob,math
R=[r for f in glob.glob('fl_[0-9]*.json') for r in json.load(open(f))]
N=['Flanken','leer','Kopfball aufs Tor','Ball tief außen','Tore','Gegentore']
def ms(v): m=sum(v)/len(v);return m,math.sqrt(sum((x-m)**2 for x in v)/(len(v)-1)/len(v))
for w in(1,0):
    print('mit Umbau (so läuft das Spiel)' if w else 'ohne Umbau (nur Vergleich im Test)')
    A={r[0]:r for r in R if r[1]==0 and r[2]==w};B={r[0]:r for r in R if r[1]==1 and r[2]==w}
    for k,n in enumerate(N):
        a,b=[A[i][3+k] for i in A],[B[i][3+k] for i in A];print(f'  {n:20} {ms(a)[0]:.2f} -> {ms(b)[0]:.2f}  gepaart {"%+.2f ± %.2f"%ms([y-x for x,y in zip(a,b)])}  ({len(a)} Spiele)')
