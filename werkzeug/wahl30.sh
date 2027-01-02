#!/bin/bash
# 30 Saisons mit Wahlen, drei Testspieler: wahl30.sh <Kürzel der Kopie>
N=/tmp/claude-0/s/856900208832/scratchpad; cd $N; K=$N/kab_$1
for x in "klug 1 6" "mittel 2 6" "klug 3 4"; do set -- "$1" $x; (AN=${AN:-cabinet,standing,election} node w/praeslang.mjs $K $2 $3 $4 30 20 > kabi/30-$1-$2-$3.log 2>&1) & done; wait
for f in kabi/30-$1-*.log; do echo "== $f"; grep "^Liga im\|^Rechenzeit\|^Wahlen\|^W \|^Zusagen" $f | cut -c1-360; done
