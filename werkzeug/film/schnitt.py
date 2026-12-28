# schnitt.py <Ziel.mp4> [crf]: Schnitt auf den Takt der Spielmusik (84 Schläge je Minute), Untertitel, Tonmischung, Schlussbild
import subprocess, sys
B = 60 / 84
# Szene, Schläge, Anfang im Rohschnitt, Untertitel (Bild, von, bis in s ab Szenenbeginn)
CUT = [('titel', 4, 0.2, None), ('hof', 9, 0.55, ('hof', 0.4, 3.2)), ('heute', 3, 0.35, None), ('kader', 4, 0.25, ('kader', 0.2, 2.7)), ('aufstellung', 7, 0.55, ('aufstellung', 0.3, 3.0)),
       ('kreis', 11, 0.3, ('kreis', 0.3, 2.9)), ('kneipe', 8, 0.65, ('kneipe', 0.4, 3.4)), ('transfers', 3, 0.3, ('buero', 0.2, 2.1)), ('tabelle', 3, 0.2, ('buero', 0.0, 2.1)), ('handy', 4, 0.1, ('buero', 0.0, 1.6)), ('arena', 12, 0.0, ('arena', 0.4, 3.0)), ('ende', 8, 0, None)]
MATCH = {'hof', 'kreis', 'arena'}
inp, vf, af, vs, as_, t, vol = [], [], [], '', '', 0.0, []
def add(*a): inp.extend(a); return sum(1 for x in inp if x == '-i') - 1
for i, (n, b, s, u) in enumerate(CUT):
    d = round(round(b * B * 60) / 60, 6)
    if n == 'ende':
        k = add('-loop', '1', '-framerate', '60', '-t', f'{d}', '-i', 'poster.png')
        vf.append(f"[{k}:v]zoompan=z='1+0.045*on/{int(d*60)}':x='(iw-iw/zoom)*0.42':y='(ih-ih/zoom)*0.45':d=1:s=1920x1080:fps=60,format=yuv444p,setsar=1[v{i}]")
        af.append(f'anullsrc=r=44100:cl=stereo,atrim=0:{d}[a{i}]')
    else:
        k = add('-i', f'szene_{n}.mp4'); w = add('-i', f'szene_{n}.wav')
        base = f'[{k}:v]trim={s}:{s+d},setpts=PTS-STARTPTS,fps=60,format=yuv444p,setsar=1'
        if u:
            q = add('-loop', '1', '-framerate', '60', '-t', f'{d}', '-i', f'u_{u[0]}.png')
            fade = ('' if u[1] == 0 else f",fade=in:st={u[1]}:d=0.12:alpha=1") + f",fade=out:st={u[2]}:d=0.15:alpha=1"
            vf.append(f"{base}[b{i}];[{q}:v]format=rgba{fade}[u{i}];[b{i}][u{i}]overlay=0:0:enable='between(t,{u[1]},{u[2]+0.15})':format=yuv444,trim=0:{d}[v{i}]")
        else: vf.append(f'{base}[v{i}]')
        af.append(f'[{w}:a]atrim={s}:{s+d},asetpts=PTS-STARTPTS,afade=t=in:d=0.06,afade=t=out:st={d-0.12}:d=0.12,volume={1.5 if n in MATCH else 1},apad=whole_dur={d},atrim=0:{d}[a{i}]')
    if n in MATCH: vol.append((t, t + d))
    vs += f'[v{i}]'; as_ += f'[a{i}]'; t += d
m = add('-i', 'szene_musik.wav')
duck = '+'.join(f'min(1,max(0,min((t-{a:.3f})/0.25,({b:.3f}-t)/0.25)))' for a, b in vol)
fc = ';'.join(vf + af) + f";{vs}concat=n={len(CUT)}:v=1:a=0,fade=in:d=0.35,fade=out:st={t-0.7:.3f}:d=0.7,format=yuv420p[v];{as_}concat=n={len(CUT)}:v=0:a=1[fx];[{m}:a]atrim=OFFSET:{t+1:.3f},asetpts=PTS-STARTPTS,volume='0.55*(1-0.62*({duck}))':eval=frame[mu];[fx][mu]amix=2:normalize=0,afade=t=in:d=0.3,afade=t=out:st={t-1.8:.3f}:d=1.8,loudnorm=I=-15:TP=-1.5:LRA=11,aresample=44100,atrim=0:{t:.3f}[a]".replace('OFFSET', sys.argv[3] if len(sys.argv) > 3 else '0')
print('Länge', round(t, 2), 's')
sys.exit(subprocess.call(['ffmpeg', '-y', '-loglevel', 'error', *inp, '-filter_complex', fc, '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-preset', 'medium', '-crf', sys.argv[2] if len(sys.argv) > 2 else '20', '-tune', 'animation', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', sys.argv[1]]))
