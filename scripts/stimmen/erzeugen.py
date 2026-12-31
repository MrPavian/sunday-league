# Zurufe der Spieler als Aufnahmen (ROADMAP 82). Aufruf und Modelle: siehe README.md in diesem Ordner.
#   python -I erzeugen.py <tiny-voca-de> <Gewichte de> <tiny-voca/js> <Gewichte en.gguf> <Arbeitsordner>
# Ergebnis: src/audio/stimmen/zurufe-de.ogg, zurufe-en.ogg (alle Rufe hintereinander, jeder für sich lesbar) und zurufe.json (wo welcher Ruf liegt).
import json, math, os, subprocess, sys
repo_de, weights_de, js_en, weights_en, work = sys.argv[1:6]
here = os.path.dirname(os.path.abspath(__file__))
target = os.path.join(here, '../../src/audio/stimmen')
os.environ['TINY_VOCA_FRONTEND'] = 'de'; os.environ['TINY_VOCA_DE_REVISION'] = '3'
sys.path.insert(0, repo_de + '/src')
import numpy as np, onnxruntime as ort, soundfile as sf
from tiny_voca.text import phonemize

# Sieben Stimmen aus einer Grundstimme. r: Körpergröße (unter 1 größer und tiefer), pitch: Tonhöhe, speed: Tempo, style: Stimmung (nur deutsch). Spielwerte.
VOICES = {
    'tief': (0.86, 0.02, 0.95, 'excited'), 'kraeftig': (0.93, 0.15, 1.0, 'serious'), 'normal': (1.0, 0.2, 1.0, 'excited'), 'jung': (1.1, 0.34, 1.08, 'excited'),
    'hektisch': (1.05, 0.28, 1.2, 'surprised'), 'meckernd': (0.97, 0.1, 1.05, 'annoyed'), 'ruhig': (0.9, 0.05, 0.92, 'warm'),
}
RANGE = 1.35
# Zwei Lagen je Sprache, so gibt es 14 Stimmen (Nutzerwunsch 2026-12-31): so viel tiefer als die Grundstimme, die tiefere Lage zuerst. Ziel der
# neuen Lage ist der echte Grundton gerufener Männerstimmen (259 Hz, Raitio u. a. 2013): deutsch angehoben um ln(259/218), englisch gesenkt um ln(319/259).
# Nachgemessen („normal“): deutsch 222 und 242 Hz, englisch 255 und 319 Hz.
LOWER = {'de': [0, -0.17], 'en': [0.21, 0]}
# Rufen statt sprechen: Bass weg, Mitten nach vorn, stark verdichtet und leicht übersteuert, kurzer Rückwurf im Freien.
SHOUT = 'highpass=f=220,equalizer=f=1400:t=q:w=1:g=5,equalizer=f=2800:t=q:w=1:g=6,acompressor=threshold=-24dB:ratio=6:attack=2:release=60:makeup=8,asoftclip=type=tanh,aecho=0.9:0.5:55|120:0.14|0.07'
RMS, PEAK, SILENT = 0.16, 0.89, 0.012

os.makedirs(work, exist_ok=True); os.makedirs(target, exist_ok=True)
texts = json.loads(subprocess.run(['node', f'{here}/texte.mjs'], capture_output=True, text=True, check=True).stdout)
plain = lambda t: t.replace('geht’s', 'gehts').replace('’', "'")

meta = json.load(open(f'{weights_de}/tiny-voca-de.json')); options = ort.SessionOptions(); options.intra_op_num_threads = 2
session = ort.InferenceSession(f'{weights_de}/tiny-voca-de.onnx', options, providers=['CPUExecutionProvider']); sr = meta['sample_rate']
def german(text, speed, shift, style):
    p = phonemize(text); one = lambda v: np.array([v], np.float32)
    return session.run(['audio'], {'tokens': np.array([p.ids], np.int64), 'stress': np.array([p.stress], np.int64), 'voice': np.array([meta['voices'].index('DE-M')], np.int64),
        'speed': one(speed), 'pitch_shift': one(shift), 'pitch_range': one(RANGE), 'style': np.array([meta['styles'].index(style)], np.int64)})[0][0]

raw = {}
for k, low in enumerate(LOWER['de']):
    for v, (r, pitch, speed, style) in VOICES.items():
        for i, t in enumerate(texts['de']): raw['de', k, v, i] = german(plain(t), speed / r, pitch - math.log(r) - low, style)
jobs = [{'text': plain(t), 'speed': speed / r, 'shift': pitch - math.log(r) - low, 'range': RANGE, 'out': f'{work}/en_{k}_{v}_{i}.wav'}
        for k, low in enumerate(LOWER['en']) for v, (r, pitch, speed, _) in VOICES.items() for i, t in enumerate(texts['en'])]
subprocess.run(['node', f'{here}/englisch.mjs', js_en, weights_en], input=json.dumps(jobs), text=True, check=True)
for k in range(len(LOWER['en'])):
    for v in VOICES:
        for i in range(len(texts['en'])): raw['en', k, v, i] = sf.read(f'{work}/en_{k}_{v}_{i}.wav', dtype='float32')[0]

def finish(a, r, name):
    n = int(len(a) / r); a = np.interp(np.arange(n) * r, np.arange(len(a)), a).astype(np.float32)  # Klangfarbe durch Umtasten, Tonhöhe und Tempo sind oben gegengerechnet
    loud = np.flatnonzero(np.abs(a) > 0.02 * np.abs(a).max()); a = a[max(0, loud[0] - 120):loud[-1] + 1200]
    sf.write(f'{work}/{name}_in.wav', a / max(1e-6, np.abs(a).max()) * 0.9, sr)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{work}/{name}_in.wav', '-af', 'apad=pad_dur=0.25,' + SHOUT, '-ar', str(sr), '-ac', '1', f'{work}/{name}_fx.wav'], check=True)
    a = sf.read(f'{work}/{name}_fx.wav', dtype='float32')[0]
    a = a * min(RMS / math.sqrt(float(np.mean(a[np.abs(a) > SILENT] ** 2))), PEAK / float(np.abs(a).max()))
    a = a[:np.flatnonzero(np.abs(a) > SILENT)[-1] + 480]; a[-480:] *= np.linspace(1, 0, len(a[-480:]))
    sf.write(f'{work}/{name}.wav', a, sr)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{work}/{name}.wav', '-metadata', 'comment=AI-generated voice', '-fflags', '+bitexact', '-flags:a', '+bitexact', '-c:a', 'libopus', '-b:a', '24k', '-ar', '48000', '-ac', '1', f'{work}/{name}.ogg'], check=True)
    return open(f'{work}/{name}.ogg', 'rb').read(), len(a) / sr

index = {'voices': list(VOICES), 'lines': len(texts['de'])}
for lang in ('de', 'en'):
    data, sizes, seconds = b'', [], 0
    for k in range(len(LOWER[lang])):
        for v, (r, *_) in VOICES.items():
            for i in range(len(texts[lang])):
                clip, s = finish(raw[lang, k, v, i], r, f'{lang}_{k}_{v}_{i}_f'); data += clip; sizes.append(len(clip)); seconds += s
    open(f'{target}/zurufe-{lang}.ogg', 'wb').write(data); index[lang] = sizes
    print(lang, len(sizes), 'Rufe,', round(seconds, 1), 's,', round(len(data) / 1024), 'KB')
json.dump(index, open(f'{target}/zurufe.json', 'w'))
