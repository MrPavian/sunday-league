#!/usr/bin/env python3
"""Build a 120-second German Sunday League feature trailer from repository media."""
# Companion feature-video-series.py renders the eight bilingual deep-dive videos.
from pathlib import Path
import math, os, subprocess, tempfile, wave

import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageOps

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "docs/marketing/sunday-league-feature-trailer-de.mp4"
SRT = ROOT / "docs/marketing/sunday-league-feature-trailer-de.srt"
W, H, FPS = 1920, 1080, 30
MEDIA = ROOT / "docs/marketing"
FONT_B = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"

def run(args):
    subprocess.run(args, check=True)

def font(path, size):
    return ImageFont.truetype(path, size)

def fit_bg(img):
    bg = ImageOps.fit(img.convert("RGB"), (W, H), method=Image.Resampling.LANCZOS)
    return bg.filter(ImageFilter.GaussianBlur(24)).convert("RGBA")

def make_card(source, target, kicker, title, subtitle, duration, full_bleed=False):
    src = Image.open(source).convert("RGB")
    canvas = fit_bg(src)
    # Darken and soften the background so the real game screen remains the focus.
    shade = Image.new("RGBA", (W, H), (5, 9, 12, 118))
    canvas.alpha_composite(shade)
    if full_bleed:
        fg = ImageOps.fit(src, (W, H), method=Image.Resampling.LANCZOS).convert("RGBA")
        fg.putalpha(220)
        canvas.alpha_composite(fg)
        canvas.alpha_composite(Image.new("RGBA", (W, H), (0, 0, 0, 48)))
    else:
        max_w, max_h = 1710, 790
        scale = min(max_w / src.width, max_h / src.height)
        size = (max(1, int(src.width * scale)), max(1, int(src.height * scale)))
        fg = src.resize(size, Image.Resampling.LANCZOS).convert("RGBA")
        # A restrained frame/shadow keeps portrait menus legible too.
        x, y = (W-size[0])//2, 70 + (max_h-size[1])//2
        shadow = Image.new("RGBA", (size[0]+34, size[1]+34), (0,0,0,170)).filter(ImageFilter.GaussianBlur(14))
        canvas.alpha_composite(shadow, (x-17, y-17))
        frame = Image.new("RGBA", (size[0]+12, size[1]+12), (12,15,18,255))
        canvas.alpha_composite(frame, (x-6,y-6))
        canvas.alpha_composite(fg, (x,y))
    # Brand strip and caption panel.
    panel = Image.new("RGBA", (W, 292), (7, 11, 14, 228))
    canvas.alpha_composite(panel, (0, H-292))
    d = ImageDraw.Draw(canvas)
    d.rectangle((0, H-292, 16, H), fill=(242, 197, 50, 255))
    d.text((92, H-260), kicker.upper(), font=font(FONT_B, 23), fill=(242,197,50,255))
    d.text((92, H-216), title, font=font(FONT_B, 48), fill=(255,255,255,255), stroke_width=1, stroke_fill=(0,0,0,160))
    d.text((94, H-145), subtitle, font=font(FONT, 28), fill=(226,232,235,255))
    d.text((W-94, 40), "SUNDAY LEAGUE  /  3D PIXEL FOOTBALL", font=font(FONT_B, 18), fill=(255,255,255,220), anchor="ra")
    target.parent.mkdir(parents=True, exist_ok=True)
    canvas.convert("RGB").save(target, quality=94)

def still_segment(image, seconds, output, index):
    frames = seconds * FPS
    vf = (
        f"scale={W}:{H}:force_original_aspect_ratio=increase,"
        f"crop={W}:{H},"
        f"zoompan=z='min(zoom+0.00045,1.10)':"
        f"x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':"
        f"d={frames}:s={W}x{H}:fps={FPS},"
        f"fade=t=in:st=0:d=0.45,fade=t=out:st={seconds-0.45}:d=0.45,format=yuv420p"
    )
    run(["ffmpeg","-y","-loop","1","-i",str(image),"-t",str(seconds),"-vf",vf,
         "-r",str(FPS),"-an","-c:v","libx264","-preset","fast","-crf","23",
         "-pix_fmt","yuv420p",str(output)])

def gameplay_segment(source, output, start, seconds, captions, work):
    filters = [f"scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H}"]
    filters.append("drawbox=x=0:y=760:w=iw:h=320:color=black@0.48:t=fill")
    for i, (begin, end, title, sub) in enumerate(captions):
        title_file = work / f"title_{i}.txt"
        sub_file = work / f"sub_{i}.txt"
        title_file.write_text(title, encoding="utf-8")
        sub_file.write_text(sub, encoding="utf-8")
        en = f"between(t,{begin},{end})"
        filters.append(
            f"drawtext=fontfile={FONT_B}:textfile={title_file}:expansion=none:"
            f"fontcolor=0xF2C532:fontsize=34:x=92:y=790:enable='{en}'"
        )
        filters.append(
            f"drawtext=fontfile={FONT_B}:textfile={sub_file}:expansion=none:"
            f"fontcolor=white:fontsize=27:x=92:y=855:enable='{en}'"
        )
    vf = ",".join(filters)+",format=yuv420p"
    run(["ffmpeg","-y","-ss",str(start),"-i",str(source),"-t",str(seconds),
         "-vf",vf,"-r",str(FPS),"-an","-c:v","libx264","-preset","fast","-crf","23",
         "-pix_fmt","yuv420p",str(output)])

def extract_frame(source, second, output):
    run(["ffmpeg","-y","-ss",str(second),"-i",str(source),"-frames:v","1",str(output)])

def make_music(path, seconds=120):
    sr = 44100
    n = sr * seconds
    t = np.arange(n, dtype=np.float32) / sr
    mix = np.zeros(n, dtype=np.float32)
    bpm = 108
    beat = 60.0 / bpm
    # Warm minor-to-major progression: Am / F / C / G.
    chords = [[110.00, 130.81, 164.81], [87.31, 110.00, 130.81],
              [130.81, 164.81, 196.00], [98.00, 123.47, 146.83]]
    bar = beat * 4
    for bar_i, start in enumerate(np.arange(0, seconds, bar)):
        chord = chords[bar_i % len(chords)]
        a = int(start * sr); b = min(n, int((start+bar) * sr))
        local = t[a:b] - start
        env = np.minimum(local/0.18, 1.0) * np.minimum((bar-local)/0.28, 1.0)
        pad = sum(np.sin(2*np.pi*f*local) + 0.22*np.sin(4*np.pi*f*local) for f in chord) / 3
        mix[a:b] += (pad * env * 0.085).astype(np.float32)
        # Bass pulses on beats one and three.
        for offset in (0, 2*beat):
            st = start + offset
            x = int(st*sr); y = min(n, int((st+0.42)*sr))
            lt = t[x:y] - st
            freq = chord[0] / 2
            bass = np.sin(2*np.pi*(freq*lt - 7.0*lt*lt)) * np.exp(-8*lt)
            mix[x:y] += (bass * 0.25).astype(np.float32)
    rng = np.random.default_rng(77)
    for k in range(int(seconds / beat)):
        st = k * beat
        # Kick on every beat, snare on 2 and 4, closed hat eighth notes.
        x = int(st*sr); y = min(n, x+int(0.28*sr))
        lt = np.arange(y-x, dtype=np.float32)/sr
        kick = np.sin(2*np.pi*(72*lt - 34*lt*lt))*np.exp(-18*lt)
        mix[x:y] += kick * (0.32 if k%4==0 else 0.19)
        if k%4 in (1,3):
            y2 = min(n, x+int(.20*sr))
            noise = rng.normal(0,1,y2-x).astype(np.float32)
            env2 = np.exp(-24*np.arange(y2-x,dtype=np.float32)/sr)
            mix[x:y2] += noise*env2*0.075
        for half in (0, .5):
            hs = st + half*beat
            hx = int(hs*sr); hy = min(n, hx+int(.045*sr))
            noise = rng.normal(0,1,hy-hx).astype(np.float32)
            envh = np.exp(-85*np.arange(hy-hx,dtype=np.float32)/sr)
            mix[hx:hy] += noise*envh*0.025
    # Intro/outro fades and gentle saturation.
    fade = np.ones(n, dtype=np.float32)
    fade[:sr*2] = np.linspace(0,1,sr*2)
    fade[-sr*3:] = np.linspace(1,0,sr*3)
    mix = np.tanh(mix * fade * 1.45)
    stereo = np.stack([mix, np.roll(mix, 190)], axis=1)
    pcm = (stereo * 32767).astype("<i2")
    with wave.open(str(path), "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes(pcm.tobytes())

def main():
    source_video = MEDIA / "sunday-league-gameplay-en.mp4"
    required = [
        ROOT/"docs/startbild.png", ROOT/"docs/screenshot-fahrt.png",
        ROOT/"docs/screenshot-nachfolge.png", source_video
    ]
    missing = [str(p) for p in required if not p.exists()]
    if missing:
        raise SystemExit("Missing repository media: " + ", ".join(missing))
    OUT.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="sunday-league-trailer-") as td:
        work = Path(td)
        president_frame = work/"president-menu.png"
        trainer_frame = work/"trainer-tactics.png"
        player_frame = work/"spielertrainer-match.png"
        extract_frame(source_video, 12, president_frame)
        extract_frame(source_video, 18, trainer_frame)
        extract_frame(source_video, 5, player_frame)
        cards = [
            ("docs/startbild.png", "SUNDAY LEAGUE", "Kreisklasse-Fußball mit Vollamateuren", "INTRO", 8, True),
            (str(president_frame), "PRÄSIDENT.", "Trainer einstellen, Transfers steuern und den Verein wirtschaftlich entwickeln.", "PRÄSIDENTENMODUS", 10, False),
            (str(trainer_frame), "TRAINER.", "Taktik, Formation, Spielplan und Wechsel – du coachst deine Mannschaft.", "TRAINERMODUS", 10, False),
            (str(player_frame), "SPIELERTRAINER.", "Du stehst selbst im Kader und übernimmst zusätzlich Verantwortung für das Team.", "SPIELERTRAINERMODUS", 10, False),
            ("docs/screenshot-fahrt.png", "DER VEREIN LEBT.", "Chatgruppe, Berufe, Familie und Beziehungen prägen jede Woche.", "WOCHENRHYTHMUS", 10, False),
            ("docs/screenshot-nachfolge.png", "MEHR ALS EINE SAISON.", "Legenden, Nachfolge und Vereinschronik – Sunday League denkt in Generationen.", "ÜBER GENERATIONEN", 10, False),
            ("docs/startbild.png", "SUNDAY LEAGUE", "Jetzt spielen: mrpavian.github.io/sunday-league", "JETZT SPIELEN", 10, True),
        ]
        segments = []
        # Intro card.
        for idx, (rel, title, sub, kicker, secs, full) in enumerate(cards):
            if idx == 1:
                # The actual match footage sits between intro and the club screens.
                seg = work/"gameplay.mp4"
                caps = [
                    (0,14,"TRAINER: VON DER SEITENLINIE.","Taktik, Aufstellung, Zurufe und Wechsel – du steuerst die Idee."),
                    (14,28,"PRÄSIDENT: DEN VEREIN FÜHREN.","Trainer einstellen, Transfers, Finanzen und Entwicklung verantworten."),
                    (28,44,"SPIELERTRAINER: MITTEN IM GESCHEHEN.","Du bist Teil der Mannschaft und trägst Verantwortung auf und neben dem Platz."),
                ]
                gameplay_segment(source_video, seg, 0, 44, caps, work)
                segments.append(seg)
            card = work/f"card_{idx}.png"
            source_image = Path(rel)
            if not source_image.is_absolute():
                source_image = ROOT/source_image
            make_card(source_image, card, kicker, title, sub, secs, full)
            seg = work/f"still_{idx}.mp4"
            still_segment(card, secs, seg, idx)
            segments.append(seg)
        # A short final gameplay reprise gives the ending pace.
        reprise = work/"reprise.mp4"
        gameplay_segment(source_video, reprise, 44, 8, [
            (0,8,"DREI ROLLEN. EIN VEREIN.","Sunday League – Amateurfußball, wie er wirklich ist.")
        ], work)
        # Place reprise just before the final logo card.
        segments.insert(-1, reprise)
        concat = work/"segments.txt"
        concat.write_text("".join(f"file '{p.as_posix()}'\n" for p in segments), encoding="utf-8")
        music = work/"soundtrack.wav"
        make_music(music, 120)
        run(["ffmpeg","-y","-f","concat","-safe","0","-i",str(concat),"-i",str(music),
             "-t","120","-map","0:v:0","-map","1:a:0","-c:v","libx264","-preset","medium",
             "-crf","24","-pix_fmt","yuv420p","-r",str(FPS),"-c:a","aac","-b:a","192k",
             "-movflags","+faststart",str(OUT)])
    # Burned-in captions are supplemented by an optional SRT transcript.
    entries = [
        ("00:00:00,000","00:00:08,000","SUNDAY LEAGUE — Kreisklasse-Fußball mit Vollamateuren."),
        ("00:00:08,000","00:00:52,000","Trainer, Präsident und Spielertrainer: drei Rollen, drei Perspektiven auf deinen Verein."),
        ("00:00:52,000","00:01:02,000","Präsident: Trainer einstellen, Transfers steuern und den Verein wirtschaftlich entwickeln."),
        ("00:01:02,000","00:01:12,000","Trainer: Taktik, Formation, Spielplan und Wechsel."),
        ("00:01:12,000","00:01:22,000","Spielertrainer: selbst Teil des Kaders sein und zusätzlich Verantwortung übernehmen."),
        ("00:01:22,000","00:01:32,000","Chatgruppe, Berufe, Familie und Beziehungen prägen den Wochenrhythmus."),
        ("00:01:32,000","00:01:42,000","Legenden, Nachfolge und Vereinschronik über mehrere Generationen."),
        ("00:01:42,000","00:01:50,000","Drei Rollen. Ein Verein. Sunday League."),
        ("00:01:50,000","00:02:00,000","Jetzt spielen: mrpavian.github.io/sunday-league"),
    ]
    def srt_time(s):
        return s
    SRT.write_text("\n\n".join(f"{i+1}\n{a} --> {b}\n{txt}" for i,(a,b,txt) in enumerate(entries))+"\n", encoding="utf-8")
    print(f"Created {OUT} ({OUT.stat().st_size/1024/1024:.1f} MiB)")
    print(f"Duration target: 120 seconds; subtitle file: {SRT}")

if __name__ == "__main__":
    main()
