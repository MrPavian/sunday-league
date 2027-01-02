// Feste Runden des Präsidenten (career/councils.js, ROADMAP 86): was diese Woche tagt, die Sicherheitsrunde und der Kalender.
// Methoden des Vereinsheims (this = Clubhouse), Aktionen laufen über deskAction (clubhouse/desk.js).
import { tr } from '../../core/i18n.js';
import { posName, weakSpot } from '../../career/coachtalk.js';
import { effectChips } from '../../career/consequences.js';
import { CIRCLES, COUNCIL, councilEvery, councilIn, councilLabel, councils, councilTrust, dueCouncils, guardOf, guardOptions, holdCouncil, holdGuard, holdSearch, motionsOf, searchCost, searchOf, setEvery } from '../../career/councils.js';
import { deskOn, eveningsLeft } from '../../career/desk.js';
import { button, chip, esc, segmented, sign } from '../ds.js';
import { euro } from './shared.js';

const EVERY = { 0: tr('nie', 'never'), 6: tr('selten', 'rarely'), 3: tr('oft', 'often') };
const LIKE = { 1: tr('kommt gut an', 'goes down well'), 0: '', '-1': tr('umstritten', 'controversial') };
const choice = (label, notes, action, value, off) => `<button type="button" data-action="${action}" data-value="${value}" ${off ? 'disabled' : ''}>${label}${notes.length ? `<small>${notes.join(' · ')}</small>` : ''}</button>`;
const cap = (t) => t[0].toUpperCase() + t.slice(1);
const inWeeks = (n) => (n === null ? tr('nächste Saison', 'next season') : n === 0 ? tr('diese Woche', 'this week') : n === 1 ? tr('nächste Woche', 'next week') : tr(`in ${n} Wochen`, `in ${n} weeks`));

export const councilScreens = {
  // Runden, die jetzt auf den Präsidenten warten (für Zähler und Hinweis).
  councilCount() {
    const c = this.career;
    if (!deskOn(c, 'council') || !eveningsLeft(c)) return 0;
    return dueCouncils(c).length + (guardOf(c) && !guardOf(c).pick ? 1 : 0);
  },

  // part: 'week' = nur was diese Woche tagt, 'rhythm' = nur der Kalender (Seite „Du“ in Unterseiten), sonst alles in einer Karte
  councilCards(part) {
    const c = this.career;
    if (!deskOn(c, 'council')) return '';
    const left = eveningsLeft(c);
    const card = (color, title, tag, body, id) => `<article class="matter" style="--c:${color}" data-testid="council-${id}"><header>${chip(tag, { color })}<h5>${title}</h5></header>${body}</article>`;
    const people = (list) => `<ul class="plain">${list.map(([who, what]) => `<li><b>${esc(who)}</b>: ${esc(what)}</li>`).join('')}</ul>`;
    const due = dueCouncils(c).map((id) => {
      const d = CIRCLES[id];
      const o = councils(c).open[id];
      const m = o && d.motions[o.motion];
      const old = m ? `<p>${tr('Beschlossen war', 'Resolved last time')}: <b>${m.label}</b></p>` : '';
      const asks = d.form ? this.searchForm(left) : `<div class="asks">${motionsOf(c, id).map((x) => choice(x.label, [x.goal && `${tr('Ziel', 'Target')}: ${x.goal}`, x.cost && `${tr('kostet', 'costs')} ${euro(x.cost)}`, LIKE[x.like]].filter(Boolean), 'deskCouncil', `${id}:${x.id}`, x.off || !left)).join('')}</div>`;
      return card(d.color, d.name, tr('tagt diese Woche', 'meets this week'), people(d.report(c)) + old + asks, id);
    }).join('');
    const g = guardOf(c);
    const guard = !g ? '' : card('#d9584f', tr('Sicherheitsrunde vor dem Heimspiel', 'Security meeting before the home game'), tr('großes Spiel', 'big match'),
      `<p>${tr('Stadt, Ordnungsamt, Polizei, Feuerwehr und Ordnerdienst sitzen am Tisch. Viele Gäste sind angekündigt.', 'Town, public order office, police, fire service and stewards are at the table. Many away fans are expected.')}</p>${g.pick
        ? `<p class="reply ok">${sign('arrow', '➜')} ${guardOptions(c).find((x) => x.id === g.pick).label}</p>`
        : `<div class="asks">${guardOptions(c).map((x) => choice(x.label, [x.cost && `${tr('kostet', 'costs')} ${euro(x.cost)}`, x.note].filter(Boolean), 'deskGuard', x.id, x.off)).join('')}</div>`}`, 'guard');
    const s = councils(c);
    const now = Object.keys(CIRCLES).map((id) => [id, s.log[id]]).filter(([, e]) => e && e.season === c.season && e.round === c.round)
      .map(([id, e]) => `<p class="${e.away ? 'warn' : 'reply ok'}">${CIRCLES[id].name}: ${e.away ? `${tr('Ohne dich getagt.', 'Met without you.')} ` : ''}${e.lines.map(esc).join(' ')}</p>${effectChips(e.effects)}`).join('');
    const rows = Object.entries(CIRCLES).map(([id, d]) => {
      const o = s.open[id];
      const every = councilEvery(c, id);
      const note = !d.needs(c) ? tr('zurzeit niemand da', 'nobody there at the moment') : every ? inWeeks(councilIn(c, id)) : tr('tagt nicht', 'does not meet');
      return `<div class="deal-row"><span>${d.name}<small>${tr('Verhältnis', 'Relationship')}: ${councilLabel(councilTrust(c, id))} · ${note}${o ? ` · ${tr('offen', 'open')}: ${d.motions[o.motion].label}` : ''}</small><small>${d.gives}</small></span>${segmented(id, COUNCIL.steps.map((v) => [`${id}:${v}`, EVERY[v]]), `${id}:${every}`, { action: 'deskEvery' })}</div>`;
    }).join('');
    if (part === 'rhythm') return this.deskFold('rhythm', tr('Wie oft die Runden tagen', 'How often the groups meet'), `<div class="deal">${rows}</div>`);
    const search = searchOf(c);
    if (part && !now && !guard && !due && !search) return '';
    return `<section class="hire desk" data-testid="councils" data-part="councils"><h4>${part ? tr('Runden', 'Meetings') : tr('Feste Runden', 'Regular meetings')}</h4>
      <p class="t-2">${tr('Jede Runde kostet einen Abend. Was beschlossen wird, prüft sie beim nächsten Mal. Wer fehlt, für den entscheiden die anderen.', 'Each meeting takes an evening. Whatever is decided is checked next time. If you are missing, the others decide for you.')}</p>
      ${now}${guard}${due}${part ? '' : `<div class="deal">${rows}</div>`}
      ${search ? `<p class="t-2">${tr('Suchauftrag', 'Search order')}: ${posName(search.pos)}, ${search.by === 'coach' ? tr('der Trainer entscheidet', 'the manager decides') : tr('du entscheidest', 'you decide')}. ${tr('Bisher gefunden', 'Found so far')}: ${search.found}</p>` : ''}</section>`;
  },

  searchForm(left) {
    const c = this.career;
    const d = (this.searchDraft ??= { pos: weakSpot(c), effort: '1', by: c.hired ? 'coach' : 'me' });
    if (searchCost(c, 1) > c.cash) d.effort = '0';
    const row = (label, key, list) => `<div class="deal-row"><span>${label}</span>${segmented(key, list.map(([v, t]) => [`${key}:${v}`, t]), `${key}:${d[key]}`, { action: 'deskSearch' })}</div>`;
    return `<div class="deal">
      <div class="deal-row wide"><span>${tr('Wen suchen wir?', 'Who are we looking for?')}</span><div class="asks">${['gk', 'def', 'mid', 'fwd'].map((p) => `<button type="button" class="pick" aria-pressed="${d.pos === p}" data-action="deskSearch" data-value="pos:${p}">${cap(posName(p))}</button>`).join('')}</div></div>
      ${row(tr('Aufwand', 'Effort'), 'effort', [['0', tr('nebenbei', 'on the side')], ['1', `${tr('gründlich', 'thorough')} (${euro(searchCost(c, 1))})`]])}
      ${c.hired ? row(tr('Wer entscheidet?', 'Who decides?'), 'by', [['coach', tr('der Trainer', 'the manager')], ['me', tr('ich', 'me')]]) : ''}
      <div class="actions">${button(tr('Suche beauftragen', 'Order the search'), { kind: 'primary', action: 'deskSearch', value: 'go', disabled: !left || (d.effort === '1' && searchCost(c, 1) > c.cash) })}</div></div>`;
  },

  councilAction(action, value) {
    const c = this.career;
    const [a, b] = value.split(':');
    if (action === 'deskCouncil') holdCouncil(c, a, b);
    else if (action === 'deskGuard') holdGuard(c, a);
    else if (action === 'deskEvery') setEvery(c, a, Number(b));
    else if (action === 'deskSearch' && a === 'go') {
      if (holdSearch(c, { ...this.searchDraft, effort: Number(this.searchDraft.effort) })) this.searchDraft = null;
    } else if (action === 'deskSearch') this.searchDraft[a] = b;
  },
};
