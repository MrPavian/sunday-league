# Zurufe der Spieler erzeugen

Die Zurufe im Spiel (`src/audio/stimmen/`) sind **KI-erzeugte Stimmen**, keine Aufnahmen echter Personen. Die Texte stehen in
`src/render/calls.js` (`LINES`), die sieben Stimmen in `erzeugen.py`
(`VOICES`), jede in zwei Lagen (`LOWER`), also 14 je Sprache. Nach jeder Änderung an Text oder Stimme einmal neu erzeugen.
Die Modelle bleiben draußen, ins Spiel kommen nur die fertigen Tondateien.

| Sprache | Modell | Lizenz |
|---|---|---|
| Deutsch | [tiny-voca-de](https://github.com/marselnenaj/tiny-voca-de) v0.2.0 (`tiny-voca-de.onnx`, `tiny-voca-de.json`), Stimme DE-M | Apache-2.0 |
| Englisch | [tiny-voca](https://github.com/n4ze3m/tiny-voca), [Gewichte](https://huggingface.co/n4ze3m/tiny-voca) `gguf/tiny-voca-js.gguf`, Stimme M2 | Apache-2.0, Datensatz [tiny-voca dataset](https://huggingface.co/datasets/n4ze3m/tiny-voca) von Muhammed Nazeem, CC BY 4.0 |

Nötig sind Python mit `numpy`, `onnxruntime`, `soundfile` und den Paketen von tiny-voca-de, dazu `node` und `ffmpeg`:

```bash
python -I scripts/stimmen/erzeugen.py <tiny-voca-de> <Ordner mit den deutschen Gewichten> <tiny-voca/js> <tiny-voca-js.gguf> <Arbeitsordner>
```

Danach `npx vitest run tests/rufstimmen.test.js`: prüft, dass jeder Satz in jeder Stimme eine lesbare Aufnahme hat.
