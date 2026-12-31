#!/bin/bash
# gross.sh: neue Ecke gegen R2, 504 gleiche Paarungen (7 Spielweisen, Starts 0/24/48), fertige Teile werden übersprungen
N=/tmp/claude-0/s/856900208832/scratchpad; cd $N/pr
for s in 0 24 48; do SET='sim/cornerset.js#CORNER_SET.on=true' ./spiel.sh $N/ek/f EC8 "ausgewogen offensiv pressing kurzpass fluegel konter mauern" "$s"; echo "$s $(date +%T)"; done
python3 $N/w/pressing/stil.py R2 EC8; python3 $N/w/pressing/verteilung.py R2 EC8
