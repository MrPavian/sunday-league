# Hängt an jeden chronicle(…)-Aufruf Art und Personen: python3 annotieren.py <Repo>
import re,sys,glob
R=sys.argv[1]+'/src/career/'
P=lambda i,n: "{ [`p${%s}`]: %s }"%(i,n)
H="{ [`h${h.id}`]: h.name }"
M={
'academy':['titel_klein','titel_klein','titel_klein','nlz','meilenstein'],
'afterwards':['erbe'],'assembly':['versammlung'],
'awards':[("award.kind === 'season' ? 'spieler_saison' : 'spieler_monat'",P('award.idx','award.name'))],
'board':['saisonziel'],'bonuses':[('star',P('t.idx','playerOf(c, t.idx).name'))],'career':['wappen'],'clubchange':['verein_neu'],
'clublife':['meilenstein',('ehrennadel',P('ctx.idx','ctx.name'))],
'coachawards':[("award.kind === 'season' ? 'trainer_saison' : 'trainer_monat'","c.hired ? { [`h${c.hired.id}`]: c.hired.name } : undefined")],
'coachtalk':[('trainer_vertrag',H),('trainer_weg',H)],'contracts':[('spieler_weg',P('idx','name'))],'debt':['strafe'],'derby':['derbysieg'],
'deskstories':['geschichte']*20,
'europa':['europapokal','finale'],'facilities':['bau'],'farewell':[('tod',"p.idx != null ? "+P('p.idx','p.name')+" : undefined")],'festival':['fest'],'futureplan':['plan','plan_ende'],
'generations':[('familie',"{ [`p${idx}`]: player.name, [`p${a.idx}`]: a.name }"),('familie',P('idx','p.name'))],
'goalofmonth':['tor_monat'],'health':[('karriereende',P('s','name')),'meilenstein'],
'injuries':[('karriereende',P('ctx.idx',"name ?? 'Ein Spieler'")),('karriereende',P('ctx.idx','name'))],
'legacy':[('amt',P('k.idx','playerOf(c, k.idx).name')),'meilenstein','meilenstein',('amt',"old?.idx != null ? "+P('old.idx','oldName')+" : undefined"),('trainer_weg',"{ [`h${c.hired.id}`]: c.hired.name }"),('amt',P('idx','cand.name'))],
'memory':['ausgerechnet'],'natcoach':['nationaltrainer'],'nationalteams':['turnier',('weltmeister',P('o.idx','o.name'))],
'oldboys':['gruendung',('alte_herren',P('idx','playerOf(c, idx).name')),'titel_klein'],'opponents':['rudel'],'outfitter':['sponsor'],'platz':['pacht','grundstueck'],
'poaching':[('spieler_weg',P('ctx.s','n')),('profi',P('ctx.s','name'))],
'pokal':['pokal','pokal','pokalsieg','pokalsieg','pokalsieg','finale'],
'president':[('amt',"{ ...(k.idx != null && "+P('k.idx','name')+"), [`h${(c.hiredCount ?? 0) + 1}`]: cand.name }"),('trainer_neu',"{ [`h${c.hired.id}`]: cand.name }"),('trainer_entlassen',H),('trainer_entlassen',H),('trainer_weg',H),('trainer_weg',H)],
'pressure':["abwahl",'misstrauen'],'pub':[('traum',P('idx','playerOf(c, idx).name'))],
'sagas':[None,'platz_kampf','pacht','gruendung',('rueckkehr',P('pro.idx','pro.name')),'jubilaeum',('profi',P('ctx.s','p.name')),'platz_ende','platz_ende','titel_klein','fusion'],
'seasonevents':['meilenstein'],'sponsors':['sponsor','sponsor','sponsor_weg','namensrecht','sponsor_weg','geschichte','geschichte'],
'teamevents':['auswahl'],'teenlife':['nlz','nlz'],'tiger':['geschichte'],'tournament':['pokalsieg','finale','sommerpokal'],'transfers':[('spieler_neu',P('idx','name'))],
'trip':['fahrt'],'women':['titel_klein'],'youthleague':['auswahl'],
}
def end(s,i):
    # i = Stelle hinter der öffnenden Klammer; liefert die Stelle der schließenden
    st=['(']; 
    while True:
        ch=s[i]; top=st[-1]
        if top=="'" or top=='"':
            if ch=='\\': i+=1
            elif ch==top: st.pop()
        elif top=='`':
            if ch=='\\': i+=1
            elif ch=='`': st.pop()
            elif s[i:i+2]=='${': st.append('{'); i+=1
        else:
            if ch in "'\"`": st.append(ch)
            elif ch in '([{': st.append(ch)
            elif ch in ')]}':
                st.pop()
                if not st: return i
        i+=1
tot=0; out={}
for f in sorted(glob.glob(R+'*.js')):
    n=f[len(R):-3]; s=open(f).read()
    hits=[m for m in re.finditer(r"(?<![\w.])chronicle(Once)?\((?=c, |career, )",s) if not s[:m.start()].endswith('function ') and not s[s.rfind('\n',0,m.start())+1:m.start()].lstrip().startswith('//')]
    if not hits: continue
    want=M.get(n); assert want is not None and len(want)==len(hits),(n,len(hits),want and len(want))
    for m,w in reversed(list(zip(hits,want))):
        if w is None: continue
        e=end(s,m.end()); k,p=(w if isinstance(w,tuple) else (w,None))
        k=k if '?' in k else f"'{k}'"
        body=s[m.end():e].rstrip()
        s=s[:m.end()]+body+f", {k}"+(f", {p}" if p else '')+s[e:]; tot+=1
    out[f]=s
for f,s in out.items(): open(f,'w').write(s)
print('angemerkt',tot)
