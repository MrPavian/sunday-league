# Hörprobe: Zurufe und Stadionsprecher mit tiny-voca-de (ONNX). Aufruf: python -I probe.py <Repo> <Gewichte> <Ausgabeordner>
import json, os, subprocess, sys
os.environ['TINY_VOCA_FRONTEND'] = 'de'; os.environ['TINY_VOCA_DE_REVISION'] = '3'
repo, weights, out = sys.argv[1:4]
sys.path.insert(0, repo + '/src')
import numpy as np, onnxruntime as ort, soundfile as sf
from tiny_voca.text import phonemize
meta = json.load(open(weights + '/tiny-voca-de.json')); o = ort.SessionOptions(); o.intra_op_num_threads = 1
S = ort.InferenceSession(weights + '/tiny-voca-de.onnx', o, providers=['CPUExecutionProvider']); sr = meta['sample_rate']
one = lambda v: np.array([v], np.float32)
def say(text, voice='DE-M', style='neutral', speed=1.0, shift=0.0, rng=1.0):
    p = phonemize(text)
    a = S.run(['audio'], {'tokens': np.array([p.ids], np.int64), 'stress': np.array([p.stress], np.int64), 'voice': np.array([meta['voices'].index(voice)], np.int64),
        'speed': one(speed), 'pitch_shift': one(shift), 'pitch_range': one(rng), 'style': np.array([meta['styles'].index(style)], np.int64)})[0][0]
    return a * min(1.0, 0.95 / max(1e-6, np.abs(a).max()))
SHOUT = 'highpass=f=220,equalizer=f=1400:t=q:w=1:g=5,equalizer=f=2800:t=q:w=1:g=6,acompressor=threshold=-24dB:ratio=6:attack=2:release=60:makeup=8,asoftclip=type=tanh,aecho=0.9:0.5:55|120:0.14|0.07,loudnorm=I=-17:TP=-1.5'
PA = 'highpass=f=280,lowpass=f=4600,equalizer=f=1800:t=q:w=1:g=5,acompressor=threshold=-20dB:ratio=4:makeup=4,aecho=0.85:0.7:95|190|310:0.32|0.2|0.1,loudnorm=I=-17:TP=-1.5'
def fx(a, name, chain):
    sf.write(f'{out}/roh_{name}.wav', a, sr)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{out}/roh_{name}.wav', '-af', 'apad=pad_dur=0.5,' + chain, '-ar', '24000', '-ac', '1', f'{out}/{name}.wav'], check=True)
    return sf.read(f'{out}/{name}.wav', dtype='float32')[0]
gap = lambda s: np.zeros(int(sr * s), np.float32)
calls = [('Hintermann!', 0.24, 1.0), ('Hier!', 0.34, 0.85), ('Spiel ab!', 0.12, 1.05), ('Du hast Platz!', 0.28, 1.05), ('Raus da!', 0.18, 0.95), ('Keiner frei!', 0.3, 1.0), ('Kopf hoch!', 0.1, 0.95), ('Den holen wir auf!', 0.22, 1.05)]
A = []
for i, (t, sh, sp) in enumerate(calls):
    a = fx(say(t, 'DE-M', 'excited', sp, sh, 1.35), f'ruf{i}', SHOUT); print(t, round(len(a) / sr - 0.5, 2), 's'); A += [a, gap(0.35)]
sf.write(f'{out}/1_zurufe.wav', np.concatenate(A), sr)
B = []
for i, (t, st) in enumerate([('Herzlich willkommen am Sportplatz! Wir wünschen allen Zuschauern ein schönes und faires Spiel.', 'happy'), ('Tor! Tor für die Heimmannschaft! Torschütze: unsere Nummer neun!', 'excited'), ('Gelbe Karte für die Nummer vier.', 'serious'), ('Die Nachspielzeit beträgt drei Minuten.', 'neutral'), ('Zuschauer heute: zweihundertvierzig. Vielen Dank für euren Besuch!', 'warm')]):
    a = fx(say(t, 'DE-M', st, 0.95, 0.0, 1.15), f'sprecher{i}', PA); print(t[:40], round(len(a) / sr - 0.5, 2), 's'); B += [a, gap(0.4)]
sf.write(f'{out}/2_sprecher.wav', np.concatenate(B), sr)
C = [np.concatenate([say('Hintermann! Spiel ab! Du hast Platz!', 'DE-M', 'excited'), gap(0.4), say('Hintermann! Spiel ab! Du hast Platz!', 'DE-F', 'excited')])]
sf.write(f'{out}/3_ohne_bearbeitung.wav', C[0], sr)
