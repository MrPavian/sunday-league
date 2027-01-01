#!/bin/bash
# Alle sieben Grafikstufen in einer echten Tor-Wiederholung auf Shaderfehler prüfen: stufen.sh <Server> <Ordner> <venue:zeit:wetter:seed:sek>
cd "$(dirname "$0")/.."
printf '%s\n' PC_LOW PC_MEDIUM PC_HIGH PC_ULTRA ANDROID_LOW ANDROID_MEDIUM ANDROID_HIGH | xargs -P 3 -I{} sh -c 'echo "{}: $(Q={} TAG=-{} PAR=1 timeout 100 node w/unscharf.mjs "$0" "$1/{}" "$2" 2>&1 | tr "\n" " ")"' "$1" "$2" "$3"
