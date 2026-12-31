import json, html
b='/tmp/claude-0/s/856900208832/scratchpad/regie/texte-'
D,E=[json.load(open(b+l+'.json')) for l in ('de','en')]
h=html.escape
def two(d,e,tag='p',cls=''):
    return f'<{tag} class="de {cls}">{h(d)}</{tag}><{tag} class="en {cls}" lang="en">{h(e)}</{tag}>'
def uniq(a,b):
    seen=set(); out=[]
    for x,y in zip(a,b):
        k=x[:20]
        if k in seen: continue
        seen.add(k); out.append((x,y))
    return out
INFO={
 'abschied':('Todesfall im Verein','Jeder ab 18 mit genau der amtlichen Sterberate seines Alters. Im Rechenlauf etwa einmal in acht Saisons, im Mittel mit 81 Jahren. Nie in den ersten zwei Saisons, danach liegen mindestens zwei Saisons dazwischen.'),
 'abschied_zweiter':('Weiterer Todesfall (das Turnier trägt schon einen Namen)','Wie oben, nur die erste Antwort ist anders.'),
 'grippe':('Grippe','Jeden Winter trifft es rund 14 % des Kaders für eine Woche. Die Entscheidung kommt höchstens alle drei Saisons, sonst fehlen die Kranken einfach.'),
 'amt_krank':('Lange Krankheit im Ehrenamt','In der Statistik rund 7,5 Fälle je 100 Berufstätige im Jahr, im Rechenlauf etwa einmal in 15 Saisons. Danach Rückkehr nach 7 bis 14 Wochen.'),
 'herz':('Herzprobleme (Ehrenamt)','Selten, nach Alter. Es geht immer gut aus.'),
 'herz_ah':('Herzprobleme (Alte Herren)','Wie oben, nur die Anrede und die erste Antwort sind anders.'),
 'vorsorge':('Vorsorge','Ab der zweiten Saison, alle zwei Jahre, bis der Kurs gemacht ist.'),
 'defi':('Defibrillator','Zwei Jahre nach dem Kurs, wenn genug Geld da ist.'),
 'zusammenbruch':('Zusammenbruch am Spielfeldrand, ohne Vorsorge','Höchstens einmal je Karriere. Der Mann überlebt immer.'),
 'zusammenbruch_kurs':('Zusammenbruch, wenn zwei den Kurs haben',''),
 'zusammenbruch_defi':('Zusammenbruch, wenn auch der Defibrillator da ist',''),
 'knie_angst':('Angst nach dem Kreuzbandriss','Bei einem Viertel derer, die nach einem Kreuzbandriss zurückkommen.'),
 'umschulung':('Neuanfang nach der Sportinvalidität','Einige Wochen später, wenn er noch kein Amt im Verein hat.'),
 'formtief':('Formtief','Höchstens einmal je Saison, wenn bei einem Spieler gerade nichts klappt.'),
 'tief':('Depression','Im Rechenlauf etwa einmal in acht Saisons, seltener als in Wirklichkeit. Er kommt immer zurück: mit Arzt nach 12 Wochen, mit Geduld nach 15, unter Druck erst nach 18.'),
 'tief_besuch':('Depression, der erste Besuch','Rund einen Monat vor der Rückkehr.'),
 'gerettet_dank':('NEU: Der Gerettete kommt wieder','Sechs Wochen nach dem Zusammenbruch. Er bleibt danach als Stammgast am Zaun. 46 € je Gast ist die durchschnittliche Spende in Deutschland (Deutscher Spendenrat, 2025). 25 Gäste bezahlen genau den Defibrillator.'),
 'gerettet_dank_defi':('NEU: Der Gerettete kommt wieder, wenn schon ein Defibrillator da ist','Wie oben, nur die Spende bleibt in der Kasse (12 bis 25 Gäste).'),
 'nachlass_geld':('NEU: Erbe','Fünf Wochen nach einem Todesfall, bei etwa jedem vierten. 100 bis 1.000.000 €: sechs von zehn Erbschaften bis 1.000 €, drei von zehn bis 10.000 €, neun von hundert bis 100.000 €, eine von hundert darüber. Trikots und Fest kosten höchstens 1.000 €. Alle drei Antworten heben die Stimmung gleich.'),
 'nachlass_geld_gross':('NEU: Großes Erbe ab 100.000 €','Eine von hundert Erbschaften. Es steht auch im Kreisblatt und in der Vereinschronik.'),
 'nachlass_stueck':('NEU: Erinnerungsstück','Fünf Wochen nach einem Todesfall, bei etwa drei von vier. Alle drei Antworten heben die Stimmung gleich.'),
 'offenes_ohr':('NEU: Er will für andere da sein','Acht Wochen nach der Rückkehr aus der Depression.'),
}
ORDER=[('Abschied',['abschied','abschied_zweiter','nachlass_geld','nachlass_geld_gross','nachlass_stueck']),('Krankheit',['grippe','amt_krank','herz','herz_ah']),('Vorsorge',['vorsorge','defi','zusammenbruch','zusammenbruch_kurs','zusammenbruch_defi','gerettet_dank','gerettet_dank_defi']),('Verletzung',['knie_angst','umschulung']),('Psyche',['formtief','tief','tief_besuch','offenes_ohr'])]
de={x['id']:x for x in D['out']}; en={x['id']:x for x in E['out']}
P=[]; n=0
def lst(a,b): return '<ul>'+''.join(f'<li>{two(x,y,"span")}</li>' for x,y in uniq2(a,b))+'</ul>'
def uniq2(a,b): return list(zip(a,b))
for part,ids in ORDER:
    P.append(f'<h2>{part}</h2>')
    if part=='Abschied':
        P.append('<h3>Chatzeilen, damit man die älteren Mitglieder vorher kennenlernt</h3>')
        for k in D['lines']:
            P.append(f'<h4>{two(D["info"][k]["what"],E["info"][k]["what"],"span")}</h4>'+lst(D['lines'][k],E['lines'][k]))
    for i in ids:
        n+=1; x,y=de[i],en[i]; t,note=INFO[i]
        P.append(f'<section><h3>{n}. {h(t)}</h3>'+(f'<p class="note">{h(note)}</p>' if note else '')+two(x['text'],y['text'],cls='text'))
        for o,q in zip(x['options'],y['options']):
            P.append(f'<div class="opt">{two(o["label"],q["label"],cls="label")}'+''.join(two(a,c) for a,c in uniq(o['results'],q['results']))+'</div>')
        P.append('</section>')
    if part=='Abschied':
        P.append('<h3>NEU: Alle Erinnerungsstücke, je nach Mensch</h3>'+lst(D['stuecke'],E['stuecke']))
        P.append('<h3>Nachrufe im Kreisblatt</h3>'+lst(D['obits'],E['obits']))
        P.append('<h3>So steht es in der Entscheidung bei jüngeren Menschen</h3>'+lst(D['news'][1:],E['news'][1:]))
        P.append('<h3>Im 3D-Spiel</h3>'+lst(['Schweigeminute für Horst Beispiel','Im Gedenken an Horst Beispiel trägt unsere Mannschaft heute Trauerflor.'],["A minute's silence for Horst Beispiel",STORY_EN:=json.load(open(b+'crawl.json'))]))
        P.append('<h3>Im Museum</h3>'+lst(['In Erinnerung','gestorben in Saison 4 mit 84 Jahren'],['In memory','died in season 4, aged 84']))
    if part=='Krankheit': P.append('<h3>Rückkehr ins Amt</h3>'+lst(D['back'][:3],E['back'][:3]))
    if part=='Verletzung': P.append('<h3>Zweiter Kreuzbandriss</h3>'+lst([D['again']],[E['again']]))
    if part=='Psyche': P.append('<h3>NEU: Die Mannschaft nimmt Anteil (Chat)</h3>'+lst(D['anteil'],E['anteil'])); P.append('<h3>Rückkehr nach der Depression</h3>'+lst(D['back'][3:],E['back'][3:])); P.append('<h3>Kurze Absagen im Chat</h3>'+lst(['Grippe. Ich liege flach.']+D['short'],["Flu. I'm flat on my back."]+E['short']))
page=f'''<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Lebenswege: alle Texte</title><style>
:root{{color-scheme:light dark;--bg:#f6f5f1;--fg:#20221f;--mute:#62665e;--card:#fff;--line:#d9d8d0;--acc:#1f6b3a}}
@media(prefers-color-scheme:dark){{:root{{--bg:#151815;--fg:#e8e9e3;--mute:#a1a79b;--card:#1e221e;--line:#363c35;--acc:#7fce9a}}}}
*{{box-sizing:border-box}}body{{margin:0 auto;max-width:44rem;padding:1rem 1rem 4rem;background:var(--bg);color:var(--fg);font:17px/1.5 system-ui,sans-serif;overflow-wrap:anywhere}}
h1{{font-size:1.6rem;line-height:1.2;margin:.5rem 0}}h2{{margin:2.6rem 0 .4rem;font-size:1.35rem;border-bottom:2px solid var(--acc);padding-bottom:.25rem}}h3{{margin:1.5rem 0 .3rem;font-size:1.05rem}}h4{{margin:.9rem 0 .1rem;font-size:1rem}}
section{{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:.2rem 1rem 1rem;margin:1rem 0}}section h3{{margin-top:.8rem}}
p{{margin:.35rem 0}}.note{{color:var(--mute);font-size:.9rem}}.text{{font-size:1.08rem}}.opt{{border-top:1px solid var(--line);margin-top:.8rem;padding-top:.5rem}}.label{{font-weight:650;color:var(--acc)}}
ul{{padding-left:1.1rem;margin:.3rem 0}}li{{margin:.4rem 0}}.en{{display:none}}span.de,span.en{{}}body.en .en{{display:block}}body.en .de{{display:none}}body.both .en{{display:block;color:var(--mute);font-size:.92em}}body.both span.de{{display:block}}
nav{{position:sticky;top:0;display:flex;gap:.5rem;background:var(--bg);padding:.6rem 0;z-index:1}}nav button{{flex:1;min-height:44px;font:inherit;border:1px solid var(--line);border-radius:8px;background:var(--card);color:var(--fg)}}nav button[aria-pressed=true]{{background:var(--acc);color:var(--bg);border-color:var(--acc)}}
</style></head><body><h1>Lebenswege: alle Texte zum Lesen</h1><p>Alles ist noch ausgeschaltet. Fett steht, was du im Spiel antippst, darunter, was dann passiert. Mehrere Absätze unter einer Antwort sind verschiedene Ausgänge. Die Namen sind Beispiele. Was seit der letzten Fassung dazugekommen ist, trägt das Wort NEU. Außerdem neu: Nach einem Todesfall sinkt die Stimmung drei Wochen lang etwas, egal wie du dich entscheidest.</p>
<nav><button data-m="" aria-pressed="true">Deutsch</button><button data-m="en" aria-pressed="false">Englisch</button><button data-m="both" aria-pressed="false">Beides</button></nav>
{"".join(P)}
<script>document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{{document.body.className=b.dataset.m;document.querySelectorAll('nav button').forEach(x=>x.setAttribute('aria-pressed',x===b))}})</script></body></html>'''
open('/tmp/claude-0/s/856900208832/scratchpad/lebenswege-texte.html','w').write(page); print(len(page),n)
