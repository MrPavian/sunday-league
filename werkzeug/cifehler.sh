#!/bin/bash
# cifehler.sh <voller Commit> <Anzahl>: wartet, bis alle Prüfungen fertig sind, und nennt dann alle fehlgeschlagenen Tests
S=$1; Z=$2; R=repos/MrPavian/sunday-league
for i in $(seq 1 115); do F=$(gh api "$R/commits/$S/check-runs?per_page=100" --jq '[.check_runs[]|select(.status=="completed")]|length' 2>/dev/null || echo 0); [ "$F" -ge "$Z" ] && break; sleep 60; done
echo "$F/$Z fertig"
for id in $(gh api "$R/commits/$S/check-runs?per_page=100" --jq '.check_runs[]|select(.conclusion=="failure")|.id'); do gh api "$R/check-runs/$id/annotations?per_page=100" --jq '.[]|"\(.path):\(.start_line) \(.title // "") | \(.message|split("\n")[0:3]|join(" / "))"' | cut -c1-420; done
