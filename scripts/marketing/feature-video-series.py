#!/usr/bin/env python3
"""Render eight focused 60-second Sunday League feature videos in German and English."""
from pathlib import Path
import subprocess, tempfile
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageOps

ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/"docs/marketing"
W,H,FPS=1920,1080,30
FONT="/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
BOLD="/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
GAME=OUT/"sunday-league-gameplay-en.mp4"

VIDEOS=[
("president","Präsidentenmodus","President Mode",
 ["DU FÜHRST DEN VEREIN.","FINANZEN UND SPONSOREN.","TRAINER UND TRANSFERS.","DEINE ENTSCHEIDUNGEN. DEIN VEREIN."],
 ["YOU RUN THE CLUB.","FINANCES AND SPONSORS.","MANAGERS AND TRANSFERS.","YOUR CALLS. YOUR CLUB."],
 ["Du setzt Ziele, verwaltest die Kasse und hältst Sponsoren bei Laune.","Stelle deinen Trainer ein und entwickle den Verein langfristig.","Transfers sind Gespräche: Finde heraus, was Spieler wirklich wollen.","Vom kleinen Verein zur eigenen Erfolgsgeschichte."],
 ["Set targets, manage the budget and keep sponsors on board.","Hire your manager and shape the club’s long-term future.","Transfers are conversations: discover what players really want.","Build your story from a small local club to lasting success."],
 ["docs/screenshot-vereinsheim.png","docs/screenshot-sponsoren.png","docs/screenshot-kader.png","docs/screenshot-vereinsheim-ausbau.png"]),
("manager","Trainermodus","Manager Career",
 ["DEINE TAKTIK. DEIN SPIEL.","DIE RICHTIGE AUFSTELLUNG.","ENTSCHEIDUNGEN AM SPIELTAG.","AUS FEHLERN LERNEN."],
 ["YOUR TACTICS. YOUR GAME.","PICK THE RIGHT TEAM.","MATCHDAY DECISIONS.","LEARN FROM EVERY MATCH."],
 ["Formation, Spielstil und Spielplan geben deiner Mannschaft eine Handschrift.","Fitness, Form und Position entscheiden, wer aufläuft.","Reagiere auf Spielsituationen, rufe rein und wechsle im richtigen Moment.","Die Analyse nach dem Abpfiff zeigt, warum das Spiel so gelaufen ist."],
 ["Formation, style and match plan give your team its identity.","Fitness, form and position all matter when picking your side.","React to match situations, give instructions and make the right substitutions.","The post-match analysis explains what shaped the result."],
 ["docs/screenshot-kader.png","docs/screenshot-rasenplatz.png","docs/screenshot-sportplatz.png","docs/screenshot-wetter-regen.png"]),
("player-manager","Spielertrainermodus","Player-Manager Career",
 ["DU BIST MITTENDRIN.","SPIELER UND VERANTWORTLICHER.","DIE KABINE ZÄHLT.","DEIN WEG. DEIN VEREIN."],
 ["YOU’RE PART OF THE ACTION.","PLAYER AND LEADER.","THE DRESSING ROOM MATTERS.","YOUR JOURNEY. YOUR CLUB."],
 ["Du stehst selbst im Kader und erlebst den Amateurfußball aus erster Hand.","Dein Beruf, Alter und Spielertyp gehören zu deiner eigenen Geschichte.","Führe die Mannschaft, löse Konflikte und halte die Gruppe zusammen.","Mit den Jahren verändert sich deine Rolle – und irgendwann übernimmt die nächste Generation."],
 ["You’re in the squad, experiencing grassroots football first-hand.","Your job, age and player type are part of your own story.","Lead the team, handle conflicts and keep the group together.","Your role changes over time – until the next generation takes over."],
 ["docs/screenshot-kader.png","docs/screenshot-fahrt.png","docs/screenshot-vereinsheim.png","docs/screenshot-nachfolge.png"]),
("players-youth-transfers","Spieler, Jugend & Transfers","Players, Youth & Transfers",
 ["TALENTE ENTDECKEN.","JUGEND FÖRDERN.","SPIELER ENTWICKELN.","ÜBERZEUGEN STATT KAUFEN."],
 ["FIND THE NEXT TALENT.","BUILD YOUR YOUTH SECTION.","DEVELOP YOUR PLAYERS.","CONVINCE THEM TO JOIN."],
 ["Entdecke Spieler aus der Region und finde verborgene Stärken.","Betreue E- bis A-Jugend mit Trainern und Trainingsschwerpunkten.","Früh- und Spätentwickler, Schulstress und Spielpraxis prägen die Entwicklung.","Finde die Motive eines Kandidaten und gewinne ihn mit den richtigen Argumenten."],
 ["Scout local players and uncover hidden strengths.","Run your youth teams from U11 to U19 with coaches and training focuses.","Early and late developers, school pressure and match experience shape progress.","Learn what a candidate wants and make the right case to bring them in."],
 ["docs/screenshot-kader.png","docs/screenshot-vereinsheim.png","docs/screenshot-sportplatz.png","docs/screenshot-sponsoren.png"]),
("promotion-goals","Aufstieg & Saisonziele","Promotion & Season Goals",
 ["VON DER FREIZEITLIGA NACH OBEN.","JEDER PUNKT ZÄHLT.","ZIELE UND ERWARTUNGEN.","DIE RELEGATION WARTET."],
 ["FROM SUNDAY LEAGUE TO THE TOP.","EVERY POINT COUNTS.","TARGETS AND EXPECTATIONS.","THE PLAY-OFFS AWAIT."],
 ["Kämpfe dich durch fünf Ligen – vom Freizeitkick bis zur Bezirksliga.","Sammle Punkte, meistere Derbys und halte deine Mannschaft auf Kurs.","Der Vorstand setzt Saisonziele und bewertet deinen Fortschritt.","Als Tabellenzweiter wartet die Relegation mit Hin- und Rückspiel."],
 ["Climb through five leagues, from casual kickabouts to the Bezirksliga.","Earn points, win derbies and keep your team on track.","The board sets season targets and reviews your progress.","Finish second and the promotion play-offs bring a two-legged test."],
 ["docs/screenshot-hinterhof.png","docs/screenshot-park.png","docs/screenshot-sportplatz.png","docs/screenshot-rasenplatz.png"]),
("club-development","Vereinsausbau","Building Your Club",
 ["AUS EINEM TREFFPUNKT WIRD EIN VEREIN.","DAS VEREINSHEIM WÄCHST.","INFRASTRUKTUR MIT WIRKUNG.","DEIN VEREIN BEKOMMT EIN GESICHT."],
 ["FROM A MEETING SPOT TO A REAL CLUB.","UPGRADE THE CLUBHOUSE.","INVEST IN YOUR FACILITIES.","MAKE THE CLUB YOURS."],
 ["Starte klein und entscheide, was dein Verein als Nächstes braucht.","Warme Duschen, Grill und Theke machen das Vereinsheim zum Mittelpunkt.","Flutlicht und Tribüne verändern den Spieltag und eröffnen neue Möglichkeiten.","Sponsoren, Trikots und Wappen geben deinem Verein eine eigene Identität."],
 ["Start small and decide what your club needs next.","Hot showers, a barbecue and a bar turn the clubhouse into a home.","Floodlights and a stand transform matchday and unlock new possibilities.","Sponsors, kits and a crest give your club its own identity."],
 ["docs/screenshot-vereinsheim.png","docs/screenshot-vereinsheim-ausbau.png","docs/screenshot-sportplatz.png","docs/screenshot-sponsoren.png"]),
("social-life","Soziales & neben dem Platz","Social Life & Off the Pitch",
 ["FUSSBALL IST NUR EIN TEIL DES LEBENS.","WER KANN SONNTAG?","DIE GRUPPE LEBT.","DIE DRITTE HALBZEIT."],
 ["FOOTBALL IS ONLY PART OF LIFE.","WHO’S AVAILABLE SUNDAY?","THE GROUP HAS A LIFE OF ITS OWN.","THE THIRD HALF."],
 ["Beruf, Schichtdienst und Familie bestimmen, wer am Sonntag dabei ist.","Im Teamchat entstehen Zusagen, Absagen, Sprüche und Konflikte.","Beziehungen und Entscheidungen verändern Stimmung, Form und Zuverlässigkeit.","Stammkneipe, Vereinsfeste und Saisonabschlussfahrt schreiben die Geschichten neben dem Platz."],
 ["Work, shifts and family decide who can make it on Sunday.","The team chat brings availability, banter, arguments and surprises.","Relationships and decisions shape morale, form and reliability.","The local pub, club events and the end-of-season trip create stories off the pitch."],
 ["docs/screenshot-fahrt.png","docs/screenshot-kader.png","docs/screenshot-vereinsheim.png","docs/screenshot-fahrt.png"]),
("legacy","Legacy – Ein Verein über Generationen","Legacy – A Club Across Generations",
 ["DEIN VEREIN ERINNERT SICH.","REKORDE. LEGENDEN. GESCHICHTEN.","ZEIT VERGEHT – DER VEREIN BLEIBT.","DIE NÄCHSTE GENERATION."],
 ["YOUR CLUB REMEMBERS.","RECORDS. LEGENDS. STORIES.","TIME MOVES ON. THE CLUB REMAINS.","THE NEXT GENERATION."],
 ["Saison für Saison wächst eine Vereinsgeschichte mit echten Erinnerungen.","Rekorde, Ehrentafel und Vereinsmuseum bewahren die großen Momente.","Deine Figur altert und gibt Verantwortung irgendwann weiter.","Kinder, Co-Trainer oder Vereinslegenden führen die Geschichte fort."],
 ["Season by season, your club builds a history full of memories.","Records, the honours board and club museum preserve the big moments.","Your character ages and eventually hands over responsibility.","Children, assistants or club legends carry the story into the future."],
 ["docs/screenshot-nachfolge.png","docs/screenshot-vereinsheim.png","docs/screenshot-kader.png","docs/screenshot-nachfolge.png"]),
]

def run(args): subprocess.run(args,check=True)
def ft(size,b=True): return ImageFont.truetype(BOLD if b else FONT,size)
def card(src,out,kicker,title,sub):
 im=Image.open(src).convert("RGB")
 bg=ImageOps.fit(im,(W,H),method=Image.Resampling.LANCZOS).filter(ImageFilter.GaussianBlur(25)).convert("RGBA")
 bg.alpha_composite(Image.new("RGBA",(W,H),(4,8,12,135)))
 fg=ImageOps.contain(im,(1660,735),method=Image.Resampling.LANCZOS).convert("RGBA")
 x=(W-fg.width)//2;y=45+(735-fg.height)//2
 bg.alpha_composite(Image.new("RGBA",(fg.width+24,fg.height+24),(8,12,15,255)),(x-12,y-12))
 bg.alpha_composite(fg,(x,y))
 d=ImageDraw.Draw(bg)
 d.rectangle((0,790,16,H),fill=(242,197,50,255))
 d.rectangle((0,790,W,H),fill=(5,9,12,235))
 d.text((85,820),kicker.upper(),font=ft(22),fill=(242,197,50))
 d.text((85,866),title,font=ft(43),fill="white")
 d.text((88,940),sub,font=ft(27,False),fill=(230,235,238))
 d.text((W-80,38),"SUNDAY LEAGUE  /  3D PIXEL FOOTBALL",font=ft(18),fill="white",anchor="ra")
 bg.convert("RGB").save(out,quality=94)
def still(img,out,seconds):
 vf=f"scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},zoompan=z='min(zoom+0.00055,1.08)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={seconds*FPS}:s={W}x{H}:fps={FPS},fade=t=in:st=0:d=0.35,fade=t=out:st={seconds-.35}:d=0.35,format=yuv420p"
 run(["ffmpeg","-y","-loop","1","-i",str(img),"-t",str(seconds),"-vf",vf,"-r",str(FPS),"-an","-c:v","libx264","-preset","fast","-crf","24","-pix_fmt","yuv420p",str(out)])
def gameplay(source,out,seconds,lines,work):
 filters=[f"scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H}","drawbox=x=0:y=750:w=iw:h=330:color=black@0.52:t=fill"]
 for i,(start,end,title,sub) in enumerate(lines):
  a=work/f"t{i}.txt";b=work/f"s{i}.txt";a.write_text(title,encoding="utf-8");b.write_text(sub,encoding="utf-8")
  en=f"between(t,{start},{end})"
  filters += [f"drawtext=fontfile={BOLD}:textfile={a}:expansion=none:fontcolor=0xF2C532:fontsize=36:x=85:y=790:enable='{en}'",
              f"drawtext=fontfile={FONT}:textfile={b}:expansion=none:fontcolor=white:fontsize=27:x=88:y=855:enable='{en}'"]
 run(["ffmpeg","-y","-ss","4","-i",str(source),"-t",str(seconds),"-vf",",".join(filters)+",format=yuv420p","-r",str(FPS),"-an","-c:v","libx264","-preset","fast","-crf","24","-pix_fmt","yuv420p",str(out)])
def render(lang):
 for slug,de_title,en_title,de_heads,en_heads,de_sub,en_sub,images in VIDEOS:
  title=en_title if lang=="en" else de_title
  heads=en_heads if lang=="en" else de_heads
  subs=en_sub if lang=="en" else de_sub
  with tempfile.TemporaryDirectory(prefix="sl-series-") as td:
   work=Path(td); parts=[]
   # Each feature video is built only from its own topic-specific game screens.
   # No shared gameplay intro/reprise: that was the source of the repetitive footage.
   for i,rel in enumerate(images):
    im=work/f"card{i}.png";clip=work/f"still{i}.mp4"
    card(ROOT/rel,im,title,heads[i],subs[i]);still(im,clip,15);parts.append(clip)
   concat=work/"concat.txt"
   concat.write_text("".join(f"file '{p.as_posix()}'\n" for p in parts),encoding="utf-8")
   out=OUT/f"sunday-league-{slug}-{lang}.mp4"
   run(["ffmpeg","-y","-f","concat","-safe","0","-i",str(concat),"-f","lavfi","-i","anullsrc=channel_layout=stereo:sample_rate=44100","-t","60","-map","0:v:0","-map","1:a:0","-c:v","libx264","-preset","medium","-crf","24","-pix_fmt","yuv420p","-r",str(FPS),"-c:a","aac","-b:a","160k","-shortest","-movflags","+faststart",str(out)])
   srt=OUT/f"sunday-league-{slug}-{lang}.srt"
   labels=[(0,24,heads[0]+" "+subs[0]),(24,33,heads[1]+" "+subs[1]),(33,42,heads[2]+" "+subs[2]),(42,51,heads[3]+" "+subs[3]),(51,60,("Jetzt spielen: mrpavian.github.io/sunday-league" if lang=="de" else "Play now: mrpavian.github.io/sunday-league"))]
   def ts(n): return f"00:00:{n:02d},000"
   srt.write_text("\n\n".join(f"{i+1}\n{ts(a)} --> {ts(b)}\n{txt}" for i,(a,b,txt) in enumerate(labels))+"\n",encoding="utf-8")
   print(out.name)
if __name__=="__main__":
 if not GAME.exists(): raise SystemExit(f"Missing gameplay source: {GAME}")
 for lang in ("de","en"): render(lang)
