# drittel.py <Name> …: Was machen Spieler im Angriffsdrittel je Zone? echt (120 Spiele, auf 80 Ballbesitze) gegen Spiel
import json,glob,sys
Q=lambda z:'Mitte' if abs(z)<9.15 else 'Halbraum' if abs(z)<20.16 else 'Flügel'
def show(t,G,f):
    n=len(G);R=[r for g in G for r in g];print(t,n,'Spiele, Aktionen im Angriffsdrittel je Spiel %.0f'%(sum(r[1]<=35 for r in R)/n*f))
    al=[r for r in R if r[1]<=35];print('   Anteil Aktionen: '+'  '.join(f'{q} {100*sum(Q(r[2])==q for r in al)/len(al):.0f} %' for q in('Mitte','Halbraum','Flügel')))
    e=[r for r in R if r[0]=='Pass' and r[1]>35 and r[3]<=35 and r[5]];print('   Eintritt per Pass %.1f je Spiel: '%(len(e)/n*f)+'  '.join(f'{q} {100*sum(Q(r[4])==q for r in e)/len(e):.0f} %' for q in('Mitte','Halbraum','Flügel')))
    for a,b in((25,35),(16.5,25),(0,16.5)):
        for q in('Mitte','Halbraum','Flügel'):
            v=[r for r in R if a<r[1]<=b and Q(r[2])==q]
            if len(v)<30: continue
            p=lambda c:100*sum(map(c,v))/len(v);P=lambda r:r[0]=='Pass';ok=[r for r in v if P(r)];box=lambda r:r[3]<16.5 and abs(r[4])<20.16
            print(f'   {a:4}–{b:4} m {q:8} {len(v)/n*f:5.1f} | Schuss {p(lambda r:r[0]=="Shot"):3.0f}  Flanke {p(lambda r:P(r) and r[6]):3.0f}  in den Strafraum {p(lambda r:P(r) and not r[6] and box(r) and r[1]>16.5):3.0f}  nach außen {p(lambda r:P(r) and not r[6] and Q(r[4])=="Flügel" and not box(r)):3.0f}  zurück {p(lambda r:P(r) and not r[6] and not box(r) and Q(r[4])!="Flügel" and r[3]>r[1]+2):3.0f}  sonst Pass {p(lambda r:P(r) and not r[6] and not box(r) and Q(r[4])!="Flügel" and r[3]<=r[1]+2):3.0f}  Verlust {p(lambda r:r[0] not in("Pass","Shot")):3.0f} | Passquote {100*sum(r[5] for r in ok)/max(1,len(ok)):.0f}')
E=[]
for f in glob.glob('dr/*.json'):
    E.append([[('Shot' if r[0]=='Shot' else 'Pass' if r[0]=='Pass' else 'Verlust'),*r[1:6],r[10]] for r in json.load(open(f)) if (r[0] in('Pass','Shot') or (r[0] in('Dispossessed','Miscontrol') or (r[0]=='Dribble' and not r[5]))) and r[9] not in('Corner','Free Kick','Throw-in','Goal Kick','Kick Off')])
show('echt',E,80/171)
for v in sys.argv[1:]: show(v,[g['r'] for f in glob.glob(f'd_{v}_[0-3].json') for g in json.load(open(f))],1)
