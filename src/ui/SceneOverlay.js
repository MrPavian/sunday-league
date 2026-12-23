import { tr } from '../core/i18n.js';
import { kbdNote } from './ds.js';

// Einblendungen der Regie (sim/highlights.js): Schild „Wiederholung“ während der Zeitlupe (Tippen, Klick oder Taste überspringt sie)
// und die Tafel „Weiter zur nächsten Szene“, solange das Spiel ungesehen vorausrechnet. Spielstand und Uhr stehen darüber auf der
// Anzeigetafel des HUD – deshalb liegt die Tafel im Dokument vor dem HUD.
export class SceneOverlay {
  constructor(hudRoot, onSkip) {
    this.ahead = Object.assign(document.createElement('div'), { id: 'ahead', hidden: true });
    this.ahead.innerHTML = `<div class="ahead-card" role="status"><b>${tr('Weiter zur nächsten Szene', 'On to the next scene')}</b><p></p><i aria-hidden="true"></i></div>`;
    hudRoot.before(this.ahead);
    this.text = this.ahead.querySelector('p');
    this.replay = Object.assign(document.createElement('div'), { id: 'replay', hidden: true });
    this.replay.innerHTML = `<div role="status"><b>${tr('Wiederholung', 'Replay')}</b><small>${tr('Tippen zum Überspringen', 'Tap to skip')}${kbdNote(tr(' (oder Taste)', ' (or press a key)'))}</small></div>`;
    document.body.appendChild(this.replay);
    this.replay.addEventListener('click', onSkip);
    // Vor allen anderen Tasten-Handlern: Die Taste bricht nur die Wiederholung ab, sie ruft nichts rein und öffnet nichts.
    window.addEventListener(
      'keydown',
      (e) => {
        if (this.replay.hidden || e.ctrlKey || e.metaKey || e.altKey || /^F\d/.test(e.code)) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        onSkip();
      },
      true,
    );
  }

  update({ replay = false, ahead = false, line = '' } = {}) {
    if (this.replay.hidden === replay) this.replay.hidden = !replay;
    if (this.ahead.hidden === ahead) this.ahead.hidden = !ahead;
    if (ahead && this.text.textContent !== line) this.text.textContent = line;
  }
}
