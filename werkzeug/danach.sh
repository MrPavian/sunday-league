#!/bin/bash
# danach.sh <PID> <Ordner> <Port> <Teil> <Ausgabe>: wartet auf den Prozess und startet dann die Browserprüfung.
while kill -0 "$1" 2>/dev/null; do sleep 3; done
cd "$2" && E2E_BASE=http://localhost:$3 node scripts/e2e/run.mjs "$4" > "$5" 2>&1
