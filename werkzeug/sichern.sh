#!/bin/bash
# sichern.sh "<Text>": Zwischenstand (Projekt samt Ungeprüftem + Werkzeuge) in den Zweig „arbeitsstand“ schreiben und hochladen. main bleibt unberührt.
W=$(cd "$(dirname "$0")" && pwd); N=$(dirname "$W"); R=/home/user/sunday-league; A=$N/ast; set -e
[ -d "$A" ] || { git -C $R fetch -q --depth 1 origin arbeitsstand:refs/remotes/origin/arbeitsstand 2>/dev/null && git -C $R worktree add -q -B arbeitsstand "$A" origin/arbeitsstand || git -C $R worktree add -q -b arbeitsstand "$A" HEAD; }
[ "$(git -C "$A" branch --show-current)" = arbeitsstand ]
cd "$A"; git ls-files -z | xargs -0 rm -f --
tar -C $R --exclude=./node_modules --exclude=./.git --exclude=./dist -cf - . | tar -xf - ; mkdir -p werkzeug; tar -C "$W" -cf - . | tar -C werkzeug -xf -
git add -A; git diff --cached --quiet && { echo nichts Neues; exit 0; }
git commit -q -m "Zwischenstand (ungeprüft): $1 [skip ci]" -m "Nur zur Sicherung, nicht auf main übernehmen." -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01UE5dc3hmvJu6wfoS1BsJqD"
for w in 0 5 15 45; do sleep $w; git push -q origin HEAD:arbeitsstand && break; done
[ "$(git ls-remote origin arbeitsstand | cut -f1)" = "$(git rev-parse HEAD)" ] && echo "gesichert $(git rev-parse --short HEAD)"
