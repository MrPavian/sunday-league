// Aussprache für den Stadionsprecher: Wort im Spiel = so geschrieben, wie es das Modell richtig liest. Nur Wörter, die es sonst falsch liest
// (geprüft an der Lautschrift). Vereinsformen liest man wie im Alltag: TuS und SuS als Wort, SpVgg als Spielvereinigung.
const table = (s) => new Map(s.trim().split(/\s*\|\s*/).map((x) => x.split('=')));
const WORDS = {
  de: table(`TuS=Tuss|SuS=Suss|SpVgg=Spielvereinigung|II=zwei|III=drei|&=und|United=Juneitid|Athletic=Äthlettick
|Kevin=Kewwin|Justin=Dschastin|Dustin=Dastin|Marcel=Marsell|Mike=Maik|Luke=Luhk|Vincent=Winzent|Steven=Stiewen|Sven=Swenn|Sven-Ole=Swennohle|Jens=Jenns|Ben=Benn|Colin=Kollin|Joel=Johell
|Andre=Andree|Diego=Di-ehgo|Ingo=Inn-go|Tjark=Tiark|Dmitri=Dimitri|Dmytro=Dimitro|Beyer=Baier|Hacker=Hakker|May=Mai|Weitzel=Waizel|Voß=Foß|Jamal=Dschamal|Javid=Dschawid|Jawad=Dschawad|Jerome=Scheromm
|Łukasz=Lukasch|Michał=Michau|Paweł=Pawell|Rafał=Rafau|Krzysztof=Krischtoff|Bartosz=Bartosch|Mateusz=Mateusch|Dariusz=Dariusch|Tomasz=Tomasch|Grzegorz=Dschegosch|Szymon=Schimonn|Wojciech=Wojtschech
|João=Schuau|Răzvan=Raswan|Dragoș=Dragosch|Ionuț=Jonutz|Lucian=Lutschian|Ștefan=Stefan|Tarık=Tarick|Oğuz=Ouhs|Ozan=Osan|Hamza=Hamsa|Can=Dschann|Cem=Dschemm|Deniz=Deniss|Berkay=Berkai|Payam=Pajam
|Francesco=Frantschesko|Vincenzo=Wintschenzo|Giuseppe=Dschuseppe|Gianluca=Dschannluka|Giorgos=Jorgos|Panagiotis=Panajotis|Kwame=Quame|Kwabena=Quabena|Yaw=Jau|Kojo=Kodscho|Seydou=Sejdu|Saeed=Sa-ihd
|Reza=Resa|Zoran=Soran|Zabi=Sabi|Khanh=Kann|Anh=Ann|Thanh=Tann|Minh=Minn|Vinh=Winn|Ljubomir=Lubomir|Bashir=Baschir|Khaled=Kaled|Besnik=Bessnick|Mirza=Mirsa
|Nguyen=Nujen|Ngo=Noh|Huynh=Huinn|Kılıç=Kilitsch|Koç=Kotsch|Yılmaz=Jilmas|Yıldız=Jildis|Yıldırım=Jildirim|Korkmaz=Korkmas|Çelik=Tschelick|Çetin=Tschetin|Şahin=Schahin|Doğan=Do-ahn|Güneş=Günesch|Öztürk=Ös-türk|Özdemir=Össdemir|Akın=Akinn
|Stoica=Stoika|Khalil=Kalihl|Wieczorek=Witschorek|Mancini=Mantschini|Rezaei=Resa-i|Król=Kruhl|Krasniqi=Krassnitschi|Zeqiri=Setschiri|Bytyqi=Bütütschi|Zieliński=Schelinski|Kamiński=Kaminski|Szymański=Schimanski|Jabłoński=Jablonski
|Wiśniewski=Wischnjeffski|Wisniewski=Wissnjeffski|Olszewski=Olschewski|Dąbrowski=Dombrowski|Szepanski=Schepanski|Przybylski=Schibilski|Czerwinski=Tscherwinski|Krawczyk=Krawtschick|Kowalczyk=Kowaltschick|Kowalczik=Kowaltschick|Brzoska=Broska
|Sobczak=Sobtschack|Kaczmarek=Katschmareck|Stępień=Stempjenn|Zając=Sajonz|Wójcik=Wujtschick|Wróbel=Wrubel|Mazur=Masur|Hryzenko=Risenko|Ciobanu=Tschobanu|Constantin=Konstantin|Tkatschenko=Katschenko|Kuznetsov=Kusnezoff|Lazăr=Lasar
|Knežević=Kneschewitsch|Begić=Bägitsch|Stojanović=Stojanowitsch|Perić=Peritsch|Đorđević=Dschordschewitsch|Ilić=Ilitsch|Kovačević=Kowatschewitsch|Babić=Babitsch|Mehmedović=Mehmedowitsch|Popović=Popowitsch|Marić=Maritsch|Jovanović=Jowanowitsch
|Pavlović=Pawlowitsch|Lukić=Lukitsch|Petrović=Petrowitsch|Vuković=Wukowitsch|Hodžić=Hodschitsch|Nikolić=Nikolitsch|Marković=Markowitsch|Bagheri=Bageri|Shirazi=Schirasi|Shala=Schala|Hashemi=Haschemi|Gashi=Gaschi|Kazemi=Kasemi|Azizi=Asisi
|Nazari=Nasari|Zamani=Samani|Zazai=Sasai|Ahmadzai=Achmadsai|Hosseini=Hossejni|Sadeghi=Sadegi|Rexhepi=Redschepi|Ricci=Ritschi|Giordano=Dschordano|Ouattara=Uattara|Adjei=Adschai|Adeyemi=Adejemi|Ndiaye=Endjai|Mbaye=Embai|Ayoub=Ajuhb
|Darwish=Darwisch|Georgiew=Georgijeff|Iliew=Ilijeff|Vlachos=Flachos|Pereira=Perejra|Ferreira=Ferrejra|Oliveira=Olivejra
|Thornmere=Sornmier|Rovers=Rowers|Harrowdale=Härrodejl|City=Sitti|Wexbridge=Wexbridsch|Coldbrook=Koldbruck|Town=Taun|Real=Reahl|Montaviña=Montawinja|Atlético=Atlettiko|Atletico=Atlettiko|Valdeoro=Waldeoro
|Castrellana=Kastreljana|Montevalle=Montewalle|Castelnero=Kastelnero|Rocciabella=Rotschabella|Olympique=Olimpick|Valmoreau=Walmoro|Saint-Brévin=Säng-Brewäng|Stade=Stahd
|Clairmont-sur-Lys=Klärmong-sür-Lis|Rochebelle=Roschbell|Montauvin=Montowäng|Vilamar=Wilamar|Dijkhaven=Daikhafen|Veldrecht=Feldrecht|Zandmeer=Sandmehr|Oostbrugge=Ohstbrügge|Royal=Roiahl|Yeşilova=Jeschilowa|Denizkent=Deniskent|Horní=Horni
|Vranov=Wranow|Kamenná=Kamenna|Ves=Wess|Thyella=Tiella|Inverlochy=Inwerlocki|Thistle=Sissel|Ardcraig=Ardkräg|Lac-Bleu=Lack-Blö|Fjordvik=Fjordwick|Bjørkdal=Björkdal|Søholm=Söholm|Kystby=Küstbü|Vestermark=Westermark|Kamenovac=Kamenowatz
|Zelengaj=Selengai|Brdovac=Berdowatz|Rečni=Retschni|Lipovica=Lipowitza|Brzozów=Broschuff|Górny=Gurni|Wisłoka=Wiswoka|Nowogród=Nowogrudd|Sjövik=Schöwick|Granås=Granos|Älvdala=Älfdala|Tiszafalva=Tissafalwa|Hegyvár=Hedjwar|Stepove=Stepowe
|Dniprove=Dniprowe|Lisovyi=Lisowi|Valea=Walea|Verde=Werde|Muntenița=Munteniza|Dacia=Datschia|Râușor=Rauschor|Curaçao=Kürassao|Chile=Tschile|USA=U S A|Venezuela=Wenezuela|Vanuatu=Wanuatu|Vietnam=Wiätnam|Wales=Wejls`),
  en: table(`Aidan=Ayden|Cian=Keean|Ciaran=Keeran|Kiran=Keeran|Colin=Collin|Colm=Collum|Eoin=Owen|Michał=Meehow|Paweł=Pahvel|João=Jwow|Kwame=Kwahmay|Max=Macks|Nikhil=Nickill|Oisin=Osheen|Padraig=Pawdrick|Piotr=Pyotter|Shoaib=Showabe
|Tadhg=Tighg|Tunde=Toonday|Umar=Oomar|Ade=Adday|Ionuț=Yonoots|Varun=Vahroon|Segun=Shaygoon|Eze=Ezzay|Haque=Hack|Horváth=Horvat|Kovács=Kovatch|Javed=Javvid|Lewandowski=Levandovski|Miah=Meeah|Ogunleye=Ogunlayay|Siddiqui=Siddeekee
|Wiśniewski=Vishnefski|Woźniak=Vozniack|Szymański=Shimanski|Warsame=Warsahmay|Bērziņš=Bairzinsh|TuS=Tooss|SpVgg=S V|II=two|III=three|&=and
|Rečni=Retchni|Yeşilova=Yeshilova|Brzozów=Bzhozoof|Górny=Goornee|Wisłoka=Viswoka|Nowogród=Novogrood|Dijkhaven=Dykehaven|Montaviña=Montaveenya|Castrellana=Castreyana|Saint-Brévin=San Brevan|Lac-Bleu=Lack Bluh|Bjørkdal=Byorkdahl
|Søholm=Surholm|Curaçao=Curasow|Älvdala=Elvdahla|Granås=Granose|Sjövik=Shurvik|Fjordvik=Fyordvik|Muntenița=Moontaneetsa|Râușor=Raooshor|Hegyvár=Hedgevar|Horní=Hornee|Primorje=Primoryeh|Zelengaj=Zelengai|Lipovica=Lipovitsa
|Kamenovac=Kamenovats|Brdovac=Burdovats`),
};
// Ein Text so, wie ihn das Modell lesen soll.
export const readable = (text, lang) =>
  text.split(' ').map((w) => {
    const m = /^(.*?)([.,:!?]*)$/.exec(w);
    return (WORDS[lang].get(m[1]) ?? m[1]) + m[2];
  }).join(' ');
