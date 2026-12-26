# metrica_ecke.py: echte Ecken (Metrica, 2 Spiele): Feldspieler im Strafraum und im Fünfer beim Tritt, Höhe der Verteidiger, erster Kontakt danach
import csv,math
B='/tmp/claude-0/s/856900208832/scratchpad/ko/metrica/Sample_Game_%d_%s.csv';R=[]
for g in(1,2):
    E=list(csv.DictReader(open(B%(g,'RawEventsData'))));T={}
    for tm in('Home','Away'):
        rows=list(csv.reader(open(B%(g,f'RawTrackingData_{tm}_Team'))));T[tm]={int(r[1]):r for r in rows[3:]}
    pos=lambda tm,fr:[((float(r[j])-.5)*105,(float(r[j+1])-.5)*68) for r in[T[tm][fr]] for j in range(3,len(r)-2,2) if r[j]!='NaN' and r[j+1]!='NaN']
    for i,e in enumerate(E):
        if 'CORNER' not in e['Subtype']: continue
        n=next(x for x in E[i+1:i+4] if x['Start X']!='NaN');f=int(n['Start Frame']);sx=1 if float(n['Start X'])>.5 else -1;a=e['Team'];d='Away' if a=='Home' else 'Home'
        A=[(52.5-x*sx,z) for x,z in pos(a,f)];D=[(52.5-x*sx,z) for x,z in pos(d,f)];box=lambda P:sum(x<16.5 and abs(z)<20.2 for x,z in P);six=lambda P:sum(x<5.5 and abs(z)<9.2 for x,z in P)
        R.append((box(A),box(D)-1,six(A),six(D)-1,sum(x<30 for x,z in D)-1,n['Type'],math.hypot((float(n['End X'])-float(n['Start X']))*105 if n['End X']!='NaN' else 0,(float(n['End Y'])-float(n['Start Y']))*68 if n['End Y']!='NaN' else 0)))
        print(g,e['Period'],a,'Angreifer Strafraum %d, Verteidiger %d (ohne Torwart), Fünfer %d/%d, Verteidiger ≤30 m %d | %s %.0f m, danach %s'%(*R[-1][:5],R[-1][5],R[-1][6],[(x['Team'][0]+('*' if x['Team']==a else ''),x['Type'],x['Subtype']) for x in E[i+2:i+4]]))
L=[r for r in R if r[6]>20];m=lambda j:sum(r[j] for r in L)/len(L);print(f'{len(L)} weite Ecken: Angreifer {m(0):.1f}, Verteidiger {m(1):.1f}, im Fünfer {m(2):.1f}/{m(3):.1f}, Verteidiger ≤30 m {m(4):.1f}')
