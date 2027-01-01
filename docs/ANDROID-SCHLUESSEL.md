# Fester Schlüssel für die Android-APK

Android lässt ein Update nur über die installierte App, wenn beide APKs mit demselben Schlüssel signiert sind. Ohne hinterlegten
Schlüssel erzeugt jeder Bau der App einen eigenen Debug-Schlüssel. Dann hilft nur Deinstallieren, und die
Spielstände in der App gehen verloren (vorher unter „Spielstände“ exportieren). Mit dem festen Schlüssel bleiben sie beim Update
erhalten.

## Einrichten (einmalig)

GitHub → Settings → Secrets and variables → Actions → New repository secret:

| Name | Inhalt |
|---|---|
| `ANDROID_KEYSTORE_BASE64` | Schlüsseldatei (PKCS12), als Base64-Text |
| `ANDROID_KEYSTORE_PASSWORD` | Passwort der Schlüsseldatei |

`ANDROID_KEY_ALIAS` (sonst `sundayleague`) und `ANDROID_KEY_PASSWORD` (sonst das Passwort der Datei) nur setzen, wenn sie abweichen.
Danach den Workflow „CI“ auf `main` einmal starten (Actions → CI → Run workflow) oder auf den nächsten Push warten.

- Der Schlüssel gehört **nie** ins Repository: Es ist öffentlich, und wer ihn hat, kann Updates für das Spiel fälschen.
- Eine Kopie beider Werte sicher aufbewahren. GitHub zeigt Secrets nicht mehr an; geht der Schlüssel verloren, muss jeder die App
  einmal deinstallieren.
- Mit dem Schlüssel baut der Workflow auch das App-Bundle für Google Play (Artefakt `sunday-league-aab`).

## Prüfen

`apksigner verify --print-certs sunday-league.apk` muss diesen Fingerabdruck zeigen (SHA-256 des Zertifikats, öffentlich, kein
Geheimnis):

`ed287d0608e881c20da7fb970715003bd46947a45cb7682ed59ba3b36298db5f`
