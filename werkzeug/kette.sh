#!/bin/bash
# kette.sh: Schlussprüfung TAKE – 800 Spiele ohne und mit Regel, Trainerbefehle (24 Spiele), alle Tests mit Regel an. Nach einem Neustart einfach erneut starten.
W=$(cd "$(dirname "$0")" && pwd); N=$(dirname "$W"); cd "$W"; ST="8000 8100 8200 8300 8400 8500 8600 8700"
for f in $ST; do ./spiel.sh "$N/vor" vor $f 100; ./spiel.sh "$N/take" take $f 100; done
python3 spiel.py vor take ab=8000 > lauf.txt
./sichern.sh "800 Vergleichsspiele" >> sichern.txt 2>&1
[ -s bef.txt ] || { seq 31001 31024 | xargs -P4 -I{} node befehl.mjs "$N/take" {} > bef.t && sort -n bef.t > bef.txt; }
./suite.sh "$N/take" take > suite.txt 2>&1
./sichern.sh "Schlussprüfung fertig" >> sichern.txt 2>&1
echo fertig
