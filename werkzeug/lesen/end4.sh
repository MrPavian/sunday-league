#!/bin/bash
# end4.sh: Fassung L4 auf alle 744 Paarungen (fertige Teile werden übersprungen)
N=/tmp/claude-0/s/856900208832/scratchpad; W='sim/wideout.js#WIDE_OUT'; F=$N/ler/a; cd $N/pr
export SET="$W.on=true;$W.high=true;$W.k=0.6;$W.lane=1;$W.from=-0.8;$W.to=0.1;$W.back=2"
for s in 24 48; do ./spiel.sh $F L4 "ausgewogen offensiv pressing kurzpass fluegel konter mauern" "$s"; done
./spiel.sh $F L4 "offensiv konter mauern" "72 96"; ./spiel.sh $F L4 "konter mauern" "120 144"; date +%T
python3 $N/w/pressing/stil.py E3 L4; python3 $N/w/pressing/verteilung.py E3 L4; python3 $N/mp/herkunft.py E3 L4 | tail -2
