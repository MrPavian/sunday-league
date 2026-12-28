# Verschiedene Stimmen aus zwei Grundstimmen: Klangfarbe r (Körpergröße: < 1 größer/tiefer, > 1 kleiner/heller) getrennt von Tonhöhe und Tempo.
# Aufruf: python -I stimmen.py <Repo> <Gewichte> <Ausgabeordner>
import sys, subprocess, math
src = open('/tmp/claude-0/s/856900208832/scratchpad/stimmen/probe.py').read().split("gap = lambda")[0]
exec(src)
gap = lambda s: np.zeros(int(sr * s), np.float32)
def voice(text, base, r, pitch, speed, style, rng=1.3):
    a = say(text, base, style, speed / r, pitch - math.log(r), rng)          # Tonhöhe und Tempo gegenrechnen
    n = int(len(a) / r); return np.interp(np.arange(n) * r, np.arange(len(a)), a).astype(np.float32)  # Klangfarbe durch Umtasten
def f0(a):
    out = []
    for i in range(0, len(a) - 1200, 600):
        w = a[i:i + 1200] * np.hanning(1200)
        if np.abs(w).max() < 0.08: continue
        c = np.correlate(w, w, 'full')[1199:]; lo, hi = sr // 420, sr // 70; k = lo + int(np.argmax(c[lo:hi]))
        if c[k] > 0.45 * c[0]: out.append(sr / k)
    return float(np.median(out)) if out else float('nan')
def bright(a): s = np.abs(np.fft.rfft(a)) ** 2; f = np.fft.rfftfreq(len(a), 1 / sr); m = (f > 200) & (f < 6000); return float((s[m] * f[m]).sum() / s[m].sum())
P = [('Brecher, tief', 'DE-M', 0.86, 0.02, 0.92, 'excited'), ('Kapitän, kräftig', 'DE-M', 0.93, 0.15, 1.0, 'serious'), ('normal', 'DE-M', 1.0, 0.2, 1.0, 'excited'), ('jung, hell', 'DE-M', 1.1, 0.34, 1.08, 'excited'),
     ('Hektiker', 'DE-M', 1.05, 0.28, 1.25, 'surprised'), ('Meckerer', 'DE-M', 0.97, 0.1, 1.05, 'annoyed'), ('Routinier, ruhig', 'DE-M', 0.9, 0.05, 0.88, 'warm'), ('Jugendspieler', 'DE-M', 1.18, 0.45, 1.05, 'happy'),
     ('Spielerin 1', 'DE-F', 1.0, 0.12, 1.0, 'excited'), ('Spielerin 2, tiefer', 'DE-F', 0.92, 0.0, 1.05, 'excited')]
W = ['Hintermann! Spiel ab!', 'Raus da! Ran an den Mann!', 'Hintermann! Spiel ab!', 'Hier! Ich bin frei!', 'Zeit! Dreh auf!', 'Keiner frei! Jeder einen!', 'Kopf hoch! Weiter gehts!', 'Hier! Spiel ab!', 'Hintermann! Spiel ab!', 'Du hast Platz! Dreh auf!']
A = []; t = 0
for i, ((n, b, r, p, sp, st), w) in enumerate(zip(P, W)):
    raw = voice(w, b, r, p, sp, st); a = fx(raw, f'st{i}', SHOUT); print(f'{int(t // 60)}:{int(t % 60):02d}', n, f'Grundton {f0(raw):.0f} Hz, Klangfarbe {bright(raw):.0f} Hz'); A += [a, gap(0.3)]; t += len(a) / sr + 0.3
sf.write(f'{out}/4_spieler.wav', np.concatenate(A), sr)
Q = [('Vereinsheim, älterer Herr', 'DE-M', 0.9, -0.06, 0.88, 'warm', 1.0), ('Stimmungsmacher', 'DE-M', 1.03, 0.16, 1.05, 'excited', 1.35), ('Stadion, seriös', 'DE-M', 0.95, -0.02, 0.96, 'serious', 1.0), ('Sprecherin', 'DE-F', 0.98, 0.0, 0.98, 'happy', 1.15)]
B = []; t = 0
for i, (n, b, r, p, sp, st, g) in enumerate(Q):
    raw = voice('Tor für die Heimmannschaft! Neuer Spielstand: zwei zu eins.', b, r, p, sp, st, g); a = fx(raw, f'sp{i}', PA); print(f'{int(t // 60)}:{int(t % 60):02d}', n, f'Grundton {f0(raw):.0f} Hz, Klangfarbe {bright(raw):.0f} Hz'); B += [a, gap(0.4)]; t += len(a) / sr + 0.4
sf.write(f'{out}/5_durchsagen.wav', np.concatenate(B), sr)
