// Hauptmenü und seine Fenster: Einstellungen, Spielstände (Export/Import), neue Karriere, Startablauf.
// Den gemeinsamen Zustand (career, match, mode …) liefert das Kontextobjekt aus main.js.
import { setDifficulty } from '../career/difficulty.js';
import { langChosen, setLang, tr } from '../core/i18n.js';
import { button, haptic, hapticsOn, setContrastHigh, setHaptics, setMotionReduced, setTextSize, Sheet } from '../ui/ds.js';
import { checkWhatsNew, whatsNewLatestHtml } from '../ui/whatsnew.js';
import { activeSlot, createCareer, damagedRaw, deleteCareer, dropDamaged, exportCareer, humanClub, importCareer, keepDamaged, loadCareer, restoreBackup, saveCareer, setActiveSlot, slotSummaries } from '../career/career.js';
import { HALF_MAX, HALF_MIN, MATCH, MATCH_LENGTHS, matchDuration } from '../sim/match.js';
import { PITCHES } from '../sim/pitch.js';
import { adviceMode, announcerMode, coachLevel, setAdviceMode, homeView, setAnnouncerMode, setCoachLevel, setHomeView, setWallView, wallView, cameraRange, cameraWork, setCameraRangePref, setCameraWork, interviews, setInterviews, goalReplay, setGoalReplay, setViewMode, viewMode } from '../ui/prefs.js';
import { startTutorial, tutorialActive } from '../ui/Tutorial.js';
import { giveFile } from './safety.js';
import { INTERVIEW } from '../render/interview.js';

export function remember(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // egal
  }
}

export function createMenus(ctx) {
  const { pixel, sound, settings, saveSlots, creator, endScreen, title, params, showMatch, loadVenue, startMatch, setMode } = ctx;

  // Sprache wechseln: Die Seite lädt neu, damit alle Texte in der neuen Sprache entstehen.
  function switchLanguage(lang) {
    setLang(lang);
    if (ctx.career) saveCareer(ctx.career);
    location.reload();
  }

  const saveInfo = () => (ctx.career ? `${humanClub(ctx.career).name}, ${tr('Spieltag', 'matchday')} ${Math.min(ctx.career.round + 1, ctx.career.fixtures.length)}` : null);

  const isDamaged = (slot) => !!slotSummaries().find((s) => s.slot === slot)?.damaged;
  const showCareer = () => ctx.menu.setCareer(saveInfo(), !ctx.career && isDamaged(activeSlot()));

  function openMenu() {
    setMode('menu');
    endScreen.hide();
    ctx.clubhouse.hide();
    setTimeout(() => (ctx.menu.paused = false), 0);
    showCareer();
    // Kulisse: KI-Spiel auf dem zuletzt geladenen Platz (sonst Parkplatz).
    loadVenue(ctx.venue?.id ?? params.get('venue') ?? 'parkplatz');
    startMatch(false);
    ctx.menu.show();
  }

  // Handler für das Hauptmenü (siehe Menu in main.js); die Karriere selbst öffnet openClubhouse.
  const handlers = {
    onCareer() {
      ctx.menu.hide();
      ctx.openClubhouse();
    },
    onSettings() {
      ctx.menu.paused = true;
      settings.show({
        state: () => ({ muted: sound.muted, effects: pixel.effects, tempo: ctx.tempo, tempos: ctx.TEMPOS, viewMode: viewMode(), goalReplay: goalReplay(), cameraWork: cameraWork(), interviews: INTERVIEW.on ? interviews() : null, cameraRange: cameraRange(), volume: sound.volume, levels: { ...sound.levels }, music: ctx.music?.on ?? true, announcer: announcerMode(), safeKits: ctx.colorSafe, length: MATCH.halves ? 'custom' : MATCH.length, cupShort: MATCH.cupShare < 1, pokalExtra: MATCH.pokalExtra, subs: MATCH.subs, coachLevel: coachLevel(), advice: adviceMode(), homeView: homeView(), wallView: wallView(), haptics: hapticsOn(), leagueSize: ctx.career ? ctx.career.nextLeagueSize ?? ctx.career.leagueSize ?? 6 : ctx.leagueSize, leagueSizeNow: ctx.career?.leagueSize ?? null, tutorial: ctx.career && !ctx.career.founding ? (tutorialActive(ctx.career, 'club') ? 'running' : 'off') : null }),
        onLang: switchLanguage,
        onChange(key, value) {
          if (key === 'sound' && sound.muted !== (value === 'off')) sound.toggleMute();
          if (key === 'effects') {
            pixel.setEffects(value === 'on');
            remember('sunday-league:fx', pixel.effects ? '1' : '0');
          }
          if (key === 'tempo') {
            ctx.tempo = Number(value);
            remember('sunday-league:tempo', ctx.TEMPOS[ctx.tempo].id);
          }
          if (key === 'viewmode') setViewMode(value);
          if (key === 'goalreplay') setGoalReplay(value === 'on');
          if (key === 'camerawork') setCameraWork(value === 'on');
          if (key === 'interviews') setInterviews(value === 'on');
          if (key === 'camerarange') {
            setCameraRangePref(value);
            ctx.frameVenue();
          }
          if (key === 'volume') sound.setVolume(value / 100);
          if (key === 'level') {
            const [kind, v] = String(value).split(':');
            sound.setLevel(kind, Number(v) / 100); // getrennte Regler (Barrierefreiheit)
          }
          if (key === 'music') ctx.music?.setOn(value === 'on');
          if (key === 'announcer') setAnnouncerMode(value);
          if (key === 'safekits') {
            ctx.colorSafe = value === 'off'; // „aus" = nicht Vereinsfarben
            remember('sunday-league:safekits', ctx.colorSafe ? '1' : '0');
            if (ctx.match) showMatch(ctx.match); // Kulisse im Menü sofort umfärben
          }
          if (key === 'textsize') setTextSize(value); // Barrierefreiheit (ds.js, ROADMAP 58)
          if (key === 'motion') setMotionReduced(value === 'off');
          if (key === 'contrast') setContrastHigh(value === 'on');
          if (key === 'haptics') {
            setHaptics(value === 'on');
            haptic('select');
          }
          if (key === 'length' && MATCH_LENGTHS[value]) {
            // Voreinstellung wählen: setzt alle Plätze zurück auf die Vorgabe.
            MATCH.length = value;
            MATCH.halves = null;
            remember('sunday-league:length', value);
            remember('sunday-league:halves', 'null');
          }
          if (key === 'half') {
            const [id, step] = value.split(':');
            const pitch = PITCHES[id];
            if (pitch) {
              const now = matchDuration(pitch) / 2;
              MATCH.halves = { ...(MATCH.halves ?? {}), [id]: Math.max(HALF_MIN, Math.min(HALF_MAX, now + Number(step))) };
              remember('sunday-league:halves', JSON.stringify(MATCH.halves));
            }
          }
          if (key === 'leaguesize') {
            ctx.leagueSize = Number(value);
            remember('sunday-league:leaguesize', String(ctx.leagueSize));
            if (ctx.career) {
              // Laufende Karriere: gilt ab der nächsten Saison.
              ctx.career.nextLeagueSize = ctx.leagueSize === (ctx.career.leagueSize ?? 6) ? null : ctx.leagueSize;
              saveCareer(ctx.career);
            }
          }
          if (key === 'tutorial' && ctx.career) {
            startTutorial(ctx.career);
            saveCareer(ctx.career);
            if (ctx.clubhouse) ctx.clubhouse.tab = 'home'; // Rundgang beginnt auf „Heute“
          }
          if (key === 'coachlevel') setCoachLevel(value);
          if (key === 'advice') setAdviceMode(value);
          if (key === 'homeview') setHomeView(value);
          if (key === 'wallview') setWallView(value);
          if (key === 'subs') {
            MATCH.subs = value;
            remember('sunday-league:subs', value);
          }
          if (key === 'cupshare') {
            MATCH.cupShare = value === 'on' ? 0.75 : 1;
            remember('sunday-league:cupshare', MATCH.cupShare === 1 ? '1' : '0');
          }
          if (key === 'pokalextra') {
            MATCH.pokalExtra = value === 'extra';
            remember('sunday-league:pokalextra', MATCH.pokalExtra ? '1' : '0');
          }
        },
        onBack() {
          settings.hide();
          setTimeout(() => (ctx.menu.paused = false), 0);
          if (ctx.mode === 'club' && ctx.career) ctx.clubhouse.render(); // aus dem Vereinsheim geöffnet
        },
      });
    },
    onSaves() {
      ctx.menu.paused = true;
      saveSlots.show({
        summaries: () => slotSummaries(),
        active: () => activeSlot(),
        onLoad(slot) {
          const c = loadCareer(undefined, slot);
          if (!c) return false;
          setActiveSlot(slot);
          ctx.career = c;
          saveSlots.hide();
          ctx.menu.paused = false;
          showCareer();
          ctx.menu.hide();
          ctx.openClubhouse();
          return true;
        },
        onNew(slot) {
          setActiveSlot(slot);
          ctx.career = loadCareer();
          saveSlots.hide();
          ctx.menu.paused = false;
          ctx.menu.onCareerNew();
        },
        onRestore(slot) {
          if (!restoreBackup(undefined, slot)) return false;
          if (slot === activeSlot()) ctx.career = loadCareer();
          showCareer();
          return true;
        },
        onDelete(slot) {
          deleteCareer(undefined, slot);
          if (slot === activeSlot()) ctx.career = null;
          showCareer();
        },
        onExport(slot) {
          const c = loadCareer(undefined, slot);
          if (!c) return;
          const club = humanClub(c).short ?? 'verein';
          const name = `sunday-league-${club}-saison-${c.season}.json`.toLowerCase().replace(/[^a-z0-9.-]+/g, '-');
          giveFile(exportCareer(c), name, tr('Sunday League – Spielstand', 'Sunday League – save game'));
        },
        // Beschädigter Stand: der Rohtext, wie er im Speicher liegt – und erst auf Wunsch weg damit.
        onExportDamaged(slot) {
          if (!damagedRaw(undefined, slot)) keepDamaged(undefined, slot);
          const raw = damagedRaw(undefined, slot);
          if (raw) giveFile(raw, `sunday-league-beschaedigt-platz-${slot}.json`, tr('Sunday League – Spielstand', 'Sunday League – save game'));
        },
        onDropDamaged: (slot) => dropDamaged(undefined, slot),
        onImport(slot, text) {
          try {
            const c = importCareer(text);
            if (isDamaged(slot)) keepDamaged(undefined, slot);
            if (!saveCareer(c, undefined, slot)) return tr('Der Speicher ist voll oder gesperrt, der Spielstand wurde nicht übernommen.', 'Storage is full or blocked, the save was not imported.');
            if (slot === activeSlot()) ctx.career = c;
            showCareer();
            return true;
          } catch (err) {
            return err.message === 'json'
              ? tr('Die Datei ist kein gültiger Spielstand (kein JSON).', 'The file is not a valid save (not JSON).')
              : tr('Das ist kein Sunday-League-Spielstand dieser Version.', 'This is not a Sunday League save for this version.');
          }
        },
        onBack() {
          saveSlots.hide();
          setTimeout(() => (ctx.menu.paused = false), 0);
        },
      });
    },
    onCareerNew() {
      // Erst dich selbst anlegen, dann geht es ins Vereinsheim.
      ctx.menu.hide();
      setMode('club');
      const careerSeed = ctx.seed++;
      creator.show({
        seed: careerSeed,
        onDone(coach) {
          creator.hide();
          ctx.career = createCareer({ seed: careerSeed, coach, leagueSize: ctx.leagueSize });
          setDifficulty(ctx.career, coach?.difficulty); // im Trainer-Editor gewählt (career/difficulty.js)
          ctx.career.founding = true; // erst Name, Trikot und Wappen (Gründungsversammlung)
          saveCareer(ctx.career);
          ctx.openClubhouse();
        },
        onCancel() {
          creator.hide();
          openMenu();
        },
      });
    },
  };

  // Startablauf des Hauptmenüs.
  function showStartup() {
    openMenu();
    // Allererster Start: erst die Sprache wählen, dann das Startbild.
    const firstRun = !langChosen() && !params.get('lang');
    // „Was ist neu": einmal nach einem Update, nie beim allerersten Start, nie im Spiel (hier ist immer das Menü offen).
    const whatsNew = new Sheet({ id: 'whatsnew-sheet', onClose: () => setTimeout(() => (ctx.menu.paused = settings.root.hidden ? false : true), 0) });
    // Ein Spiel beginnt (3D oder Liveticker): „Was ist neu" darf nicht davor stehen bleiben.
    document.addEventListener('sl:match-start', () => whatsNew.close());
    whatsNew.el.addEventListener('click', (e) => {
      if (!e.target.closest('[data-action="wn-all"]')) return;
      whatsNew.close();
      settings.page = 'neu';
      ctx.menu.onSettings();
    });
    const maybeWhatsNew = () => {
      if (ctx.mode !== 'menu' || !checkWhatsNew({ isNewPlayer: firstRun })) return;
      const { title: t, body } = whatsNewLatestHtml();
      ctx.menu.paused = true;
      whatsNew.open({
        title: `${tr('Was ist neu', 'What’s new')}: ${t}`,
        body,
        footer: `${button(tr('Alle Änderungen', 'All changes'), { kind: 'secondary', action: 'wn-all' })}${button(tr('Weiter', 'Continue'), { kind: 'primary', action: 'sheet-close' })}`,
      });
    };
    const showTitle = () => {
      if (params.has('notitle')) return maybeWhatsNew();
      ctx.menu.paused = true;
      title.show(() => {
        setTimeout(() => (ctx.menu.paused = false), 0);
        maybeWhatsNew();
      });
    };
    if (firstRun) {
      checkWhatsNew({ isNewPlayer: true }); // neuer Spieler: Version nur merken
      ctx.menu.paused = true;
      settings.show({ onLang: switchLanguage }, { firstRun: true }); // lädt neu, danach kommt das Startbild
    } else showTitle();
  }

  return { handlers, openMenu, showStartup };
}
