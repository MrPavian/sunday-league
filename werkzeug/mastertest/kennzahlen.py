# Vergleich Version 173 gegen 174 je Platz und Paarung. Unsicherheit: Zählwerte als Poisson (Modell), Anteile binomial. * = mehr als 3 Standardfehler.
import json,glob,os,math,sys
M=os.path.dirname(os.path.abspath(__file__)); Z=sys.argv[1] if len(sys.argv)>1 else '120'
ZAHL=['goals','shots','corners','saves','fouls','freekicks','penalties','offsides','cards','passes']; ANT=['onTargetPct','strongWinPct','drawPct']
P=['parkplatz','hinterhof','park','halle','ascheplatz','rasenplatz','sportplatz','grossfeld','stadion']
def lies(v,p,k):
    f=f'{M}/k{v}/{p}-{k}-{Z}.txt'
    return json.loads(open(f).readline()) if os.path.exists(f) and os.path.getsize(f) else None
print('Platz/Paarung'.ljust(15)+''.join(x[:9].rjust(16) for x in ZAHL+ANT))
for p in P:
    for k in ['ss','ws','ww','bp']:
        a,b=lies(173,p,k),lies(174,p,k)
        if not a or not b: continue
        z=f'{p[:11]} {k}'.ljust(15)
        for x in ZAHL+ANT:
            u,w=a[x],b[x]; n=a['N']
            if x in ANT:
                m=n*(a['shots']+b['shots'])/2 if x=='onTargetPct' else n; q=max(.02,min(.98,(u+w)/200)); s=100*math.sqrt(2*q*(1-q)/m)
            else: s=math.sqrt((u+w)/n) if u+w else 1
            z+=f'{u:g}→{w:g}{"*" if abs(w-u)>3*s else " "}'.rjust(16)
        print(z)
