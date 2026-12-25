# Echte Schüsse aufs Tor (ohne Elfmeter, Freistöße und Kopfbälle; Tor oder gehalten): Trefferquote nach Entfernung, Ecke und Höhe
import json,glob,math
R=[r for f in glob.glob('echt/*.json') for r in json.load(open(f))];n=len(glob.glob('echt/*.json'))
A=[r for r in R if r[3]=='Open Play' and r[4]!='Head'];Z=[r for r in A if r[2] in('Goal','Saved')]
print(n,'Spiele; Schüsse mit Fuß aus dem Spiel',len(A),'aufs Tor (Tor/gehalten)',len(Z),'Quote %.1f %%'%(100*sum(r[2]=='Goal' for r in Z)/len(Z)))
YD=.9144*105/ (120*.9144)  # Feld 120×80 Einheiten -> 105×68 m
def geo(r):
    x,y=(120-r[0][0])*105/120,(r[0][1]-40)*68/80
    return math.hypot(x,y),math.degrees(math.atan2(abs(y),x)),y
def q(z): k=sum(r[2]=='Goal' for r in z);p=k/len(z) if z else 0;return f'{100*p:3.0f} % (±{100*math.sqrt(p*(1-p)/max(1,len(z))):.0f}, n={len(z)})'
B=((0,8),(8,13),(13,18),(18,24),(24,60))
for lo,hi in B:
    z=[r for r in Z if lo<=geo(r)[0]<hi];print(f'{lo}-{hi} m: {q(z)} | Winkel <20 {q([r for r in z if geo(r)[1]<20])} 20-45 {q([r for r in z if 20<=geo(r)[1]<45])} >45 {q([r for r in z if geo(r)[1]>=45])}')
# Endpunkt: Tor 36–44 in y, Höhe bis 2,67 Einheiten; bei Gehaltenen ist es der Ort der Parade (nicht die Torlinie) -> auf die Linie verlängern
def lin(r):
    (x,y),e=r[0],r[1];
    if e[0]-x<.5: return None
    return y+(e[1]-y)*(120-x)/(e[0]-x)
for lo,hi in B:
    o=f'{lo}-{hi} m Ziel (Anteil halbe Torbreite)'
    for a,b in((0,.33),(.33,.66),(.66,1.05)): o+=f' | {a}-{b}: '+q([r for r in Z if lo<=geo(r)[0]<hi and lin(r) is not None and a<=abs(lin(r)-40)/4<b])
    print(o)
for a,b in((-1.05,-.6),(-.6,-.2),(-.2,.2),(.2,.6),(.6,1.05)): print('seitlich ab 20°, Ziel',a,b,'(+ = lange Ecke)',q([r for r in Z if geo(r)[1]>=20 and lin(r) is not None and a<=-math.copysign(1,geo(r)[2])*(lin(r)-40)/4<b]))
for a,b in((0,.4),(.4,1),(1,1.7),(1.7,2.5)): print('Höhe',a,b,'m',q([r for r in Z if len(r[1])>2 and a<=r[1][2]*.9144<b]))
v=sorted(math.dist(r[0],r[1][:2])*.89/r[6] for r in Z if r[6]>.15);print('Tempo Median (Weg/Dauer) %.0f m/s, 25/75 %% %.0f/%.0f'%(v[len(v)//2],v[len(v)//4],v[3*len(v)//4]))
g=[(120-r[5][0])*105/120 for r in Z if r[5]];g.sort();print('Torwart steht vor der Linie Median %.1f m'%g[len(g)//2])
