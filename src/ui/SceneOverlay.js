import { tr } from '../core/i18n.js';
import { kbdNote } from './ds.js';
import { xgText } from './tickerPicture.js';

// Beschriftung einer der besten Szenen (sim/bestscenes.js): „34' Müller – Tor zum 2:1" bzw. „61' Meier – große Chance (xG 0,31)".
export function clipText(s) {
  const who = `${s.minute}'${s.name ? ` ${s.name}` : ''}`;
  if (!s.goal) return tr(`${who} – große Chance (xG ${xgText(s.xg)})`, `${who} – big chance (xG ${xgText(s.xg)})`);
  const [a, b] = s.score;
  return s.ownGoal ? tr(`${who} – Eigentor zum ${a}:${b}`, `${who} – own goal, ${a}-${b}`) : tr(`${who} – Tor zum ${a}:${b}`, `${who} – goal, ${a}-${b}`);
}

// Einblendungen der Regie (sim/highlights.js): Schild „Wiederholung“ während der Zeitlupe (Tippen, Klick oder Taste überspringt sie),
// nach dem Abpfiff dasselbe Schild für die besten Szenen (Tippen: nächste Szene; Knopf oder Esc: zurück zum Kreisblatt) und für das
// Interview (render/interview.js: wer spricht, was er sagt; Tippen: nächster Satz),
// und die Tafel „Weiter zur nächsten Szene“, solange das Spiel ungesehen vorausrechnet. Spielstand und Uhr stehen darüber auf der
// Anzeigetafel des HUD – deshalb liegt die Tafel im Dokument vor dem HUD. onSkip(all): diese Szene oder alle überspringen.
export class SceneOverlay {
  constructor(hudRoot, onSkip) {
    this.ahead = Object.assign(document.createElement('div'), { id: 'ahead', hidden: true });
    this.ahead.innerHTML = `<div class="ahead-card" role="status"><b>${tr('Weiter zur nächsten Szene', 'On to the next scene')}</b><p></p><i aria-hidden="true"></i></div>`;
    hudRoot.before(this.ahead);
    this.text = this.ahead.querySelector('p');
    this.replay = Object.assign(document.createElement('div'), { id: 'replay', hidden: true });
    this.replay.innerHTML = `<div class="replay-card"><div role="status"><b></b><span hidden></span><small></small></div><button type="button" hidden></button></div>`;
    document.body.appendChild(this.replay);
    [this.title, this.caption, this.hint, this.all] = ['b', 'span', 'small', 'button'].map((x) => this.replay.querySelector(x));
    this.label(null);
    this.replay.addEventListener('click', (e) => onSkip(e.target === this.all));
    // Vor allen anderen Tasten-Handlern: Die Taste bricht nur die Wiederholung ab, sie ruft nichts rein und öffnet nichts.
    window.addEventListener(
      'keydown',
      (e) => {
        if (this.replay.hidden || e.ctrlKey || e.metaKey || e.altKey || /^F\d/.test(e.code)) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!e.repeat) onSkip(e.code === 'Escape');
      },
      true,
    );
  }

  // clip: { i, n, scene } – eine der besten Szenen; talk: { who, text } – Interview; beides null – Tor-Wiederholung im Spiel.
  label(clip, talk = null) {
    (this.clip = clip), (this.said = talk?.text);
    this.caption.hidden = this.all.hidden = !clip && !talk;
    this.caption.textContent = talk ? talk.text : clip ? clipText(clip.scene) : '';
    this.title.textContent = talk ? talk.who : clip ? tr(`Beste Szenen ${clip.i}/${clip.n}`, `Best scenes ${clip.i}/${clip.n}`) : tr('Wiederholung', 'Replay');
    this.all.textContent = talk ? tr('Zum Kreisblatt', 'On to the Gazette') : tr('Zum Kreisblatt', 'Back to the Gazette');
    const last = clip && clip.i === clip.n;
    this.hint.innerHTML = talk || (clip && !last) ? `${talk ? tr('Tippen: weiter', 'Tap: continue') : tr('Tippen: nächste Szene', 'Tap: next scene')}${kbdNote(tr(' (oder Taste)', ' (or press a key)'))}` : `${tr('Tippen zum Überspringen', 'Tap to skip')}${kbdNote(tr(' (oder Taste)', ' (or press a key)'))}`;
  }

  update({ replay = false, clip = null, talk = null, ahead = false, line = '' } = {}) {
    if (clip !== this.clip || talk?.text !== this.said) this.label(clip, talk);
    const card = replay || !!talk;
    if (this.replay.hidden === card) this.replay.hidden = !card;
    if (this.ahead.hidden === ahead) this.ahead.hidden = !ahead;
    if (ahead && this.text.textContent !== line) this.text.textContent = line;
  }
}
