#!/bin/bash
# end.sh <Name> <SET>: Laufwege (28 Spiele) und alle 744 Paarungen gegen E3 (fertige Teile werden übersprungen)
N=/tmp/claude-0/s/856900208832/scratchpad; F=$N/ler/c; $N/ler/var.sh $F 4 "$1=$2"; cd $N/ler
for t in breite weg mann; do python3 $t.py "$1=g/g_$1_*.json" | grep -v Gegner-; done
cd $N/pr; export SET="$2"; A="ausgewogen offensiv pressing kurzpass fluegel konter mauern"
for s in 0 24 48; do ./spiel.sh $F $1 "$A" $s; done; ./spiel.sh $F $1 "offensiv konter mauern" "72 96"; ./spiel.sh $F $1 "konter mauern" "120 144"
python3 $N/w/pressing/stil.py E3 $1 | grep -A4 "^alle"; python3 $N/w/pressing/verteilung.py E3 $1; python3 $N/mp/abs.py E3 $1; python3 $N/mp/herkunft.py E3 $1 | tail -1; date +%T
