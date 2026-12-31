# Schneidet das Kürzen am Ende hörbare Laute weg? Vergleicht je Baustein die gekürzte mit der ungekürzten Länge und listet Namen auf -er/-e/-en.
import json, sys, numpy as np, soundfile as sf
repo, work, lang = sys.argv[1:4]; idx = json.load(open(f'{repo}/src/audio/stimmen/sprecher-{lang}.json')); i = 0
raw = sf.SoundFile(f'{work}/{lang}_roh.wav'); a = raw.read(dtype='float32'); SR = 24000
zero = np.flatnonzero(np.convolve(np.abs(a) > 0, np.ones(9000), 'valid') == 0)  # Pausen
starts = np.r_[0, zero[np.r_[np.diff(zero) > 1, True]] + 9000]
names = [(g, t) for g, l in idx.items() for t, _ in l]; print('Bausteine', len(names), 'Abschnitte', len(starts))
