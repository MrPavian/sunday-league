# FIS-Diagnosewerkzeuge

Messcode zu den FIS-2.0-Berichten (`docs/FIS-2.0-*.md`), Nutzerentscheid A1 2026-12-08 (`docs/FIS-2.0-43-ARCHITEKTUR-2.md`).
Ändert keinen Spielcode. Alle Werkzeuge lesen das Repository, in dem sie liegen (oder den Pfad als erstes Argument; `spacediag`, `choicediag`, `perfdiag`, `endsdiag` über `R=<pfad>`), und nehmen
Schalter mit `--set="datei#OBJEKT.key=wert;…"` (z. B. `--set=src/sim/deeppass.js#DEEP_PASS.on=false`).

Prüfsumme (bitgleich): `node scripts/fis-hash.mjs > a.txt` – nach einer Änderung mit Schalter aus muss `diff` leer sein.

| Werkzeug | Misst | Bericht |
|---|---|---|
| `goaldiag.mjs [--fmt=grossfeld] [--n=60]` | Tore, Schüsse, aus dem Strafraum, Ballgewinne, Konter, Standards je Format | 29 |
| `posdiag.mjs` | geordnete Ballbesitze: Ende, Strafraum erreicht, Pässe, Stürmer vor dem Ball | 25, 29 |
| `possdiag.mjs` | Pässe je Ballbesitz, Dauer, Rückpässe | 28 |
| `roldiag.mjs [--sys=4-3-3]` | je Feinrolle: Position, Laufweg, Kontakte, Pässe, Dribblings, Verluste, Schüsse, Tore | 26 |
| `recvdiag.mjs` | Druck bei Annahme und Pass, wer drückt | 23, 36 |
| `hdrdiag.mjs` | Flanken, Kopfbälle je Abstand, Ecken, Kopfballtore (Großfeld) | 32 |
| `widediag.mjs`, `widediag2.mjs` | Ballbesitz außen im letzten Drittel, Abnehmer im Strafraum, Feinrollen bei der Flanke | 34 |
| `widepos.mjs <repo> <n> [set]` | Mitspieler außen und vor dem Ball | 22 |
| `throughdiag.mjs --part=k --n=N` + `throughsum.mjs` | Steilpässe: Herkunft, Annahme, Strafraum, Tore | 30 |
| `lossdiag.mjs --part=k --n=N [--all=1]` + `losssum.mjs` | Ballverluste des Ballführenden | 31 |
| `builddiag.mjs --part=k --n=N` + `buildsum.mjs` | Ballverluste im eigenen Aufbau | 38 |
| `kettediag.mjs --part=k --n=N` + `kettesum.mjs` | Versatz der Kette, Abstand zum Linienziel | 39 |
| `linediag.mjs` | Kette, Abseitsfalle, Pässe hinter die Kette | 15, 17, 39 |
| `keepdiag.mjs --part=k --n=N` + `keepsum.mjs` | Torwart: Paraden je Abstand | 40 |
| `gkdiag.mjs [set] [n]` | Torwart-Pässe: Länge, Ziel | 27 |
| `transdiag.mjs` | Ballgewinne je Zone: weg, Schuss, Tor | 18, 37 |
| `pressdiag.mjs`, `integdiag.mjs`, `whodiag.mjs` | Druck, Ballgewinne, nächster Gegner beim Pass | 13, 19 |
| `decdiag.mjs` | Entscheidungsqualität beim Pass: beste Anspielstation gewählt? (Erwartungswert = Ankommen × Zonenwert) | Folgeauftrag 3 |
| `profdiag.mjs` | Wirken die Spielerprofile? Gleiche Spiele mit und ohne Profile, gepaart je Spieler (Ballbesitz, Pässe, Zweikämpfe, Tricks, Kraft) | Folgeauftrag 3 |
| `offdiag.mjs`, `offlaw.mjs` | Abseits: Entstehung, IFAB-Teile | 9, 10 |
| `cmp.mjs <ordner> <lauf1> <lauf2> …` | Vergleich zweier `qa-fis`-Ausgaben (Textdateien) | – |
| `spacediag.mjs <format> <n>` | frei anspielbar, vor dem Ball, Korridore, Klumpen, Läufe, Hinterlaufen, Dritter Mann, Kombis | Folgeauftrag 4, 8 (44) |
| `choicediag.mjs <format> <n>` | Aktionswahl am Ball je Wert-Drittel (Passen, Technik, Schuss) | Folgeauftrag 6, 8 (44) |
| `perfdiag.mjs <format> <n>` | Rechenzeit je Spiel und Schritt (ein Prozess) | Folgeauftrag 8 (44) |
| `endsdiag.mjs <format> <n>` | Woran geordnete Ballbesitze enden (Pass, abgelaufen, Zweikampf, Stochern, Kopfball, Verspringer) | 45 |

Mehrteilige Werkzeuge (`--part`) laufen in vier Teilen parallel, z. B.:
`for k in 0 1 2 3; do node scripts/fis-diag/throughdiag.mjs --n=40 --part=$k & done > t.jsonl; wait; node scripts/fis-diag/throughsum.mjs < t.jsonl`
