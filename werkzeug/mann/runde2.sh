#!/bin/bash
# runde2.sh: MC = Strafraum decken + ein Angreifer mehr (168 Spiele); MP = Mann-Pressing für Pressing (72); Geometrie MD = Strafraum mit Vorausdenken
N=/tmp/claude-0/s/856900208832/scratchpad; M='sim/manmark.js#MAN_MARK'; F='sim/boxplay.js#BOX_PLAY.fillN={"konter":3,"mauern":3,"ausgewogen":4,"kurzpass":4,"sonst":5}'; cd $N/pr
SET="$M.on=true;$M.press.on=false;$F" ./spiel.sh $N/mp/b MC "ausgewogen offensiv pressing kurzpass fluegel konter mauern" 0; date +%T
python3 $N/w/pressing/stil.py ECZ MC | grep -A4 "^alle"; python3 $N/w/pressing/verteilung.py ECZ MB MC | grep -v "^$"
SET="$M.on=true;$M.box.on=false" ./spiel.sh $N/mp/b MP pressing "0 24 48"; date +%T; python3 $N/w/pressing/stil.py ECZ MP | grep -A4 "^alle"
cd $N/mp; SET="$M.on=true;$M.press.on=false;$M.box.lead=0.4" ./spur.sh $N/mp/b lead 24; SET="$M.on=true;$M.press.on=false;$F" ./spur.sh $N/mp/b voll 24
cd $N/sk; python3 tief.py "lead=$N/mp/g/g_lead_*.json" "voll=$N/mp/g/g_voll_*.json"
