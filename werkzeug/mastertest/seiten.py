import json,glob,sys,collections
aus=sys.argv[1]; T=collections.defaultdict(lambda:[set(),'']); n=0
for f in glob.glob(aus+'/erg-*.json'):
  for o in json.load(open(f)):
    n+=1; w=f"{o['stand']}/{o['lang']}/{o['size']}"
    for k in ('kaputt','sprache','ab','raus','klein','axe','fehler'):
      for v in o.get(k) or []:
        s=v.split('Element has')[0][:70] if k=='axe' else (v.split(':')[0] if k=='ab' else v[:110]); key=(k,o['seite'],s); T[key][0].add(w); T[key][1]=T[key][1] or v
    if o.get('scroll'): T[('scroll',o['seite'],'')][0].add(w)
print(n,'Seiten'); sel=sys.argv[2].split(',') if len(sys.argv)>2 else None
for (k,s,_),(w,v) in sorted(T.items(),key=lambda x:(x[0][0],-len(x[1][0]))):
  if sel and k not in sel: continue
  print(f'{k:8}{s:10}{len(w):3}x {v[:230]}   [{", ".join(sorted(w)[:3])}]')
