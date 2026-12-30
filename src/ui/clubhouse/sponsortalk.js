// Sponsoren in der Kasse: das Gespräch (career/sponsortalk.js) und die Termine (career/sponsormeet.js). Methoden des Vereinsheims
// (this = Clubhouse).
import { tr } from '../../core/i18n.js';
import { bossOf, goalText, onTable, relLabel, SLOTS, sponsorColor, TERMS, TRAITS } from '../../career/sponsors.js';
import { newWish, WISHES, wishCost, wishLabel } from '../../career/sponsorwish.js';
import { argFacts, ARGS, argsFor, argue, cleanDeal, dealText, derbyBoard, favoursFor, openTalk, propose, rivals, signTalk, TALK, talkMood } from '../../career/sponsortalk.js';
import { canInvite, canVisit, freeSlots, hunt, invite, MEET, meetLeft, visit, waysFor } from '../../career/sponsormeet.js';
import { button, esc, segmented } from '../ds.js';
import { euro, hex } from './shared.js';

const same = (a, b) => ['weekly', 'term', 'bonus', 'wish', 'exclusive'].every((k) => a[k] === b[k]);
// Schrittweite beim Geld: etwa 5 % des ersten Angebots, auf glatte Beträge.
const stepOf = (o) => (o.weekly < 7 ? 0.2 : o.weekly < 20 ? 0.5 : Math.max(1, Math.round(o.weekly * 0.05)));
// Geduld als Punkte: volle und leere Kästchen.
const pips = (n, max) => `<span class="pips" role="img" aria-label="${n} ${tr('von', 'of')} ${max}">${Array.from({ length: max }, (_, k) => `<i${k < n ? ' class="on"' : ''}></i>`).join('')}</span>`;
const termWord = (t) => (t === 1 ? tr('1 Saison', '1 season') : tr(`${t} Saisons`, `${t} seasons`));

// Was eine Gegenleistung kostet: Geld und/oder ein Trainingsabend.
function priceOf(kind, cost) {
  const parts = [cost ? euro(cost) : '', WISHES[kind].evening ? tr('einen Trainingsabend', 'a training evening') : ''].filter(Boolean);
  return parts.length ? tr(`kostet ${parts.join(' und ')}`, `costs ${parts.join(' and ')}`) : tr('kostet nichts', 'costs nothing');
}
const outlook = (p) => (p >= 0.65 ? tr('gute Aussicht', 'good prospects') : p >= 0.4 ? tr('könnte klappen', 'might work') : tr('eher schwer', 'rather hard'));

export const sponsorTalkScreens = {
  // Welches Angebot gerade am Tisch sitzt (null = keins). Verschwindet es, ist das Gespräch vorbei.
  talkOffer() {
    const i = this.career.offers?.findIndex((o) => o.id === this.talkId) ?? -1;
    return TALK.on && onTable(this.career, this.career.offers?.[i]) ? i : null;
  },

  sponsorTalk(i) {
    const c = this.career;
    const o = c.offers[i];
    const t = openTalk(c, i);
    const d = (this.dealDraft ??= { ...t.offer });
    const changed = !same(d, t.offer);
    const open = !t.last && !t.agreed;
    const pct = Math.round((d.weekly / o.weekly - 1) * 100);
    const row = (label, value, down, up, note = '') => `<div class="deal-row"><span>${label}</span><div class="deal-step">${button('−', { action: 'deal', value: down, 'aria-label': tr('weniger', 'less') })}<b>${value}</b>${button('+', { action: 'deal', value: up, 'aria-label': tr('mehr', 'more') })}</div>${note ? `<small>${note}</small>` : ''}</div>`;
    const log = t.log.slice(-6).map((x) => `<div class="say ${x.who === 'you' ? 'you' : 'them'}${x.no ? ' no' : ''}">${esc(x.t)}</div>`).join('');
    const left = TALK.args - t.args.length;
    const args = open && left > 0 && t.tries === 0
      ? `<h5>${tr(`Den Verein vorstellen (noch ${left})`, `Present the club (${left} left)`)}</h5><div class="asks">${argsFor(o).filter((id) => !t.args.includes(id)).map((id) => `<button type="button" data-action="talkArg" data-value="${id}">${ARGS[id].label}<small>${argFacts(c, o, id).text}</small></button>`).join('')}</div>`
      : '';
    const favour = (k) => {
      const cost = wishCost({ kind: k }, d.weekly);
      const w = newWish(o, c.season, k);
      return `<button type="button" class="deal-favour" aria-pressed="${d.wish === k}" data-action="deal" data-value="wish:${k}">${wishLabel(w)}<small>${WISHES[k].kind === 'spiel' ? tr('müsst ihr auf dem Platz liefern', 'you have to deliver on the pitch') : priceOf(k, cost)}${k === favoursFor(c, o)[0] ? tr(' · sein Wunsch', ' · the sponsor\'s wish') : ''}</small></button>`;
    };
    const rival = rivals(c, o)[0];
    const derby = derbyBoard(c, o);
    const warn = [
      rival && tr(`${rival.name} ist aus derselben Branche und wird das nicht gern sehen.`, `${rival.name} is in the same trade and will not like it.`),
      derby && tr(`Wirbt auch bei ${derby}, eurem Rivalen. Die Fans werden murren.`, `Also advertises at ${derby}, your rivals. The fans will grumble.`),
    ].filter(Boolean).map((x) => `<p class="warn">${esc(x)}</p>`).join('');
    const form = open
      ? `<div class="deal">
          ${row(tr('Geld pro Spieltag', 'Money per matchday'), euro(d.weekly), 'weekly:-1', 'weekly:1', pct ? tr(`${pct > 0 ? '+' : ''}${pct} % zum ersten Angebot`, `${pct > 0 ? '+' : ''}${pct} % on the first offer`) : tr('wie das erste Angebot', 'as in the first offer'))}
          ${row(tr(`Bonus bei: ${goalText(o.goal)}`, `Bonus for: ${goalText(o.goal)}`), euro(d.bonus), 'bonus:-1', 'bonus:1')}
          <div class="deal-row"><span>${tr('Laufzeit', 'Length')}</span>${segmented('term', TERMS.map((x) => [`term:${x}`, termWord(x)]), `term:${d.term}`, { action: 'deal' })}</div>
          <div class="deal-row wide"><span>${tr('Was wir fest zusagen', 'What we firmly promise')}</span><div class="asks">${favoursFor(c, o).map(favour).join('')}
            <button type="button" class="deal-favour" aria-pressed="${d.exclusive}" data-action="deal" data-value="exclusive" ${rival ? 'disabled' : ''}>${tr('Konkurrenzschutz', 'Exclusivity')}<small>${rival ? tr(`geht nicht: ${rival.name} ist schon dabei`, `not possible: ${rival.name} is already on board`) : tr('kein zweiter Sponsor aus der Branche', 'no second sponsor from the same trade')}</small></button></div>
            ${d.wish ? `<small>${tr('Versprochen heißt versprochen: Klappt es bis Saisonende nicht, geht Geld zurück und die Laune sinkt.', 'A promise is a promise: if it is not delivered by the end of the season, money goes back and the mood drops.')}</small>` : ''}</div>
        </div>`
      : '';
    const risk = open && t.patience <= 1 ? `<p class="warn">${tr('Die Geduld ist fast aufgebraucht. Ein Vorschlag zu viel, und das Angebot kann weg sein.', 'Patience is nearly used up. One proposal too many and the offer may be gone.')}</p>` : '';
    return `<section class="hire sponsor-talk" data-testid="sponsor-talk">
      <div class="talk-head" style="--c:${hex(sponsorColor(o))}"><div><h4>${esc(o.name)}</h4><p class="t-2">${SLOTS[o.slot]} · ${esc(bossOf(o))}, ${TRAITS[o.trait]?.name ?? ''}${o.renew ? ` · ${relLabel(o.rel ?? 50)}` : ''}</p></div>
        <div class="talk-mood"><span>${tr('Geduld', 'Patience')} ${pips(Math.max(0, t.patience), t.max)}</span><small>${talkMood(o)}</small></div></div>
      ${warn}
      <div class="dialog" aria-live="polite">${log}</div>
      ${args}
      ${form}
      ${risk}
      <p class="t-2">${t.agreed ? tr('Abgemacht', 'Agreed') : tr('Auf dem Tisch', 'On the table')}: <b>${dealText(c, o, t.offer)}</b></p>
      <div class="actions">
        ${open && changed ? button(tr('Vorschlagen', 'Propose'), { kind: 'primary', action: 'talkPropose', 'data-testid': 'talk-propose' }) : ''}
        ${button(t.agreed ? tr('Unterschreiben', 'Sign') : tr('So unterschreiben', 'Sign as it stands'), { kind: open && changed ? '' : 'primary', action: 'talkSign', 'data-testid': 'talk-sign' })}
        ${button(tr('Später weiterreden', 'Talk later'), { action: 'talkBack' })}
      </div></section>`;
  },

  // Termine: selbst eine Firma ansprechen (Fläche wählen, dann den Weg).
  meetBlock() {
    const c = this.career;
    if (!MEET.on) return '';
    const left = meetLeft(c);
    const slots = freeSlots(c);
    const slot = slots.includes(this.meetSlot) ? this.meetSlot : slots[0];
    const when = c.round === 0 ? tr('vor dem ersten Spieltag', 'before the first matchday') : tr('diese Woche', 'this week');
    const head = `<h4>${tr('Termine', 'Appointments')}</h4><p class="t-2">${left ? tr(`Noch ${left} ${left === 1 ? 'Termin' : 'Termine'} ${when}: eine Firma ansprechen, einen Sponsor besuchen oder zum Heimspiel einladen.`, `${left} ${left === 1 ? 'appointment' : 'appointments'} left ${when}: approach a firm, visit a sponsor or invite one to a home game.`) : tr(`Keine Zeit mehr ${when}.`, `No time left ${when}.`)}</p>`;
    const body = !slots.length
      ? `<p class="empty">${tr('Alle Werbeflächen sind vergeben.', 'All advertising space is taken.')}</p>`
      : left
        ? `<p>${tr('Wofür sucht ihr?', 'What are you looking for?')}</p><div class="asks">${slots.map((s) => button(SLOTS[s], { kind: 'toggle', pressed: s === slot, action: 'meetSlot', value: s })).join('')}</div>
          <div class="asks ways">${waysFor(c, slot).map((w) => `<button type="button" data-action="meetHunt" data-value="${w.id}:${slot}">${esc(w.label)}<small>${esc(w.note)}</small><small>${outlook(w.p)}${w.cost ? ` · ${euro(w.cost)}` : ''}</small></button>`).join('')}</div>`
        : '';
    return `<section class="hire sponsor-talk meet" data-testid="sponsor-meet">${head}${body}</section>`;
  },
  // Knöpfe am laufenden Vertrag: Besuch und Einladung.
  meetButtons(s, i) {
    const c = this.career;
    if (!MEET.on) return '';
    return `${canVisit(c, s) ? `<button data-action="meetVisit" data-value="${i}">${tr('Besuchen (1 Termin)', 'Visit (1 appointment)')}</button>` : ''}${canInvite(c, s) ? `<button data-action="meetInvite" data-value="${i}">${tr('Zum Heimspiel einladen (1 Termin)', 'Invite to the home game (1 appointment)')}</button>` : ''}`;
  },
  meetAction(action, value) {
    const c = this.career;
    if (action === 'meetSlot') this.meetSlot = value;
    else if (action === 'meetVisit') visit(c, Number(value));
    else if (action === 'meetInvite') invite(c, Number(value));
    else if (hunt(c, ...value.split(':')) === 'nocash') c.sponsorNote = tr('Zu wenig in der Kasse für eine Runde.', 'Not enough in the kitty for a round.');
  },

  talkAction(action, value) {
    const c = this.career;
    if (action === 'talkOpen') {
      this.talkId = value;
      this.dealDraft = null;
      return;
    }
    if (action === 'talkQuick') { // aus der Liste: unterschreiben, was gerade auf dem Tisch liegt
      const k = c.offers.findIndex((x) => x.id === value);
      if (openTalk(c, k)) signTalk(c, k);
      return;
    }
    const i = this.talkOffer();
    const o = c.offers[i];
    if (action === 'talkBack' || !o) this.talkId = null;
    else if (action === 'talkArg') argue(c, i, value);
    else if (action === 'talkPropose') {
      const r = propose(c, i, this.dealDraft);
      this.dealDraft = null;
      if (r === 'gone') this.talkId = null;
    } else if (action === 'talkSign') {
      if (signTalk(c, i)) this.talkId = null;
    } else if (action === 'deal') {
      const d = this.dealDraft ?? { ...o.talk.offer };
      const [k, v] = value.split(':');
      if (k === 'weekly') d.weekly = Math.round((d.weekly + Number(v) * stepOf(o)) * 10) / 10;
      else if (k === 'bonus') d.bonus += Number(v) * Math.max(10, Math.round(o.bonus / 40) * 10);
      else if (k === 'term') d.term = Number(v);
      else if (k === 'wish') d.wish = d.wish === v ? null : v;
      else if (k === 'exclusive') d.exclusive = !d.exclusive;
      this.dealDraft = cleanDeal(c, o, d);
    }
  },
};
