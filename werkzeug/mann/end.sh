#!/bin/bash
# end.sh: Fassung E3 auf alle 744 Paarungen (fertige Teile werden übersprungen)
N=/tmp/claude-0/s/856900208832/scratchpad; M='sim/manmark.js#MAN_MARK'; F=$N/mp/e; cd $N/pr
export SET="$M.on=true;$M.box.lead=0.4;$M.press.reach=18;$M.press.gap={\"pressing\":1.5,\"offensiv\":4,\"sonst\":5};$M.press.n={\"pressing\":7,\"offensiv\":4,\"kurzpass\":3}"
for s in 24 48; do ./spiel.sh $F E3 "ausgewogen offensiv pressing kurzpass fluegel konter mauern" "$s"; echo "$s $(date +%T)"; done
./spiel.sh $F E3 "offensiv konter mauern" "72 96"; date +%T; ./spiel.sh $F E3 "konter mauern" "120 144"; date +%T
python3 $N/w/pressing/stil.py ECZ E3; python3 $N/w/pressing/verteilung.py ECZ E3; python3 $N/mp/herkunft.py ECZ E3 | tail -2
