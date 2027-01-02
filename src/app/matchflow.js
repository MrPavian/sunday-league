// Spielablauf: Karrierespiele, Pokale, Turniere, Relegation (an der Seitenlinie oder im Liveticker),
// Abpfiff werten, Halbzeit. Den gemeinsamen Zustand (career, match, careerMatch …) liefert das Kontextobjekt aus main.js.
import { talkLines } from '../sim/halftalk.js';
import { tr } from '../core/i18n.js';
import {
  clubById,
  currentFixtures,
  finishRound,
  finishWinterBreak,
  humanClub,
  humanFixture,
  loadCareer,
  nextSeason,
  prepareMatch,
  recordResult,
  saveCareer,
  simulate,
} from '../career/career.js';
import { venueExtras } from '../career/sponsors.js';
import { PROTEST, protestDue } from '../career/tickets.js';
import { advanceCup, CUPS, cupOf, currentCupMatches, humanCupMatch, prepareCupMatch, recordCupResult, skipTournament, startSummerCup, startTournament } from '../career/tournament.js';
import { succeed } from '../career/legacy.js';
import { appointCoach } from '../career/president.js';
import { halfChoice, halfDue, halfOptions } from '../career/stand.js';
import { coachAway, isPresident } from '../career/personal.js';
import { prepareFriendly, recordFriendly } from '../career/friendlies.js';
import { finishFirstLeg, prepareRelegationMatch, recordRelegationLeg, startRelegation } from '../career/relegation.js';
import { finishMidweek, humanTie, POKALE, pokalOf, pokalWhen, preparePokalMatch, recordPokalResult, roundName } from '../career/pokal.js';
import { pendingGame, playDue, prepareOldBoysMatch, recordOldBoysResult } from '../career/oldboys.js';
import { euro } from '../ui/clubhouse/shared.js';
import { coachLevel } from '../ui/prefs.js';
import { runFixtures, warmWorkers } from '../career/bgsim.js';
import { groundLook } from '../render/venues/looks.js';
import { turfOf } from '../career/kunstrasen.js';
import { PITCHES } from '../sim/pitch.js';
import { playSample } from '../intel/sample.js';
import { finishAll as finishNat, nextOwnMatch, prepareNatMatch, quickOwnMatch, recordNatMatch, stepLabel, tournamentName } from '../career/nationalteams.js';

export function createMatchflow(ctx) {
  const { hud, ticker, endScreen, planPanel, subPanel, halfPanel, creator, hireScreen, testDuration, loadVenue, showMatch, startMatch, setMode } = ctx;

  // Halbzeit im Trainermodus: Spiel steht, Lage ansehen, umstellen, wechseln.
  function openHalftime() {
    const team = ctx.match.coachTeam;
    halfPanel.open(ctx.match, team, {
      onPlan: () => {
        halfPanel.hideForNow();
        planPanel.open(ctx.match, team, { advanced: coachLevel() === 'profi' }, () => halfPanel.reopen());
      },
      onSub: () => {
        halfPanel.hideForNow();
        subPanel.open(ctx.match, team, () => halfPanel.reopen());
      },
      onClose: () => {
        ctx.drainInput = true;
        const said = talkLines(ctx.match, team); // Reaktion auf die Ansprache (sim/halftalk.js) – kurz zum Wiederanpfiff
        if (said.length) hud.toast(said[0], 3, 2);
        if (ctx.match.phase === 'halftime') ctx.match.phaseTimer = Math.min(ctx.match.phaseTimer, 0.5); // die Pause war schon lang genug
      },
    });
  }

  // Präsident auf der Tribüne: in der Pause des Ligaspiels eine kleine Entscheidung (career/stand.js). null = heute nichts zu entscheiden.
  function standBreak(prepared, fixture) {
    const c = ctx.career;
    if (!c || !fixture || fixture !== humanFixture(c) || !halfDue(c)) return null;
    const m = prepared.match;
    const team = Math.max(0, m.teams.findIndex((t) => t.name === humanClub(c).name));
    return {
      team,
      options: halfOptions(c).map((o) => ({ ...o, note: o.cost ? euro(o.cost) : '' })),
      pick: (id) => {
        const text = halfChoice(c, id, [m.score[team], m.score[1 - team]]);
        saveCareer(c);
        return text;
      },
    };
  }
  function openStandBreak() {
    const s = ctx.careerMatch && standBreak(ctx.careerMatch.prepared, ctx.careerMatch.fixture);
    if (s) halfPanel.openStand(ctx.match, s.team, s);
  }

  function openClubhouse(results = null) {
    try {
      showClubhouse(results);
    } catch (err) {
      ctx.careerMatch = null;
      ctx.safety.note(err, 'open', 'Vereinsheim');
      ctx.openMenu();
    }
  }
  function showClubhouse(results) {
    setMode('club');
    endScreen.hide();
    // Im Hintergrund kickt irgendwer auf dem eigenen Platz.
    loadVenue(humanClub(ctx.career).venue, venueExtras(ctx.career), null, turfOf(ctx.career, humanClub(ctx.career), PITCHES[humanClub(ctx.career).venue]).surface.id);
    startMatch(false);
    ctx.clubhouse.show(ctx.career, { results });
    warmWorkers(ctx.career); // Hintergrundspiele: Worker schon jetzt hochfahren (bgsim.js)
    if (!results) resumeRound();
  }

  // Eigenes Spiel schon gewertet, der Rest des Spieltags bzw. der Turnierrunde aber noch
  // nicht (Weiter gedrückt, oder die App wurde nach dem Abpfiff geschlossen): jetzt nachrechnen.
  let resuming = false;
  // Spiele im Hintergrund rechnen: Die Sperre fällt in jedem Fall wieder, auch wenn unterwegs etwas scheitert (STB-02).
  async function inBackground(text, work) {
    if (resuming) return false;
    resuming = true;
    try {
      ctx.clubhouse.setBusy(text);
      await work();
      saveCareer(ctx.career);
      return true;
    } catch (err) {
      fallBack(err);
      return false;
    } finally {
      resuming = false;
    }
  }
  // Ein Schritt der Karriere ist gescheitert: Es gilt wieder der zuletzt gespeicherte Stand, halbe Sachen werden nicht gespeichert.
  function fallBack(err) {
    ctx.careerMatch = null;
    ctx.career = loadCareer() ?? ctx.career;
    ctx.safety.note(err, 'career', 'Karriere');
    ctx.openMenu();
  }
  const guarded = (fn) => (...args) => {
    try {
      return fn(...args);
    } catch (err) {
      fallBack(err);
    }
  };
  function resumeRound() {
    if (resuming || ctx.careerMatch) return;
    const fixture = humanFixture(ctx.career);
    if (fixture?.result) return void runRound(fixture);
    for (const kind of Object.keys(CUPS)) {
      const t = cupOf(ctx.career, kind);
      const me = humanClub(ctx.career).id;
      const playedNow = t && t.stage !== 'done' && t.matches.some((m) => m.round === t.round && m.result && (m.home === me || m.away === me));
      if (playedNow && currentCupMatches(ctx.career, kind).length) return void runCupRound(null, kind);
    }
  }

  // Liveticker: Geht beim Rechnen oder Werten etwas schief, steht man nicht vor einem leeren Bild.
  const showTicker = (prepared, opts) => ticker.show(prepared, { ...opts, onDone: guarded(opts.onDone), onFail: fallBack });

  // Präsidium: man schaut von der Tribüne zu, der eingestellte Trainer coacht (keine Zurufe, keine Wechsel).
  const handsOn = () => !isPresident(ctx.career);
  function spectatorToast() {
    if (!handsOn() && ctx.career.hired) hud.toast(tr(`Von der Tribüne: ${ctx.career.hired.name} coacht`, `From the stand: ${ctx.career.hired.name} is in charge`), 2.5, 2);
  }

  // Eigener Platz am Spieltag; beim Preisprotest hängt das Spruchband schon beim Anpfiff (abgerechnet wird in finances.js).
  const homeExtras = (paid = true) => {
    const extras = venueExtras(ctx.career);
    return paid && protestDue(ctx.career) ? { ...extras, protest: PROTEST.mul } : extras;
  };

  function playCareerMatch() {
    const fixture = humanFixture(ctx.career);
    const prepared = prepareMatch(ctx.career, fixture, { human: handsOn(), duration: testDuration });
    ctx.careerMatch = { prepared, fixture };
    const host = clubById(ctx.career, fixture.home);
    loadVenue(host.venue, host.human ? homeExtras() : null, groundLook(host, host.venue, ctx.career.level), prepared.match.pitch.surface.id);
    ctx.clubhouse.hide();
    setMode('play');
    showMatch(prepared.match);
    spectatorToast();
    for (const h of prepared.helpers) {
      const p = prepared.match.players.find((q) => q.poolIndex === h) ?? prepared.match.bench.flat().find((q) => q.poolIndex === h);
      if (p?.helperFor) hud.toast(tr(`${p.name} (Schwager von ${p.helperFor}) hilft aus`, `${p.name} (${p.helperFor}'s brother-in-law) is helping out`), 2.5, 2);
    }
  }

  // Stadtmeisterschaft: eigenes Spiel an der Seitenlinie, der Rest läuft im Hintergrund.
  function playCupMatch(kind) {
    const m = humanCupMatch(ctx.career, kind);
    if (!m) return runCupRound(null, kind);
    const prepared = prepareCupMatch(ctx.career, m, { human: handsOn(), duration: testDuration });
    ctx.careerMatch = { prepared, cup: m };
    loadVenue(prepared.pitch.id);
    ctx.clubhouse.hide();
    setMode('play');
    showMatch(prepared.match);
    spectatorToast();
    hud.toast(kind === 'sommer' ? `${CUPS.sommer.name} – ${cupOf(ctx.career, 'sommer').place ?? ''}` : kind === 'halle' ? tr('Hallen-Stadtmeisterschaft – Sporthalle Kanalschule', 'Indoor City Cup – Kanalschule Sports Hall') : tr('Stadtmeisterschaft – Sportplatz Am Kanal', 'City Cup – Am Kanal Ground'), 2.5, 2);
  }

  // Testspiel vor der Saison (career/friendlies.js): auf dem eigenen Platz, ohne Folgen für Tabelle und Kasse.
  function playFriendly(n) {
    const prepared = prepareFriendly(ctx.career, n, { human: handsOn(), duration: testDuration });
    ctx.careerMatch = { prepared, friendly: true };
    if (prepared.tour) loadVenue(prepared.pitch.id, null, groundLook(prepared.home, prepared.pitch.id, ctx.career.level)); // fremdes Stadion (camps.js)
    else loadVenue(prepared.pitch.id, homeExtras(false), groundLook(prepared.home, prepared.pitch.id, ctx.career.level), prepared.pitch.surface.id);
    ctx.clubhouse.hide();
    setMode('play');
    showMatch(prepared.match);
    spectatorToast();
    hud.toast(prepared.tour ? tr('Werbereise – das Stadion ist voll', 'Promotional tour – a sell-out crowd') : tr('Testspiel – es zählt nichts, geübt wird trotzdem', 'Friendly – nothing at stake, plenty to practise'), 3, 2);
  }

  function tickerFriendly(n) {
    const prepared = prepareFriendly(ctx.career, n, { duration: testDuration });
    ctx.clubhouse.hide();
    showTicker(prepared, {
      title: prepared.tour ? tr('Werbereise · Testspiel', 'Promotional tour · Friendly') : tr(`Testspiel · ${prepared.pitch.name}`, `Friendly · ${prepared.pitch.name}`),
      coachTeam: coachTeamOf(prepared),
      onDone() {
        recordFriendly(ctx.career, prepared);
        saveCareer(ctx.career);
        openClubhouse();
      },
    });
  }

  async function runCupRound(played, kind = played?.kind ?? 'stadt') {
    const text = kind === 'halle' ? tr('Turnier läuft … auf dem anderen Hallendrittel wird auch gespielt.', 'Tournament under way … the other end of the hall is playing too.') : tr('Turnier läuft … auf dem Nebenplatz wird auch gekickt.', 'Tournament under way … they are playing on the next pitch too.');
    const done = await inBackground(text, async () => {
      for (const m of currentCupMatches(ctx.career, kind)) {
        if (m === played) continue;
        const prepared = prepareCupMatch(ctx.career, m, { duration: testDuration });
        await simulate(prepared);
        recordCupResult(ctx.career, m, prepared);
      }
      advanceCup(ctx.career, kind);
    });
    if (!done) return;
    ctx.clubhouse.tab = 'cup';
    openClubhouse();
  }

  // Simulieren mit Liveticker: Das eigene Spiel läuft als kommentierter Text im
  // Zeitraffer, danach werden die übrigen Partien wie gewohnt gerechnet.
  // Welche Mannschaft im Ticker die eigene ist (nur wenn der Trainer da ist).
  function coachTeamOf(prepared) {
    if (coachAway(ctx.career) || isPresident(ctx.career)) return null; // Präsidium: der eingestellte Trainer coacht
    const i = prepared.match.teams.findIndex((t) => t.name === humanClub(ctx.career).name);
    return i < 0 ? null : i;
  }
  const tickerTitle = (prepared) => tr(`Liveticker · ${prepared.pitch.name}`, `Live ticker · ${prepared.pitch.name}`);

  function tickerRound() {
    const fixture = humanFixture(ctx.career);
    if (!fixture) return runRound(null);
    const prepared = prepareMatch(ctx.career, fixture, { duration: testDuration });
    ctx.clubhouse.hide();
    showTicker(prepared, {
      title: tickerTitle(prepared),
      coachTeam: coachTeamOf(prepared),
      stand: standBreak(prepared, fixture),
      onDone() {
        recordResult(ctx.career, fixture, prepared);
        saveCareer(ctx.career);
        openClubhouse(); // rechnet den Rest des Spieltags (resumeRound)
      },
    });
  }

  function tickerCup(kind) {
    const m = humanCupMatch(ctx.career, kind);
    if (!m) return runCupRound(null, kind);
    const prepared = prepareCupMatch(ctx.career, m, { duration: testDuration });
    ctx.clubhouse.hide();
    showTicker(prepared, {
      title: tickerTitle(prepared),
      coachTeam: coachTeamOf(prepared),
      onDone() {
        recordCupResult(ctx.career, m, prepared);
        saveCareer(ctx.career);
        openClubhouse(); // rechnet den Rest der Turnierrunde (resumeRound)
      },
    });
  }

  // Restliche Partien des Spieltags simulieren (und ggf. das eigene Spiel).
  async function runRound(playedFixture) {
    const done = await inBackground(tr('Spieltag läuft … die anderen Plätze melden sich gleich.', 'Matchday under way … the other grounds will report in shortly.'), async () => {
      // Die übrigen Spiele parallel in Web Workern (bgsim.js), sonst wie bisher nacheinander – dasselbe Ergebnis.
      const onFail = (err) => ctx.safety.note(err, 'round', 'Spieltag');
      await runFixtures(ctx.career, currentFixtures(ctx.career).filter((f) => f !== playedFixture && !f.result), { duration: testDuration, onFail });
      // Nebenspiele: Scheitern sie, geht der Spieltag ohne sie weiter.
      await playSample(ctx.career, (prepared) => simulate(prepared), { duration: testDuration }).catch((err) => ctx.safety.note(err, 'slip', 'Messspiel')); // Messspiel einer Nachbarliga (AFS Phase 5b): zählt nirgends, nur Spielerdaten
      await playDue(ctx.career, (prepared) => simulate(prepared), true).catch((err) => ctx.safety.note(err, 'slip', 'Alte Herren')); // Alte Herren: das Freitagsspiel, falls niemand zugeschaut hat
    });
    if (done) openClubhouse(currentFixtures(ctx.career));
  }

  // Alte Herren: das Freitagsspiel im Liveticker ansehen (Ergebnis und Kasse wie bei unbeobachteten Spielen).
  function tickerOldBoys() {
    const game = pendingGame(ctx.career);
    if (!game) return openClubhouse();
    const prepared = prepareOldBoysMatch(ctx.career, game);
    ctx.clubhouse.hide();
    showTicker(prepared, {
      title: tr(`Liveticker · Alte Herren · ${prepared.pitch.name}`, `Live ticker · Old boys · ${prepared.pitch.name}`),
      coachTeam: null,
      onDone() {
        recordOldBoysResult(ctx.career, prepared);
        saveCareer(ctx.career);
        ctx.clubhouse.tab = 'oldboys';
        openClubhouse();
      },
    });
  }

  // Kreis-/Bezirkspokal: das Spiel unter der Woche, vor dem Ligaspieltag.
  function playPokalMatch(kind) {
    const tie = humanTie(ctx.career, kind);
    if (!tie) return openClubhouse();
    const prepared = preparePokalMatch(ctx.career, kind, tie, { human: handsOn(), duration: testDuration });
    ctx.careerMatch = { prepared, pokal: true };
    const ownGround = prepared.home.human && (kind !== 'bund' || prepared.bund?.venue === 'own'); // Heimspiel auf dem eigenen Platz: Vereinsbande wie in der Liga (nicht im fremden Stadion)
    loadVenue(prepared.pitch.id, ownGround ? homeExtras(!prepared.bund) : null, groundLook(prepared.home, prepared.pitch.id, prepared.home.level));
    ctx.clubhouse.hide();
    setMode('play');
    showMatch(prepared.match);
    spectatorToast();
    const cup = pokalOf(ctx.career, kind);
    hud.toast(`${POKALE[kind].name} · ${roundName(cup, tie.round)} · ${pokalWhen(kind, tie.day)}`, 3, 2);
  }

  function tickerPokal(kind) {
    const tie = humanTie(ctx.career, kind);
    if (!tie) return openClubhouse();
    const prepared = preparePokalMatch(ctx.career, kind, tie, { duration: testDuration });
    ctx.clubhouse.hide();
    showTicker(prepared, {
      title: `${POKALE[kind].name} · ${prepared.pitch.name}`,
      coachTeam: coachTeamOf(prepared),
      onDone() {
        recordPokalResult(ctx.career, prepared);
        saveCareer(ctx.career);
        openClubhouse();
      },
    });
  }

  // Relegation: Hin- oder Rückspiel an der Seitenlinie.
  function playRelegationMatch() {
    startRelegation(ctx.career);
    const prepared = prepareRelegationMatch(ctx.career, { human: handsOn(), duration: testDuration });
    ctx.careerMatch = { prepared, relegation: true };
    loadVenue(prepared.pitch.id, null, groundLook(prepared.home, prepared.pitch.id, ctx.career.level), prepared.pitch.surface.id);
    ctx.clubhouse.hide();
    setMode('play');
    showMatch(prepared.match);
    spectatorToast();
    const r = ctx.career.relegation;
    hud.toast(r.leg === 0 ? tr(`Relegation, Hinspiel gegen ${r.opponent.name}`, `Play-off, first leg against ${r.opponent.name}`) : tr(`Relegation, Rückspiel – Hinspiel ${r.legs[0].result.ours}:${r.legs[0].result.theirs}`, `Play-off, second leg – first leg ${r.legs[0].result.ours}-${r.legs[0].result.theirs}`), 3, 2);
  }

  function tickerRelegation() {
    startRelegation(ctx.career);
    const prepared = prepareRelegationMatch(ctx.career, { duration: testDuration });
    ctx.clubhouse.hide();
    showTicker(prepared, {
      title: tr(`Relegation · ${prepared.pitch.name}`, `Play-off · ${prepared.pitch.name}`),
      coachTeam: coachTeamOf(prepared),
      onDone() {
        recordRelegationLeg(ctx.career, prepared);
        saveCareer(ctx.career);
        openClubhouse();
      },
    });
  }

  // Nationalteams: Spiel eines Landes mit eigenen Spielern im Stadion ansehen (beide Teams von der KI, Zuschauermodus).
  function playNatMatch() {
    const next = nextOwnMatch(ctx.career);
    if (!next) return openClubhouse();
    const prepared = prepareNatMatch(ctx.career, next, { duration: testDuration });
    ctx.careerMatch = { prepared, nat: true };
    loadVenue(prepared.pitch.id);
    ctx.clubhouse.hide();
    setMode('play');
    showMatch(prepared.match);
    hud.toast(`${tournamentName(next.t.id)} ${next.t.yearLabel ?? next.t.year} · ${stepLabel(next.m.step)}`, 3, 2);
  }

  // Abpfiff: Ergebnis sofort werten und speichern – nicht erst, wenn der Spieler das
  // Kreisblatt weglegt. Wer die App auf dem Ergebnis-Bildschirm schließt, verliert nichts.
  function commitCareerMatch() {
    if (!ctx.careerMatch || ctx.careerMatch.committed) return;
    const { prepared, fixture, cup, relegation, pokal, nat, friendly } = ctx.careerMatch;
    ctx.careerMatch.committed = true;
    try {
      if (nat) recordNatMatch(ctx.career, prepared);
      else if (friendly) recordFriendly(ctx.career, prepared);
      else if (pokal) recordPokalResult(ctx.career, prepared);
      else if (relegation) recordRelegationLeg(ctx.career, prepared);
      else if (cup) recordCupResult(ctx.career, cup, prepared);
      else recordResult(ctx.career, fixture, prepared);
    } catch (err) {
      // In der Liga steht das Ergebnis zuerst fest, es fehlen höchstens Zahlen dahinter. Ein Pokal- oder Turnierspiel gilt sonst als nicht gespielt.
      ctx.safety.note(err, 'slip', 'Abpfiff');
    }
    saveCareer(ctx.career);
  }

  // „Weiter“ auf dem Kreisblatt: zurück ins Vereinsheim, dort läuft der Rest des Spieltags.
  function finishCareerMatch() {
    commitCareerMatch();
    ctx.careerMatch = null;
    openClubhouse();
  }

  // Handler fürs Vereinsheim (Clubhouse in main.js).
  const clubhouseHandlers = {
    onMenu: () => ctx.openMenu(), // erst beim Klick nachschlagen: openMenu kommt nach createMatchflow in ctx (main.js)
    onSettings: () => ctx.menu.onSettings(),
    onChange: () => saveCareer(ctx.career),
    onCoach: () => playCareerMatch(),
    onSimulate: () => tickerRound(),
    onQuickSim: () => runRound(null), // Präsidium: nur das Ergebnis, ohne Zuschauen
    onHireCoach(first = true) {
      // Trainer selbst engagieren (Präsidium): Bewerberliste und Gespräch, dann Unterschrift.
      ctx.clubhouse.hide();
      hireScreen.show(ctx.career, {
        first,
        onDone: guarded((cand) => {
          const r = appointCoach(ctx.career, cand);
          saveCareer(ctx.career);
          openClubhouse();
          if (!r.ok) hud.toast(tr('Das hat nicht geklappt – die Kasse reicht nicht.', 'That did not work – not enough in the kitty.'), 2.5, 2);
        }),
        onCancel() {
          openClubhouse();
        },
      });
    },
    onNatWatch: () => playNatMatch(),
    onNatQuick() {
      quickOwnMatch(ctx.career);
      saveCareer(ctx.career);
      openClubhouse();
    },
    onNatFinish() {
      finishNat(ctx.career);
      saveCareer(ctx.career);
      openClubhouse();
    },
    onBreakDone() {
      finishNat(ctx.career, 'winter'); // was im Winter noch läuft, ohne Zuschauen zu Ende (Abwesenheit danach)
      finishWinterBreak(ctx.career); // Winterpause vorbei: Woche des nächsten Spieltags
      saveCareer(ctx.career);
      openClubhouse();
    },
    onRelegationNext() {
      finishFirstLeg(ctx.career); // Relegation: vom Hinspiel zum Rückspiel
      saveCareer(ctx.career);
      openClubhouse();
    },
    onMidweekDone() {
      finishMidweek(ctx.career); // Englische Woche: vom Pokalspiel zum nächsten Spiel der Woche
      saveCareer(ctx.career);
      openClubhouse();
    },
    onNextWeek() {
      finishRound(ctx.career);
      saveCareer(ctx.career);
      openClubhouse();
    },
    onCupStart(kind = 'stadt') {
      startTournament(ctx.career, kind);
      saveCareer(ctx.career);
      ctx.clubhouse.tab = 'cup';
      openClubhouse();
    },
    onSummerStart(value = 'invite') {
      const [choice, size] = String(value).split(':');
      if (!startSummerCup(ctx.career, choice, size ? Number(size) : null)) return;
      saveCareer(ctx.career);
      ctx.clubhouse.tab = 'cup';
      openClubhouse();
    },
    onCupSkip(kind = 'stadt') {
      skipTournament(ctx.career, kind);
      saveCareer(ctx.career);
      openClubhouse();
    },
    onFriendly: (n) => playFriendly(Number(n)),
    onFriendlyTicker: (n) => tickerFriendly(Number(n)),
    onCupCoach: (kind = 'stadt') => playCupMatch(kind),
    onPokalCoach: (kind) => playPokalMatch(kind),
    onPokalSimulate: (kind) => tickerPokal(kind),
    onRelCoach: () => playRelegationMatch(),
    onRelSimulate: () => tickerRelegation(),
    onOldBoysTicker: () => tickerOldBoys(),
    onCupSimulate: (kind = 'stadt') => tickerCup(kind),
    onNewCoach(office = false) {
      creator.show({
        seed: ctx.career.seed + ctx.career.season,
        successor: humanClub(ctx.career).name,
        office,
        onDone: guarded((input) => {
          creator.hide();
          succeed(ctx.career, { type: 'neu', name: `${input.first} ${input.last}` }, input, { office });
          saveCareer(ctx.career);
          openClubhouse();
        }),
        onCancel() {
          creator.hide();
          openClubhouse();
        },
      });
    },
    onNewSeason() {
      finishNat(ctx.career, 'summer'); // Sommerturniere vor dem Saisonwechsel abschließen
      nextSeason(ctx.career);
      saveCareer(ctx.career);
      openClubhouse();
    },
  };

  for (const [name, fn] of Object.entries(clubhouseHandlers)) clubhouseHandlers[name] = guarded(fn);

  return { openHalftime, openStandBreak, openClubhouse, commitCareerMatch, finishCareerMatch, clubhouseHandlers };
}
