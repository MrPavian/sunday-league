# Barrierefreiheit – Prüfung gegen die Game Accessibility Guidelines (ROADMAP Punkt 58)

Stand 2026-12-19. Quelle der Liste: gameaccessibilityguidelines.com/full-list (Basic 31, Intermediate 63, Advanced 26 Punkte).
Geprüft am Code und im gebauten Spiel (Browser ohne Bildschirm, Hochformat 360 × 780): Hauptmenü, Vereinsheim „Heute“, Spiel,
Taktik-Blatt. Ein echtes Android-Gerät war nicht dabei – der Gerätetest (ROADMAP D 15) bleibt beim Nutzer.

Zeichen: ✅ erfüllt · 🔶 teilweise · ❌ fehlt · – trifft nicht zu (z. B. Mehrspieler, VR, Sprachsteuerung).

## Messung im Browser (Hochformat 360 px)

| Bildschirm | Bedienelemente | kleiner als 32 px | ohne Namen | Text unter 12 px |
|---|---|---|---|---|
| Hauptmenü | 3 | 0 | 0 | 0 |
| Vereinsheim „Heute“ | 33 | 0 | 0 | 1 (Zähler im Bild, 9 px) |
| Spiel (Anzeige) | 4 | 0 | 0 | 0 |
| Taktik-Blatt | 59 | 0 | 0 | 2 (Beschriftung der Taktiktafel, 10 px) |

## Basic

| Punkt | Stand | Wo / was |
|---|---|---|
| Spieltempo einstellbar | ✅ | Einstellungen → Tempo; Spiel pausiert im Taktik-Blatt |
| Vibration abschaltbar | ✅ | Einstellungen → Vibration |
| Bedienelemente groß und mit Abstand (Touch) | ✅ | gemessen: keine Fläche unter 32 px |
| Empfindlichkeit der Steuerung | – | keine Zeigersteuerung im Spiel |
| Oberfläche mit derselben Eingabe wie das Spiel | ✅ | Touch und Tastatur überall |
| Einfache Steuerung oder einfachere Alternative | ✅ | Einsteiger-Ansicht (Trainerkarten statt aller Befehle), Ticker statt Spiel |
| Tasten belegbar | ❌ | Tastenkürzel fest (nur Rechner betroffen) |
| Kein Flackern | ✅ neu | Gewitterblitz war zweimaliges weißes Aufblitzen (0,85 → 0,1 → 0,6) – jetzt ein sanftes Aufhellen (0,45 → 0) |
| Texte im eigenen Tempo | ✅ neu | Entscheidungen warten; Einblendungen verschwinden nach 2–3 s, die letzten 12 stehen mit Minute in der Spielinfo (Info-Taste) |
| Interaktive Einführung | ✅ | Tutorial im Vereinsheim, einzeln abschaltbar |
| Einfache, klare Sprache | ✅ | Hausregel (kurze Sätze, Erklärung beim Antippen) |
| Start ohne viele Menüebenen | ✅ | Anpfiff auf der Startseite |
| Einfache Textformatierung / gut lesbare Standardgröße | ✅ | Tokens 12–32 px (ds.css), Fließtext 16 px |
| Hoher Kontrast Text/Hintergrund | ✅ | helle Schrift auf dunklem Grund bzw. Zeitungspapier; dazu Kontrast „Hoch“ |
| Sichtfeld 3D / VR | – | feste Kamera, kein VR |
| Keine Information nur über Farbe | ✅ | Ergebnisse S/U/N mit Buchstaben, Befehlswirkung mit Pfeilen, Formpfeile; Trikots „farbenblind-sicher“ wählbar |
| Untertitel klar lesbar / für wichtige Sprache | ✅ | Stadionsprecher als Einblendung, Stimme nur zusätzlich |
| Keine Information nur über Ton | ✅ | Tore, Pfiffe, Karten auch als Einblendung |
| Getrennte Lautstärke für Effekte, Sprache, Musik | ✅ neu | Gesamtlautstärke plus je ein Regler für Effekte, Musik und Stadionsprecher (Einstellungen → Ton & Vibration) |
| Sprache nicht nötig | ✅ | keine Spracheingabe |
| Rückmeldung zur Barrierefreiheit erbitten / im Spiel erklären | 🔶 neu | Einstellungen → Grafik & Sprache: Textgröße, Bewegung, Trikots mit Erklärung; kein eigener Rückmeldeweg |
| Einstellungen werden gemerkt | ✅ | localStorage je Einstellung |
| Schwierigkeitsgrade | ✅ | entspannt / normal / hart, Co-Trainer-Hinweise |

## Intermediate (Auswahl, was hier zutrifft)

| Punkt | Stand | Wo / was |
|---|---|---|
| Oberfläche vergrößerbar | ✅ neu | Einstellungen → Textgröße: Normal / Groß (×1,15) / Sehr groß (×1,3) für Menüs, Vereinsheim, Ticker, Taktik-Blatt, Einblendungen; Navigationsleiste und Spielfeld bleiben gleich, kein seitliches Herausragen bei 360 px |
| Hintergrundbewegung abschaltbar | ✅ neu | Einstellungen → Bewegung „Reduziert“ (wie Systemeinstellung „Bewegung reduzieren“, die schon galt) |
| Kein Gedrückthalten / kein Tastenhämmern | ✅ | Tippen genügt |
| Interaktive Elemente als solche erkennbar | ✅ | Knöpfe mit Rahmen, Zustände aria-pressed |
| Hilfe im Spiel / Erinnerung an Ziele | ✅ | Tipps, Saisonziel auf der Startseite, Co-Trainer |
| Zusammenfassung des Fortschritts | ✅ | Kreisblatt, Saison-Sonderheft, „Ein Satz zum Spiel“ |
| Autosave / manuelles Speichern | ✅ | Spielstände |
| Schwierigkeit im Spiel änderbar | 🔶 | beim Start gewählt |
| Untertitel anpassbar / Sprecher kenntlich | 🔶 | „Stadionsprecher:“ vorangestellt; Größe über Textgröße |
| Bildschirmleser (mobil) | 🔶 | Knöpfe benannt (0 ohne Namen), einzelne aria-live-Bereiche (11); nicht mit Bildschirmleser geprüft |
| Kontrast-Option | ✅ neu | Einstellungen → Kontrast „Hoch“: Nebentext 0,72 → 0,95 Deckkraft, deutlichere Linien, dunklere Flächen (über die Farb-Tokens; Bildschirme mit fest eingetragenen Farben bleiben gleich) |

## Advanced (Auswahl)

| Punkt | Stand |
|---|---|
| Hoch- und Querformat | ✅ |
| Schriftgröße einstellbar | ✅ neu (Textgröße) |
| Präzises Timing nicht nötig | ✅ (Manager, Spiel pausierbar) |

## Offen (Vorschläge, nicht gebaut)

1. Prüfung mit Bildschirmleser (TalkBack) auf dem Gerät.
2. Tastenbelegung am Rechner änderbar.
