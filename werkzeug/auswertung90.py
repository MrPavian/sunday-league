# Kennzahlen der langen Läufe für ROADMAP 90: python3 auswertung90.py <Ordner mit .txt/.json>
import json,sys,re,glob,collections
d=sys.argv[1]
def num(s):
    try: return float(s)
    except: return None
for f in sorted(glob.glob(d+'/*.json')):
    b=f.split('/')[-1][:-5]; c=json.load(open(f)); t=open(f[:-5]+'.txt').read()
    J={int(m[1]):(int(m[2]),int(m[3]),int(m[4])) for m in re.finditer(r'^J (\d+) L(\d+) ein (\d+) aus (\d+)',t,re.M)}
    rows=[r for r in (re.split(r'\s*│\s*',l.strip('│ ')) for l in t.split('\n') if l.startswith('│')) if r and len(r)>12 and (r[1].isdigit())]
    hd=[re.split(r'\s*│\s*',l.strip('│ ')) for l in t.split('\n') if l.startswith('│') and 'Kasse' in l][0]
    R=[dict(zip(hd,r)) for r in rows]
    R=[r for r in R if r.get('S','').isdigit()]
    by={int(r['S']):r for r in R}
    g=lambda s,k: by[s].get(k,'?').strip("'") if s in by else '-'
    keys=list(R[0])
    kb=[k for k in keys if k.strip()=='KB'][0]; amt=[k for k in keys if 'Amt' in k][0]; l=[k for k in keys if k.strip()=='L'][0]; ms=[k for k in keys if k.strip().startswith('ms')][0]
    print('##',b)
    print('  Liga  S1/5/10/20/30:',*[g(s,l) for s in (1,5,10,20,30)],'| Kasse:',*[g(s,'Kasse') for s in (1,5,10,20,30)],'| KB:',*[g(s,kb) for s in (1,5,10,20,30)])
    amts=[(int(r['S']),r[amt].strip("'")) for r in R]; 
    wech=[s for (s,a),(s2,a2) in zip(amts,amts[1:]) if a!=a2]; print('  Amt-Wechsel nach Saison',wech,'| ms je Saison min/max',min(num(r[ms]) for r in R),max(num(r[ms]) for r in R))
    print('  Jahresbilanz ein/aus S5,10,20,30:',*[f'{J[s][1]//1000}/{J[s][2]//1000}' for s in (5,10,20,30) if s in J],'| Überschuss letzte 5 J:',[ (J[s][1]-J[s][2])//1000 for s in range(26,31) if s in J])
    L=c.get('legacy',{}); print('  Ären',len(L.get('eras',[])),'| Legenden',len(L.get('legends',c.get('legends',[])) or []),'| Chronik',len(c['saga']['chronicle']),'| Vereine',len(c.get('pastClubs') or [])+1,'| Trainer',c.get('hiredCount'),'| Tote',len((c.get('farewell') or {}).get('dead',[])),'| Bauten',len((c.get('facilities') or {}).get('built',{})))
    fe=re.search(r'Rechenzeit gesamt (\d+) s, Fehler (\d+)',t); an=re.search(r'Anliegen (\d+) verschiedene (\d+)',t); ne=re.search(r'Neue Anliegen je Saison (\{.*?\})',t)
    nn=json.loads(ne[1]); print('  Anliegen',an[1],'verschiedene',an[2],'| neu S1–3',sum(v for k,v in nn.items() if int(k)<=3),'S4–10',sum(v for k,v in nn.items() if 4<=int(k)<=10),'ab S11',sum(v for k,v in nn.items() if int(k)>10),'| Rechenzeit',fe[1],'s Fehler',fe[2])
    bail=[int(x) for x in re.findall(r'Zuschuss vom Vorstand (\d+)',t)]; print('  Rettungen in den größten Posten',bail)
