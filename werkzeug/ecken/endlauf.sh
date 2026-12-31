#!/bin/bash
# endlauf.sh: endgültige Fassung (Raumdecker ohne Überlappung): Eckenkette 144 Spiele, dann alle 744 Paarungen gegen R2
N=/tmp/claude-0/s/856900208832/scratchpad; cd $N/ek; export SET='sim/cornerset.js#CORNER_SET.on=true'; F=$N/ek/f2
./lauf.sh $F end 9000 144; python3 ecke.py alt iv08 end; date +%T; cd $N/pr
for s in 0 24 48; do ./spiel.sh $F ECZ "ausgewogen offensiv pressing kurzpass fluegel konter mauern" "$s"; echo "$s $(date +%T)"; done
./spiel.sh $F ECZ "offensiv konter mauern" "72 96"; ./spiel.sh $F ECZ "konter mauern" "120 144"; date +%T
python3 $N/w/pressing/stil.py R2 ECZ | grep -A4 "^alle"; python3 $N/w/pressing/verteilung.py R2 ECV ECZ
for S in "'0','24','48'" "'72','96','120','144'" "'0','24','48','72','96','120','144'"; do sed "s/not in('0','24','48')/not in($S)/" $N/w/ecken/paar.py > $N/ek/paar_t.py; echo "Starts $S"; python3 $N/ek/paar_t.py R2 ECV ECZ; done
