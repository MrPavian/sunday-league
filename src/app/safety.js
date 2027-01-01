// Auffangnetz (technische Prüfung STB-01): Fehler im laufenden Spiel landen hier, statt es anzuhalten. Jeder Fehler wird gemerkt und einmal
// gemeldet; dazu gibt es einen Fehlerbericht als Datei. Gleiche Spielkennung, gleiches Spiel – damit lässt sich das meiste nachstellen.
import { tr } from '../core/i18n.js';
import { saveFile } from '../core/files.js';
import { damagedRaw, exportCareer } from '../career/career.js';
import { NEWEST_ID } from '../data/changelog.js';
import { button } from '../ui/ds.js';

const STUCK = 45; // so viele Bilder hintereinander mit Fehler gelten als festgefahren (Spielwert, rund eine Sekunde)
const KEEP = 20; // so viele verschiedene Fehler merkt sich der Bericht (Spielwert)

// Meldungen: [Titel, Text]; reload – Knopf „Neu laden“, file – Spielstand statt Bericht als Datei.
const NOTES = {
  slip: () => [tr('Kleiner Aussetzer', 'A small hiccup'), tr('Im Spiel ist ein Fehler aufgetreten, es läuft weiter.', 'Something went wrong in the game, it carries on.')],
  stuck: () => [tr('Hier klemmt etwas', 'Something is stuck'), tr('Ein Fehler wiederholt sich. Lade das Spiel neu. Dein Spielstand bleibt, nur ein laufendes Spiel beginnt von vorn.', 'An error keeps repeating. Reload the game. Your save is kept, only a match in progress starts again.')],
  career: () => [tr('Das hat nicht geklappt', 'That did not work'), tr('Ein Fehler kam dazwischen. Es gilt wieder der zuletzt gespeicherte Stand.', 'An error got in the way. You are back at the last saved state.')],
  round: () => [tr('Ein Spiel ist ausgefallen', 'A match was called off'), tr('Es ließ sich nicht ausrechnen und zählt 0:0.', 'It could not be played out and counts as 0-0.')],
  open: () => [tr('Spielstand lässt sich nicht öffnen', 'Save cannot be opened'), tr('Unter „Spielstände“ kannst du ihn als Datei sichern oder zur Sicherung zurückgehen.', 'Under "Saves" you can export it as a file or go back to the backup.')],
  save: () => [tr('Speichern nicht möglich', 'Saving is not possible'), tr('Der Speicher ist voll oder gesperrt. Sichere deinen Spielstand als Datei, sonst ist der Fortschritt nach dem Schließen weg.', 'Storage is full or blocked. Export your save as a file, otherwise your progress is lost once you close the game.')],
};

// state(): was für den Bericht zählt ({ career, match, mode, venue }); show(kind): Meldung zeigen – beides getrennt, damit die Tests ohne Browser auskommen.
export function createSafety({ state = () => ({}), show = () => {}, log = (err) => (globalThis.reportError ?? console.error)(err) } = {}) {
  const errors = [];
  let failed = false; // in diesem Bild
  let row = 0; // Bilder hintereinander mit Fehler

  // Fehler merken; derselbe Fehler wird nur gezählt. told: Der Browser hat ihn schon selbst gemeldet.
  function note(err, kind = 'slip', where = '', told = false) {
    const text = String(err?.message ?? err);
    const known = errors.find((e) => e.text === text);
    if (known) known.count++;
    else {
      const m = state().match;
      errors.push({ text, where, kind, count: 1, at: new Date().toISOString(), match: m ? { seed: m.seed, time: m.time, phase: m.phase } : null, stack: String(err?.stack ?? '').split('\n').slice(0, 12) });
      if (errors.length > KEEP) errors.shift();
      if (!told) log(err);
    }
    if (!known || kind !== 'slip') show(kind);
  }

  return {
    errors,
    note,
    // Einen Teil des Bilds ausführen; ein Fehler darin hält die übrigen nicht auf.
    attempt(where, fn) {
      try {
        return fn();
      } catch (err) {
        failed = true;
        note(err, 'slip', where);
      }
    },
    // Am Ende jedes Bilds; true: festgefahren.
    frameDone() {
      row = failed ? row + 1 : 0;
      failed = false;
      if (row === STUCK) show('stuck');
      return row >= STUCK;
    },
    // Fehlerbericht; mit Karriere lässt er sich unter „Spielstände“ einlesen wie ein gewöhnlicher Export.
    report() {
      const { career, match: m, mode, venue } = state();
      const raw = career ? null : damagedRaw();
      return JSON.stringify({
        ...(career ? JSON.parse(exportCareer(career)) : { game: 'sunday-league' }),
        ...(raw && { damaged: raw }),
        report: {
          version: NEWEST_ID,
          at: new Date().toISOString(),
          address: globalThis.location?.search ?? '',
          device: globalThis.navigator?.userAgent ?? '',
          mode,
          venue,
          match: m ? { seed: m.seed, time: m.time, phase: m.phase, score: m.score, duration: m.duration, plan: m.plan, orders: m.orders } : null,
          errors,
        },
      });
    },
  };
}

// Anzeige: eine Leiste oben, sie verdeckt das Spiel nicht und bleibt, bis man sie schließt.
export function createNotice({ onReport, onSave, onReload }) {
  const el = document.body.appendChild(Object.assign(document.createElement('div'), { id: 'notice', hidden: true }));
  el.setAttribute('role', 'alert');
  el.addEventListener('click', (e) => {
    const action = e.target.closest('[data-action]')?.dataset.action;
    if (!action) return;
    e.stopPropagation();
    if (action === 'notice-reload') return onReload();
    if (action === 'notice-save') onSave();
    if (action === 'notice-report') return onReport();
    el.hidden = true;
  });
  return (kind) => {
    if (!el.hidden && el.dataset.kind === kind) return;
    if (!el.hidden && kind === 'slip') return; // eine wichtigere Meldung steht schon da
    const [title, text] = NOTES[kind]();
    el.dataset.kind = kind;
    el.innerHTML = `<p><b>${title}.</b> ${text}</p><div class="row">${
      kind === 'save' ? button(tr('Als Datei sichern', 'Export as file'), { kind: 'primary', action: 'notice-save' }) : (kind === 'stuck' ? button(tr('Neu laden', 'Reload'), { kind: 'primary', action: 'notice-reload' }) : '') + button(tr('Fehlerbericht', 'Error report'), { kind: 'secondary', action: 'notice-report' })
    }${button(tr('Schließen', 'Close'), { kind: 'ghost', action: 'notice-close' })}</div>`;
    el.hidden = false;
  };
}

// Datei an den Nutzer geben (Bericht oder Spielstand).
export const giveFile = (text, name, title) => saveFile(new Blob([text], { type: 'application/json' }), name, { title }).catch((err) => console.error('Datei ließ sich nicht sichern', err));
