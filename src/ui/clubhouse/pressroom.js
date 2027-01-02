// Presserunde des Präsidenten (career/pressroom.js, ROADMAP 89 b): wer fragt, zwei Fragen mit Antworten, die Schlagzeile und was noch versprochen ist.
// Methoden des Vereinsheims (this = Clubhouse), Aktionen laufen über deskAction (clubhouse/desk.js).
import { tr } from '../../core/i18n.js';
import { effectChips } from '../../career/consequences.js';
import { deskOn, eveningsLeft } from '../../career/desk.js';
import { answer, answersOf, decline, mediumOf, presse, pressNow, pressOpen, questionText, relLabel, relOf } from '../../career/pressroom.js';
import { button, chip, esc, sign } from '../ds.js';
import { portraitSVG } from '../portrait.js';

const COLOR = '#d8d2c0';
const quote = (t) => tr(`„${esc(t)}“`, `"${esc(t)}"`);
const clip = (name, text) => `<blockquote class="press-clip"><small>${esc(name)}</small>${esc(text)}</blockquote>`;

export const pressScreens = {
  pressCount() {
    return pressOpen(this.career) && eveningsLeft(this.career) ? 1 : 0;
  },

  pressCard() {
    const c = this.career;
    if (!deskOn(c, 'press')) return '';
    const n = pressNow(c);
    const d = presse(c);
    const words = d.words.map((w) => `<li>${mediumOf(w.medium).name}: ${quote(w.say)}</li>`).join('');
    const promised = words ? `<p class="t-2">${tr('Daran wirst du gemessen', 'You will be held to this')}:</p><ul class="plain" data-testid="press-words">${words}</ul>` : '';
    const last = !n && d.log[0] ? clip(mediumOf(d.log[0].medium).name, d.log[0].text) : '';
    if (!n) return words || last ? `<section class="hire desk" data-testid="press" data-part="press"><h4>${tr('Presse', 'Press')}</h4>${last}${promised}</section>` : '';
    const m = mediumOf(n.medium);
    const who = m.people[n.who] ?? m.people[0];
    const begun = n.qs.some((q) => q.pick !== null);
    const free = begun || eveningsLeft(c) > 0;
    const qs = n.qs.map((q, i) => {
      const head = `<p>${esc(questionText(c, q))}</p>`;
      if (q.pick !== null) return `${head}<p class="reply ok">${sign('arrow', '➜')} ${quote(answersOf(q)[q.pick].say)}</p>${effectChips(q.effects)}`;
      if (n.head) return '';
      return `${head}<div class="asks">${answersOf(q).map((a, k) => `<button type="button" data-action="deskPress" data-value="${i}:${k}" ${free ? '' : 'disabled'}>${quote(a.say)}</button>`).join('')}</div>`;
    }).join('');
    const foot = n.head ? `${clip(m.name, n.head.text)}${effectChips(n.after ?? [])}`
      : begun ? '' : `<div class="actions">${button(tr('Kein Kommentar', 'No comment'), { action: 'deskPress', value: 'no' })}</div>`;
    return `<section class="hire desk" data-testid="press" data-part="press"><h4>${tr('Presse', 'Press')}</h4>
      <p class="t-2">${tr('Ein Gespräch kostet einen Abend. Gedruckt wird eine deiner beiden Antworten.', 'A talk takes an evening. One of your two answers will be printed.')}</p>
      <article class="matter" style="--c:${COLOR}"><header>${portraitSVG(who.look, { size: 48, shirt: m.suit[n.who % m.suit.length], label: who.name })}<h5>${esc(who.name)}, ${esc(m.name)}</h5>${chip(`${tr('Verhältnis', 'Relationship')}: ${relLabel(relOf(c, m.id))}`, { plain: true })}</header>${qs}${foot}</article>${promised}</section>`;
  },

  pressAction(value) {
    const [i, k] = value.split(':').map(Number);
    return value === 'no' ? decline(this.career) : answer(this.career, i, k);
  },
};
