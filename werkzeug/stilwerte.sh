#!/bin/bash
# Fortsetzbar, drei Spuren: Varianten der auffälligen Spielweisen (ROADMAP 75 d), je 432 Spiele. stilwerte.sh <Repo-Kopie> <Ausgabe>. Ausgang ({}) steckt schon in p75/aus.
D=$1; A=$2; W=$(dirname "$0"); mkdir -p "$A"
cat > "$A/plan.txt" <<'P'
rasenplatz kurzpass combo {"combo":1.1}
rasenplatz kurzpass tempo {"passRate":1.3}
rasenplatz kurzpass kurz {"shortPass":0.045}
ascheplatz fluegel breite {"width":1.2}
ascheplatz fluegel flanke {"cross":0.6}
sportplatz mauern lang {"long":0.25}
sportplatz mauern hoeher {"line":-0.1,"compact":0.72}
sportplatz offensiv nachruecken {"push":0.25}
sportplatz offensiv linie {"line":0.03}
P
for r in $(seq 0 8); do while read -r p s k v; do f="$A/${p}_${s}_${k}_$r.jsonl"; [ -s "$f" ] || printf '%s\0%s\0%s\0%s\0%s\0' "$p" "$s" "$v" "$((7000 + r * 4))" "$f"; done < "$A/plan.txt"; done |
  xargs -0 -P 3 -n 5 bash -c 'nice -n 19 node "$0/stilwert.mjs" "$1" "$2" "$3" "$4" 4 "$5" > "$6.tmp" 2> "$6.err" && mv "$6.tmp" "$6" && rm -f "$6.err"' "$W" "$D"
echo fertig > "$A/fertig"
