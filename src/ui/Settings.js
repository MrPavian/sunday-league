import { SPEAKER } from '../audio/speaker.js';
import { VOICES } from '../audio/voices.js';
import { getLang, LANGS, tr } from '../core/i18n.js';
import { HALF_MAX, HALF_MIN, matchDuration, presetHalf } from '../sim/match.js';
import { PITCHES } from '../sim/pitch.js';
import { BUND_NAME } from '../career/bundespokal.js';
import { LEAGUE_SIZES, REAL_LEAGUE } from '../career/realleagues.js';
import { whatsNewListHtml } from './whatsnew.js';
import { contrastHigh, kbd, kbdNote, motionReduced, textSize } from './ds.js';
import { VIEW_LABEL, WALL_LABEL, WALL_VIEWS } from './prefs.js';

// Halbzeit je Platz: Voreinstellung als Ausgangspunkt, dann pro Platz in Viertelminuten anpassbar.
const clock = (sec) => `${Math.floor(sec / 60)}:${String(Math.round(sec % 60)).padStart(2, '0')}`;
const SHORT = () => tr({ hinterhof: 'Hinterhof', halle: 'Halle', parkplatz: 'Parkplatz', park: 'Parkwiese', ascheplatz: 'Ascheplatz', rasenplatz: 'Rasenplatz', sportplatz: 'Sportplatz 9er', grossfeld: 'Großfeld' }, { hinterhof: 'Backyard', halle: 'Sports hall', parkplatz: 'Car park', park: 'Park', ascheplatz: 'Ash pitch', rasenplatz: 'Grass pitch', sportplatz: '9-a-side ground', grossfeld: 'Full-size pitch' });
function halfRows() {
  const short = SHORT();
  const rows = Object.values(PITCHES).sort((a, b) => presetHalf(a, 'kurz') - presetHalf(b, 'kurz') || a.id.localeCompare(b.id));
  return `<div class="half-grid">${rows
    .map((p) => {
      const half = matchDuration(p) / 2;
      return `<span>${short[p.id] ?? p.id}</span><button data-action="half" data-value="${p.id}:-15" ${half <= HALF_MIN ? 'disabled' : ''} aria-label="${tr('kürzer', 'shorter')}">−</button><b>${clock(half)}</b><button data-action="half" data-value="${p.id}:15" ${half >= HALF_MAX ? 'disabled' : ''} aria-label="${tr('länger', 'longer')}">+</button>`;
    })
    .join('')}</div>`;
}

export class Settings {
  constructor(root) {
    this.root = root;
    root.addEventListener('click', (e) => {
      const t = e.target.closest('[data-action]');
      if (!t || t.tagName === 'INPUT') return; // Regler (Lautstärke) laufen über 'input' – ein Klick darauf hat keinen Wert
      const { action, value } = t.dataset;
      if (action === 'lang') this.h.onLang?.(value);
      else if (action === 'back') this.h.onBack?.();
      else if (action === 'nbPage') {
        this.page = value;
        this.render();
      }
      else {
        this.h.onChange?.(action, value);
        this.render();
      }
    });
    root.addEventListener('input', (e) => {
      if (e.target.dataset.action === 'volume') this.h.onChange?.('volume', Number(e.target.value));
      if (e.target.dataset.action === 'level') this.h.onChange?.('level', `${e.target.dataset.value}:${Number(e.target.value)}`);
    });
    window.addEventListener('keydown', (e) => {
      if (this.root.hidden || this.firstRun) return;
      if (e.code === 'Escape' || e.code === 'KeyO') {
        e.stopPropagation();
        this.h.onBack?.();
      }
    });
  }

  // state: () => ({ muted, effects, tempo, tempos: [{ id, label }] })
  show(handlers, { firstRun = false } = {}) {
    this.h = handlers;
    this.firstRun = firstRun;
    this.root.hidden = false;
    this.render();
  }

  hide() {
    this.root.hidden = true;
  }

  render() {
    const lang = getLang();
    const langButtons = Object.entries(LANGS)
      .map(([id, name]) => `<button class="${!this.firstRun && lang === id ? 'active' : ''}" data-action="lang" data-value="${id}">${name}</button>`)
      .join('');
    if (this.firstRun) {
      this.root.innerHTML = `
        <div class="settings-panel first-run">
          <h1>Sunday League</h1>
          <p>Sprache wählen · Choose your language</p>
          <div class="choice big">${langButtons}</div>
          <p class="hint">Später jederzeit in den Einstellungen änderbar · You can change this later in the settings</p>
        </div>`;
      return;
    }
    const s = this.h.state();
    const toggle = (action, on, labelOn, labelOff) =>
      `<button class="${on ? 'active' : ''}" data-action="${action}" data-value="on">${labelOn}</button><button class="${on ? '' : 'active'}" data-action="${action}" data-value="off">${labelOff}</button>`;
    const pages = {
      spiel: `
        <h4>${tr('Spieltempo', 'Match tempo')}</h4>
        <div class="choice">${s.tempos.map((t, i) => `<button class="${s.tempo === i ? 'active' : ''}" data-action="tempo" data-value="${i}">${t.label.split(': ')[1] ?? t.label}</button>`).join('')}</div>
        <p class="hint">${kbdNote(tr('Im Spiel: Taste C. ', 'In a match: key C. '))}${tr('Schlüsselszenen: Chancen, Standards vor dem Tor, Konter, Fouls und Tore laufen normal, alles dazwischen im Zeitraffer (Hinweis an der Uhr).', 'Key moments: chances, set pieces near goal, counters, fouls and goals run at normal speed, everything in between fast-forwards (shown by the clock).')}</p>
        <h4>${tr('Was in 3D zu sehen ist', 'What you see in 3D')}</h4>
        <div class="choice">${Object.entries(VIEW_LABEL()).map(([id, label]) => `<button class="${s.viewMode === id ? 'active' : ''}" data-action="viewmode" data-value="${id}">${label}</button>`).join('')}</div>
        <p class="hint">${tr('Höhepunkte: Tore, große Chancen und Elfmeter. Alles Wichtige: dazu Fouls, Karten und alle Schüsse. Dazwischen rechnet das Spiel ungesehen weiter, mit Spielstand, Uhr und Ticker. Halbzeit, Lagekarten, Vorfälle, Verletzte und Elfmeterschießen kommen immer. Was du während einer Szene rufst, gilt gleich danach. Bei „Nur Tore“ verrät jede Szene, dass gleich eins fällt. Umschalten geht auch im Spiel unter „Info“.', 'Highlights: goals, big chances and penalties. Key events: fouls, cards and every shot as well. In between the match carries on unseen, with score, clock and ticker. Half-time, situation cards, incidents, injuries and shoot-outs always come up. Whatever you call out during a scene applies right after it. With “Goals only” every scene gives away that one is coming. You can also switch during a match under “Info”.')}</p>
        <h4>${tr('Tor-Wiederholung', 'Goal replays')}</h4>
        <div class="choice">${toggle('goalreplay', s.goalReplay, tr('An', 'On'), tr('Aus', 'Off'))}</div>
        <p class="hint">${tr('Nach jedem Tor die letzten Sekunden noch einmal in Zeitlupe aus einer zweiten Perspektive. Tippen oder eine Taste überspringt sie.', 'After every goal the last few seconds again in slow motion from a second angle. Tap or press a key to skip.')}</p>
        <h4>${tr('Abstand der Kamera', 'Camera distance')}</h4>
        <div class="choice">${[['nah', tr('Nah', 'Close')], ['normal', tr('Normal', 'Normal')], ['weit', tr('Weit', 'Wide')]].map(([id, label]) => `<button class="${s.cameraRange === id ? 'active' : ''}" data-action="camerarange" data-value="${id}">${label}</button>`).join('')}</div>
        <p class="hint">${tr('Weit zeigt mehr vom Platz, die Spieler sind dafür kleiner – gut auf Tablets und großen Bildschirmen.', 'Wide shows more of the pitch with smaller players – good for tablets and large screens.')}</p>
        <h4>${tr('Kameraregie', 'Camera direction')}</h4>
        <div class="choice">${toggle('camerawork', s.cameraWork, tr('An', 'On'), tr('Aus', 'Off'))}</div>
        <p class="hint">${tr('Die Kamera zeigt den Torjubel, Ecken und Freistöße, Karten und Wechsel und geht bei Chancen näher heran. Aus: Sie folgt nur dem Ball.', 'The camera shows goal celebrations, corners and free kicks, cards and substitutions, and moves closer when there is a chance. Off: it just follows the ball.')}</p>
        ${s.interviews == null ? '' : `<h4>${tr('Interviews und TV-Runde', 'Interviews and TV panel')}</h4>
        <div class="choice">${toggle('interviews', s.interviews, tr('An', 'On'), tr('Aus', 'Off'))}</div>
        <p class="hint">${tr('Nach dem Abpfiff fragt ein Reporter einen Spieler. Ab der 3. Liga reden vor besonderen Spielen auch Moderator und Experten am Spielfeldrand. Tippen springt zum nächsten Satz.', 'After the final whistle a reporter talks to a player. From the 3rd division up, a presenter and pundits also preview special matches at the touchline. Tap to jump to the next line.')}</p>`}
        <h4>${tr('Spieldauer', 'Match length')}</h4>
        <div class="choice">${[['kurz', tr('Kurz', 'Short')], ['mittel', tr('Mittel', 'Medium')], ['lang', tr('Lang', 'Long')]].map(([id, label]) => `<button class="${s.length === id ? 'active' : ''}" data-action="length" data-value="${id}">${label}</button>`).join('')}${s.length === 'custom' ? `<button class="active" disabled>${tr('Eigene', 'Custom')}</button>` : ''}</div>
        <p class="hint">${tr('Halbzeit je Platz – mit − und + in Viertelminuten anpassen (0:45 bis 10:00). Eine Voreinstellung oben setzt alle Plätze zurück.', 'Half length per pitch – adjust in quarter minutes with − and + (0:45 to 10:00). Picking a preset above resets every pitch.')}</p>
        ${halfRows()}
        <h4>${tr('Turnierspiele', 'Cup matches')}</h4>
        <div class="choice">${toggle('cupshare', s.cupShort, tr('Kürzer (75 %)', 'Shorter (75 %)'), tr('Volle Länge', 'Full length'))}</div>
        <p class="hint">${tr('Gilt für alle Spiele, auch die simulierten der Liga. Beim Turnier spielt man mehrere Partien am Stück – deshalb standardmäßig kürzer. Kraft und Torgefahr passen sich der Dauer an – müde werden die Jungs so oder so.', 'Applies to every match, including the simulated league games. At a cup you play several games in a row – so they are shorter by default. Stamina and scoring adapt to the length – the lads get tired either way.')}</p>
        <h4>${tr('Unentschieden im Pokal', 'Level after normal time in cup ties')}</h4>
        <div class="choice"><button class="${s.pokalExtra ? '' : 'active'}" data-action="pokalextra" data-value="direct">${tr('Direkt Elfmeterschießen', 'Straight to penalties')}</button><button class="${s.pokalExtra ? 'active' : ''}" data-action="pokalextra" data-value="extra">${tr('Verlängerung, dann Elfmeterschießen', 'Extra time, then penalties')}</button></div>
        <p class="hint">${tr(`Gilt für Kreis-, Bezirks- und Landespokal sowie den ${BUND_NAME} – eigene Spiele (Seitenlinie, Liveticker) und die schnell gerechneten der anderen. Die Verlängerung dauert ein Drittel der regulären Spielzeit (wie 2 × 15 bei 2 × 45 Minuten), auf die Spielzeit des Platzes umgerechnet. Standard wie bisher: direkt Elfmeterschießen.`, `Applies to the District, County and State Cup and the ${BUND_NAME} – your own ties (touchline, live ticker) and the quickly simulated others. Extra time lasts a third of the regular playing time (like 2 × 15 on top of 2 × 45 minutes), scaled to the length of the pitch. Default as before: straight to penalties.`)}</p>
        <h4>${tr('Auswechseln', 'Substitutions')}</h4>
        <div class="choice">${[['liga', tr('Je nach Liga', 'By league')], ['frei', tr('Immer frei', 'Always rolling')], ['begrenzt', tr('Immer begrenzt', 'Always limited')]].map(([id, label]) => `<button class="${s.subs === id ? 'active' : ''}" data-action="subs" data-value="${id}">${label}</button>`).join('')}</div>
        <p class="hint">${tr('Je nach Liga: in der Freizeitliga so oft, wie die Bank hergibt; ab der Kreisklasse fünf Wechsel (wie bei den Herren-Amateuren); in Regionalliga und 3. Liga fünf Wechsel in höchstens drei Unterbrechungen, die Halbzeit zählt nicht mit. Immer begrenzt: vier Wechsel. Wer ausgewechselt ist, kommt nicht wieder rein. Verletzte müssen immer runter; ohne Ersatz geht es in Unterzahl weiter. Mehrere Wechsel auf einmal: im Wechselmenü „+ Weiterer Wechsel“.', 'By league: in the recreational league as often as the bench allows; from the district league up five substitutions (as in men\'s amateur football); in the Regional League and Third Division five substitutions in at most three stoppages, half-time does not count. Always limited: four substitutions. Once off stays off. The injured must always go off; without a replacement the team plays a man down. Several changes at once: "+ Another change" in the substitution menu.')}</p>
        <h4>${tr('Ligagröße', 'League size')}</h4>
        <div class="choice">${[...LEAGUE_SIZES].reverse().map((n) => `<button class="${s.leagueSize === n ? 'active' : ''}" data-action="leaguesize" data-value="${n}">${n === REAL_LEAGUE ? tr('Echte Ligen · 18 bis 38 Spieltage', 'Real leagues · 18 to 38 matchdays') : tr(`${n} Teams · ${(n - 1) * 2} Spieltage`, `${n} teams · ${(n - 1) * 2} matchdays`)}</button>`).join('')}</div>
        <p class="hint">${tr('Echte Ligen: 10 Vereine in der Freizeitliga, danach 16 bis 20, mit so vielen Auf- und Abstiegsplätzen wie im echten Fußball. Die Saison dauert etwa zweieinhalbmal so lang. 8 und 6 Teams: kurze Saison, je Liga ein Aufsteiger und ein Absteiger. Neue Karrieren starten damit.', 'Real leagues: 10 clubs in the recreational league, then 16 to 20, with as many promotion and relegation places as in real football. A season takes about two and a half times as long. 8 and 6 teams: short season, one club up and one down per league. New careers start with it.')}${s.leagueSizeNow && s.leagueSizeNow !== s.leagueSize ? tr(' In deiner laufenden Karriere gilt die Änderung ab der nächsten Saison.', ' In your current career the change applies from next season.') : ''}</p>
        ${s.tutorial ? `<h4>${tr('Tutorial', 'Tutorial')}</h4>
        <div class="choice"><button class="${s.tutorial === 'running' ? 'active' : ''}" data-action="tutorial" data-value="restart">${s.tutorial === 'running' ? tr('Läuft – im Vereinsheim weiter', 'Running – continues in the clubhouse') : tr('Tutorial neu starten', 'Restart tutorial')}</button></div>
        <p class="hint">${tr('Rundgang durchs Vereinsheim und Hinweise beim nächsten Spiel an der Seitenlinie – von vorn.', 'Tour of the clubhouse and tips during your next match on the touchline – from the start.')}</p>` : ''}
        <h4>${tr('Trainer-Ansicht', 'Manager view')}</h4>
        <div class="choice"><button class="${s.coachLevel === 'profi' ? '' : 'active'}" data-action="coachlevel" data-value="einsteiger">${tr('Einsteiger', 'Beginner')}</button><button class="${s.coachLevel === 'profi' ? 'active' : ''}" data-action="coachlevel" data-value="profi">${tr('Fortgeschritten', 'Advanced')}</button></div>
        <p class="hint">${tr('Einsteiger: sechs große Entscheidungen – Angreifen, Absichern, Pressing, Konter, Ball halten, Flügel. Fortgeschritten: dazu jede Stellschraube einzeln – Aufbau, Angriffsweg, Seite, Pressinghöhe, Ausrichtung gegen den Ball, Formation, Tempo, Risiko und der Grundstil.', 'Beginner: six big calls – attack, stay solid, press, counter, keep the ball, wings. Advanced: every lever on its own as well – build-up, route, side, pressing height, shape without the ball, formation, tempo, risk and base style.')}</p>
        <h4>${tr('Co-Trainer-Hinweise', 'Assistant tips')}</h4>
        <div class="choice">${[['an', tr('An', 'On')], ['selten', tr('Selten', 'Rarely')], ['aus', tr('Aus', 'Off')]].map(([id, label]) => `<button class="${s.advice === id ? 'active' : ''}" data-action="advice" data-value="${id}">${label}</button>`).join('')}</div>
        <p class="hint">${tr('Hinweise auf der Startseite aus den Zahlen der laufenden Saison (ab 5 Spielen): höchstens einer je Woche (selten: alle zwei Wochen), immer mit Beleg und einem Vorschlag für den Spielplan. Drei Spiele nach dem Übernehmen schaut der Co-Trainer nach, ob es geholfen hat. Im Gegner-Check steht dazu das Auffälligste am Gegner. Den Spielstil schlägt er nie vor – der bleibt deine Sache.', 'Tips on the home screen from this season’s numbers (from 5 games): at most one a week (rarely: every two weeks), always with the evidence and one suggestion for the game plan. Three games after you take one, the assistant checks whether it helped. The opponent check also shows the most striking thing about the opponent. The playing style is never suggested – that stays your call.')}</p>
      `,
      ton: `
        <h4>${tr('Ton', 'Sound')}</h4>
        <div class="choice">${toggle('sound', !s.muted, tr('An', 'On'), tr('Aus', 'Off'))}</div>
        <h4>${tr('Lautstärke', 'Volume')}</h4>
        <div class="choice"><input type="range" min="0" max="100" step="5" value="${Math.round(s.volume * 100)}" data-action="volume" aria-label="${tr('Lautstärke', 'Volume')}"></div>
        <h4>${tr('Lautstärke je Bereich', 'Volume per channel')}</h4>
        ${[['fx', tr('Effekte', 'Effects')], ['music', tr('Musik', 'Music')], ['speech', tr('Stadionsprecher (Stimme)', 'Announcer (voice)')]].map(([k, l]) => `<div class="choice level-row"><span>${l}</span><input type="range" min="0" max="100" step="5" value="${Math.round((s.levels?.[k] ?? 1) * 100)}" data-action="level" data-value="${k}" aria-label="${l}"></div>`).join('')}
        <p class="hint">${tr('Jeder Bereich einzeln, unter der Gesamtlautstärke.', 'Each channel separately, below the overall volume.')}</p>
        ${VOICES.on ? `<p class="hint">${tr('Die Zurufe der Spieler sind KI-erzeugte Stimmen, keine echten Personen.', 'The players’ shouts are AI-generated voices, not real people.')}</p>` : ''}
        <h4>${tr('Musik', 'Music')}</h4>
        <div class="choice">${toggle('music', s.music, tr('An', 'On'), tr('Aus', 'Off'))}</div>
        <p class="hint">${tr('Ruhige Musik im Vereinsheim und eine kurze Fanfare zum Einlaufen – selbst komponiert, leise unter allem anderen.', 'Calm music in the clubhouse and a short fanfare as the teams walk out – our own tunes, quietly underneath everything else.')}</p>
        <h4>${tr('Stadionsprecher', 'Stadium announcer')}</h4>
        <div class="choice">${[['stimme', tr('Mit Stimme', 'With voice')], ['text', tr('Nur Text', 'Text only')], ['aus', tr('Aus', 'Off')]].map(([v, l]) => `<button class="${s.announcer === v ? 'active' : ''}" data-action="announcer" data-value="${v}">${l}</button>`).join('')}</div>
        <p class="hint">${tr('Ab 60 Zuschauern gibt es eine Lautsprecheranlage: Gong, Begrüßung, Torschützen (der Sprecher ruft den Vornamen, die Fans den Nachnamen), Wechsel, Zuschauerzahl; die Aufstellungen laufen zum Anpfiff unten durchs Bild.', 'From 60 spectators there is a PA system: chime, welcome, goalscorers (the announcer calls the first name, the fans the surname), substitutions, attendance; the line-ups scroll across the bottom at kick-off.')} ${tr('„Mit Stimme“ spricht er auch und sagt dazu Aufstellung, Karten und Nachspielzeit an.', '“With voice” he also speaks and adds the line-up, cards and added time.')}</p>
        ${SPEAKER.on ? `<p class="hint">${tr('Der Sprecher ist eine KI-erzeugte Stimme, keine echte Person. Selbst gewählte Namen kennt er nicht, dann nennt er die Rückennummer.', 'The announcer is an AI-generated voice, not a real person. He does not know names you made up and uses the shirt number instead.')}</p>` : ''}
        <h4>${tr('Vibration', 'Vibration')}</h4>
        <div class="choice">${toggle('haptics', s.haptics, tr('Dezent', 'Subtle'), tr('Aus', 'Off'))}</div>
        <p class="hint">${tr('Kurzer, leichter Impuls bei neuen Nachrichten und Entscheidungen – nur auf Geräten, die vibrieren können.', 'A short, light pulse for new messages and decisions – only on devices that can vibrate.')}</p>
      `,
      grafik: `
        <h4>${tr('Sprache', 'Language')}</h4>
        <div class="choice">${langButtons}</div>
        <p class="hint">${tr('Das Spiel lädt kurz neu, dein Spielstand bleibt erhalten. Bereits geschriebene Chat- und Chronik-Einträge bleiben in der alten Sprache.', 'The game reloads briefly; your save is kept. Chat and chronicle entries already written stay in the old language.')}</p>
        <h4>${tr('Vereinsheim „Heute"', 'Clubhouse “Today”')}</h4>
        <div class="choice"><button class="${s.homeView === 'klassisch' ? '' : 'active'}" data-action="homeview" data-value="raum">${tr('Raum', 'Room')}</button><button class="${s.homeView === 'klassisch' ? 'active' : ''}" data-action="homeview" data-value="klassisch">${tr('Klassisch', 'Classic')}</button></div>
        <p class="hint">${tr('Raum: Wand mit Taktiktafel, Pinnwand und Kalender, davor der Tisch. Klassisch: dieselben Angaben als schlichte Kacheln.', 'Room: wall with tactics board, notice board and calendar, the desk in front. Classic: the same information as plain tiles.')}</p>
        <h4>${tr('Wand im Vereinsheim', 'Clubhouse wall')}</h4>
        <div class="choice">${WALL_VIEWS.map((v) => `<button class="${s.wallView === v ? 'active' : ''}" data-action="wallview" data-value="${v}">${WALL_LABEL()[v]}</button>`).join('')}</div>
        <p class="hint">${tr('Vitrine: deine Titel, Pokale und Aufstiege. Mannschaftsfoto: der Kader in Vereinsfarben, jede Saison neu. Große Tafeln: Aufstellung mit Namen, Tabellenausschnitt und die nächsten drei Termine. Auch an der Wand selbst umschaltbar (⇄).', 'Trophy cabinet: your titles, cups and promotions. Team photo: the squad in club colours, new every season. Big boards: line-up with names, your part of the table and the next three dates. Can also be switched on the wall itself (⇄).')}</p>
        <h4>${tr('Grafikeffekte', 'Graphics effects')}</h4>
        <div class="choice">${toggle('effects', s.effects, tr('An', 'On'), tr('Aus (schneller)', 'Off (faster)'))}</div>
        <p class="hint">${tr('Kontaktschatten, Glühen, Vignette und Dithering. Auf langsamen Rechnern lieber aus.', 'Contact shadows, glow, vignette and dithering. Better off on slow computers.')}${kbdNote(tr(' Im Spiel: Taste G.', ' In a match: key G.'))}</p>
        <h4>${tr('Textgröße', 'Text size')}</h4>
        <div class="choice">${[['normal', tr('Normal', 'Normal')], ['gross', tr('Groß', 'Large')], ['sehrgross', tr('Sehr groß', 'Extra large')]].map(([v, l]) => `<button class="${textSize() === v ? 'active' : ''}" data-action="textsize" data-value="${v}">${l}</button>`).join('')}</div>
        <p class="hint">${tr('Vergrößert Menüs, Vereinsheim, Ticker, Taktik-Blatt und Einblendungen. Das Spielfeld bleibt gleich.', 'Enlarges menus, clubhouse, ticker, tactics sheet and pop-ups. The pitch stays the same.')}</p>
        <h4>${tr('Bewegung', 'Motion')}</h4>
        <div class="choice">${toggle('motion', !motionReduced(), tr('Normal', 'Normal'), tr('Reduziert', 'Reduced'))}</div>
        <p class="hint">${tr('Reduziert schaltet Animationen in Menüs und Einblendungen ab (auch ohne Systemeinstellung).', 'Reduced turns off animations in menus and pop-ups (even without the system setting).')}</p>
        <h4>${tr('Kontrast', 'Contrast')}</h4>
        <div class="choice">${toggle('contrast', contrastHigh(), tr('Hoch', 'High'), tr('Normal', 'Normal'))}</div>
        <p class="hint">${tr('Hellerer Nebentext, deutlichere Linien und dunklere Flächen in Menüs und Blättern.', 'Brighter secondary text, clearer lines and darker panels in menus and sheets.')}</p>
        <h4>${tr('Trikots', 'Kits')}</h4>
        <div class="choice">${toggle('safekits', !s.safeKits, tr('Vereinsfarben', 'Club colours'), tr('Farbenblind-sicher', 'Colour-blind safe'))}</div>
        <p class="hint">${tr('Blau gegen Orange mit hellen und dunklen Hosen – gut unterscheidbar auch bei Rot-Grün-Schwäche. Nur die Anzeige ändert sich.', 'Blue against orange with light and dark shorts – easy to tell apart even with red-green colour blindness. Only the display changes.')}</p>
      `,
      neu: `<div class="wn-list">${whatsNewListHtml()}</div>`,
    };
    const tabs = [['spiel', tr('Spiel', 'Game')], ['ton', tr('Ton & Vibration', 'Sound & vibration')], ['grafik', tr('Grafik & Sprache', 'Display & language')], ['neu', tr('Was ist neu', 'What’s new')]];
    const page = pages[this.page] ? this.page : 'spiel';
    this.root.innerHTML = `
      <div class="settings-panel notebook">
        <header><h2>${tr('Einstellungen', 'Settings')}</h2><button data-action="back">${tr('Zurück', 'Back')}${kbd('Esc')}</button></header>
        <div class="m-tabs nb-tabs" role="tablist">${tabs.map(([id, label]) => `<button role="tab" aria-selected="${id === page}" data-action="nbPage" data-value="${id}">${label}</button>`).join('')}</div>
        <div class="m-notebook"><div class="m-paper ruled nb-page">${pages[page]}</div></div>
      </div>`;
  }
}
