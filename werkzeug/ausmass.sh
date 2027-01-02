#!/bin/bash
# Ausgeschaltet bitgleich? 30 Saisons gegen die Vergleichsstände: ausmass.sh <Kopie>
N=/tmp/claude-0/s/856900208832/scratchpad; cd $N; K=$N/$1
printf '%s\n' "1 klug 1 6" "2 mittel 2 9" "3 schlecht 3 1" | xargs -P3 -L1 sh -c 'node '$N'/w/praeslang.mjs '$K' $1 $2 $3 30 20 normal '$K'/aus-$0.json > '$K'/aus-$0.log 2>&1'
for i in 1 2 3; do cmp $K/aus-$i.json schlank/alt-$i.json && echo "$i bitgleich"; tail -n 1 $K/aus-$i.log; done
