#!/bin/bash
# b.sh <dir> <n> <Start> Name|Platz|Befehl|SET …: 4 Prozesse, Ausgabe s/<Name>-<Platz>-<Befehl>_<Start>_<Teil>.json
N=/tmp/claude-0/s/856900208832/scratchpad; d=$1; n=$2; st=$3; shift 3; cd $N/seit
for a in "$@"; do IFS='|' read -r nm pl be se <<<"$a"; for p in 0 1 2 3; do o="s/$nm-$pl-${be/:/.}_${st}_$p.json"; [ -s "$o" ] || printf '%s\0' "$se" "$d" "$o" "$pl" "$be" $p $n $st; done; done | xargs -0 -r -P4 -n8 bash -c 'SET="$1" node befehl.mjs "$2" "$3" "$4" "$5" "$6" "$7" "$8"' _
