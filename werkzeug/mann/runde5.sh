#!/bin/bash
# runde5.sh: E1 = Kette bleibt stehen, nur im gegnerischen Drittel; E2 = dasselbe, aber nur je drei Mann außer Pressing/Offensiv
L=/tmp/claude-0/s/856900208832/scratchpad/mp; M='sim/manmark.js#MAN_MARK'; B="$M.on=true;$M.box.lead=0.4;$M.press.reach=18;$M.press.gap={\"pressing\":1.5,\"offensiv\":4,\"sonst\":5}"
$L/lauf5.sh $L/e E1 "$B;$M.press.n={\"pressing\":9,\"offensiv\":6,\"kurzpass\":6,\"ausgewogen\":6,\"fluegel\":6,\"konter\":3,\"mauern\":2}"
$L/lauf5.sh $L/e E2 "$B;$M.press.n={\"pressing\":7,\"offensiv\":4,\"kurzpass\":3,\"ausgewogen\":3,\"fluegel\":3,\"konter\":1,\"mauern\":0}"
