# gemeinsam.py: gleiche Auswertung für echt und Spiel. Eingabe je Spiel: Liste P von Ballbesitzen
# {team 0/1, t0, x (m vom eigenen Tor bei Beginn, 0–105), set (Beginn durch Standard), schuss (Zeit oder None), xg, strafraum (Zeit oder None), hz}
import collections
def besitze(P):
    S=[collections.Counter(),collections.Counter()]
    for i in range(1,len(P)):
        a,b=P[i-1],P[i]
        if b['set'] or a['hz']!=b['hz'] or a['team']==b['team']: continue
        s,g=S[a['team']],S[b['team']];xa=105-b['x'];z='e' if xa<35 else 'm' if xa<70 else 'a';hoch=b['x']>=70;sch=False;xg=0;st=False
        for q in P[i:]: # alles bis 15 s nach dem Wechsel, bis zur nächsten Unterbrechung; kurze Rückeroberungen dazwischen zählen mit
            if q is not b and (q['set'] or q['hz']!=b['hz'] or q['t0']-b['t0']>15): break
            if q['team']!=b['team']: continue
            if q['schuss'] is not None and q['schuss']-b['t0']<=15: sch=True;xg+=q['xg']
            st|=q['strafraum'] is not None and q['strafraum']-b['t0']<=15
        s['v']+=1;s['v_'+z]+=1;g['g']+=1;g['g_hoch']+=hoch;g['g_h57']+=b['x']>=57.5
        if hoch: g['gh_schuss']+=sch;g['gh_xg']+=xg
        n=P[i+1] if i+1<len(P) and P[i+1]['hz']==b['hz'] else None
        if n:
            d=n['t0']-b['t0']
            for q in(5,8): s[f'z{q}_'+z]+=not n['set'] and n['team']==a['team'] and d<=q
        if xa>=52.5: s['vh']+=1;s['vh_schuss']+=sch;s['vh_xg']+=xg;s['vh_straf']+=st
    return S
R=lambda a,b,f=100:(lambda c:f*c[a]/max(1e-9,c[b]))
Q=[('PPDA (Pässe des Gegners je Abwehraktion)',R('ppda_p','ppda_d',1)),
 ('Ballgewinne: hoch (≤ 35 m vor dem Tor) %',R('g_hoch','g')),('Ballgewinne: ab 5 m hinter der Mittellinie %',R('g_h57','g')),('Schuss ≤ 15 s nach hohem Ballgewinn %',R('gh_schuss','g_hoch')),
 ('Verlust im letzten Drittel: zurück ≤ 5 s %',R('z5_a','v_a')),('… ≤ 8 s %',R('z8_a','v_a')),('Verlust in der Mitte: zurück ≤ 5 s %',R('z5_m','v_m')),('… ≤ 8 s %',R('z8_m','v_m')),
 ('Ballverluste: eigenes Drittel %',R('v_e','v')),('Ballverluste: letztes Drittel %',R('v_a','v')),
 ('Verlust gegn. Hälfte: Gegner im Strafraum ≤ 15 s %',R('vh_straf','vh')),('… Gegner schießt ≤ 15 s %',R('vh_schuss','vh')),('… Chancenwert je 100 Verluste',R('vh_xg','vh'))]
