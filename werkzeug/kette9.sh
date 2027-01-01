#!/bin/bash
# „Über außen“ auf dem Sportplatz in Teilen: w Breite, c Flanken, k Kanal (Anspielstationen außen)
{ for r in 0 1 2 3 4 5 6 7; do for t in wck w c k wc ck wk; do A=/tmp/claude-0/s/856900208832/scratchpad/messen/p75t_$t; mkdir -p $A; f=$A/sportplatz_route-aussen_$r.jsonl; [ -s $f ] || printf '%s\0%s\0' "$f" "TEIL=$t node /tmp/claude-0/s/856900208832/scratchpad/w/befehlplatz.mjs /tmp/claude-0/s/856900208832/scratchpad/messen/probe29 sportplatz route:aussen 10 $((70000 + r * 10))"; done; done; } |
  xargs -0 -P 4 -n 2 bash -c 'nice -n 10 bash -c "$1" > "$0.tmp" 2> "$0.err" && mv "$0.tmp" "$0" && rm -f "$0.err"'
echo fertig > /tmp/claude-0/s/856900208832/scratchpad/messen/p75t_fertig
