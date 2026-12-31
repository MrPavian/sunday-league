# schalter.py: jeder Schalter aus gegen basis (gepaart je Spiel, gleiche Startwerte). Ausgabe: Mittel je Spiel, Abweichung in Standardfehlern (* über 3 SE).
import json,glob,os,math,sys
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'schalter')
def lade(n): return {g['i']:g for f in glob.glob(f'{D}/{n}-?.json') for g in json.load(open(f))}
B=lade('basis'); K=[('Tore',lambda g:sum(g['tore'])),('Schüsse',lambda g:g['c'].get('shot',0)),('Paraden',lambda g:g['c'].get('save',0)),('Pässe',lambda g:g['c'].get('pass',0)),('Abseits',lambda g:g['c'].get('offside',0)),('Fouls',lambda g:g['c'].get('foul',0)),('Elfer',lambda g:g['c'].get('sp_penalty',0)),('Freist.',lambda g:g['c'].get('sp_freekick',0)),('Ecken',lambda g:g['c'].get('sp_corner',0))]
namen=['basis']+sorted({os.path.basename(f)[:-7] for f in glob.glob(f'{D}/*-?.json')}-{'basis'},key=lambda n:(n!='basis173',n))
print('Schalter aus'.ljust(13),'Spiele',*[k.rjust(14) for k,_ in K])
for n in namen:
  X=lade(n); ids=sorted(set(X)&set(B)); z=[]
  for _,f in K:
    m=sum(f(X[i]) for i in ids)/len(ids)
    if n=='basis': s=math.sqrt(sum((f(X[i])-m)**2 for i in ids)/(len(ids)-1)/len(ids)); z.append(f'{m:.2f}±{s:.2f} ')
    else:
      d=[f(X[i])-f(B[i]) for i in ids]; q=sum(d)/len(d); s=math.sqrt(sum((x-q)**2 for x in d)/(len(d)-1)/len(d)) or 1; z.append(f'{m:.2f} ({q/s:+.1f}){"*" if abs(q)>3*s else " "}')
  print(n.ljust(13),str(len(ids)).rjust(6),*[x.rjust(14) for x in z])
