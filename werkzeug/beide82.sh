#!/bin/bash
# Nimmt den Stadionsprecher in beiden Sprachen auf (nacheinander). beide82.sh <Scratchpad>
N=$1; cd $N/regie/reste; S=$N/stimmen/sp; rm -f $S/de2.log $S/en2.log $S/fertig2
timeout 1700 $N/fremd/stimme/bin/python -I scripts/stimmen/sprecher.py de $N/fremd/voca/tiny-voca-de $N/fremd/gewichte $S/arbeit > $S/de2.log 2>&1
timeout 1700 $N/fremd/stimme/bin/python -I scripts/stimmen/sprecher.py en $N/fremd/voca-en/tiny-voca/js $N/fremd/gewichte-en/tiny-voca-js.gguf $S/arbeit_en > $S/en2.log 2>&1
touch $S/fertig2
