#!/bin/bash
# ciwarten.sh <voller Commit> <Anzahl>: endet, wenn so viele Prüfungen fertig sind oder eine fehlschlägt
S=$1; Z=$2
for i in $(seq 1 110); do
  R=$(gh api "repos/MrPavian/sunday-league/commits/$S/check-runs?per_page=100" --jq '[.check_runs[] | [.status, (.conclusion // "-"), .name] | join("|")] | .[]' 2>/dev/null)
  F=$(grep -c "^completed" <<<"$R"); B=$(grep "^completed" <<<"$R" | grep -v "|success|\||skipped|")
  if [ -n "$B" ]; then echo "FEHLER: $B ($F fertig)"; exit 1; fi
  if [ "$F" -ge "$Z" ]; then echo "$F/$Z grün"; exit 0; fi
  sleep 60
done; echo "Zeit um: $F/$Z fertig"
