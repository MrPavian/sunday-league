#!/bin/bash
# knapp.sh: tempo und aussen mit je 96 Startwerten, ohne (vor) und mit (take) Regel; fertige Partien werden übersprungen. Ergebnis o/knapp_<dir>.txt
W=$(cd "$(dirname "$0")" && pwd); N=$(dirname "$W"); cd "$W"; touch o/knapp_vor.txt o/knapp_take.txt
for i in $(seq 0 95); do for d in vor take; do for t in "tempo $((35001+i))" "aussen $((33000+i))"; do grep -q "^$t " o/knapp_$d.txt || echo "$d $t"; done; done; done |
  xargs -P4 -L1 sh -c 'node knapp.mjs "'"$N"'/$0" $1 $2 >> o/knapp_$0.txt'
echo fertig
