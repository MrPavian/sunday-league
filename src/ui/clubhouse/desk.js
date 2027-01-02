// Der Arbeitsplatz des Präsidenten (ROADMAP 84): Schreibtisch (career/desk.js), Haushaltsplan (clubbudget.js), Gespräch mit dem Trainer
// (coachtalk.js), Mitgliederversammlung (assembly.js), Gäste auf der Tribüne (stand.js); Runden in councils.js, Plan und Beraterteam in
// experts.js. Methoden des Vereinsheims (this = Clubhouse).
import { tr } from '../../core/i18n.js';
import { assembly, assemblyDue, candidates, holdAssembly, mood, OATHS, oathsFor, officeIds, OFFICES, officeOf } from '../../career/assembly.js';
import { pastOf } from '../../career/known.js';
import { cabinet, cabinetOn, friendFor, helper, lookOf, loyalWord, MANNERS, remarks, WANTS } from '../../career/cabinet.js';
import { aftermath, campaign, campaigning, campaignLeft, campaignStep, CAMPS, camps, election, electionDue, electionOn, rivalOf, forecast as poll, settleRival } from '../../career/election.js';
import { firedState } from '../../career/pressure.js';
import { standing, standingOn, standingWord, TRAITS } from '../../career/standing.js';
import { canPlan, forecast, LEVELS, POTS, potsOf, setPot, weekCost } from '../../career/clubbudget.js';
import { answerCoach, canTalk, coachTalk, contractEnd, demand, talkCoach, TOPICS, topicsFor } from '../../career/coachtalk.js';
import { again, DESK, desk, deskOn, eveningsLeft, openItems, openTales, optionsOf, settle } from '../../career/desk.js';
import { openChains } from '../../career/due.js';
import { AREAS, MATTERS } from '../../career/deskmatters.js';
import { expertFor, restOf } from '../../career/experts.js';
import { FEE_NAMES, feeDelta } from '../../career/clublife.js';
import { happyLabel } from '../../career/president.js';
import { privat } from '../../career/privat.js';
import { situation } from '../../career/situation.js';
import { canSeat, guestName, GUESTS, guestsFor, seat, standOf } from '../../career/stand.js';
import { button, chip, esc, segmented, sign, tabs as uiTabs } from '../ds.js';
import { effectChips } from '../../career/consequences.js';
import { councilScreens } from './councils.js';
import { expertScreens } from './experts.js';
import { pressScreens } from './pressroom.js';
import { portraitSVG } from '../portrait.js';
import { euro } from './shared.js';

const AREA_COLOR = { platz: '#5cc46a', jugend: '#5aa9e6', nachbarn: '#e0b020', verband: '#b48be0', kabine: '#e07a4f' };
const pips = (n, max) => `<span class="pips" role="img" aria-label="${n} ${tr('von', 'of')} ${max}">${Array.from({ length: max }, (_, k) => `<i${k < n ? ' class="on"' : ''}></i>`).join('')}</span>`;
const choice = (label, note, action, value, { off = false, pressed } = {}) => `<button type="button" data-action="${action}" data-value="${value}" ${off ? 'disabled' : ''}${pressed === undefined ? '' : ` class="pick" aria-pressed="${pressed}"`}>${label}${note ? `<small>${note}</small>` : ''}</button>`;
const LAGE = { '!': tr('droht', 'threat'), '•': tr('zu entscheiden', 'to decide'), '~': tr('läuft', 'in progress'), '↺': tr('wirkt nach', 'still has an effect') };
const evenings = (n) => tr(`${n} ${n === 1 ? 'Abend' : 'Abende'}`, `${n} ${n === 1 ? 'evening' : 'evenings'}`);

export const deskScreens = {
  ...councilScreens,
  ...expertScreens,
  ...pressScreens,
  // Die Lage (career/situation.js): jede Zeile führt dorthin, wo man etwas tun kann.
  situationRows(most = Infinity) {
    return situation(this.career).slice(0, most).map((l) => `<button type="button" class="lage" data-action="tab" data-value="${l.tab}"${l.part ? ` data-part="${l.part}"` : ''}><i role="img" aria-label="${LAGE[l.sign]}">${l.sign}</i><span>${esc(l.text)}</span></button>`).join('');
  },
  situationCard() {
    if (!deskOn(this.career, 'situation')) return '';
    return `<section class="hire desk" data-testid="situation"><h4>${tr('Die Lage', 'The situation')}</h4>${this.situationRows() || `<p class="empty">${tr('Gerade brennt nichts. Keine Frist, kein Termin, kein offenes Versprechen.', 'Nothing is on fire. No deadline, no meeting, no open promise.')}</p>`}</section>`;
  },

  // Hinweis auf der Startseite: was heute auf dem Schreibtisch liegt.
  deskHint() {
    const c = this.career;
    if (!DESK.on) return '';
    if (deskOn(c, 'situation')) return this.situationRows(2);
    const n = openItems(c).length;
    const left = eveningsLeft(c);
    const rounds = this.councilCount();
    const parts = [
      assemblyDue(c) ? tr('Die Mitgliederversammlung steht an.', 'The annual meeting is due.') : '',
      n && left ? tr(`Auf deinem Schreibtisch ${n === 1 ? 'liegt ein Anliegen' : `liegen ${n} Anliegen`}, du hast noch ${evenings(left)}.`, `There ${n === 1 ? 'is one matter' : `are ${n} matters`} on your desk and you have ${evenings(left)} left.`) : '',
      rounds ? tr(rounds === 1 ? 'Eine Runde wartet auf dich.' : `${rounds} Runden warten auf dich.`, rounds === 1 ? 'A meeting is waiting for you.' : `${rounds} meetings are waiting for you.`) : '',
      this.pressCount() ? tr('Die Presse hat Fragen an dich.', 'The press has questions for you.') : '',
    ].filter(Boolean);
    return parts.length ? `${parts.join(' ')} ${button(tr('Zum Schreibtisch', 'To your desk'), { action: 'tab', value: 'me' })}` : '';
  },

  // Zähler an der Leiste: offene Anliegen, für die noch Zeit ist, und die Versammlung.
  deskCount() {
    const c = this.career;
    return DESK.on ? (eveningsLeft(c) ? openItems(c).length : 0) + this.councilCount() + this.pressCount() + this.voteCount() : 0;
  },
  // Versammlung, Wahlkampf und was danach zu klären ist (Unterseite „Langfristig“).
  voteCount() {
    const c = this.career;
    return (assemblyDue(c) ? 1 : 0) + (campaign(c).some((o) => !o.off) || aftermath(c) ? 1 : 0);
  },

  // Alles für den Reiter „Du“, über dem bisherigen Präsidium.
  deskBlock() {
    if (!DESK.on) return '';
    return `${this.situationCard()}${this.electionCard()}${this.assemblyCard()}${this.cabinetCard()}${this.standingCard()}${this.deskItems()}${this.pressCard()}${this.councilCards()}${this.planCard()}${this.expertCard()}${this.budgetCard()}`;
  },

  // Seite „Du“ des Präsidenten in drei Unterseiten. Alle drei stehen im Dokument, sichtbar ist eine: So findet ein Sprung
  // (Clubhouse.js, partFocus) sein Ziel auch auf einer anderen Unterseite und blättert dorthin.
  mePages() {
    const c = this.career;
    const h = c.hired;
    const o = this.officeParts();
    const vote = this.voteCount();
    const meeting = assemblyDue(c);
    const wallet = privat(c)?.wallet;
    const office = (title, body, part) => `<section class="office desk"${part ? ` data-part="${part}"` : ''}><h4>${title}</h4>${body}</section>`;
    const coach = tr('Trainer', 'Manager');
    const pages = [
      ['week', tr('Diese Woche', 'This week'), this.deskCount() - vote,
        `${this.situationCard()}${this.deskItems()}${this.pressCard()}${this.councilCards('week')}${h ? this.deskFold('coach', `${coach}: ${esc(h.name)} <span class="desk-time">${happyLabel(h.happy)}</span>`, this.coachTalkBlock(), !!coachTalk(c)) : office(coach, o.coach, 'coach')}`],
      ['long', tr('Langfristig', 'Long term'), vote,
        `${this.electionCard()}${meeting ? this.assemblyCard() : ''}${this.trustLine(false)}${this.planCard()}${meeting ? '' : this.assemblyCard()}${this.cabinetCard()}${office(tr('Saisonziel', 'Season target'), o.goals)}${this.budgetCard()}${h ? office(coach, o.coach) : ''}${this.expertCard()}${this.councilCards('rhythm')}${o.former ? this.deskFold('former', tr('Frühere Trainer', 'Former managers'), o.former) : ''}`],
      ['self', tr('Ich', 'Me'), 0, `${o.lead}${this.profileCard()}${this.standingCard()}${wallet == null ? '' : this.deskFold('private', `${tr('Privat', 'Private life')} <span class="desk-time">${euro(Math.round(wallet))}</span>`, this.privatBlock())}${this.difficultyCard()}`],
    ];
    const open = this.mePage ?? 'week';
    return `${uiTabs(pages.map(([id, name, n]) => [id, name, n > 0 ? n : null]), open, 'mePage').replace('ui-tabs', 'ui-tabs me-tabs')}${pages.map(([id, , , body]) => `<div data-page="${id}"${id === open ? '' : ' hidden'}>${body}</div>`).join('')}`;
  },
  // Selten gebrauchte Karte: auf den Unterseiten eingeklappt (ein Sprung klappt sie auf), sonst offen wie bisher.
  deskFold(id, title, body, open = false) {
    if (!deskOn(this.career, 'pages')) return `<section class="hire desk" data-testid="${id}"><h4>${title}</h4>\n      ${body}</section>`;
    return `<details class="fac-group hire desk" data-testid="${id}" data-part="${id}" data-keep="${id}"${open || this.keepOpen?.[id] ? ' open' : ''}><summary><h4 class="sub">${title}</h4></summary>${body}</details>`;
  },

  // Was das Präsidium von einer Antwort hält (career/cabinet.js).
  voiceText(it, k) {
    return cabinetOn(this.career) ? remarks(this.career, it, k).map((r) => `<span class="voice ${r.s > 0 ? 'yes' : 'no'}">${esc(r.text)}</span>`).join('') : '';
  },
  // Wer dir vertraut, nimmt dir einmal im Monat etwas ab.
  friendButton(it, i) {
    const f = friendFor(this.career, it);
    return f ? button(tr(`${esc(f.o.name)} machen lassen`, `Let ${esc(f.o.name)} handle it`), { action: 'deskFriend', value: i, title: tr('Kein Abend, aber nach eigenem Kopf', 'No evening, but their way') }) : '';
  },
  // Der Ruf des Präsidenten (career/standing.js) auf der Unterseite „Ich“.
  standingCard() {
    const c = this.career;
    if (!standingOn(c)) return '';
    const s = standing(c);
    return `<section class="hire desk" data-testid="standing" data-part="standing"><h4>${tr('Dein Ruf', 'Your reputation')} <span class="desk-time">${standingWord(s.v)}</span></h4>
      <p class="t-2">${tr('Er geht mit, wenn du den Verein wechselst. Nach einer Abwahl hängt von ihm ab, wie viele Vereine noch anrufen.', 'It goes with you when you change clubs. If you are voted out, it decides how many clubs still call.')}</p>
      ${s.traits.length ? `<ul class="plain">${s.traits.map((t) => `<li class="${TRAITS[t].good ? '' : 'warn'}"><span><b>${TRAITS[t].name}</b><br><span class="t-2">${TRAITS[t].note}.</span></span></li>`).join('')}</ul>` : `<p class="empty">${tr('Noch hat dir niemand einen Beinamen gegeben.', 'Nobody has given you a nickname yet.')}</p>`}</section>`;
  },
  // Wahl (career/election.js): wer antritt, wie die Lager stehen, zwei Abende Wahlkampf und was danach kommt.
  electionCard() {
    const c = this.career;
    if (!electionOn(c)) return '';
    const e = election(c);
    const r = rivalOf(c);
    const after = aftermath(c);
    const done = e.result?.season === c.season && e.result.camps ? e.result : null;
    const bars = (list) => list.map(([id, v]) => `<div class="attr-row"><span>${CAMPS[id].name}</span><i style="--v:${v}%"></i><b>${v}</b></div>`).join('');
    const card = (time, body) => `<section class="hire desk" data-testid="election" data-part="election"><h4>${tr('Wahl', 'Election')} <span class="desk-time">${time}</span></h4>${body}</section>`;
    if (done) {
      const ask = after ? `<p>${tr(`Und ${esc(after.rival.name)}?`, `And ${esc(after.rival.name)}?`)}</p><div class="asks">${choice(tr('Die Hand reichen', 'Offer your hand'), tr('Ein Abend. Wer annimmt, tritt fürs Präsidium an.', 'One evening. Anyone who accepts will stand for the committee.'), 'deskRival', 'hand', { off: !eveningsLeft(c) })}${choice(tr('Dabei belassen', 'Leave it at that'), tr('Manche gehen, manche merken es sich', 'Some leave, some remember'), 'deskRival', 'no')}</div>` : '';
      return card(`${done.pct} %`, `<p>${tr(`Gewonnen gegen ${esc(done.name)}. So haben die Lager gestimmt, in Prozent für dich:`, `Won against ${esc(done.name)}. How the camps voted, in per cent for you:`)}</p>${bars(done.camps)}${ask}${e.end?.season === c.season ? `<p class="reply ok">${esc(e.end.text)}</p>` : ''}`);
    }
    if (!campaigning(c)) return '';
    const when = electionDue(c) ? tr('bei der Mitgliederversammlung', 'at the annual meeting') : tr('im Sommer', 'in the summer');
    const log = (e.log ?? []).map((t) => `<p class="reply ok">${esc(t)}</p>`).join('');
    if (!r) return card(when, `<p class="t-2">${tr('Deine Amtszeit läuft ab. Bisher tritt niemand gegen dich an, dann reicht ein Handzeichen.', 'Your term is ending. So far nobody is running against you, so a show of hands will do.')}</p>${log}`);
    const left = campaignLeft(c);
    const acts = campaign(c);
    return card(when, `<article class="member">${portraitSVG(lookOf(c, r), { size: 48, label: r.name })}<div><p><b>${esc(r.name)}</b> <span class="t-2">${esc(r.role)}</span></p><p>${esc(r.says)}</p>
      <p class="t-2">${tr('Anlass', 'Reason')}: ${esc([r.text, ...(r.also ?? [])].join(tr(', dazu ', ', plus ')))}.</p></div></article>
      <p>${tr('So stehen die Lager heute, in Prozent für dich:', 'Where the camps stand today, in per cent for you:')}</p>${bars(camps(c).map((x) => [x.id, Math.round(x.v)]))}
      <p><b>${tr(`Zusammen etwa ${Math.round(poll(c))} %.`, `About ${Math.round(poll(c))} % in all.`)}</b> ${tr(`Du brauchst 50. ${(c.level ?? 1) > 6 ? 'In dieser Liga zählen Fans und Geldgeber am meisten.' : 'Alle Lager zählen hier ähnlich viel.'} Am Wahltag kann es ein paar Punkte anders ausgehen.`, `You need 50. ${(c.level ?? 1) > 6 ? 'In this league fans and backers count most.' : 'All camps count about the same here.'} On the day it can turn out a few points different.`)}</p>${log}
      ${acts.length ? `<h5>${tr('Wahlkampf', 'Campaign')} <span class="desk-time">${tr(`noch ${evenings(left)}`, `${evenings(left)} left`)}</span></h5><div class="asks">${acts.map((o) => choice(esc(o.label), o.note, 'deskCampaign', o.id, { off: o.off })).join('')}</div>` : ''}`);
  },
  cabinetCard() {
    const c = this.career;
    const list = cabinet(c);
    if (!list.length) return '';
    const rows = list.map(({ id, o }) => `<article class="member" data-testid="member">${portraitSVG(lookOf(c, o), { size: 48, label: o.name })}<div><p><b>${esc(o.name)}</b> <span class="t-2">${OFFICES[id].name}</span></p>
      <p class="t-2">${tr('Will', 'Wants')} ${WANTS[o.wants].name}. ${MANNERS[o.manner].name[0].toUpperCase()}${MANNERS[o.manner].name.slice(1)}. ${tr('Stärke', 'Strength')}: ${OFFICES[id].kinds[o.kind].note}.${pastOf(o) ? ` ${tr('Früher', 'Before')}: ${pastOf(o)}.` : ''}</p>
      <p>${tr('Draht zu dir', 'Relationship')}: <b>${loyalWord(o.loyal)}</b>${o.last ? ` <small>${o.last[1] > 0 ? tr('zuletzt einig bei', 'last agreed on') : tr('zuletzt überstimmt bei', 'last overruled on')} „${esc(o.last[0])}“</small>` : ''}</p></div></article>`).join('');
    return `<section class="hire desk" data-testid="cabinet" data-part="cabinet"><h4>${tr('Präsidium', 'Committee')}</h4>
      <p class="t-2">${tr('Sie sagen dir bei Anliegen vorher, was sie davon halten. Wer dir vertraut, nimmt dir einmal im Monat ein Anliegen ab, nach eigenem Kopf. Wer zu oft überstimmt wird, geht.', 'They tell you beforehand what they think of a matter. Anyone who trusts you handles one matter a month for you, their own way. Anyone overruled too often leaves.')}</p>${rows}</section>`;
  },

  deskItems() {
    const c = this.career;
    if (!deskOn(c, 'matters')) return '';
    const d = desk(c);
    const left = eveningsLeft(c);
    const items = d.items.map((it, i) => {
      const m = MATTERS[it.id];
      if (!m) return '';
      const expert = it.choice === null ? expertFor(c, m.area) : null;
      const lend = expert && !restOf(c, expert) && (this.lend === i || !left); // das Beraterteam übernimmt
      const body = it.choice === null
        ? `${expert ? this.expertRow(expert, it, i, lend, left) : ''}<div class="asks">${optionsOf(c, it).map((o) => choice(o.label, [[o.cost && `${tr('kostet', 'costs')} ${euro(o.cost)}`, o.lasts && tr(`Ruhe für ${o.lasts} ${o.lasts === 1 ? 'Saison' : 'Saisons'}`, `settled for ${o.lasts} ${o.lasts === 1 ? 'season' : 'seasons'}`), it.past?.[1] === o.i && !it.past[3] && tr('wie beim letzten Mal', 'same as last time')].filter(Boolean).join(' · '), this.adviceText(it, o.i), this.voiceText(it, o.i)].filter(Boolean).join('<br>'), lend ? 'deskLend' : 'deskPick', `${i}:${o.i}`, { off: o.off || (!left && !lend) })).join('')}</div>${this.friendButton(it, i)}`
        : `<p class="reply ok">${sign('arrow', '➜')} ${it.by ? `${esc(it.by)}: ` : ''}${m.options[it.choice].label}: ${esc(it.text)}</p>${effectChips(it.effects)}`;
      return `<article class="matter" style="--c:${AREA_COLOR[m.area]}" data-testid="matter"><header>${chip(AREAS[m.area], { color: AREA_COLOR[m.area] })}${m.step ? chip(tr('Fortsetzung', 'Continued')) : ''}<h5>${m.title}</h5></header>${it.past ? `<p class="t-2" data-testid="again">${esc(again(c, it))}</p>` : ''}<p>${esc(m.text(c, it.ctx))}</p>${body}</article>`;
    }).join('');
    const tales = openTales(c);
    const years = openChains(c);
    const open = openItems(c).length;
    const hint = !open ? tr('Für diese Woche ist alles erledigt.', 'Everything is done for this week.')
      : !left ? tr('Diese Woche hast du keinen Abend mehr frei. Was liegen bleibt, hat Folgen.', 'You have no free evening left this week. Whatever is left undone has consequences.')
        : tr('Jedes Anliegen kostet einen Abend, ein Gespräch mit dem Trainer auch. Was liegen bleibt, hat Folgen.', 'Each matter takes an evening, and so does a talk with the manager. Whatever is left undone has consequences.');
    return `<section class="hire desk" data-testid="desk" data-part="desk"><h4>${tr('Dein Schreibtisch', 'Your desk')} <span class="desk-time">${tr('Abende', 'Evenings')} ${pips(left, Math.max(left + d.spent, 1))}</span></h4><p class="t-2">${hint}</p>${tales.length ? `<p class="t-2" data-testid="tales">${tr('Läuft noch', 'Still going on')}: ${tales.join(', ')}</p>` : ''}${years.length ? `<p class="t-2" data-testid="chains">${tr('Darauf kommt noch jemand zurück', 'Someone will come back to this')}: ${years.join(', ')}</p>` : ''}
      ${d.last.map((t) => `<p class="warn">${esc(t)}</p>`).join('')}${items || `<p class="empty">${tr('Der Schreibtisch ist leer. Genieß es.', 'The desk is empty. Enjoy it.')}</p>`}</section>`;
  },

  budgetCard() {
    const c = this.career;
    if (!deskOn(c, 'budget')) return '';
    const pots = potsOf(c);
    const open = canPlan(c);
    const cost = weekCost(c);
    const end = forecast(c);
    const rows = Object.entries(POTS).map(([id, p]) => `<div class="deal-row"><span>${p.name}<small>${p.note}</small></span>${open
      ? segmented(id, [-1, 0, 1].map((v) => [`${id}:${v}`, LEVELS[v]]), `${id}:${pots[id]}`, { action: 'deskPot' })
      : `<b>${LEVELS[pots[id]]}</b>`}</div>`).join('');
    const state = c.round === 0 ? tr('Vor dem ersten Spieltag frei wählbar, danach gilt der Plan.', 'Free to choose before the first matchday, then the plan stands.')
      : open ? tr('Der Plan steht. Ein Nachtrag ist noch möglich, er kostet Rückhalt bei den Mitgliedern.', 'The plan stands. One amendment is still possible; it costs you backing from the members.')
        : tr('Der Plan steht bis zum Saisonende.', 'The plan stands until the end of the season.');
    return `<section class="hire desk" data-testid="budget" data-part="budget"><h4>${tr('Haushaltsplan', 'Budget')}</h4><p class="t-2">${state}</p><div class="deal">${rows}
      <p class="${end < 0 ? 'warn' : 't-2'}">${tr('Kassenwart', 'Treasurer')}: ${cost === 0 ? tr('„Kostet nichts extra.', '"No extra cost.') : cost > 0 ? tr(`„Das macht ${euro(cost)} mehr pro Woche.`, `"That is ${euro(cost)} more a week.`) : tr(`„Das spart ${euro(-cost)} pro Woche.`, `"That saves ${euro(-cost)} a week.`)} ${end < 0
        ? tr(`Geht es so weiter, fehlen am Saisonende ${euro(-end)}. Ich schlafe schlecht.“`, `At this rate we will be ${euro(-end)} short at the end of the season. I am sleeping badly."`)
        : tr(`Am Saisonende wären etwa ${euro(end)} in der Kasse.“`, `We would have about ${euro(end)} at the end of the season."`)}</p></div></section>`;
  },

  // Unter dem Trainer: Vertrag und Gespräch.
  coachTalkBlock() {
    const c = this.career;
    const h = c.hired;
    if (!deskOn(c, 'talk') || !h) return '';
    const t = coachTalk(c);
    const end = contractEnd(c);
    const left = end - c.season;
    const contract = `<p class="${left <= 0 ? 'warn' : 't-2'}">${tr('Vertrag', 'Contract')}: ${left <= 0 ? tr('läuft nach dieser Saison aus', 'runs out after this season') : tr(`noch ${left} ${left === 1 ? 'Saison' : 'Saisons'} nach dieser`, `${left} more ${left === 1 ? 'season' : 'seasons'} after this one`)}${h.wish ? ` · ${tr('Versprochen: ein Neuzugang', 'Promised: a new signing')}` : ''}${h.backed ? ` · ${tr('Du stehst öffentlich hinter ihm', 'You back him in public')}` : ''}</p>`;
    let body;
    if (t) {
      const ask = t.ask === 'wunsch'
        ? choice(tr('Versprechen', 'Promise'), tr('Kommt keiner, ist er sauer', 'If nobody comes, he will be angry'), 'deskAnswer', 'yes') + choice(tr('Ehrlich absagen', 'Say no honestly'), tr('Kostet ein bisschen Laune', 'Costs a little goodwill'), 'deskAnswer', 'no')
        : t.ask === 'vertrag'
          ? [1, 2].map((y) => choice(tr(y === 1 ? 'Ein Jahr mehr' : 'Zwei Jahre mehr', y === 1 ? 'One more year' : 'Two more years'), `${euro(demand(c, y))} ${tr('pro Woche', 'a week')}`, 'deskAnswer', y)).join('') + choice(tr('Noch nicht', 'Not yet'), '', 'deskAnswer', 'no')
          : '';
      body = `<div class="dialog" aria-live="polite">${t.lines.map((l) => `<div class="say ${l.who === 'you' ? 'you' : 'them'}">${esc(l.t)}</div>`).join('')}</div>${ask ? `<div class="asks">${ask}</div>` : effectChips(t.effects)}`;
    } else if (canTalk(c)) body = `<div class="asks">${topicsFor(c).map((id) => choice(TOPICS[id].label, TOPICS[id].note, 'deskTalk', id)).join('')}</div>`;
    else body = `<p class="t-2">${tr('Diese Woche ist keine Zeit mehr für ein Gespräch.', 'There is no time left for a talk this week.')}</p>`;
    return `<section class="hire desk" data-testid="coach-talk"><h5>${tr('Unter vier Augen (ein Abend)', 'In private (one evening)')}</h5>${contract}${body}</section>`;
  },

  assemblyCard() {
    const c = this.career;
    if (!deskOn(c, 'assembly')) return '';
    const a = assembly(c);
    if (!assemblyDue(c)) {
      const r = a.result?.season === c.season ? a.result : null;
      const jobs = cabinetOn(c) ? [] : Object.keys(OFFICES).map((id) => [id, officeOf(c, id)]).filter(([, o]) => o); // sonst in der Karte „Präsidium“
      if (!r && !jobs.length) return '';
      const oath = a.oath?.season === c.season ? `<p>${tr('Dein Versprechen', 'Your promise')}: <b>${esc(OATHS[a.oath.id].label(c))}</b></p>` : '';
      const fresh = r && c.round <= 3 ? `<ul class="plain">${r.lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>` : oath;
      return `<section class="hire desk" data-testid="assembly-result" data-part="assembly"><h4>${tr('Mitgliederversammlung', 'Annual meeting')}${r ? ` <span class="desk-time">${r.pct} %</span>` : ''}</h4>${fresh}
        ${jobs.map(([id, o]) => `<p class="t-2">${OFFICES[id].name}: <b>${esc(o.name)}</b> · ${OFFICES[id].kinds[o.kind].note}</p>`).join('')}</section>`;
    }
    const d = (this.agenda ??= { fee: 0, oath: null, vize: null, kasse: null, jugend: null, plan: null, years: '3' });
    const last = a.oath && a.oath.season === c.season - 1 ? a.oath : null;
    const m = mood(c, d.fee);
    const lean = m >= 75 ? tr('Die Stimmung im Saal ist sehr gut.', 'The mood in the room is very good.') : m >= 55 ? tr('Die Stimmung im Saal ist freundlich.', 'The mood in the room is friendly.') : m >= 45 ? tr('Im Saal wird getuschelt.', 'There is whispering in the room.') : tr('Hinten stehen schon Leute mit verschränkten Armen.', 'There are already people at the back with folded arms.');
    const fee = feeDelta(c);
    const offices = officeIds(c).map((id) => {
      const o = OFFICES[id];
      const who = officeOf(c, id);
      if (who) return `<p class="t-2">${o.name}: ${esc(who.name)} ${tr('bleibt noch im Amt.', 'stays in office.')}</p>`;
      return `<div class="deal-row wide"><span>${tr('Amt', 'Office')}: ${o.name}</span><div class="asks">${candidates(c, id).map((k) => choice(`${esc(k.name)}, ${o.kinds[k.kind].name}`, [o.kinds[k.kind].note, k.wants && `${tr('will', 'wants')} ${WANTS[k.wants].name}, ${MANNERS[k.manner].name}`, pastOf(k), k.again && `${tr('tritt wieder an, Draht zu dir', 'stands again, relationship')}: ${loyalWord(k.loyal)}`, k.ran && (k.asked ? tr('hast du selbst gefragt', 'you asked them yourself') : tr('wollte dein Amt, hilft jetzt mit', 'wanted your job, now lends a hand'))].filter(Boolean).join('<br>'), 'deskAgenda', `${id}:${k.kind}`, { pressed: d[id] === k.kind })).join('')}</div></div>`;
    }).join('');
    const rival = rivalOf(c);
    const first = !electionDue(c) ? '' : `<p>${rival ? tr(`Zuerst wird gewählt: du oder ${esc(rival.name)}. Wer verliert, geht.`, `First comes the election: you or ${esc(rival.name)}. The loser leaves.`) : tr('Zuerst steht deine Wiederwahl an. Niemand tritt gegen dich an.', 'First comes your re-election. Nobody is running against you.')}</p>`;
    return `<section class="hire desk" data-testid="assembly" data-part="assembly"><h4>${tr('Mitgliederversammlung', 'Annual meeting')}</h4>${first}
      <p class="t-2">${tr(`Bis zum dritten Spieltag muss sie stattfinden. ${deskOn(c, 'plan') ? 'Fünf' : 'Vier'} Punkte stehen auf der Tagesordnung, danach wird abgestimmt.`, `It has to be held by the third matchday. There are ${deskOn(c, 'plan') ? 'five' : 'four'} items on the agenda, then the vote.`)}</p>
      <div class="deal">
        <div class="deal-row wide"><span>1. ${tr('Bericht', 'Report')}</span><p class="${last && !last.kept ? 'warn' : ''}">${last ? `${tr('Letztes Jahr versprochen', 'Promised last year')}: „${esc(OATHS[last.id].label(c))}“ – ${last.kept ? tr('gehalten', 'kept') : tr('nicht gehalten', 'not kept')}` : tr('Kein Versprechen vom letzten Jahr offen.', 'No promise open from last year.')}</p></div>
        <div class="deal-row"><span>2. ${tr('Beitrag', 'Fee')}<small>${tr('derzeit', 'currently')} ${FEE_NAMES[fee]}</small></span>${segmented('fee', [-1, 0, 1].map((v) => [`fee:${v}`, v < 0 ? tr('senken', 'cut') : v > 0 ? tr('erhöhen', 'raise') : tr('lassen', 'keep')]), `fee:${d.fee}`, { action: 'deskAgenda' })}</div>
        <div class="deal-row wide"><span>3. ${tr('Was versprichst du für diese Saison?', 'What do you promise for this season?')}<small>${tr('Nächstes Jahr wird nachgefragt.', 'They will ask about it next year.')}</small></span><div class="asks">${oathsFor(c).map((id) => choice(esc(OATHS[id].label(c)), '', 'deskAgenda', `oath:${id}`, { pressed: d.oath === id })).join('')}</div></div>
        <p>4. ${tr('Ämter', 'Offices')}</p>${offices}
        ${this.planAgenda(d)}
      </div>
      <p>${lean}</p>
      <div class="actions">${button(tr('Abstimmen lassen', 'Call the vote'), { kind: 'primary', action: 'deskVote', 'data-testid': 'assembly-vote' })}</div></section>`;
  },

  // Startseite: Wer sitzt beim Heimspiel neben dir?
  standBlock() {
    const c = this.career;
    if (!DESK.on || !canSeat(c)) return '';
    const g = standOf(c)?.guest;
    return `<section class="hire desk seat" data-testid="stand"><p>${tr('Wer sitzt heute neben dir?', 'Who sits next to you today?')}</p><div class="asks">${guestsFor(c).map((id) => choice(esc(guestName(c, id)), GUESTS[id].note, 'deskSeat', id, { pressed: g === id })).join('')}</div></section>`;
  },

  deskAction(action, value) {
    const c = this.career;
    this.lend = action === 'deskTeam' && this.lend !== Number(value) ? Number(value) : null;
    if (action === 'deskPick') settle(c, ...value.split(':').map(Number));
    else if (action === 'deskFriend') helper(c, Number(value), desk(c).items[value]);
    else if (action === 'deskCampaign') campaignStep(c, value);
    else if (action === 'deskRival') settleRival(c, value === 'hand');
    else if (action === 'deskPot') {
      const [id, v] = value.split(':');
      setPot(c, id, Number(v));
    } else if (action === 'deskTalk') talkCoach(c, value);
    else if (action === 'deskAnswer') answerCoach(c, value);
    else if (action === 'deskSeat') seat(c, value);
    else if (action === 'deskAgenda') {
      const [k, v] = value.split(':');
      const d = (this.agenda ??= { fee: 0, oath: null, vize: null, kasse: null, jugend: null, plan: null, years: '3' });
      d[k] = k === 'fee' ? Number(v) : k !== 'years' && d[k] === v ? null : v;
    } else if (action === 'deskVote') {
      holdAssembly(c, this.agenda ?? {});
      this.agenda = null;
      if (firedState(c)) this.tab = 'home'; // Wahl verloren: dort warten die Anrufe
    } else if (action === 'deskPress') this.pressAction(value);
    else if (!this.expertAction(action, value)) this.councilAction(action, value);
  },
};
