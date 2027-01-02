// Trainingslager und Werbereise im Vereinsheim (ROADMAP 92). Methoden des Vereinsheims (this = Clubhouse); die Regeln stehen in career/camps.js.
import { num, tr } from '../../core/i18n.js';
import { button, esc, segmented } from '../ds.js';
import { campCost, campDue, campOf, CAMPS, clubPays, coachFocus, coachSays, fame100, fameOf, FOCUS, goOnTour, holdCamp, legsLeft, REGIONS, SITES, sitesFor, TOUR, tourDue, tourEffect, tourOf, tourOffer } from '../../career/camps.js';
import { friendlyClub, friendlyGames, youngText } from '../../career/friendlies.js';
import { isPresident } from '../../career/personal.js';
import { euro, shareChooser } from './shared.js';

const fameText = (v) => (v < 0.2 ? tr('kaum bekannt', 'hardly known') : v < 0.5 ? tr('bekannt', 'well known') : tr('sehr beliebt', 'very popular'));

// Was ein Lager bringt, vor dem Buchen: Ausdauer in Punkten, geübte Wochen, neue Freundschaften.
const campGain = (f, s) => {
  const up = Math.round(f.legs * s.good * 100), w = f.weeks * s.good, n = f.friends;
  return tr(`Ausdauer +${up}, Spielidee wie ${w === 1 ? 'eine Trainingswoche' : `${String(w).replace('.', ',')} Trainingswochen`}, ${n === 1 ? 'eine neue Freundschaft' : `${n} neue Freundschaften`}`,
    `Stamina +${up}, style of play like ${w === 1 ? 'one week' : `${w} weeks`} of training, ${n === 1 ? 'one new friendship' : `${n} new friendships`}`);
};

export const campScreens = {
  // Auswahl für Sommer oder Winter: Schwerpunkt, dann Ort.
  campChoice(when) {
    const c = this.career, pro = clubPays(c), byCoach = isPresident(c) && c.hired;
    const focus = byCoach ? coachFocus(c) : (this.campFocus ??= 'kondition');
    const plain = sitesFor(c, when).every((id) => SITES[id].flat); // nur der Baggersee: kein Schwerpunkt, kein Zuschuss
    const pick = plain ? '' : byCoach
      ? `<p class="t-2">${tr(`Den Schwerpunkt legt ${esc(c.hired.name)} fest: <b>${FOCUS[focus].name}</b>. ${FOCUS[focus].text}`, `${esc(c.hired.name)} sets the focus: <b>${FOCUS[focus].name}</b>. ${FOCUS[focus].text}`)}</p>`
      : `<small>${tr('Schwerpunkt', 'Focus')}</small> ${segmented('lagerFocus', Object.entries(FOCUS).map(([id, f]) => [id, f.name]), focus, { action: 'lagerFocus' })}<p class="t-2">${FOCUS[focus].text}</p>`;
    const sites = sitesFor(c, when).map((id) => {
      const s = SITES[id], k = campCost(c, id);
      const money = s.flat ? tr(`Verein zahlt ${euro(k.club)}`, `Club pays ${euro(k.club)}`)
        : pro ? tr(`Verein zahlt ${euro(k.club)} für ${k.players} Spieler und ${k.staff} Leute im Stab`, `Club pays ${euro(k.club)} for ${k.players} players and ${k.staff} staff`)
        : tr(`${euro(k.per)} je Person · Verein zahlt ${euro(k.club)}, jeder Mitfahrer ${euro(k.own)} · ${k.people} von ${k.players} dabei`, `${euro(k.per)} per person · club pays ${euro(k.club)}, each player ${euro(k.own)} · ${k.people} of ${k.players} going`);
      return `<button class="successor" data-action="lagerGo" data-value="${id}" ${c.cash < k.club ? 'disabled' : ''}><b>${s.name}</b><small>${s.text}</small>${s.good ? `<small>${campGain(FOCUS[focus], s)}</small>` : ''}<small>${money}</small></button>`;
    }).join('');
    return `${pick}${pro || plain ? '' : shareChooser(c)}${sites}`;
  },

  // Startseite vor dem ersten Spieltag: zugeklappt wie die Testspiele.
  campCard() {
    const c = this.career;
    if (!CAMPS.on || c.round !== 0) return '';
    const done = campOf(c, 'sommer'), due = campDue(c, 'sommer');
    const camp = done || due ? `<details class="fac-group camps" data-testid="camp" data-keep="camp"${this.keepOpen?.camp ? ' open' : ''}><summary>${tr('Trainingslager', 'Training camp')} <small>${done ? SITES[done.site].name : tr('noch nichts gebucht', 'nothing booked yet')}</small></summary>
      ${done ? `<p class="reply ok">${esc(done.text)}</p>${legsLeft(c) ? `<p class="t-2">${tr(`Davon ist im Schnitt des Kaders gerade Ausdauer +${legsLeft(c)} übrig.`, `Across the squad, stamina +${legsLeft(c)} of that is left right now.`)}</p>` : ''}` : this.campChoice('sommer')}</details>` : '';
    return this.tourCard() + camp;
  },

  // Winterpause: statt des Hallenturniers in die Sonne.
  campWinter() {
    if (!campDue(this.career, 'winter')) return '';
    return `<details class="fac-group camps" data-testid="camp-winter" data-keep="campWinter"${this.keepOpen?.campWinter ? ' open' : ''}><summary>${tr('Oder ins Trainingslager', 'Or off to a training camp')} <small>${tr('statt des Hallenturniers', 'instead of the indoor tournament')}</small></summary>${this.campChoice('winter')}</details>`;
  },

  // Werbereise der 1. Liga: Ziel und Dauer, danach die Spiele.
  tourCard() {
    const c = this.career, t = tourOf(c);
    if (!t && !tourDue(c)) return '';
    const region = t?.region ?? (this.tourRegion ??= 'asien'), r = REGIONS[region];
    const wrap = (note, body) => `<details class="fac-group camps" data-testid="tour" data-keep="tour"${this.keepOpen?.tour ? ' open' : ''}><summary>${tr('Werbereise', 'Promotional tour')} <small>${note}</small></summary>${body}</details>`;
    if (t) {
      const games = friendlyGames(c).map((g, n) => [g, n]).filter(([g]) => g.tour);
      const rows = games.map(([g, n]) => `<li><b>${esc(g.name)}</b>${g.result ? `: <b>${g.result.home}:${g.result.away}</b>${g.young?.length ? ` <small>${esc(g.young.map(youngText).join(', '))}</small>` : ''}` : friendlyClub(c, g) ? `<div class="ui-row">${button(tr('Anpfiff', 'Kick-off'), { action: 'onFriendly', value: n })}${button(tr('Liveticker', 'Live ticker'), { action: 'onFriendlyTicker', value: n })}</div>` : ''}</li>`);
      return wrap(r.name, `<p class="t-2">${tr(`${t.days} Tage ${r.to}. Übrig bleiben ${euro(t.net)}. Eure Bekanntheit dort steigt von ${t.fame[0]} auf ${t.fame[1]} von 100, Fanartikel nach Übersee bringen jetzt ${euro(t.sold[1])} je Spieltag (vorher ${euro(t.sold[0])}). Die Spiele bringen kein Geld mehr und üben nichts ein.`, `${t.days} days ${r.to}. That leaves ${euro(t.net)}. Your fame there rises from ${t.fame[0]} to ${t.fame[1]} out of 100, and overseas merchandise now brings in ${euro(t.sold[1])} per matchday (was ${euro(t.sold[0])}). The games bring no more money and do not count as training.`)}</p><ul class="plain">${rows.join('')}</ul>`);
    }
    const trips = Object.keys(TOUR.days).map((days) => {
      const o = tourOffer(c, region, days), up = tourEffect(c, region, days), says = coachSays(c, region, Number(days));
      return `<button class="successor" data-action="lagerTour" data-value="${days}"><b>${tr(`${days} Tage, ${o.games} Spiele`, `${days} days, ${o.games} games`)}</b><small>${tr(`Einnahmen ${euro(o.income)}, Kosten ${euro(o.cost)}, bleiben ${euro(o.net)}`, `Income ${euro(o.income)}, costs ${euro(o.cost)}, leaves ${euro(o.net)}`)}</small><small>${tr(`Bekanntheit dort +${up.fame[1] - up.fame[0]}, Fanartikel +${euro(up.sold[1] - up.sold[0])} je Spieltag`, `Fame there +${up.fame[1] - up.fame[0]}, merchandise +${euro(up.sold[1] - up.sold[0])} per matchday`)}</small>${says ? `<small>${esc(c.hired.name)}: ${says}</small>` : ''}</button>`;
    }).join('');
    const far = r.zone ? tr(`${r.hours} Stunden Flug, ${r.zone} Stunden Zeitunterschied.`, `A ${r.hours}-hour flight, ${r.zone} hours of time difference.`) : tr(`${r.hours} Stunden Flug, kein Zeitunterschied.`, `An ${r.hours}-hour flight, no time difference.`);
    return wrap(tr('noch nichts gebucht', 'nothing booked yet'), `<p class="t-2">${tr('Testspiele vor vollen Stadien, Termine mit Sponsoren, Trikots verkaufen. Der Verein wird dort bekannter und verkauft das ganze Jahr über mehr Fanartikel; ohne neue Reise lässt das nach. Dafür starten die Spieler müder in die Saison, und nach zwölf Tagen ist für ein Trainingslager keine Zeit mehr.', 'Friendlies in packed stadiums, sponsor events, selling shirts. Your name grows there and you sell more merchandise all year round; without another tour that fades. In return the players start the season more tired, and after twelve days there is no time left for a training camp.')}</p>
      ${segmented('lagerRegion', Object.entries(REGIONS).map(([id, x]) => [id, x.name]), region, { action: 'lagerRegion' })}
      <p class="t-2">${far} ${tr(`Euer Verein ist dort ${fameText(fameOf(c, region))} (${fame100(c, region)} von 100).`, `Your club is ${fameText(fameOf(c, region))} there (${fame100(c, region)} out of 100).`)}</p>${trips}`);
  },

  lagerAction(action, value) {
    const c = this.career;
    if (action === 'lagerFocus') this.campFocus = value;
    else if (action === 'lagerRegion') this.tourRegion = value;
    else if (action === 'lagerGo') holdCamp(c, value, this.campFocus);
    else if (action === 'lagerTour') goOnTour(c, this.tourRegion ?? 'asien', Number(value));
    this.h.onChange();
  },
};
