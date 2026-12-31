#!/bin/bash
# grossiv.sh: Ecke mit zwei aufgerückten Verteidigern gegen R2, alle 744 Paarungen, fertige Teile werden übersprungen
N=/tmp/claude-0/s/856900208832/scratchpad; cd $N/pr; export SET='sim/cornerset.js#CORNER_SET.on=true'; F=$N/ek/f
for s in 0 24 48; do ./spiel.sh $F ECV "ausgewogen offensiv pressing kurzpass fluegel konter mauern" "$s"; echo "$s $(date +%T)"; done
./spiel.sh $F ECV "offensiv konter mauern" "72 96"; ./spiel.sh $F ECV "konter mauern" "120 144"; date +%T
python3 $N/w/pressing/stil.py R2 ECV; python3 $N/w/pressing/verteilung.py R2 EC8 ECV
for S in "'0','24','48'" "'72','96','120','144'" "'0','24','48','72','96','120','144'"; do sed "s/not in('0','24','48')/not in($S)/" $N/w/ecken/paar.py > /tmp/claude-0/s/856900208832/scratchpad/ek/paar_t.py; echo "Starts $S"; python3 $N/ek/paar_t.py R2 EC8 ECV; done
