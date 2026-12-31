# Probiert Fassungen für die Antwort der Leute. python -I chor82.py <Repo> <Modell> <Gewichte> <Ausgabe>
import sys, runpy, math, numpy as np, soundfile as sf
repo, model, weights, out = sys.argv[1:5]
sys.argv = ['x', 'de', model, weights, out]; m = runpy.run_path(f'{repo}/scripts/stimmen/sprecher.py', run_name='probe')
names = [('Krause', 'Krause!'), ('Müller', 'Müller!'), ('Yılmaz', 'Jilmas!'), ('Baum', 'Baum!')]
for lab, tone in {'a': (0.8, 0.15, 1.0, 'excited'), 'b': (0.68, 0.15, 1.0, 'excited'), 'c': (0.72, 0.25, 0.8, 'happy')}.items():
    m['TONE']['chor'] = tone
    for (t, say), x in zip(names, m['german']([('chor', t, s) for t, s in names])):
        n = int(len(x) / 0.95); x = np.interp(np.arange(n) * 0.95, np.arange(len(x)), x); loud = np.flatnonzero(np.abs(x) > 0.02 * np.abs(x).max()); x = x[loud[0]:loud[-1] + 600]
        for num, lead in ((1, 1), (14, 1.8)):
            y = np.zeros(int(len(x) * 1.3) + 4000)
            for k in range(num):
                r = 0.9 + ((k * 0.618) % 1) * 0.28 if k else 1; q = int(len(x) / r); c = np.interp(np.arange(q) * r, np.arange(len(x)), x); s = int(max(0, (len(x) - q) / 2) + (((k * 0.755) % 1) * 0.07 if k else 0.035) * 24000); y[s:s + q] += c * (1 if k else lead)
            sf.write(f'{out}/c_{t[:4]}_{lab}_{num:02}.wav', np.r_[np.zeros(6000), y / np.abs(y).max() * 0.6, np.zeros(12000)].astype(np.float32), 24000)
