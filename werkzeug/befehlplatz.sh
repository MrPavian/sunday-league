#!/bin/bash
# Fortsetzbar, drei Spuren: Vorgaben für kleine Plätze (ROADMAP 75 d), je 200 Spiele und dieselben Startwerte ohne Befehl. befehlplatz.sh <Repo-Kopie> <Ausgabe> [Warten auf Datei]
D=$1; A=$2; W=$(dirname "$0"); mkdir -p "$A"; if [ -n "$3" ]; then while [ ! -f "$3" ]; do sleep 20; done; fi
for r in $(seq 0 4); do for p in hinterhof halle ascheplatz; do for o in - guard:mann shape:torwart route:distanz route:bande; do [ "$p$o" = ascheplatzroute:bande ] && continue; f="$A/${p}_${o/:/-}_$r.jsonl"; [ -s "$f" ] || echo "$p $o $((9000 + r * 20)) $f"; done; done; done |
  xargs -P 3 -L 1 bash -c 'nice -n 19 node "$0/befehlplatz.mjs" "$1" "$2" "$3" 20 "$4" > "$5.tmp" 2> "$5.err" && mv "$5.tmp" "$5" && rm -f "$5.err"' "$W" "$D"
echo fertig > "$A/fertig"
