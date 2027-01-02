// Zukunftsplan (career/futureplan.js) und Beraterteam (career/experts.js) des Präsidenten, ROADMAP 86 d und e.
// Methoden des Vereinsheims (this = Clubhouse), Aktionen laufen über deskAction (clubhouse/desk.js).
import { tr } from '../../core/i18n.js';
import { AREAS } from '../../career/deskmatters.js';
import { deskOn } from '../../career/desk.js';
import { advise, appointExpert, candidateFor, delegate, dismissExpert, EXPERTS, experts, fee, freeSeat, restOf, seats } from '../../career/experts.js';
import { PLAN, planNeed, planOf, planYear, VISIONS } from '../../career/futureplan.js';
import { button, esc, segmented } from '../ds.js';
import { euro } from './shared.js';

const pick = (label, note, value, pressed) => `<button type="button" class="pick" aria-pressed="${pressed}" data-action="deskAgenda" data-value="${value}">${label}<small>${note}</small></button>`;

export const expertScreens = {
  // Tagesordnungspunkt der Mitgliederversammlung.
  planAgenda(d) {
    const c = this.career;
    if (!deskOn(c, 'plan')) return '';
    const p = planOf(c);
    if (p) return `<div class="deal-row wide"><span>5. ${tr('Zukunftsplan', 'Plan for the future')}</span><p>${tr(`„${VISIONS[p.id].name}“, Jahr ${planYear(c)} von ${p.years}. Der Plan läuft weiter.`, `"${VISIONS[p.id].name}", year ${planYear(c)} of ${p.years}. The plan continues.`)}</p></div>`;
    return `<div class="deal-row wide"><span>5. ${tr('Zukunftsplan', 'Plan for the future')}<small>${tr('Ein Leitbild für mehrere Jahre. Jede Saison ist eine Etappe.', 'A mission for several years. Each season is a stage.')}</small></span>
      <div class="asks">${Object.entries(VISIONS).map(([id, v]) => pick(v.name, `${v.goal(c)}<br>${v.note}`, `plan:${id}`, d.plan === id)).join('')}</div></div>
      ${d.plan ? `<div class="deal-row"><span>${tr('Laufzeit', 'Duration')}<small>${tr(`${planNeed(Number(d.years))} von ${d.years} Etappen müssen gelingen`, `${planNeed(Number(d.years))} of ${d.years} stages must succeed`)}</small></span>${segmented('years', PLAN.years.map((y) => [`years:${y}`, `${y} ${tr('Jahre', 'years')}`]), `years:${d.years}`, { action: 'deskAgenda' })}</div>` : ''}`;
  },

  planCard() {
    const c = this.career;
    const p = planOf(c);
    if (!p) return '';
    const v = VISIONS[p.id];
    const marks = Array.from({ length: p.years }, (_, k) => `<i class="${p.steps[k] === undefined ? (k === p.steps.length ? 'now' : '') : p.steps[k] ? 'ok' : 'miss'}"></i>`).join('');
    const done = p.steps.filter(Boolean).length;
    return `<section class="hire desk" data-testid="plan" data-part="plan"><h4>${tr('Zukunftsplan', 'Plan for the future')} <span class="desk-time">${tr(`Jahr ${planYear(c)} von ${p.years}`, `Year ${planYear(c)} of ${p.years}`)}</span></h4>
      <p><b>${v.name}</b>: ${v.goal(c)}.</p><p class="plan-steps" role="img" aria-label="${tr(`${done} von ${p.years} Etappen geschafft`, `${done} of ${p.years} stages completed`)}">${marks}</p>
      <p class="t-2">${tr(`${done} geschafft, ${planNeed(p.years)} werden gebraucht.`, `${done} completed, ${planNeed(p.years)} needed.`)} ${v.note}.</p></section>`;
  },

  expertCard() {
    const c = this.career;
    if (!deskOn(c, 'experts')) return '';
    const team = experts(c);
    const cost = fee(c);
    const rows = Object.entries(EXPERTS).map(([id, e]) => {
      const x = team[id];
      const rest = restOf(c, id);
      const note = x ? (rest ? tr(`kann in ${rest} ${rest === 1 ? 'Woche' : 'Wochen'} wieder etwas übernehmen`, `can take something on again in ${rest} ${rest === 1 ? 'week' : 'weeks'}`) : tr('kann ein Anliegen übernehmen', 'can take on a matter')) : `${tr('Gebiet', 'Area')}: ${AREAS[e.area]}`;
      return `<div class="deal-row"><span>${e.name}: <b>${esc(x?.name ?? candidateFor(c, id))}</b><small>${note}</small></span>${button(x ? tr('Verabschieden', 'Let go') : tr('Berufen', 'Appoint'), { action: 'deskExpert', value: id, disabled: !x && !freeSeat(c) })}</div>`;
    }).join('');
    return `<section class="hire desk" data-testid="experts"><h4>${tr('Beraterteam', 'Advisers')} <span class="desk-time">${Object.keys(team).length} ${tr('von', 'of')} ${seats(c)}</span></h4>
      <p class="t-2">${tr('Sie zeigen dir, was bei einem Anliegen herauskommen kann, und übernehmen ab und zu eins.', 'They show you what may come of a matter and take one on now and then.')} ${cost ? tr(`Honorar: ${euro(cost)} je Kopf und Woche.`, `Fee: ${euro(cost)} per person and week.`) : tr('Alle arbeiten ehrenamtlich.', 'They are all volunteers.')}</p><div class="deal">${rows}</div></section>`;
  },

  // Zeile über den Antworten eines Anliegens: Gutachten holen, abgeben.
  expertRow(id, it, i, lend, left) {
    const c = this.career;
    const name = experts(c)[id].name;
    return `<div class="actions">${it.advice ? '' : button(tr(`${esc(name)} fragen`, `Ask ${esc(name)}`), { action: 'deskAdvice', value: i })}${restOf(c, id) || !left ? '' : button(tr('An das Team abgeben', 'Hand to the team'), { action: 'deskTeam', value: i, pressed: lend })}</div>${lend ? `<p class="t-2">${tr(`${esc(name)} kümmert sich darum, dein Abend bleibt frei. Was soll geschehen?`, `${esc(name)} will see to it and your evening stays free. What should be done?`)}</p>` : ''}`;
  },
  // Gutachten zu einer Antwort: „6 von 10: Kasse −20 €, Nachbarn freundlicher“.
  adviceText(it, k) {
    const a = it.advice?.[k];
    if (!a) return '';
    const text = (x) => x.chips.map((e) => esc(e.text)).join(', ') || tr('keine Folgen', 'no consequences');
    return a.map((x) => (a.length > 1 ? `${tr(`${x.p} von 10`, `${x.p} in 10`)}: ${text(x)}` : text(x))).join('<br>');
  },

  // Liefert true, wenn die Aktion hierher gehört.
  expertAction(action, value) {
    const c = this.career;
    if (action === 'deskExpert') experts(c)[value] ? dismissExpert(c, value) : appointExpert(c, value);
    else if (action === 'deskAdvice') advise(c, Number(value));
    else if (action === 'deskLend') delegate(c, ...value.split(':').map(Number));
    else return action === 'deskTeam';
    return true;
  },
};
