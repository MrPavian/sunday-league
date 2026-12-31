#!/bin/bash
# Mann gegen Mann mit Kraftverbrauch (drei Fassungen, Asche und Halle) und Flügelspiel auf Asche mit neuen Startwerten. runde3.sh <Repo-Kopie> <Ausgabe>
D=$1; A=$2; W=$(dirname "$0")
{ for r in $(seq 0 4); do for p in ascheplatz halle; do for v in 'k118|{"tire":1.18}' 'k130|{"tire":1.3}' 'gap2|{"tire":1.18,"gap":2}'; do f="$A/${p}_mann-${v%%|*}_$r.jsonl"; [ -s "$f" ] || printf '%s\0%s\0' "$f" "node $W/befehlplatz.mjs $D $p guard:mann 20 $((9000 + r * 20)) '${v#*|}'"; done; done; done
  for r in $(seq 0 8); do for v in '{}' platz; do n=vorher; [ "$v" = platz ] && n=neu; f="$A/fluegel_$n-_$r.jsonl"; [ -s "$f" ] || printf '%s\0%s\0' "$f" "node $W/stilwert.mjs $D ascheplatz fluegel '$v' 4 $((8000 + r * 4))"; done; done; } |
  xargs -0 -P 3 -n 2 bash -c 'nice -n 19 bash -c "$1" > "$0.tmp" 2> "$0.err" && mv "$0.tmp" "$0" && rm -f "$0.err"'
echo fertig > "$A/fertig"
