#!/bin/bash
# schalter.sh <Teile> [parallel]: alle Schalter des Audits einzeln aus, fertige Teile werden übersprungen.
N=$(cd "$(dirname "$0")/../.." && pwd); M=$N/w/mastertest; mkdir -p $M/schalter; export N M
eins() { f=$M/schalter/$1-$3.json; [ -s $f ] || { { d=v174 n=$1; [ $1 = basis173 ] && d=v173 n=basis; node $M/schalter.mjs $N/regie/$d $n $2 $3; } > $f.tmp 2> $f.err && mv $f.tmp $f && rm -f $f.err; }; }; export -f eins
for t in $(seq 0 $(($1-1))); do cat <<L | sed "s/$/ $t/"
basis -
basis173 -
LOSS_RISK sim/lossrisk.js
MAN_MARK sim/manmark.js
TACTIC_CORE sim/tacticcore.js
PASS_FLAT sim/actions.js
TAKE sim/takeball.js
NEED sim/need.js
WIDE_OUT sim/wideout.js
CONTACT sim/contact.js
SETTLE sim/settle.js
SHOT_VALUE sim/ai/decide.js
BOX_PLAY sim/boxplay.js
SHOT_BLOCK sim/actions.js
HEAD_SHOT sim/headshot.js
KEEP sim/keepreal.js
CORNER_SET sim/cornerset.js
SIDE_FOCUS sim/sidefocus.js
SUB_LATE sim/squad.js
GRAZE sim/actions.js
REF_VIEW sim/refview.js
FIRST_TOUCH sim/firsttouch.js
FOOT sim/footwork.js
L
done | xargs -P ${2:-1} -L1 bash -c 'eins $0 $1 $2'
echo "fertig $(ls $M/schalter/*.json | wc -l), Fehler $(ls $M/schalter/*.err 2>/dev/null | wc -l)"
