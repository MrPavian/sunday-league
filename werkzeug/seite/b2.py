# b2.py <Platz> <Basis> <Name>…: links und rechts zusammen, gepaart gegen dieselben Spiele ohne Befehl; Anteil der Befehlsseite an den Eintritten ins letzte Drittel; optional VON=<Startwert>
import json,glob,sys,math,os
import numpy as np
pl=sys.argv[1];von=int(os.environ.get('VON',0));P='/tmp/claude-0/s/856900208832/scratchpad/seit/s/'
def L(n,b): return {g['i']:g for f in glob.glob(f'{P}{n}-{pl}-{b}_*.json') for g in json.load(open(f)) if g['i']>=von}
A=L(sys.argv[2],'-');print(f"{pl} ohne Befehl: {len(A)} Spiele, Tore {np.mean([sum(g['tore']) for g in A.values()]):.2f}, Schüsse {np.mean([g['T'][0]['sch'] for g in A.values()]):.1f}, Eintritte links {100*sum(g['T'][0]['ein'][0] for g in A.values())/sum(sum(g['T'][0]['ein']) for g in A.values()):.0f} %")
for n in sys.argv[3:]:
    r=[(b,i,g) for b in ('side.left','side.right') for i,g in L(n,b).items() if i in A]
    if not r: continue
    d=lambda f:[f(g)-f(A[i]) for b,i,g in r]; ms=lambda v:f'{np.mean(v):+.2f} ± {np.std(v,ddof=1)/math.sqrt(len(v)):.2f}'
    e=sum((0 if b=='side.left' else 2) >= 0 and g['T'][0]['ein'][0 if b=='side.left' else 2] for b,i,g in r)/sum(sum(g['T'][0]['ein']) for b,i,g in r)
    o=sum(g['T'][0]['ein'][2 if b=='side.left' else 0] for b,i,g in r)/sum(sum(g['T'][0]['ein']) for b,i,g in r); T=[sum(g['tore']) for b,i,g in r]
    print(f"{n:10} {len(r):4} | Tordifferenz {ms(d(lambda g:g['tore'][0]-g['tore'][1]))} | Chancenwert {ms(d(lambda g:g['T'][0]['xg']-g['T'][1]['xg']))} | eigene Schüsse {ms(d(lambda g:g['T'][0]['sch']))}, eigene Tore {ms(d(lambda g:g['tore'][0]))} | Befehlsseite {100*e:.0f} %, Gegenseite {100*o:.0f} % | Tore je Spiel {np.mean(T):.2f}, 0–1 Tore {100*np.mean([t<=1 for t in T]):.0f} %, 5+ {100*np.mean([t>=5 for t in T]):.0f} %")
