#!/bin/bash
# Falsche Neun in anderen Grundordnungen und mit neuen Startwerten (Dateiname: Platz_Befehl_Runde je Ordner)
A=/tmp/claude-0/s/856900208832/scratchpad/messen/p75S; mkdir -p $A
{ for r in 0 1 2 3 4 5; do for x in "grossfeld 4-3-3" "grossfeld 4-2-3-1" "sportplatz 3-4-1" "rasenplatz 2-2-2"; do set -- $x; for v in "ohne 20 -" "alt 20 shape:stuermer_fallen" "B 24 shape:stuermer_fallen"; do set -- $x $v
  f=$A/$1_$2_$3_$r.jsonl; [ -s $f ] || printf '%s\0%s\0' "$f" "SYS=$2 node /tmp/claude-0/s/856900208832/scratchpad/w/befehlplatz.mjs /tmp/claude-0/s/856900208832/scratchpad/messen/probe$4 $1 $5 10 $((60000 + r * 10))"; done; done
  for x in sportplatz grossfeld; do for v in "alt 20" "B 24"; do set -- $v; f=$A/${x}_normal_$1_$r.jsonl; [ -s $f ] || printf '%s\0%s\0' "$f" "node /tmp/claude-0/s/856900208832/scratchpad/w/befehlplatz.mjs /tmp/claude-0/s/856900208832/scratchpad/messen/probe$2 $x shape:stuermer_fallen 10 $((60000 + r * 10))"; done; done; done; } |
  xargs -0 -P 4 -n 2 bash -c 'nice -n 8 bash -c "$1" > "$0.tmp" 2> "$0.err" && mv "$0.tmp" "$0" && rm -f "$0.err"'
ls $A | grep -c "jsonl$"; ls $A/*.err 2>/dev/null
