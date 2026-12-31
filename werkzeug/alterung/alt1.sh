#!/bin/bash
# alt1.sh <Verzeichnis> <Saisons> <Stände…>: erneuerung.mjs je Spielstand, nur Schlusszeile und Auffälligkeiten.
d=$1; n=$2; shift 2; for f in "$@"; do echo "$(basename $f): $(timeout 40 node $(dirname $0)/erneuerung.mjs $d 5 $n $f 2>&1 | grep -E 'ANDERE|Startwert|Error|doppelt [1-9]|ANDERS|Spanne|: .* at file' | cut -c1-260 | tr '\n' ' ')"; done
