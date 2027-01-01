#!/bin/bash
# Rest der Prüfungen „modes“ in zwei gleichzeitigen Teilen
cd "$(dirname "$0")/r"
E2E_ONLY=incidents,shootout,menus,english,homeViews,clubSetup,managerOnly,presidentStart,presidentFlow,presidentEnd,saveBackup,oldSave E2E_BASE=http://localhost:4414 node scripts/e2e/run.mjs modes > ../modes2.txt 2>&1 &
E2E_ONLY=eventFold,saveAtWhistle,pokal,euro,quali,natCoach,cupLineup,privatLife,announcer,superCup,bestScenes,goalMonth E2E_BASE=http://localhost:4415 node scripts/e2e/run.mjs modes > ../modes3.txt 2>&1 &
wait; echo fertig > ../b.fertig
