# Sunday League – Realism Master Spec 2.0: Kernpunkte, Konflikte, erste Zuordnung (2026-12-22)

Quelle: „Sunday League Realism Master Spec 2.0“ (9 Seiten, vom Nutzer hochgeladen 2026-12-22). Leitmandat: **FOOTBALL IS ALIVE. Make
football feel alive.** Technisches Entwicklungsmandat für eine glaubwürdige, emergente 11-gegen-11-Simulation auf dem Großfeld,
**2 × 4 Minuten reale Spielzeit**, vollständige 3D-Spielsimulation. Schwerpunkt ausschließlich das 3D-Spielgeschehen (Bewegung,
Ball, Körperkontakt, Raumverhalten, Team-KI, Torwart, Schiedsrichter, Animation, Kamera, Audio, Stadion) – Manager, Karriere,
Transfers, Tabellen, Wirtschaft sind **nicht** Teil dieser Spezifikation.

**Ausdrückliche Arbeitsanweisung (Kap. 17, 20):** Zuerst ein vollständiger technischer Audit des Ist-Zustands, Gap-Analyse
(vorhanden / teilweise / fehlt / fehlerhaft), priorisierte Roadmap P0–P3 mit Abnahmekriterien – **implementieren erst danach**.
Bestehende Systeme nicht ohne Analyse ersetzen oder duplizieren. Die Spezifikation ist Zielbild und Prüfbasis, kein Auftrag,
alles neu zu bauen.

## 1. Nicht verhandelbare Grundsätze (Kap. 0)

- **Simulation vor Inszenierung:** Rendering/Animation verändern keine spielentscheidenden Zustände.
- **Entscheidungen vor Zufall:** Zufall variiert Ergebnisse, kaschiert aber keine fehlende Intelligenz.
- **Emergenz vor Skript:** Szenen entstehen aus Regeln, Wahrnehmung, Entscheidungen und Physik.
- **Kollektiv vor Ballmagnet:** alle 22 als zusammenhängendes räumliches System.
- **Lesbarkeit vor Effekthascherei:** jede Bewegung aus Situation und Absicht nachvollziehbar.
- **Messbarkeit vor Bauchgefühl:** jedes Qualitätsziel mit reproduzierbaren Tests und Telemetrie.

## 2. Zeitmodell (Kap. 1) – verbindlich

Acht Minuten **echte Simulationszeit** mit normalen Bewegungs- und Ballgeschwindigkeiten – **keine 90 Spielminuten im Faktor
11,25**. Die beiden Zeitmodelle dürfen nicht vermischt werden. Ermüdung **kurzformat-kalibriert**: spürbar, aber keine künstliche
90-Minuten-Erschöpfung in acht Minuten. Kurzformat-Balance separat kalibrieren.

## 3. Konflikte mit dem heutigen Stand (Nutzerentscheid nötig)

| # | Spec | Heute | Bewertung |
|---|---|---|---|
| K1 | 2 × 4 min reale Spielzeit | Großfeld bis 2026-12-22 2 × 300 s; **seit heute 2 × 240 s** (`PITCH_HALVES`, Nutzerentscheid, Suite läuft) | ✅ erfüllt nach Abschluss |
| K2 | Keine 90-Minuten-Uhr im Faktor 11,25 („Modelle nicht vermischen“) | Anzeige rechnet die Spielzeit auf 90 Minuten hoch (`sim/minute.js` `matchMinutes` = 90); Kommentar, Berichte, Ereignisse nennen 90-Minuten-Werte | **Nutzerentscheid 2026-12-22: 90-Minuten-Anzeige bleibt** – bewusste Ausnahme nur für die Darstellung; die Simulation läuft 8 echte Minuten |
| K3 | Ermüdung kurzformat-kalibriert, keine 90-Minuten-Erschöpfung in 8 min | `STAMINA_FIT` (an) eicht den Rückgang schneller Läufe auf 35–45 % zwischen erstem und letztem 15-%-Abschnitt – Bezug Mohr 2003 = **90-Minuten-Spiele** | ✅ Nutzerentscheid 2026-12-22: Ziel −20 % (vorher −39 % gemessen), `STAMINA_FIT` neu geeicht (`TAKTIK-KERN-08` Abschnitt 3) |
| K4 | „Kurzformat-Balance separat kalibrieren“ | Tor-Ziel ~3 je Spiel stammt aus 2 × 300 s; mit echter Struktur sinkt die Chancendichte (`TAKTIK-KERN-05` Abschnitt 8) | Nutzerentscheid: messen (Torverteilung, `TAKTIK-KERN-01` Abnahme 6–8), dann vorschlagen |
| K5 | Spec schließt Manager/Karriere aus | Spiel hat Karriere, Liga, Wirtschaft | kein Konflikt – nur außerhalb des Spec-Umfangs |

## 4. Erste Zuordnung (vorläufig, Audit nach Kap. 17 steht aus)

Aus der bisherigen Arbeit bekannt, **nicht** als Audit-Ergebnis zu verstehen (✅ vorhanden · 🟡 teilweise · ❌ fehlt · ❓ unklar):

| Spec-Bereich (Kap.) | Erster Stand | Bekannte Stellen |
|---|---|---|
| Fester Tick, Render getrennt, Simulation einzige Wahrheit (3) | ✅ 60 Hz, 3D aus Simulationszuständen (Folgeauftrag 7), Render darf Spiel nicht ändern (bitgleich geprüft) | `sim/match.js` `stepMatch`, `render/MatchView.js` |
| Event-Logging, deterministische Seeds (3) | ✅ | `m.events`, `sim/matchlog.js`, `core/rng.js`, `scripts/fis-hash.mjs` |
| Mikro-Bewegung, Körperorientierung (4.1, 4.2) | 🟡 Blickrichtung `p.facing`, Rücken zum Tor als Pressingauslöser; Einfluss auf Annahme/Drehen ❓ | `ai/decide.js`, `actions.js` |
| Beschleunigung/Trägheit (4.3) | ✅ `INERTIA`, `arriveScale` | `actions.js` |
| Off-Ball, Ballmagnet (5) | 🟡 Klumpen behoben (Folgeauftrag 8), Freilaufen, Läufe, Restverteidigung `REST` | `ai/support.js`, `offball.js`, `runs.js`, `restdef.js` |
| Negative Decision System (5) | ❓ | – |
| Ballphysik, Kontaktmodelle je Körperteil (6) | 🟡 Luftwiderstand/Effet `BALL_AIR`, Rollreibung je Boden, Bande; Kopf/Akrobatik; Körperteile sonst ❓ | `ball.js`, `ground.js` |
| First Touch (6) | 🟡 verunglückte Annahme (`miscontrol`), Holperboden `nerves.js` | `actions.js` |
| Physical Interaction (7) | 🟡 Zweikampf `DUEL`, Grätsche, Fouls; Halten/Rempeln nur Darstellung (`render/reactions.js`) | `fouls.js`, `ai/decide.js` |
| Torwart-KI (8) | ✅ eigene KI, Paraden, Abpraller | `ai/keeper.js`, `actions.js` |
| Personality, Awareness, Memory (9) | 🟡 Profile/Eigenschaften, `mind.js`; Wahrnehmung `PERCEPTION` (aus); Memory/Anpassung ❓ | `profiles.js`, `perception.js` |
| Match Tempo Engine (10) | 🟡 Phasen `phases.js`, Ruhephasen ❓ | – |
| Schiedsrichter-KI (11) | 🟡 Schiri mit Vorteil, Karten; Sichtlinien ❓ | `referee.js`, `fouls.js` |
| Animation, IK, Foot Planting (12) | 🟡 3D-Animationen (ROADMAP 57), Foot Planting/IK ❓ | `render/player/*` |
| Kamera, Audio, Crowd (13) | 🟡 Kameras, Töne, Zuschauer, Trainer, Bank | `render/`, `audio/` |
| Emergenz, Chaos (14) | 🟡 Abpraller, Fehler aus Fähigkeiten; Anteil Zufallstore ungemessen | – |
| Football Turing Test (15) | ❌ kein Verfahren | – |

## 5. Prioritäten der Spec (Kap. 16)

- **P0 Fundament:** Simulation/Rendering-Trennung, Movement, Ballphysik, Körperorientierung, First Touch, Off-Ball Movement,
  Teamabstände, IK-Grundlage.
- **P1 Spielqualität:** Awareness, Decision Making, Pressing/Restverteidigung, Physical Interaction, Torwart-KI, Persönlichkeit,
  Kurzformat-Tempo.
- **P2 Tiefe:** Memory, adaptive Gegner, emergente Chaos-Ketten, Schiedsrichter-Wahrnehmung, Wetter/Platzwirkung.
- **P3 Präsentation:** Broadcast Director, Crowd, räumliches Audio, Gesten, Stadionszenen.

Abhängigkeiten: Ballphysik vor First Touch und Torwart-Abprallern; Movement/Körperorientierung vor Laufwegen und
Zweikampfanimationen; Awareness vor Memory; stabile Spielstände/Event-Logging vor Broadcast; Kontakte vor Foul-Feinheiten.

## 6. Arbeitsprotokoll (Kap. 18) – deckt sich mit den bestehenden Regeln

Vor Änderungen Code lesen; nichts erfinden; kleine Schritte, nach jedem bauen und testen; Schnittstellen nicht unnötig brechen;
jede Änderung mit Zweck, Dateien, Risiken, Testergebnis dokumentieren; Konflikte mit Optionen und Trade-offs vorlegen;
„implementiert“ = integriert, ausführbar, getestet; visuelle Verbesserungen nicht als KI-/Physikfortschritt ausgeben; Annahmen
markieren.

## 7. Definition of Done (Kap. 19)

Simulation (fester Schritt, Render unabhängig, Zustände protokollierbar) · Movement (kein Gleiten, keine Sofortwechsel) · Ball
(konsistente Physik) · Team-KI (Breite, Tiefe, Abstände, Pressing, Restverteidigung erkennbar) · Awareness (nur verfügbare
Information, plausible Verzögerung) · Duell (räumlich nachvollziehbar, kein Snap, kein automatischer Foulwurf) · Torwart
(situationsabhängig) · Animation (passt zur Simulation) · Emergenz (verschiedene Verläufe ohne Ergebnis-Manipulation) · Tests
(reproduzierbare Szenarien, Telemetrie, Regressionstests).

## 8. Bezug zum Taktik-Kern (ROADMAP 63)

Der Taktik-Kern deckt Spec-Teile aus P1 ab (Decision Making, Pressing/Restverteidigung, Kurzformat-Tempo) und Kap. 5 (Off-Ball,
Teamabstände). Nutzerentscheid 2026-12-22: Audit (Kap. 17, `docs/AUDIT-REALISM-2.0.md`) und Taktik-Kern **parallel**.
