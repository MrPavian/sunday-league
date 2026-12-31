# Gegenlesen mit Spracherkennung. python -I hoeren.py <de|en> <Datei …> (wav oder f32 mit 24 kHz)
import sys, numpy as np, soundfile as sf
from faster_whisper import WhisperModel
lang, files = sys.argv[1], sys.argv[2:]
m = WhisperModel('/tmp/claude-0/s/856900208832/scratchpad/fremd/hoeren/modell', device='cpu', compute_type='int8', cpu_threads=2)
for f in files:
    a, sr = (np.fromfile(f, np.float32), 24000) if f.endswith('.f32') else sf.read(f, dtype='float32')
    a = np.interp(np.arange(int(len(a) * 16000 / sr)) * sr / 16000, np.arange(len(a)), a).astype(np.float32); a = np.concatenate([np.zeros(4000, np.float32), a, np.zeros(8000, np.float32)])
    seg, _ = m.transcribe(a, language=lang, beam_size=5, condition_on_previous_text=False); print(f.split('/')[-1], '→', ' '.join(s.text.strip() for s in seg), flush=True)
