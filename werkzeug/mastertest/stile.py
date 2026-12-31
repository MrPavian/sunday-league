# stile.py: Tordifferenz je Spielweise und Platz (Mittel über die 24 Kaderpaare, ± Standardfehler aus den Runden), dazu Verteilung der Ergebnisse.
import json,glob,os,math,collections
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'stile')
P=['parkplatz','hinterhof','park','halle','ascheplatz','rasenplatz','sportplatz','grossfeld']; S=['ausgewogen','offensiv','konter','fluegel','kurzpass','pressing','mauern']
def ms(v): m=sum(v)/len(v); return m,math.sqrt(sum((x-m)**2 for x in v)/(len(v)-1)/len(v))
R={p:[json.load(open(f)) for f in sorted(glob.glob(f'{D}/{p}-*.json'))] for p in P}
print('Tordifferenz je Spiel (± SE), * = über 3 SE'); print('Platz'.ljust(11),*[s[:10].rjust(13) for s in S])
for p in P:
  z=[]
  for s in S:
    m,e=ms([sum((g[2]-g[3])*(1 if g[0]==s else -1) for g in r if s in g[:2])/12 for r in R[p]]); z.append(f'{m:+.2f}±{e:.2f}{"*" if abs(m)>3*e else " "}')
  print(p.ljust(11),*[x.rjust(13) for x in z])
print('\nTore für / gegen je Spiel')
for p in P:
  z=[]
  for s in S:
    g=[(x[2],x[3]) if x[0]==s else (x[3],x[2]) for r in R[p] for x in r if s in x[:2]]; z.append(f'{sum(a for a,b in g)/len(g):.2f}/{sum(b for a,b in g)/len(g):.2f}')
  print(p.ljust(11),*[x.rjust(13) for x in z])
print('\nPlatz        Spiele  Tore±SE     0:0   Remis  1Tor  3+Diff  5+Tore 7+Tore  Seite0-Vorteil   Aussenseiter')
for p in P:
  g=[x for r in R[p] for x in r]; n=len(g); t=[x[2]+x[3] for x in g]; q=lambda c:f'{100*sum(map(c,g))/n:5.1f}%'
  m,_=ms(t); _,e=ms([sum(x[2]+x[3] for x in r)/len(r) for r in R[p]])
  h,he=ms([sum(x[2]-x[3] for x in r)/len(r) for r in R[p]])
  # besserer Kader je Runde = der mit der positiven Tordifferenz über alle 42 Spiele; Gegen-Sieg-Anteil
  u=[sum(1 for x in r if (x[2]-x[3])*d<0)/len(r) for r in R[p] for d in [1 if sum(x[2]-x[3] for x in r)>0 else -1] if abs(sum(x[2]-x[3] for x in r))/42>.5]
  print(p.ljust(11),str(n).rjust(6),f'{m:6.2f}±{e:.2f}',q(lambda x:x[2]+x[3]==0),q(lambda x:x[2]==x[3]),q(lambda x:abs(x[2]-x[3])==1),q(lambda x:abs(x[2]-x[3])>=3),q(lambda x:x[2]+x[3]>=5),q(lambda x:x[2]+x[3]>=7),f'{h:+.2f}±{he:.2f}',f'{100*sum(u)/max(1,len(u)):.0f}% ({len(u)} Paare)')
print('\nStärkste Paarungen (Tordifferenz Zeile gegen Spalte, 48 Spiele, > 3 SE)')
for p in P:
  z=[]
  for i,a in enumerate(S):
    for b in S[i+1:]:
      m,e=ms([sum((x[2]-x[3])*(1 if x[0]==a else -1) for x in r if {x[0],x[1]}=={a,b})/2 for r in R[p]])
      if abs(m)>3*e: z.append(f'{a if m>0 else b} > {b if m>0 else a} {abs(m):.2f}±{e:.2f}')
  print(p.ljust(11),'; '.join(z) or '–')
