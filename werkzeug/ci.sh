#!/bin/bash
# ci.sh <sha> <Mindestzahl>: wartet, bis alle Prüfungen auf GitHub fertig sind, und zeigt das Ergebnis (höchstens 60 min)
for i in $(seq 1 120); do s=$(gh api "repos/MrPavian/sunday-league/commits/$1/check-runs?per_page=100" --jq '.check_runs[]|[.name,.status,(.conclusion//"-")]|@tsv' 2>/dev/null)
  if [ "$(grep -c . <<<"$s")" -ge "$2" ] && ! grep -qE "in_progress|queued" <<<"$s"; then cut -f2,3 <<<"$s" | sort | uniq -c; grep -v success <<<"$s"; exit 0; fi; sleep 30; done
echo "nicht fertig"; echo "$s"
