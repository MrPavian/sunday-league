# Aufnahmen des Stadionsprechers (ROADMAP 82 c). Aufruf und Modelle: siehe README.md in diesem Ordner.
#   python -I sprecher.py <de|en> <Modellordner> <Gewichte> <Arbeitsordner>
# Ergebnis: src/audio/stimmen/sprecher-<Sprache>.bin (einmal der gemeinsame Ogg-Kopf mit dem Hinweis „AI-generated voice“, dann alle Bausteine
# ohne Kopf) und sprecher-<Sprache>.json ({ head: Länge des Kopfs, clips: { Gruppe: [[Text, Länge in Bytes], ...] } } in Reihenfolge der Datei).
import json, math, os, subprocess, sys
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor
lang, model, weights, work = sys.argv[1:5]
here = os.path.dirname(os.path.abspath(__file__)); target = os.path.join(here, '../../src/audio/stimmen')
os.environ['TINY_VOCA_FRONTEND'] = 'de'; os.environ['TINY_VOCA_DE_REVISION'] = '3'
sys.path.insert(0, model + '/src')
import numpy as np, soundfile as sf

# Ein Sprecher, vier Tonlagen, dazu die Leute, die den Nachnamen zurückrufen (chor, im Spiel vielstimmig): Tempo, Tonhöhe, Umfang der Satzmelodie, Stimmung (nur deutsch). R: Körpergröße (unter 1 größer und tiefer). Spielwerte.
R, SR, WORKERS = 0.95, 24000, 3
TONE = {'ruhig': (0.9, 0.0, 1.0, 'serious'), 'gruss': (0.95, 0.07, 1.2, 'warm'), 'jubel': (0.92, 0.24, 1.45, 'excited'), 'ruf': (0.72, 0.32, 1.45, 'excited'), 'chor': (0.68, 0.15, 1.0, 'excited')}
LOWER = {'de': 0, 'en': 0.36}[lang]  # die englische Grundstimme ist höher: ln(319/222), gemessen an den Zurufen (README)
tone = lambda group: TONE.get(group, TONE['ruhig'])
# Lautsprecheranlage: schmales Band, Mitten nach vorn, verdichtet, leicht übersteuert. Den Nachhall über den Platz macht das Spiel (audio/speaker.js).
PA = 'highpass=f=280,lowpass=f=3500,equalizer=f=1700:t=q:w=1:g=4,acompressor=threshold=-22dB:ratio=5:attack=3:release=80:makeup=5,asoftclip=type=tanh'
CROWD = 'highpass=f=150,lowpass=f=3900,acompressor=threshold=-20dB:ratio=4:attack=5:release=100:makeup=4'  # ohne Lautsprecher
LEVEL, PEAK, SILENT, REST = {'jubel': 0.2, 'ruf': 0.2, 'chor': 0.2}, 0.89, 0.012, 0.4

def german(jobs):
    import onnxruntime as ort
    from tiny_voca.text import phonemize
    meta = json.load(open(f'{weights}/tiny-voca-de.json')); options = ort.SessionOptions(); options.intra_op_num_threads = 1
    session = ort.InferenceSession(f'{weights}/tiny-voca-de.onnx', options, providers=['CPUExecutionProvider']); out = []
    one = lambda v: np.array([v], np.float32)
    for group, text, say in jobs:
        speed, pitch, spread, style = tone(group); p = phonemize(say)
        audio, frames = session.run(['audio', 'durations'], {'tokens': np.array([p.ids], np.int64), 'stress': np.array([p.stress], np.int64), 'voice': np.array([meta['voices'].index('DE-M')], np.int64),
            'speed': one(speed / R), 'pitch_shift': one(pitch - math.log(R) - LOWER), 'pitch_range': one(spread), 'style': np.array([meta['styles'].index(style)], np.int64)})
        a = audio[0]
        if group in ('stamm', 'endung'):  # am Übergang schneiden: so viele Laute wie die Endung hat, vom Schluss her
            tail = len([i for i in phonemize(text if group == 'endung' else 'hausen').ids if i > 16]); sounds = [k for k, i in enumerate(p.ids) if i > 16]
            at = int(frames[0][:sounds[-tail]].sum()) * meta['hop']; a = a[:at] if group == 'stamm' else a[at:]
        out.append(a)
    return out

def english(jobs, part):
    todo = []
    for i, (group, _, say) in enumerate(jobs):
        speed, pitch, spread, _ = tone(group); todo.append({'text': say, 'speed': speed / R, 'shift': pitch - math.log(R) - LOWER, 'range': spread, 'out': f'{work}/en_{part}_{i}.wav'})
    subprocess.run(['node', f'{here}/englisch.mjs', model, weights], input=json.dumps(todo), text=True, check=True)
    return [sf.read(j['out'], dtype='float32')[0] for j in todo]

def head(f):  # Länge der ersten zwei Ogg-Seiten (OpusHead, OpusTags); bei allen Aufnahmen gleich
    at = 0
    for _ in range(2): n = f[at + 26]; at += 27 + n + sum(f[at + 27:at + 27 + n])
    return at

def produce(args): return german(args[0]) if lang == 'de' else english(*args)

def encode(args):
    i, a = args; name = f'{work}/{lang}_{i}'; sf.write(f'{name}.wav', a, SR)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{name}.wav', '-metadata', 'comment=AI-generated voice', '-fflags', '+bitexact', '-flags:a', '+bitexact', '-ar', '8000', '-c:a', 'libopus',
        '-application', 'voip', '-b:a', '8k', f'{name}.ogg'], check=True)
    return open(f'{name}.ogg', 'rb').read()

if __name__ == '__main__':
    os.makedirs(work, exist_ok=True)
    texts = json.loads(subprocess.run(['node', f'{here}/sprechertexte.mjs', lang], capture_output=True, text=True, check=True).stdout)
    jobs = [(g, t, say) for g, all in texts.items() for t, say in all]
    with ProcessPoolExecutor(WORKERS) as pool: raw = [None] * len(jobs); parts = list(pool.map(produce, [(jobs[k::WORKERS], k) for k in range(WORKERS)]))
    for k, p in enumerate(parts): raw[k::WORKERS] = p
    # Klangfarbe durch Umtasten, dann alles in einem Rutsch durch die Anlage, dazwischen Stille.
    row, spans, at = [], [], 0
    for a in raw:
        n = int(len(a) / R); a = np.interp(np.arange(n) * R, np.arange(len(a)), a).astype(np.float32); a = a / max(1e-6, np.abs(a).max()) * 0.8
        row += [a, np.zeros(int(REST * SR), np.float32)]; spans.append((at, at + n)); at += n + int(REST * SR)
    sf.write(f'{work}/{lang}_roh.wav', np.concatenate(row), SR)
    def through(name, chain):
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{work}/{lang}_roh.wav', '-af', chain, '-ar', str(SR), f'{work}/{lang}_{name}.wav'], check=True)
        return sf.read(f'{work}/{lang}_{name}.wav', dtype='float32')[0]
    pa, crowd, clips = through('pa', PA), through('leute', CROWD), []
    for (g, t, _), (a, b) in zip(jobs, spans):
        c = (crowd if g == 'chor' else pa)[a:b + 1200]; loud = np.flatnonzero(np.abs(c) > SILENT * 1.5); c = c[max(0, loud[0] - 180):loud[-1] + 600].copy()
        c *= min(LEVEL.get(g, 0.16) / math.sqrt(float(np.mean(c[np.abs(c) > SILENT] ** 2))), PEAK / float(np.abs(c).max()))
        c[:96] *= np.linspace(0, 1, 96); c[-360:] *= np.linspace(1, 0, 360); clips.append(c)
    with ThreadPoolExecutor(WORKERS) as pool: files = list(pool.map(encode, enumerate(clips)))
    top = files[0][:head(files[0])]; assert all(f.startswith(top) for f in files)
    files = [f[len(top):] for f in files]; index = {}
    for (g, t, _), f in zip(jobs, files): index.setdefault(g, []).append([t, len(f)])
    open(f'{target}/sprecher-{lang}.bin', 'wb').write(top + b''.join(files))
    json.dump({'head': len(top), 'clips': index}, open(f'{target}/sprecher-{lang}.json', 'w'), ensure_ascii=False, separators=(',', ':'))
    print(lang, len(files), 'Bausteine,', round(sum(len(c) for c in clips) / SR), 's,', round(sum(map(len, files)) / 1024), 'KB')
