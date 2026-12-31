#!/bin/bash
# lauf5.sh <dir> <Name> <SET>: Geometrie (28 Spiele), 168 Paarungen gegen ECZ, Verteilung, Herkunft der Chancen
N=/tmp/claude-0/s/856900208832/scratchpad; export SET="$3"; $N/mp/geo.sh $1 $2 "$3"; cd $N/pr; ./spiel.sh $1 $2 "ausgewogen offensiv pressing kurzpass fluegel konter mauern" 0
python3 $N/w/pressing/stil.py ECZ $2 | grep -A4 "^alle"; python3 $N/w/pressing/verteilung.py ECZ $2 | sed -n 2,10p; python3 $N/mp/herkunft.py ECZ $2 | tail -1; date +%T
