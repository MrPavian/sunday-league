// MANNSCHAFT: Kader (Karten), Spielerprofil, Aufstellung (Magnettafel), Taktik, Training, Jugend, Transfers.
// Methoden des Vereinsheims (this = Clubhouse), aus Clubhouse.js herausgelöst – Verhalten unverändert.
import { footLabel, HABIT_INFO, habitsOf } from '../../sim/habits.js';
import { separations } from '../../career/friends.js';
import { captainOf, leadership, viceOf } from '../../career/captain.js';
import { PROFILES, profilesOf } from '../../sim/profiles.js';
import { BONUS_DESC, BONUS_NAMES, knownBonuses } from '../../career/bonuses.js';
import { tr } from '../../core/i18n.js';
import { spielberichtStreng, statusFor } from '../../career/spielbericht.js';
import { kitPreviewURL } from '../../render/kitPaint.js';
import { styleOn, STYLES as PLAY_STYLES, STYLE_IDS, stylesFor, systemsFor } from '../../sim/tactics.js';
import { jobFits, styleFit } from '../../sim/fit.js';
import { GROUP_LABELS, ORDERS, packLines, SIMPLE, SIMPLE_IDS } from '../../sim/commands.js';
import { coachLevel } from '../prefs.js';
import { button, esc, haptic, icon, segmented, sign, stars, starText, tabs as uiTabs } from '../ds.js';
import { LEAGUES, maxLevel } from '../../career/clubs.js';
import { contractOf, extendOffer, isPro, releaseCost, yearsLeft } from '../../career/contracts.js';
import { natBoostMul } from '../../career/natboost.js';
import { nationName } from '../../career/nationalteams.js';
import { NAME_MAX, PRESET_MAX, presetActive, presetsOf, switchesOf } from '../../career/tacticpresets.js';
import { SWITCH_MAX, SWITCH_MINUTES, SWITCH_WHEN, whenLabel } from '../../sim/switches.js';
import { leagueTitle, niveauName, niveauText } from '../../career/verband.js';
import { aboveLeague, playerTalentGuess } from '../../career/development.js';
import { ATTR_LABELS } from '../attrLabels.js';
import { NUMBER_MAX, numberOf, retiredNumbers } from '../../career/numbers.js';
import { isLight, playerCard as collectorCard, trainerCard } from '../world.js';
import { orderFits, planTarget } from '../../sim/plan.js';
import { DRILL } from '../../sim/drilled.js';
import { TAKER_KINDS, tasksFit } from '../../sim/tasks.js';
import { benchLimited, BENCH_LIMIT, reportBench } from '../../career/benchsize.js';
import { IDEA, ideasOf, ideaText, known, pctText, styleNow } from '../../career/playidea.js';
import { oopInfo, oopText } from '../../sim/position.js';
import { famAt } from '../../career/positions.js';
import { jobPerk } from '../../data/jobs.js';
import { awardLabel } from '../../career/awards.js';
import { FIT_LOW, fitnessCap, fitnessOf, fitnessPct, fitnessShown } from '../../career/fitness.js';
import { SHIFT_JOBS } from '../../career/chat.js';
import { ARG_IDS, ARGUMENTS, knownMotives, MOTIVES } from '../../career/recruiting.js';
import { currentLineup, humanClub, lineupOf, matchFormat, runningCup, nextPitch, maxSquad, MIN_SQUAD, recruit, recruitChance, setLineupSlot, SQUAD_EXTRA_MAX, table } from '../../career/career.js';
import { inviteChance, isRawDiamond, MAX_STATIONS, STATIONS, TRAINING_COST, trainingDone } from '../../career/training.js';
import { roleName, STAFF_ROLES } from '../../career/youth.js';
import { phaseName, u19Cost, u19Of, u19Table } from '../../career/u19.js';
import { canRegister, RESERVE_FROM, reserveCap, reserveCost, reserveOf, RESERVE_ROUNDS, reserveTable } from '../../career/reserve.js';
import { currentSalary, teamCandidates, teamOf, teamOpen, TEAM_FROM, TEAM_ROLE_IDS, TEAM_ROLES } from '../../career/coachteam.js';
import { playerLine, seasonXg, xgShort } from '../analyticsView.js';
import { canAffordOutside, EHRENAMT_MONTH, feeOf, holderOf, outsideCandidate, ROLES as STAFF_ROLE_IDS, squadCandidates, STAFF_MIN_AGE, UEBUNGSLEITER_MONTH } from '../../career/staff.js';
import { personaTags } from '../../career/kidpersona.js';
import { MAX_UP, PATE_AGE, pateCandidates, pateOf, REIFE_WEEKS, reifeOf, trainingUp } from '../../career/bridge.js';
import { FESTIVAL_TEAMS, resultLabel, youthLeague, youthPos, youthTable } from '../../career/youthleague.js';
import { FOCUS, ownKids, poachChance, poachKid, scoutList, talentGuess, TEAMS, teamOfAge } from '../../career/academy.js';
import { COACH_KINDS, coachCandidates, COURSE_COST, FOCUS_FIT, fitLabel, initTeams, SELF_ENERGY, selfQuality } from '../../career/youthteams.js';
import { chemistry, REL, relationLabel, shortName } from '../../career/relations.js';
import { coachAway, isCoach, isPresident, standInName, trainingLocked } from '../../career/personal.js';
import { TRAITS } from '../../data/traits.js';
import { jobName } from '../../data/names.js';
import { tierById } from '../../data/tiers.js';
import { POSITIONS } from '../../sim/generator.js';
import { STATUS, first, formArrow } from './shared.js';
import { banGames, banLabel, banReason, isBanned, yellowCount, YELLOW_LIMIT } from '../../career/suspensions.js';
import { applies as turnoutCounts, canTalk, ranking } from '../../career/turnout.js';
import { FOCUS as TRAIN_FOCUS, focusList, MAX_DAYS, MIN_DAYS, normDays, plan as trainPlan, planSummary } from '../../career/teamtraining.js';

const roleLabelCap = (role) => (role === 'jugendleiter' ? tr('Jugendleiter', 'Youth director') : STAFF_ROLES[role].name);

// Entdeckte verdeckte Boni (bonuses.js) als Chips über den Eigenheiten.
// Profiligen (contracts.js): Vertrag mit Gehalt und Laufzeit, im letzten Jahr mit Verlängerung.
const eur = (v) => Math.round(v).toLocaleString('de-DE');
const contractBlock = (c, idx) => {
  const k = isPro(c) ? contractOf(c, idx) : null;
  if (!k) return '';
  const left = yearsLeft(c, idx);
  const offer = left <= 1 ? extendOffer(c, idx) : null;
  const ext = offer
    ? offer.refuses
      ? `<p class="t-2">${tr('Er ist sauer und will gerade nicht über einen neuen Vertrag reden.', 'He is sulking and will not talk about a new contract right now.')}</p>`
      : `<p class="t-2">${tr(`Verlängern – er will ${eur(offer.salary)} € im Monat:`, `Extend – he wants €${eur(offer.salary)} a month:`)}</p><div class="ui-row">${[1, 2, 3].map((y) => button(tr(`${y} ${y === 1 ? 'Jahr' : 'Jahre'}`, `${y} ${y === 1 ? 'year' : 'years'}`), { kind: 'ghost', action: 'extendContract', value: `${idx}:${y}` })).join('')}</div>`
    : '';
  return `<div class="contract" data-testid="contract"><p class="t-2">${sign('contract')}<b>${tr('Vertrag', 'Contract')}</b> ${tr(`bis Saison ${k.until}`, `until season ${k.until}`)} · ${eur(k.salary)} ${tr('€ im Monat', '€ a month')}${left <= 1 ? ` · <b>${tr('läuft aus', 'expiring')}</b>` : ''}</p>${ext}</div>`;
};
// Nationalspieler (nationalteams.js): Land, Einsätze, Tore und der Turnier-Schub auf den Marktwert.
const natBlock = (c, idx) => {
  const rec = c.players?.[idx];
  const nid = c.natLock?.[idx];
  if (!nid || !rec) return '';
  const boost = Math.round((natBoostMul(c, idx) - 1) * 100);
  return `<p class="t-2" data-testid="nat-player"><b>${tr('Nationalspieler', 'International')}</b> ${nationName(nid)} · ${tr(`${rec.natCaps ?? 0} Turnierspiele, ${rec.natGoals ?? 0} Tore`, `${rec.natCaps ?? 0} tournament games, ${rec.natGoals ?? 0} goals`)}${boost ? ` · ${tr(`Marktwert +${boost} %`, `market value +${boost}%`)}` : ''}</p>`;
};
const bonusChips = (c, idx) => {
  const ids = knownBonuses(c, idx);
  if (!ids.length) return '';
  const names = BONUS_NAMES();
  const desc = BONUS_DESC();
  return `<div class="ui-chips">${ids.map((id) => `<span class="ui-chip" title="${desc[id]}">${sign('star', '★')} ${names[id]}</span>`).join('')}</div>`;
};

export const teamScreens = {
  // Kader als Spielerkarten. Ebene 1: Name, Position, Stärke, Sonntag. Alles Weitere im Profil.
  squadOrder() {
    const c = this.career;
    const ORDER = { gk: 0, def: 1, mid: 2, fwd: 3 };
    const list = humanClub(c).squad.map((idx) => ({ idx, p: this.p(idx) }));
    return list
      .sort((a, b) => (this.squadSort === 'pos' ? (ORDER[a.p.position] ?? 9) - (ORDER[b.p.position] ?? 9) : 0) || b.p.rating - a.p.rating)
      .map((x) => x.idx);
  },

  stepPlayer(dir) {
    const order = this.squadOrder();
    const i = order.indexOf(this.openPlayer);
    if (i < 0) return;
    this.openPlayer = order[(i + dir + order.length) % order.length];
    this.confirmRelease = null;
  },

  // Sonntag-Status als Chip: Farbe UND Text (nie nur Farbe).
  sundayChip(idx, withFit = true) {
    const c = this.career;
    const r = c.players[idx];
    if (isBanned(c, idx)) return `<span class="ui-chip" style="--c:#d9534f" title="${banReason(r.ban.reason)}">${sign('card')}${banLabel(c, idx)}</span>`;
    if (r.injuryWeeks) return `<span class="ui-chip" style="--c:#d9534f" title="${r.injury?.label ?? tr('verletzt', 'injured')}">${sign('medic')}${r.injury ? `${r.injury.label} · ${r.injuryWeeks} ${tr('Wo.', 'wks')}` : tr('verletzt', 'injured')}</span>`;
    const st = c.week ? STATUS[statusFor(c, c.week.availability[idx])] : null;
    const color = st && { yes: '#5cc46a', no: '#d9534f', late: '#e0b020', bench: '#e0b020' }[st[1]];
    return `${st ? `<span class="ui-chip" style="--c:${color}">${st[0]}</span>` : ''}${withFit ? fitChip(c, idx) : ''}`;
  },

  // Kleine Marker hinter dem Namen: Du, Auszeichnungen, Titel, Form, Launen.
  nameMarks(idx, p, r) {
    const c = this.career;
    return `${r.awards?.length ? ` <span class="award" title="${r.awards.map(awardLabel).join(' · ')}">${sign('star', '★')}${r.awards.length > 1 ? r.awards.length : ''}</span>` : ''}${isCoach(c, idx) ? ` <span class="me-tag">${tr('Du', 'You')}</span>` : ''}${idx === captainOf(c) ? ` <span class="me-tag captain-tag" title="${tr('Kapitän – trägt die Binde', 'Captain – wears the armband')}">${tr('K', 'C')}</span>` : ''}${idx === viceOf(c) && idx !== captainOf(c) ? ` <span class="me-tag captain-tag vice" title="${tr('Ersatzkapitän – trägt die Binde, wenn der Kapitän fehlt', 'Vice-captain – wears the armband when the captain is missing')}">${tr('EK', 'VC')}</span>` : ''}${p.title ? ` <em>${p.title}</em>` : ''}${formArrow(r.form)}${r.absenceMul > 1.2 ? tr(' <span class="grumpy" title="hat gerade wenig Zeit – sagt öfter ab">selten da</span>', ' <span class="grumpy" title="short of time at the moment – drops out more often">rarely around</span>') : ''}${r.grumpy ? tr(' <span class="grumpy" title="angefressen – sagt öfter ab">grummelt</span>', ' <span class="grumpy" title="sulking – drops out more often">sulking</span>') : ''}`;
  },

  tab_squad() {
    const c = this.career;
    const club = humanClub(c);
    if (this.openPlayer != null && club.squad.includes(this.openPlayer)) return this.playerProfile(this.openPlayer);
    this.openPlayer = null;
    const cards = this.squadOrder()
      .map((idx) => `<div class="deck-slot">${this.collector(idx)}</div>`)
      .join('');
    const count = { yes: 0, no: 0, late: 0, bench: 0 };
    for (const idx of club.squad) if (c.week?.availability[idx]) count[statusFor(c, c.week.availability[idx])]++;
    return `
      <div class="squad-head">
        <p class="t-2">${club.squad.length} ${tr('Spieler', 'players')}${c.week ? ` · ${count.yes} ${tr('Zusagen', 'in')}${spielberichtStreng(c) ? '' : ` · ${count.late} ${tr('später', 'late')}`}${count.bench ? ` · ${count.bench} ${tr('Strafbank', 'penalty bench')}` : ''} · ${count.no} ${tr('Absagen', 'out')}` : ''}</p>
        <div class="squad-sort">${segmented('sort', [['rating', tr('Stärke', 'Rating')], ['pos', tr('Position', 'Position')]], this.squadSort === 'pos' ? 'pos' : 'rating', { action: 'squadSort' })}</div>
      </div>
      <div class="squad-deck">${cards}</div>
      ${this.squadLimitLine()}`; // Kadergrenze unter den Karten (ROADMAP 61): Oben verdrängte sie im Querformat jeden Spieler vom Bildschirm.
  },

  // Kadergrenze anzeigen und verschieben; darunter der Standard jeder Liga.
  squadLimitLine() {
    const c = this.career;
    const std = LEAGUES[c.level ?? 1].maxSquad;
    const max = maxSquad(c);
    const extra = c.squadExtra ?? 0;
    const byLeague = Object.values(LEAGUES).filter((l) => l.level <= maxLevel(c)).map((l) => `${leagueTitle(c, l.level)}: ${l.maxSquad}`).join(' · ');
    return `<div class="t-2 squad-limit" data-testid="squad-limit"><span>${tr('Kadergrenze', 'Squad limit')} <b>${max}</b> <small>(${tr('Standard', 'default')} ${std}${extra ? `, ${extra > 0 ? '+' : ''}${extra}` : ''})</small></span>
      <span class="stepper">${button('−', { action: 'squadLimit', value: extra - 1, disabled: max <= MIN_SQUAD, 'aria-label': tr('Kadergrenze senken', 'Lower squad limit') })}${button('+', { action: 'squadLimit', value: extra + 1, disabled: extra >= SQUAD_EXTRA_MAX, 'aria-label': tr('Kadergrenze erhöhen', 'Raise squad limit') })}</span>
      <details><summary><small>${tr('Standard je Liga', 'Default per league')}</small></summary><small>${byLeague}</small></details></div>`;
  },

  // Sammelkarte eines Spielers: vorn Stärke, Trikot, Name, Position, Sonntag – hinten die Werte.
  collector(idx, { w, open = true } = {}) {
    const c = this.career;
    const p = this.p(idx);
    const r = c.players[idx];
    const tier = tierById(p.tier);
    const club = humanClub(c);
    const attrs = Object.entries(ATTR_LABELS)
      .filter(([k]) => p.attrs[k] != null && (k !== 'keeping' || p.position === 'gk' || p.attrs.keeping > 0.4))
      .map(([k, label]) => [label, Math.round(p.attrs[k] * 100)]);
    const bonusNames = BONUS_NAMES();
    const traits = [...knownBonuses(c, idx).map((id) => bonusNames[id]), ...(p.traits ?? []).filter((t) => TRAITS[t]).map((t) => TRAITS[t].name)]; // entdeckte Boni zuerst (bonuses.js)
    const niveau = niveauName(c, p.rating); // Anzeige „Stärke · Niveau“: auf der Karte steht die Stärke vorn, das Niveau hinten
    const guess = p.age <= 23 ? playerTalentGuess(c, idx) : null; // Talent (geschätzt, wird mit der Zeit genauer) nur bei Jungen
    const above = aboveLeague(c, p.rating) > 0 ? ` (${tr('über seiner Liga', 'above his league')})` : ''; // fällt auch anderen auf (poaching.js)
    const extra = `<p class="m-card-extra">${niveau ? `${tr('Niveau', 'Level')} ${niveau}${above} · ` : ''}${guess ? `${tr('Talent', 'Talent')}: ${guess.text} · ` : ''}${jobName(p.profession)}${traits.length ? ` · ${traits.slice(0, 2).join(' · ')}` : ''}</p>`;
    const marks = `${r.awards?.length ? '★' : ''}${isCoach(c, idx) ? ` ${tr('Du', 'You')}` : ''}`;
    return collectorCard({
      id: idx,
      name: `${p.name}${marks ? ` ${marks}` : ''}`,
      pos: `${numberOf(c, idx) != null ? `#${numberOf(c, idx)} · ` : ''}${POSITIONS[p.position]} · ${tier.name}`,
      rating: p.rating,
      kit: club.kit.shirt,
      badge: `${formArrow(r.form)}${fitBadge(c, idx)}`, // Fitness oben neben der Stärke – unten ist nur Platz für einen Chip
      art: `<span class="m-card-shirt" style="--shirt:url(${kitPreviewURL(club.kit)})"></span>`,
      sub: this.sundayChip(idx, false),
      attrs,
      extra,
      flipped: !!this.flipped[idx],
      w,
      open: open ? { action: 'playerCard', value: idx, label: tr(`Profil von ${p.name} öffnen`, `Open ${p.name}'s profile`) } : null,
    });
  },

  // Spielerprofil: eigener Bildschirm mit Tabs statt weiterer Menüebenen. Wischen = nächster Spieler.
  playerProfile(idx) {
    const pulled = this.pulled;
    this.pulled = false;
    const c = this.career;
    const club = humanClub(c);
    const p = this.p(idx);
    const r = c.players[idx];
    const tier = tierById(p.tier);
    const canRelease = club.squad.length > MIN_SQUAD && !this.results && !isCoach(c, idx);
    const tab = this.profileTab ?? 'overview';
    const avg = r.graded ? tr((r.gradeSum / r.graded).toFixed(1).replace('.', ','), (r.gradeSum / r.graded).toFixed(1)) : '–';
    const rels = relationLabel(c, idx);
    const perk = jobPerk(p.profession);
    let body;
    if (tab === 'attrs') {
      body = `<div class="attr-list">${Object.entries(ATTR_LABELS)
        .filter(([k]) => p.attrs[k] != null && (k !== 'keeping' || p.position === 'gk' || p.attrs.keeping > 0.4))
        .map(([k, label]) => {
          const v = Math.round(p.attrs[k] * 100);
          return `<div class="attr-row"><span>${label}</span><i style="--v:${v}%"></i><b>${v}</b></div>`;
        })
        .join('')}</div>
        ${styleChips(p)}
        ${bonusChips(c, idx)}
        ${p.traits?.length ? `<p class="ui-section-title">${tr('Eigenheiten', 'Traits')}</p><div class="ui-chips">${p.traits.filter((t) => TRAITS[t]).map((t) => `<span class="ui-chip plain" title="${TRAITS[t].desc}">${TRAITS[t].name}</span>`).join('')}</div>` : ''}`;
    } else if (tab === 'stats') {
      body = `<div class="ui-row profile-stats">
          <div class="ui-stat"><b>${r.apps}</b><span>${tr('Spiele', 'Apps')}</span></div>
          <div class="ui-stat"><b>${r.goals}</b><span>${tr('Tore', 'Goals')}</span></div>
          <div class="ui-stat"><b>${r.assists}</b><span>${tr('Vorlagen', 'Assists')}</span></div>
          <div class="ui-stat"><b>${avg}</b><span>${tr('Ø Note', 'Avg. grade')}</span></div>
        </div>
        ${playerCard(c, idx, p, r)}`;
    } else {
      body = `<div class="ui-stack tight">
          <p class="t-body">${p.age}${tr(' Jahre', ' years')} · ${jobName(p.profession)}${perk ? ` <span class="perk-tag" title="${perk.label}">${tr('Bonus', 'perk')}</span>` : ''}</p>
          ${perk ? `<p class="t-2">${perk.label}</p>` : ''}
          ${numberBlock(c, idx)}
          ${rels ? `<p class="t-2 rel-line">${rels}</p>` : ''}
          ${r.awards?.length ? `<p class="t-2">${sign('star', '★')} ${r.awards.map(awardLabel).join(' · ')}</p>` : ''}
          ${contractBlock(c, idx)}
          ${natBlock(c, idx)}
          ${bonusChips(c, idx)}
          ${p.traits?.length ? `<div class="ui-chips">${p.traits.filter((t) => TRAITS[t]).map((t) => `<span class="ui-chip plain" title="${TRAITS[t].desc}">${TRAITS[t].name}</span>`).join('')}</div>` : ''}
        </div>`;
    }
    const order = this.squadOrder();
    const pos = order.indexOf(idx);
    return `
      <div class="profile" data-swipe="player">
        <div class="profile-nav">
          ${button(`‹ ${tr('Kader', 'Squad')}`, { kind: 'ghost', action: 'playerBack' })}
          <span class="t-2">${pos + 1} / ${order.length}</span>
          <span class="ui-row">${button('‹', { kind: 'icon', action: 'playerStep', value: -1, 'aria-label': tr('Voriger Spieler', 'Previous player') })}${button('›', { kind: 'icon', action: 'playerStep', value: 1, 'aria-label': tr('Nächster Spieler', 'Next player') })}</span>
        </div>
        <div class="profile-head" style="--tier:${tier.color}">
          <div class="profile-card${pulled ? ' m-pull' : ''}">${this.collector(idx, { w: 150, open: false })}</div>
          <div>
            <h3 class="t-h2">${p.name}${this.nameMarks(idx, p, r)}</h3>
            <p class="t-body">${POSITIONS[p.position]} · <span class="badge" style="--c:${tier.color}">${tier.name}</span></p>
            <div class="ui-chips">${this.sundayChip(idx)}${yellowCount(c, idx) ? `<span class="ui-chip" style="--c:#e0b020" title="${tr('Gelbe Karten in der Liga – bei 5 gibt es eine Sperre', 'Yellow cards in the league – five means a ban')}">${tr('Gelb', 'Yellow')} ${yellowCount(c, idx)}/${YELLOW_LIMIT}</span>` : ''}</div>
          </div>
        </div>
        ${uiTabs([['overview', tr('Übersicht', 'Overview')], ['attrs', tr('Attribute', 'Attributes')], ['stats', tr('Statistik', 'Stats')]], tab, 'profileTab')}
        <div class="profile-body">${body}</div>
        ${idx !== captainOf(c) && !isCoach(c, idx) ? `<div class="profile-foot">${button(tr('Zum Kapitän machen', 'Make captain'), { kind: 'ghost', action: 'makeCaptain', value: idx, title: tr(`Führungsstärke ${Math.round(leadership(c, idx) * 100)} – der bisherige Kapitän ${shortName(c, captainOf(c))} wäre angefressen.`, `Leadership ${Math.round(leadership(c, idx) * 100)} – the current captain ${shortName(c, captainOf(c))} would sulk.`) })}${idx !== viceOf(c) ? button(tr('Zum Ersatzkapitän machen', 'Make vice-captain'), { kind: 'ghost', action: 'makeVice', value: idx, title: tr('Trägt die Binde, wenn der Kapitän fehlt oder ausgewechselt wird.', 'Wears the armband when the captain is missing or substituted.') }) : ''}</div>` : ''}
        ${canRelease ? `<div class="profile-foot">${this.confirmRelease === idx ? button(releaseCost(c, idx) ? tr(`Wirklich auflösen? Abfindung ${eur(releaseCost(c, idx))} €`, `Really end his contract? Severance €${eur(releaseCost(c, idx))}`) : tr('Wirklich verabschieden?', 'Really release him?'), { kind: 'danger', action: 'release', value: idx }) : button(tr('Verabschieden', 'Release'), { kind: 'ghost', action: 'release', value: idx })}</div>` : ''}
      </div>`;
  },

  // Spielplan: mit welchen Befehlen die Mannschaft aufläuft. Einsteiger: sechs Pakete,
  // Profi: jede Gruppe einzeln.
  planBlock(all, format, pitch) {
    const orders = Object.fromEntries(Object.entries(all).filter(([g, v]) => orderFits(format, g, v, pitch))); // was der Platz nicht hergibt, steht nicht als eingestellt da
    const active = (pack) => Object.entries(pack.orders).every(([g, v]) => v == null || orders[g] === v);
    // Einsteiger-Pakete als Trainerkarten: jede Karte zeigt, welche Befehle sie setzt.
    const played = this.playedCard;
    this.playedCard = null;
    const simple = SIMPLE_IDS.map((id) =>
      trainerCard({ action: 'planSimple', value: id, title: SIMPLE[id].label, lines: packLines(id), active: active(SIMPLE[id]), played: played === id }),
    ).join('');
    const groups = Object.keys(GROUP_LABELS).map((g) => {
      const chips = Object.keys(ORDERS).filter((k) => k.startsWith(`${g}:`) && orderFits(format, ...k.split(':'), pitch)).map((k) => {
        const v = k.split(':')[1];
        return `<button class="${orders[g] === v ? 'active' : ''}" data-action="planOrder" data-group="${g}" data-value="${v}" title="${ORDERS[k].hint}">${ORDERS[k].label}</button>`;
      }).join('');
      return chips && `<div class="plan-row"><small>${GROUP_LABELS[g]}</small><div class="styles">${chips}</div></div>`;
    }).join('');
    const summary = Object.entries(orders).map(([g, v]) => ORDERS[`${g}:${v}`]?.label).filter(Boolean);
    const pro = coachLevel() === 'profi';
    return `
      <h4>${tr('Spielplan', 'Game plan')} <small>${summary.length ? summary.join(' · ') : tr('nur der Grundstil', 'base style only')}</small></h4>
      <div class="tcard-row">${simple}</div>
      ${played ? `<p class="tp-preview" aria-live="polite"><b>${SIMPLE[played].label}</b> ${tr('ausgespielt – die Tafel zeigt, was sich ändert.', 'played – the board shows what changes.')}</p>` : ''}
      ${pro ? groups : ''}
      ${tasksFit(format) ? this.takerRow() : ''}
      <p class="hint">${tr('Damit laufen die Jungs auf. Im Spiel kannst du jederzeit abweichen.', 'This is how the lads start. You can change it at any time during the match.')} <button class="linkish" data-action="planLevel">${pro ? tr('Weniger Optionen', 'Fewer options') : tr('Alle Befehle zeigen', 'Show all orders')}</button>${summary.length ? ` <button class="linkish" data-action="planReset">${tr('Zurücksetzen', 'Reset')}</button>` : ''}</p>`;
  },

  // Feste Schützen (sim/tasks.js): gilt, wenn er auf dem Platz steht, sonst entscheidet die Mannschaft wie bisher.
  takerRow() {
    const c = this.career, club = humanClub(c), names = { penalty: tr('Elfmeter', 'Penalties'), freekick: tr('Freistöße', 'Free kicks'), corner: tr('Ecken', 'Corners') };
    const men = club.squad.filter((idx) => this.p(idx).position !== 'gk');
    const pick = (kind) => {
      const cur = club.tactic?.takers?.[kind] ?? null;
      return `<label>${names[kind]}: <select data-taker="${kind}"><option value="">${tr('die Mannschaft', 'the team')}</option>${men.map((idx) => `<option value="${idx}" ${idx === cur ? 'selected' : ''}>${esc(this.p(idx).name)}</option>`).join('')}</select></label>`;
    };
    return `<div class="plan-row takers" data-testid="takers"><small>${tr('Feste Schützen', 'Set-piece takers')}</small>${TAKER_KINDS.map(pick).join('')}</div>`;
  },

  // Taktik-Vorlagen (tacticpresets.js): gespeicherte Taktiken mit Namen – ein Tipp stellt alles um. Die Vorlagen stehen oben,
  // Speichern und Umschalten zugeklappt am Ende (ROADMAP 61): erst einstellen, dann benennen.
  presetBlock() {
    const c = this.career;
    const list = presetsOf(c);
    const chips = list.map((p) => `<span class="preset${presetActive(c, p) ? ' active' : ''}"><button data-action="presetApply" data-value="${p.id}" aria-pressed="${presetActive(c, p)}" title="${esc(`${PLAY_STYLES[p.style]?.label ?? ''}`)}">${esc(p.name)}</button><button class="linkish" data-action="presetDelete" data-value="${p.id}" aria-label="${tr(`Vorlage ${esc(p.name)} löschen`, `Delete preset ${esc(p.name)}`)}">${sign('cross', '✕')}</button></span>`).join('');
    return list.length ? `<div class="presets"><p class="ui-section-title">${tr('Meine Taktiken', 'My tactics')} <small>${list.length}/${PRESET_MAX}</small></p><div class="styles">${chips}</div></div>` : '';
  },

  presetSaveBlock() {
    const list = presetsOf(this.career);
    const full = list.length >= PRESET_MAX;
    const title = list.length ? tr('Taktik speichern und im Spiel umschalten', 'Save tactic and switch during the match') : tr('Taktik speichern', 'Save tactic');
    return `<details class="fac-group presets" data-testid="presets" data-keep="presets"${this.keepOpen?.presets ? ' open' : ''}><summary><h4 class="sub">${title} <small>${list.length}/${PRESET_MAX}</small></h4></summary>
      ${list.length ? '' : `<p class="hint">${tr('Noch keine gespeichert. Stell System, Stil und Spielplan ein und gib der Taktik einen Namen.', 'None saved yet. Set system, style and game plan and give the tactic a name.')}</p>`}
      <div class="preset-save"><input data-preset-name maxlength="${NAME_MAX}" placeholder="${tr('Name, z. B. „Auswärts mauern“', 'Name, e.g. "Park the bus away"')}" aria-label="${tr('Name der Taktik', 'Tactic name')}">${button(tr('Aktuelle Taktik speichern', 'Save current tactic'), { kind: 'secondary', action: 'presetSave', 'data-testid': 'preset-save' })}</div>
      ${full ? `<p class="hint">${tr('Alle Plätze belegt – gleicher Name überschreibt, sonst erst eine löschen.', 'All slots used – the same name overwrites, otherwise delete one first.')}</p>` : ''}
      ${this.presetNote ? `<p class="warn">${this.presetNote}</p>` : ''}
      ${list.length ? this.switchBlock(list) : ''}</details>`;
  },

  // Umschalten im Spiel (switches.js): „ab Minute 70, bei Führung → Mauern“.
  switchBlock(presets) {
    const rules = switchesOf(this.career);
    const opt = (v, label, cur) => `<option value="${v}" ${String(v) === String(cur) ? 'selected' : ''}>${esc(label)}</option>`;
    const rows = rules
      .map((r, i) => `<div class="switch-rule" data-testid="switch-rule">
        <label>${tr('ab Minute', 'from minute')} <select data-switch="${i}" data-field="minute">${SWITCH_MINUTES.map((m) => opt(m, m ? String(m) : tr('Anpfiff', 'kick-off'), r.minute)).join('')}</select></label>
        <select data-switch="${i}" data-field="when" aria-label="${tr('Spielstand', 'Score')}">${SWITCH_WHEN.map((w) => opt(w, whenLabel(w), r.when)).join('')}</select>
        <label>→ <select data-switch="${i}" data-field="preset">${presets.map((p) => opt(p.id, p.name, r.preset)).join('')}</select></label>
        <button class="linkish" data-action="switchRemove" data-value="${i}" aria-label="${tr('Regel löschen', 'Delete rule')}">${sign('cross', '✕')}</button></div>`)
      .join('');
    return `<p class="ui-section-title">${tr('Im Spiel umschalten', 'Switch during the match')} <small>${rules.length}/${SWITCH_MAX}</small></p>
      ${rows || `<p class="hint">${tr('Zum Beispiel: ab Minute 70, bei Führung, auf „Mauern“. Im Spiel kannst du jede Taktik auch per Tipp im Taktik-Blatt ausspielen.', 'For example: from minute 70, when leading, switch to "Park the bus". During the match you can also play any tactic with one tap on the tactics sheet.')}</p>`}
      ${rules.length < SWITCH_MAX ? button(tr('Regel hinzufügen', 'Add rule'), { kind: 'secondary', action: 'switchAdd', 'data-testid': 'switch-add' }) : ''}`;
  },

  // Taktik: System, Spielstil, Passung, Spielplan-Befehle (früher oben in der Aufstellung).
  tab_tactic() {
    const c = this.career;
    if (!c.week || this.results) return `<p class="empty">${tr('Die Aufstellung für den nächsten Spieltag gibt es nach dem Wochenstart.', 'The line-up for the next matchday is available once the week starts.')}</p>`;
    const { formation, lineup, format, tactic } = currentLineup(c);
    const board = (f, active) => `<span class="mini-pitch ${active ? 'on' : ''}">${f.map((e) => `<i class="dot-${e.role}" style="left:${((e.x + 1) * 100).toFixed(0)}%;top:${((e.z + 1) * 50).toFixed(0)}%"></i>`).join('')}</span>`;
    const ro = isPresident(c); // Präsidium: Taktik ist Sache des Trainers (lesend)
    const systems = Object.entries(systemsFor(format))
      .map(([id, sys]) => (ro ? `<span class="system ${tactic.system === id ? 'active' : ''}">${board(sys.formation, tactic.system === id)}<b>${sys.label}</b></span>` : `<button class="system ${tactic.system === id ? 'active' : ''}" data-action="tacticSystem" data-value="${id}" aria-pressed="${tactic.system === id}">${board(sys.formation, tactic.system === id)}<b>${sys.label}</b></button>`))
      .join('');
    // Passt der Stil zum Platz und Wetter am Sonntag? Und zu den Berufen der Jungs?
    const pitch = nextPitch(c);
    const fitMark = (id) => {
      const f = pitch ? styleFit(id, pitch).score : 0;
      return f > 0 ? ' <i class="fit good">▲</i>' : f < 0 ? ' <i class="fit bad">▼</i>' : '';
    };
    const offered = stylesFor(pitch), sunday = styleOn(tactic.style, pitch); // Mancher Platz gibt eine Spielweise nicht her
    const styles = Object.entries(PLAY_STYLES).filter(([id]) => STYLE_IDS.includes(id) || offered.includes(id) || tactic.style === id) // neue Spielweisen (newstyles.js) nur, wo es sie gibt
      .map(([id, st]) => (ro ? `<span class="${tactic.style === id ? 'active' : ''}">${st.label}${fitMark(id)}</span>` : `<button class="${tactic.style === id ? 'active' : ''}" data-action="tacticStyle" data-value="${id}" aria-pressed="${tactic.style === id}"${offered.includes(id) ? '' : ' disabled'}>${st.label}${fitMark(id)}</button>`))
      .join('');
    const reasons = pitch ? styleFit(tactic.style, pitch).reasons : [];
    const fitters = lineup.filter((idx) => idx != null && jobFits(tactic.style, this.p(idx).profession)).map((idx) => this.p(idx).name.split(' ')[0]);
    const fitNote = `${reasons.map((r) => `<span class="${r.score > 0 ? 'good' : 'bad'}">${r.score > 0 ? '▲' : '▼'} ${r.text}</span>`).join(' ')}${fitters.length ? ` <span class="good">▲ ${tr('Passt zum Stil (Beruf)', 'Suits the style (job)')}: ${fitters.join(', ')}</span>` : ''}`;
    // Tafel wie im Spiel: zeigt, was System, Stil und Spielplan verstellen.
    this.boardData = { formation, target: planTarget({ plan: [{ style: tactic.style }], orders: [tactic.orders ?? {}] }, 0) };
    return `
      <div class="tactic-board${ro ? ' read-only' : ''}">
        ${ro ? this.coachBanner(tr('Die Taktik legt der Trainer fest.', 'The manager decides the tactics.')) : ''}
        <div class="club-tboard m-board"><span class="tray" aria-hidden="true"></span></div>
        ${ro ? '' : this.presetBlock()}
        <p class="ui-section-title">${tr('System', 'System')} · ${formation.length} ${tr('gegen', 'v')} ${formation.length}</p>
        <div class="systems">${systems}</div>
        <p class="ui-section-title">${tr('Spielstil', 'Playing style')}</p>
        <div class="styles">${styles}</div>
        <p class="hint">${PLAY_STYLES[tactic.style].desc}${DRILL.on ? ` ${ideaText(c, tactic.style)}` : ''}</p>
        ${!offered.includes('fluegel') ? `<p class="hint">${tr(`${pitch.name}: Zwischen den Mauern gibt es keine Flügel, Flügelspiel geht hier nicht.`, `${pitch.name}: there are no wings between the walls, wing play is not possible here.`)}</p>` : ''}
        ${sunday !== tactic.style ? `<p class="hint">${tr(`Am Sonntag spielt ihr ${PLAY_STYLES[sunday].label}: ${PLAY_STYLES[tactic.style].label} gibt der Platz nicht her.`, `On Sunday you will play ${PLAY_STYLES[sunday].label}: the pitch does not allow ${PLAY_STYLES[tactic.style].label}.`)}</p>` : ''}
        ${fitNote ? `<p class="fit-note">${pitch ? `${tr('Sonntag', 'Sunday')}: ${pitch.name}, ${pitch.surface.name}. ` : ''}${fitNote}</p>` : ''}
        ${ro ? '' : this.planBlock(tactic.orders ?? {}, format, pitch) + this.presetSaveBlock()}
      </div>`;
  },

  // Aufstellung direkt auf dem Spielfeld: Spieler antippen, dann Ziel antippen (Position oder Bank)
  // – oder ziehen. Beides führt zu setLineupSlot, der Tausch passiert in der Karriere-Logik.
  lineupPick(target) {
    const c = this.career;
    const { lineup } = currentLineup(c);
    const cur = this.pick;
    if (!cur) {
      this.pick = target;
      return;
    }
    this.pick = null;
    if (cur.slot != null && target.slot === cur.slot) return; // abgewählt
    if (cur.idx != null && target.idx != null) return void (this.pick = target); // Bank → Bank: neue Auswahl
    this.applyLineup(cur, target, lineup);
  },

  applyLineup(a, b, lineup = currentLineup(this.career).lineup) {
    const slot = a.slot ?? b.slot;
    const other = a.slot != null && b.slot != null ? (a.slot === slot ? b.slot : a.slot) : null;
    const idx = a.idx ?? b.idx;
    if (other != null) {
      // Zwei Positionen tauschen (auch mit einer Aushilfe: dann rückt der Spieler einfach um).
      if (lineup[other] != null) setLineupSlot(this.career, slot, lineup[other]);
      else if (lineup[slot] != null) setLineupSlot(this.career, other, lineup[slot]);
      else return;
    } else if (idx != null) setLineupSlot(this.career, slot, idx);
    // Magnet „klackt" an der neuen Stelle ein (einmal, beim nächsten Zeichnen).
    this.justSet = new Set([slot, other].filter((x) => x != null));
    haptic('select');
    this.h.onChange();
  },

  tab_lineup() {
    const c = this.career;
    if (!c.week || this.results) return `<p class="empty">${tr('Die Aufstellung für den nächsten Spieltag gibt es nach dem Wochenstart.', 'The line-up for the next matchday is available once the week starts.')}</p>`;
    const { formation, lineup, bench, tactic } = currentLineup(c);
    const named = reportBench(c, bench); // wer auf dem Spielbericht steht (benchsize.js)
    const benchList = named.length
      ? named.map((idx) => `<li>${this.p(idx).name}${statusFor(c, c.week.availability[idx]) === 'late' ? tr(' <em>(kommt zur 2. Halbzeit)</em>', ' <em>(arrives for the 2nd half)</em>') : ''}</li>`).join('')
      : `<li><em>${tr('niemand', 'nobody')}</em></li>`;
    if (isPresident(c)) {
      const ROLE_P = tr({ gk: 'Tor', def: 'Abwehr', mid: 'Mitte', fwd: 'Sturm' }, { gk: 'GK', def: 'Def', mid: 'Mid', fwd: 'Att' });
      const xi = formation.map((slot, i) => `<li>${ROLE_P[slot.role]}: ${lineup[i] != null ? this.p(lineup[i]).name : tr('Aushilfe', 'Stand-in')}</li>`).join('');
      return `${this.coachBanner(tr('Der Trainer stellt auf.', 'The manager picks the team.'))}<h4>${tr('Startelf', 'Starting line-up')}</h4><ul class="bench">${xi}</ul><h4>${tr('Bank', 'Bench')}</h4><ul class="bench">${benchList}</ul>`;
    }
    if (coachAway(c)) return `<p class="warn">${tr(`Du bist diese Woche nicht da. ${standInName(c).replace(/^d/, 'D')} stellt auf – nach bestem Wissen und Gewissen.`, `You are away this week. ${standInName(c).replace(/^t/, 'T')} picks the team – to the best of his knowledge.`)}</p><h4>${tr('Bank', 'Bench')}</h4><ul class="bench">${benchList}</ul>`;
    const ROLE = tr({ gk: 'Tor', def: 'Abwehr', mid: 'Mitte', fwd: 'Sturm' }, { gk: 'GK', def: 'Def', mid: 'Mid', fwd: 'Att' });
    const pick = this.pick;
    const snap = this.justSet ?? new Set();
    this.justSet = null;
    // Formation liegt in der eigenen Hälfte (x −0,96 … −0,14): auf das ganze Feld strecken, Tor links.
    const left = (x) => (6 + ((x + 0.96) / 0.82) * 84).toFixed(1);
    // Breite Systeme (Großfeld, z bis 0,72) etwas enger, damit die Außen nicht am Rand kleben.
    const maxZ = Math.max(...formation.map((e) => Math.abs(e.z)));
    const zk = maxZ > 0.56 ? 38 / maxZ : 70;
    const top = (z) => (50 + z * zk).toFixed(1);
    const tokens = formation
      .map((slot, i) => {
        const idx = lineup[i];
        const p = idx != null ? this.p(idx) : null;
        const info = p ? oopInfo(p, slot.role, famAt(c, idx, slot.role)) : null;
        const off = !!info;
        const picked = pick?.slot === i;
        return `<button class="lp-token role-${slot.role}${picked ? ' picked' : ''}${p ? '' : ' standin'}${snap.has(i) ? ' snap' : ''}" data-action="slotPick" data-value="${i}" data-drop="slot:${i}" data-drag="slot:${i}" style="--x:${left(slot.x)}%;--y:${top(slot.z)}%" aria-pressed="${picked}" aria-label="${ROLE[slot.role]}: ${p ? p.name : tr('Aushilfe', 'Stand-in')}">
          <span class="lp-shirt">${p ? p.rating : '?'}</span>
          <span class="lp-name">${p ? p.name.split(' ').at(-1) : tr('Aushilfe', 'Stand-in')}</span>${idx != null && fitnessShown(fitnessOf(c, idx)) ? `<span class="lp-fit${fitnessOf(c, idx) < FIT_LOW ? ' low' : ''}" title="${tr('Fitness', 'Fitness')}">${fitnessPct(fitnessOf(c, idx))} %</span>` : ''}
          <span class="lp-role${off ? ' off' : ''}"${off ? ` title="${oopText(info)}"` : ''}>${ROLE[slot.role]}${off ? ` · ${POSITIONS[p.position]}` : ''}</span>
        </button>`;
      })
      .join('');
    // Wer kann rein? Alle mit Zusage, die nicht schon spielen (wie früher in der Auswahlliste).
    const avail = humanClub(c).squad
      .filter((idx) => c.week.availability[idx] === 'yes' && !lineup.includes(idx) && !isBanned(c, idx))
      .map((idx) => ({ idx, p: this.p(idx) }))
      .sort((a, b) => b.p.rating - a.p.rating);
    const late = bench.filter((idx) => statusFor(c, c.week.availability[idx]) === 'late');
    const benchChips = [
      ...avail.map(({ idx, p }) => `<button class="lp-bench${pick?.idx === idx ? ' picked' : ''}${named.includes(idx) ? '' : ' unnamed'}" data-action="benchPick" data-value="${idx}" data-drop="bench:${idx}" data-drag="bench:${idx}" aria-pressed="${pick?.idx === idx}"><b>${p.rating}</b><span>${p.name}</span><small>${POSITIONS[p.position]}${named.includes(idx) ? '' : ` · ${tr('nicht dabei', 'left out')}`}</small></button>`),
      ...late.map((idx) => `<span class="lp-bench late"><b>${this.p(idx).rating}</b><span>${this.p(idx).name}</span><small>${tr('kommt zur 2. Halbzeit', 'arrives for the 2nd half')}</small></span>`),
    ].join('');
    const penalty = bench.filter((idx) => statusFor(c, c.week.availability[idx]) === 'bench'); // Strafbank (ab Stufe 4): nicht in der Startelf, ab Anpfiff einwechselbar
    const penaltyChips = penalty.map((idx) => `<span class="lp-bench late"><b>${this.p(idx).rating}</b><span>${this.p(idx).name}</span><small>${POSITIONS[this.p(idx).position]}</small></span>`).join('');
    const banned = humanClub(c).squad.filter((idx) => isBanned(c, idx));
    const bannedNote = banned.length ? `<p class="warn lp-banned">${tr('Gesperrt', 'Suspended')}: ${banned.map((idx) => `${this.p(idx).name} (${banReason(c.players[idx].ban.reason)}, ${banGames(c, idx)})`).join(' · ')}</p>` : '';
    const gkIdx = formation.findIndex((f) => f.role === 'gk');
    const keeper = lineup[gkIdx] != null ? this.p(lineup[gkIdx]) : null;
    const keeperNote = keeper && keeper.position !== 'gk' ? `<p class="warn">${tr(`Kein Torwart da – ${keeper.name.split(' ')[0]} muss ran. Handschuhe liegen im Kofferraum.`, `No keeper – ${keeper.name.split(' ')[0]} has to go in goal. The gloves are in the boot.`)}</p>` : '';
    // Positionsfremd: wer wo wie viel verliert, samt Gewöhnung (sim/position.js, career/positions.js).
    const oopLines = formation.map((slot, i) => (lineup[i] != null ? [lineup[i], oopInfo(this.p(lineup[i]), slot.role, famAt(c, lineup[i], slot.role))] : null)).filter((x) => x?.[1]);
    const oopNote = oopLines.length ? `<p class="warn lp-oop">${oopLines.map(([idx, info]) => `${shortName(c, idx)}: ${oopText(info)}`).join(' · ')}</p>` : '';
    const chem = chemistry(c, lineup);
    const chemLine = chem.pairs.length
      ? `<p class="chem ${chem.score < 0 ? 'bad' : 'good'}">${tr('Teamchemie', 'Chemistry')} ${chem.score > 0 ? '+' : ''}${chem.score}: ${chem.pairs.map((pr) => `${shortName(c, pr.a)} & ${shortName(c, pr.b)} (${REL[pr.type].plural})`).join(' · ')}</p>`
      : `<p class="chem">${tr('Teamchemie: In dieser Aufstellung kennt sich keiner näher.', 'Chemistry: nobody in this line-up knows each other well.')}</p>`;
    // Wen trennt diese Aufstellung? (career/friends.js, Punkt 42) – Freunde, die da sind, aber nicht in der Startelf stehen.
    const sep = separations(c, lineup.filter((idx) => idx != null), humanClub(c).squad.filter((idx) => c.week?.availability?.[idx] === 'yes'));
    const sepLine = sep.pairs.length || sep.split.length
      ? `<p class="chem bad lp-split">${tr('Trennt Freunde', 'Splits friends')}: ${[...sep.split.map((g) => tr(`Grüppchen ${g.map((i) => shortName(c, i)).join(', ')}`, `clique ${g.map((i) => shortName(c, i)).join(', ')}`)), ...sep.pairs.filter((pr) => !sep.split.some((g) => g.includes(pr.out) && g.includes(pr.in))).map((pr) => tr(`${shortName(c, pr.out)} draußen, Kumpel ${shortName(c, pr.in)} spielt`, `${shortName(c, pr.out)} out, mate ${shortName(c, pr.in)} plays`))].join(' · ')}</p>`
      : '';
    const hint = pick
      ? pick.slot != null
        ? tr('Jetzt eine andere Position zum Tauschen antippen – oder einen Spieler von der Bank.', 'Now tap another position to swap – or a player from the bench.')
        : tr('Jetzt die Position antippen, auf der er spielen soll.', 'Now tap the position he should play.')
      : tr('Spieler antippen, dann Ziel antippen – oder einfach ziehen.', 'Tap a player, then the target – or just drag.');
    return `
      <div class="lineup2${isLight(humanClub(c).kit.shirt) ? ' light-kit' : ''}">
        <div class="lp-head">
          <p class="t-cap">${runningCup(c) ? `${tr('Turnier', 'Tournament')} · ` : ''}${lineupOf(c) ? tr('Eigene Aufstellung', 'Your line-up') : tr('Automatisch aufgestellt (Stärke auf der Position, Form)', 'Picked automatically (strength in position, form)')} · ${PLAY_STYLES[tactic.style].label}</p>
          <div class="ui-row">${pick ? button(tr('Abbrechen', 'Cancel'), { kind: 'ghost', action: 'pickCancel' }) : ''}${button(tr('Automatisch aufstellen', 'Pick automatically'), { action: 'autoLineup' })}${runningCup(c) ? button(tr('Zurück zum Turnier', 'Back to the tournament'), { kind: 'primary', action: 'tab', value: 'cup', 'data-testid': 'lineup-to-cup' }) : ''}</div>
        </div>
        <div class="lp-stage">
          <div class="lp-board m-board"><div class="lp-pitch" aria-label="${tr('Magnettafel', 'Magnet board')}"><i class="lp-box l"></i><i class="lp-box r"></i><i class="lp-mid"></i>${tokens}</div><span class="tray" aria-hidden="true"></span></div>
          <div class="lp-benchcol"><p class="ui-section-title">${tr('Bank', 'Bench')} · ${tr('verfügbar', 'available')}</p>${benchLimited(c) ? `<p class="t-2">${tr(`Auf den Spielbericht dürfen nur ${BENCH_LIMIT.size} Ersatzspieler: ein Torwart und die Stärksten.`, `Only ${BENCH_LIMIT.size} substitutes may be named: one keeper and the strongest.`)}</p>` : ''}
          <div class="lp-benchrow">${benchChips || `<p class="t-2">${tr('niemand', 'nobody')}</p>`}</div>${penaltyChips ? `<p class="ui-section-title">${tr('Auf der Bank (Strafbank)', 'On the bench (penalty bench)')}</p><div class="lp-benchrow">${penaltyChips}</div>` : ''}${bannedNote}</div>
        </div>
        <p class="t-2 lp-hint" aria-live="polite">${hint}</p>
        ${keeperNote}
        ${oopNote}
        ${chemLine}
        ${sepLine}
      </div>`;
  },

  // Gerüchteküche (Unterbereich des Reiters „Transfers“, siehe transfers.js).
  rumorBoard() {
    const c = this.career;
    const w = c.week;
    if (!w || this.results) return `<p class="empty">${tr('Die Gerüchteküche meldet sich nach dem Wochenstart.', 'The rumour mill starts up once the week begins.')}</p>`;
    const club = humanClub(c);
    const full = club.squad.length >= maxSquad(c);
    const cards = w.rumors
      .map((r, i) => {
        const p = this.p(r.idx);
        const tier = tierById(p.tier);
        const known = r.scouted;
        const badge = known ? `<span class="badge" style="--c:${tier.color}">${tier.name}</span>` : '<span class="badge unknown">?</span>';
        const rating = known ? `${tr('Stärke', 'Rating')} ${p.rating}${niveauText(c, p.rating)}` : `${tr('Stärke ca.', 'Rating approx.')} ${r.range[0]}–${r.range[1]}${niveauText(c, (r.range[0] + r.range[1]) / 2, true)}`;
        const traits = known && p.traits.length ? `<p class="traits">${p.traits.map((t) => `<i title="${TRAITS[t].desc}">${TRAITS[t].name}</i>`).join('')}</p>` : '';
        const story = known && p.backstory ? `<p class="story">${p.backstory}</p>` : '';
        const chance = Math.round(recruitChance(c, r) * 100);
        // Was ihm wichtig ist (aufgedeckt durch Zuschauen, Rumfragen oder das Gespräch).
        const motives = knownMotives(r, p);
        const motiveLine = `<p class="motives">${tr('Ihm wichtig', 'Matters to him')}: ${[0, 1].map((k) => (motives[k] ? `<b>${MOTIVES[motives[k]].label}</b>` : '<span class="unknown">?</span>')).join(' · ')}</p>`;
        const off = w.actions <= 0 || coachAway(c);
        let footer;
        if (r.status === 'joined') footer = tr(`<p class="reply ok">„${r.reply}" – ist jetzt im Kader!</p>`, `<p class="reply ok">"${r.reply}" – now in the squad!</p>`);
        else if (r.status === 'declined') footer = tr(`<p class="reply no">„${r.reply}"</p>`, `<p class="reply no">"${r.reply}"</p>`);
        else if (r.talk)
          footer = `<p class="hint">${tr(`Gespräch läuft – wähle ${2 - r.talk.args.length} Argument${r.talk.args.length ? '' : 'e'}:`, `Talk in progress – pick ${2 - r.talk.args.length} argument${r.talk.args.length ? '' : 's'}:`)}</p>
          <div class="actions args">${ARG_IDS.map((a) => `<button data-action="argue" data-value="${i}:${a}" title="${ARGUMENTS[a].hint}" aria-pressed="${r.talk.args.includes(a)}" ${r.talk.args.includes(a) ? 'disabled' : ''}>${ARGUMENTS[a].label}</button>`).join('')}</div>`;
        else
          footer = `<div class="actions">
            <button data-action="scout" data-value="${i}" ${known || off ? 'disabled' : ''}>${tr('Beim Kick zuschauen', 'Watch him play')}</button>
            <button data-action="askAround" data-value="${i}" ${(r.known?.length ?? 0) >= 2 || off ? 'disabled' : ''}>${tr('Rumfragen', 'Ask around')}</button>
            <button class="primary" data-action="talk" data-value="${i}" ${off || full ? 'disabled' : ''}>${tr('Ansprechen', 'Approach')} <small>(${tr('Grundchance', 'base')} ${tr('etwa', 'about')} ${chance} %)</small></button>
          </div>`;
        return `<article class="rumor ${p.tier === 'legende' ? 'legend' : ''}" style="--c:${known ? tier.color : '#666'}">
          <p class="source">${r.source}${r.status === 'open' && r.until != null ? ` <span class="weeks">${r.until - c.round <= 1 ? tr('Nur noch diese Woche', 'This week only') : tr(`Noch ${r.until - c.round} Wochen`, `${r.until - c.round} weeks left`)}</span>` : ''}</p>
          <div class="who">${badge} <b>${p.name}</b>${known && p.title ? ` <em>${p.title}</em>` : ''}
            <small>${p.age}${tr(' J.', ' yrs')} · ${jobName(p.profession)} · ${POSITIONS[p.position]} · ${rating}</small>${jobPerk(p.profession) ? `<small class="perk">${jobPerk(p.profession).label}</small>` : ''}</div>
          ${traits}${story}${r.status === 'open' || r.talk ? motiveLine : ''}${footer}
        </article>`;
      })
      .join('');
    return `
      ${coachAway(c) ? `<p class="warn">${tr('Du bist diese Woche nicht da – Gespräche mit neuen Leuten müssen warten.', 'You are away this week – talks with new players will have to wait.')}</p>` : ''}
      <p class="chat-head">${tr('Kader', 'Squad')} ${club.squad.length}/${maxSquad(c)} · ${tr(`noch ${w.actions} Aktion${w.actions === 1 ? '' : 'en'} diese Woche`, `${w.actions} action${w.actions === 1 ? '' : 's'} left this week`)}${full ? tr(' · Kader voll – erst jemanden verabschieden', ' · squad full – release someone first') : ''}</p>
      <div class="rumor-board m-cork"><p class="rb-title m-hand black">${tr('Gerüchteküche', 'Rumour mill')}</p><div class="rumors">${cards}</div></div>`;
  },

  // Trainingsplan der Mannschaft (career/teamtraining.js): Tage je Woche, Schwerpunkt, Torwarttraining – gilt bis zur Änderung.
  trainingPlanBlock() {
    const c = this.career;
    const pl = trainPlan(c);
    const n = normDays(c);
    const days = Array.from({ length: MAX_DAYS - MIN_DAYS + 1 }, (_, i) => MIN_DAYS + i)
      .map((d) => `<button class="${pl.days === d ? 'active' : ''}" data-action="tplanDays" data-value="${d}" aria-pressed="${pl.days === d}">${d}×${d === n ? ` <small>${tr('üblich', 'usual')}</small>` : ''}</button>`)
      .join('');
    const focus = focusList()
      .map(([id, f]) => `<button class="${pl.focus === id ? 'active' : ''}" data-action="tplanFocus" data-value="${id}" aria-pressed="${pl.focus === id}" title="${f.desc}">${f.name}</button>`)
      .join('');
    const more = pl.days > n ? tr('Mehr Abende auf dem Platz kosten Familie und Kraft – jede Woche.', 'More evenings at the ground cost family time and energy – every week.') : pl.days < n ? tr('Weniger Training: mehr Zeit für die Familie, aber die Jungs entwickeln sich langsamer.', 'Less training: more family time, but the lads develop more slowly.') : tr('So viel trainieren die meisten in dieser Liga.', 'That is how much most clubs train in this league.');
    return `<section class="tplan" data-testid="tplan"><h4>${tr('Trainingsplan', 'Training plan')}</h4>
      <p class="t-2">${planSummary(c)}</p>
      <div class="actions tplan-days">${days}</div>
      <div class="actions tplan-focus">${focus}</div>
      <p class="t-2">${TRAIN_FOCUS[pl.focus].desc} ${more}</p>
      ${DRILL.on ? this.ideaBlock() : ''}
      ${turnoutCounts(c) && c.turnout ? this.turnoutBlock() : ''}
      <label class="tplan-keeper"><input type="checkbox" data-action="tplanKeeper" ${pl.keeper ? 'checked' : ''}> ${tr('Extra-Torwarttraining (kostet etwas Kraft, Torhüter entwickeln sich schneller)', 'Extra keeper training (costs a little energy, keepers develop faster)')}</label>
      <p class="t-2">${tr('Wirkt auf die Entwicklung zum Saisonende.', 'Takes effect on development at the end of the season.')}</p></section>`;
  },

  // Trainingsbeteiligung (career/turnout.js): die drei Fleißigsten und die drei, die am seltensten kommen; mit einem je Woche reden.
  turnoutBlock() {
    const c = this.career, t = c.turnout, all = ranking(c), few = Math.min(3, Math.floor(all.length / 2)), row = (r, ask) =>
      `<li><span>${esc(this.p(r.idx).name)} <small>${tr(`${r.came} von ${r.of} Mal`, `${r.came} of ${r.of} times`)}</small></span>${ask && canTalk(c, r.idx) ? ` <button class="tiny" data-action="turnoutTalk" data-value="${r.idx}">${tr('Ansprechen', 'Have a word')}</button>` : c.players[r.idx].trainTalk > 0 ? ` <em>${tr('hat es versprochen', 'has promised')}</em>` : ''}</li>`;
    return `<details class="fac-group turnout" data-testid="turnout" data-keep="turnout"${this.keepOpen?.turnout ? ' open' : ''}><summary><h4 class="sub">${tr('Trainingsbeteiligung', 'Training attendance')} <small>${tr(`diese Woche ${t.came} von ${t.of}`, `this week ${t.came} of ${t.of}`)}</small></h4></summary>
      <p class="t-cap">${tr('Fast immer da', 'Nearly always there')}</p><ul class="plain">${all.slice(0, few).map((r) => row(r)).join('')}</ul>
      <p class="t-cap">${tr('Selten da', 'Rarely there')}</p><ul class="plain">${all.slice(all.length - few).reverse().map((r) => row(r, true)).join('')}</ul>
      ${t.reply ? `<p class="t-2">${t.reply}</p>` : ''}
      <p class="t-2">${tr('Wer öfter da ist als die anderen, entwickelt sich schneller, wer fehlt, langsamer. Gute Stimmung hilft.', 'Those who turn up more than the rest develop faster, those who skip develop more slowly. Good morale helps.')}</p></details>`;
  },

  // Einstudierte Spielideen (career/playidea.js): die eingestellte immer, dazu bis zu zwei weitere.
  ideaBlock() {
    const c = this.career, list = ideasOf(c), now = styleNow(c), most = IDEA.top.length;
    const ideas = [...new Set([...list, ...stylesFor({ format: matchFormat(c) })])].sort((a, b) => list.includes(b) - list.includes(a)).map((id) => {
      const on = list.includes(id), text = `${PLAY_STYLES[id].label} <small>${pctText(known(c, id))}${id === now ? ` · ${tr('eingestellt', 'in use')}` : ''}</small>`;
      return `<button class="${on ? 'active' : ''}" data-action="tplanIdea" data-value="${id}" aria-pressed="${on}"${id === now || (!on && list.length >= most) ? ' disabled' : ''}>${text}</button>`;
    });
    const pct = (n) => Math.round(IDEA.top[n - 1] * 100);
    return `<div data-testid="ideas"><p class="ui-section-title">${tr('Spielideen einstudieren', 'Practise playing ideas')} · ${list.length}/${most}</p>
      <div class="actions tplan-ideas">${ideas.join('')}</div>
      <p class="t-2">${tr(`Geübt wird immer, was auf der Taktiktafel eingestellt ist. Bis zu zwei weitere könnt ihr mitüben und dann ohne Bruch wechseln. Je mehr es sind, desto weniger sitzt jede einzelne: bei zwei höchstens ${pct(2)} %, bei drei höchstens ${pct(3)} %.`, `You always practise the style set on the tactics board. You can practise up to two more and then switch between them smoothly. The more there are, the less each one settles: ${pct(2)}% at most with two, ${pct(3)}% at most with three.`)}</p></div>`;
  },

  tab_training() {
    const c = this.career;
    const w = c.week;
    if (!w || this.results) return `${this.trainingPlanBlock()}${this.coachTeamBlock()}<p class="empty">${tr('Das nächste Open Training gibt es nach dem Wochenstart.', 'The next open training is available once the week starts.')}</p>`;
    return this.trainingPlanBlock() + this.coachTeamBlock() + this.openTraining();
  },

  // Trainerteam ab der Regionalliga (coachteam.js): Torwarttrainer, Athletiktrainer, Physio und Arzt mit Gehalt.
  coachTeamBlock() {
    const c = this.career;
    if (!teamOpen(c)) return (c.level ?? 1) >= TEAM_FROM - 1 ? `<p class="hint">${tr('Ab der Regionalliga kannst du ein Trainerteam einstellen: Torwarttrainer, Athletiktrainer, Physiotherapeut und Mannschaftsarzt.', 'From the Regionalliga you can hire coaching staff: goalkeeper coach, fitness coach, physiotherapist and team doctor.')}</p>` : '';
    const off = !c.week || this.results;
    const rows = TEAM_ROLE_IDS.map((role) => {
      const h = teamOf(c)[role];
      const r = TEAM_ROLES[role];
      if (h)
        return `<li data-role="${role}"><b>${r.name}:</b> ${esc(h.name)} <span class="stars">${stars(quality5(h.quality))}</span> <small>${eur(currentSalary(c, role))} €${tr('/Monat', '/month')} – ${r.effect}</small>
          <button class="tiny" data-action="teamRelease" data-value="${role}" ${off ? 'disabled' : ''}>${tr('Entlassen', 'Dismiss')}</button></li>`;
      const cands = teamCandidates(c, role)
        .map((x) => `<button class="tiny" data-action="teamHire" data-value="${role}:${x.id}" ${off || (c.cash ?? 0) < x.salary ? 'disabled' : ''}>${esc(x.name)}, ${x.age} ${stars(quality5(x.quality))} · ${eur(x.salary)} €${tr('/Monat', '/month')}</button>`)
        .join('');
      return `<li data-role="${role}"><b>${r.name}:</b> <em>${tr('unbesetzt', 'vacant')}</em><small> – ${r.effect}</small><div class="actions">${cands}</div></li>`;
    }).join('');
    return `<div class="coach-team" data-testid="coach-team"><p class="ui-section-title">${tr('Trainerteam', 'Coaching staff')}</p>
      <ul class="plain staff">${rows}</ul>
      <p class="hint">${tr('Das Gehalt richtet sich nach Liga und Erfahrung und geht jede Woche von der Kasse ab. Jede Saison melden sich neue Bewerber.', 'Wages depend on league and experience and come out of the kitty every week. New applicants come forward every season.')}</p></div>`;
  },

  openTraining() {
    const c = this.career;
    const w = c.week;
    const tt = w.training;
    if (!tt && trainingLocked(c))
      return `<p class="warn">${coachAway(c) ? tr('Du bist diese Woche nicht da.', 'You are away this week.') : tr('Du hast das Training abgegeben, um durchzuschnaufen.', 'You handed over training to catch your breath.')} ${tr('Kein Open Training in dieser Woche.', 'No open training this week.')}</p>`;
    if (!tt)
      return `
        ${tr(`<p>Einmal pro Woche kannst du ein <b>Open Training</b> ausrichten: Aushang beim Bäcker, ein paar Hütchen, Bälle aufpumpen.
        Es kommen sechs Leute aus der Region, die noch keinen Verein haben – meist Hobbykicker, manchmal aber ein <b>Rohdiamant</b>.</p>
        <p>Du baust <b>${MAX_STATIONS} von ${Object.keys(STATIONS).length} Stationen</b> auf. Die Messwerte musst du selbst deuten – danach darfst du zwei Leute einladen.</p>`, `<p>Once a week you can hold an <b>open training</b> session: a notice at the bakery, a few cones, pump up the balls.
        Six people from the area turn up who have no club yet – mostly hobby players, but sometimes a <b>rough diamond</b>.</p>
        <p>You set up <b>${MAX_STATIONS} of ${Object.keys(STATIONS).length} stations</b>. You have to read the results yourself – then you may invite two people.</p>`)}
        <button class="primary" data-action="training" ${c.cash < TRAINING_COST ? 'disabled' : ''}>${tr(`Open Training ausrichten (${TRAINING_COST} €)`, `Hold open training (€${TRAINING_COST})`)}</button>`;
    const done = trainingDone(c);
    const stationButtons = Object.entries(STATIONS)
      .map(([id, st]) => `<button data-action="station" data-value="${id}" class="${tt.stations.includes(id) ? 'active' : ''}" ${tt.stations.includes(id) || done ? 'disabled' : ''}>${st.name}</button>`)
      .join('');
    const best = {};
    for (const id of tt.stations) {
      const vals = tt.trialists.map((t) => Number(t.results[id]));
      best[id] = STATIONS[id].better === 'low' ? Math.min(...vals) : Math.max(...vals);
    }
    const rows = tt.trialists
      .map((t, i) => {
        const p = this.p(t.idx);
        const diamond = done && isRawDiamond(p, c.level);
        const cells = tt.stations.map((id) => `<td class="num ${Number(t.results[id]) === best[id] ? 'best' : ''}">${t.results[id]}</td>`).join('');
        let action = '';
        if (t.status === 'joined') action = tr(`<span class="reply ok">„${t.reply}"</span>`, `<span class="reply ok">"${t.reply}"</span>`);
        else if (t.status === 'declined') action = tr(`<span class="reply no">„${t.reply}"</span>`, `<span class="reply no">"${t.reply}"</span>`);
        else if (done) action = `<button class="primary tiny" data-action="invite" data-value="${i}" ${tt.invites <= 0 ? 'disabled' : ''}>${tr('Einladen', 'Invite')} (${tr('etwa', 'about')} ${Math.round(inviteChance(c, t) * 100)} %)</button>`;
        return `<tr>
          <td><b>${p.name}</b>${diamond ? ` <span class="diamond">${tr('Rohdiamant', 'Rough diamond')}</span>` : ''}<small>${p.age}${tr(' J.', ' yrs')} · ${jobName(p.profession)} · ${POSITIONS[p.position]}</small>
            ${t.notes.length ? `<small class="note">${[...new Set(t.notes)].join(' · ')}</small>` : ''}</td>
          ${cells}<td>${action}</td></tr>`;
      })
      .join('');
    return `
      <p class="chat-head">${tr('Stationen', 'Stations')} ${tt.stations.length}/${MAX_STATIONS}${done ? tr(` · noch ${tt.invites} Einladung${tt.invites === 1 ? '' : 'en'}`, ` · ${tt.invites} invitation${tt.invites === 1 ? '' : 's'} left`) : tr(' · wähle, was du sehen willst', ' · choose what you want to see')}</p>
      <div class="stations">${stationButtons}</div>
      <table class="squad training"><thead><tr><th>${tr('Teilnehmer', 'Trialist')}</th>${tt.stations.map((id) => `<th class="num">${STATIONS[id].name}<small>${STATIONS[id].unit}</small></th>`).join('')}<th></th></tr></thead><tbody>${rows}</tbody></table>`;
  },

  // Teams (Menü flach, 2026-11-06): Jugend, Frauen und Alte Herren auf einer Seite; das zuletzt angesteuerte Team steht oben.
  tab_teams() {
    const c = this.career;
    const parts = [
      ['youth', tr('Jugend', 'Youth'), () => this.tab_youth()],
      ...(c.women ? [['women', tr('Frauen', 'Women'), () => this.tab_women()]] : []),
      ['oldboys', tr('Alte Herren', 'Old boys'), () => this.tab_oldboys()],
      ...((c.level ?? 1) >= RESERVE_FROM || reserveOf(c) ? [['reserve', tr('Zweite Mannschaft', 'Reserves'), () => this.reservePart()]] : []),
      ...(u19Of(c) ? [['u19', tr('A-Jugend', 'U19s'), () => this.u19Part()]] : []),
    ];
    const f = parts.findIndex(([id]) => id === this.teamsFocus);
    if (f > 0) parts.unshift(...parts.splice(f, 1));
    return parts.map(([id, label, html]) => `<section class="teams-part" data-team="${id}"><h3 class="teams-head">${label}</h3>${html()}</section>`).join('');
  },

  // Zweite Mannschaft (reserve.js): melden, Liga mit Tabelle, letzter Spieltag.
  reservePart() {
    const c = this.career;
    const res = reserveOf(c);
    const off = !c.week || this.results;
    if (!res)
      return `<p>${tr('Wer am Wochenende bei der Ersten nicht spielt, bekommt in der Zweiten Spielpraxis – dazu A-Jugendliche ab 18. Eine neue Zweite beginnt in der untersten Klasse und darf höchstens eine Liga unter der Ersten spielen (DFB-Regel).', 'Anyone who does not play for the first team at the weekend gets match practice in the reserves – plus U19 players aged 18 and over. New reserves start in the lowest division and may play at most one league below the first team (DFB rule).')}</p>
        ${canRegister(c) ? button(tr(`Zweite Mannschaft melden (${reserveCost(2)} € je Woche)`, `Register reserves (€${reserveCost(2)} a week)`), { kind: 'secondary', action: 'reserveRegister', disabled: !!off, 'data-testid': 'reserve-register' }) : ''}`;
    const rows = reserveTable(res)
      .map((t, i) => `<tr class="${t.own ? 'me' : ''}"><td class="num">${i + 1}</td><td>${esc(t.own ? `${humanClub(c).name} II` : t.name)}</td><td class="num">${t.w + t.d + t.l}</td><td class="num">${t.gf}:${t.ga}</td><td class="num"><b>${t.p}</b></td></tr>`)
      .join('');
    const last = res.last ? tr(`Letztes Spiel gegen ${esc(res.last.opp)}: ${res.last.gf}:${res.last.ga}.`, `Last game v ${esc(res.last.opp)}: ${res.last.gf}–${res.last.ga}.`) : '';
    const capName = leagueTitle(c, reserveCap(c.level ?? 1));
    return `<p><b>${leagueTitle(c, res.level)}</b> · ${tr('Spieltag', 'Matchday')} ${res.round}/${RESERVE_ROUNDS} · ${reserveCost(res.level)} €${tr(' je Woche', ' a week')}</p>
      ${last ? `<p>${last}</p>` : ''}
      <table class="table reserve-table"><thead><tr><th>#</th><th>${tr('Verein', 'Club')}</th><th>${tr('Sp.', 'P')}</th><th>${tr('Tore', 'Goals')}</th><th>${tr('Pkt.', 'Pts')}</th></tr></thead><tbody>${rows}</tbody></table>
      <p class="hint">${tr(`Zwei steigen auf, drei ab. Höchstens bis ${capName} – eine Liga unter der Ersten.`, `Two go up, three go down. At most ${capName} – a league below the first team.`)}</p>
      ${button(this.confirmWithdraw ? tr('Wirklich abmelden? Nochmal tippen', 'Really withdraw? Tap again') : tr('Zweite abmelden', 'Withdraw reserves'), { kind: 'ghost', action: 'reserveWithdraw', disabled: !!off })}`;
  },

  // A-Jugend als eigenes Team (u19.js): Liga bzw. Runde der Nachwuchsliga, Tabelle, letzter Spieltag, bisherige Saisons.
  u19Part() {
    const c = this.career;
    const u = u19Of(c);
    const g = u.group;
    const rows = u19Table(g)
      .map((t, i) => `<tr class="${t.own ? 'me' : ''}"><td class="num">${i + 1}</td><td>${esc(t.own ? `${humanClub(c).name} U19` : t.name)}</td><td class="num">${t.w + t.d + t.l}</td><td class="num">${t.gf}:${t.ga}</td><td class="num"><b>${t.pts}</b></td></tr>`)
      .join('');
    const last = u.last ? tr(`Letztes Spiel ${u.last.home ? 'gegen' : 'bei'} ${esc(u.last.opp)}: ${u.last.gf}:${u.last.ga}.`, `Last game ${u.last.home ? 'v' : 'at'} ${esc(u.last.opp)}: ${u.last.gf}–${u.last.ga}.`) : '';
    const rule = u.tier === 'nwl'
      ? tr('Vorrunde: die ersten zwei in die Meisterrunde, die übrigen in die Hauptrunde. Die vier Besten jeder Meisterrunden-Gruppe spielen um die Deutsche Meisterschaft.', 'First phase: the top two go into the championship round, the rest into the main round. The best four of each championship group play for the national title.')
      : tr('Wer nach der Hinrunde vorne steht, steigt direkt in die Hauptrunde der Nachwuchsliga auf. Mit einem Leistungszentrum spielt die A-Jugend immer dort.', 'Whoever is top at the halfway mark goes straight up to the main round of the Youth League. With a youth academy (NLZ) the U19s always play there.');
    const hist = u.history.length ? `<p class="hint">${u.history.slice(-4).map((h) => `${tr('Saison', 'Season')} ${h.season}: ${phaseName(h.phase)} ${h.place}.${h.endrunde ? (h.endrunde === 'meister' ? tr(' · Meister!', ' · Champions!') : ` · ${tr('Endrunde', 'Finals')}: ${h.endrunde}`) : ''}`).join(' · ')}</p>` : '';
    return `<p><b>${phaseName(g.phase)}</b> · ${tr('Spieltag', 'Matchday')} ${g.round} · ${u19Cost(u.tier)} €${tr(' je Woche', ' a week')}</p>
      ${last ? `<p>${last}</p>` : ''}
      <table class="table reserve-table" data-testid="u19-table"><thead><tr><th>#</th><th>${tr('Verein', 'Club')}</th><th>${tr('Sp.', 'P')}</th><th>${tr('Tore', 'Goals')}</th><th>${tr('Pkt.', 'Pts')}</th></tr></thead><tbody>${rows}</tbody></table>
      <p class="hint">${rule} ${tr('Wer mindestens fünfmal spielt, entwickelt sich schneller – je höher die Runde, desto mehr.', 'Anyone who plays at least five times develops faster – the higher the round, the more.')}</p>${hist}`;
  },

  tab_youth() {
    const c = this.career;
    const club = humanClub(c);
    const full = club.squad.length >= maxSquad(c);
    const prospects = c.youth.prospects
      .map((idx) => ({ idx, p: this.p(idx) }))
      .sort((a, b) => b.p.rating - a.p.rating)
      .map(({ idx, p }) => {
        const talent = playerTalentGuess(c, idx)?.text ?? (p.rating >= 50 ? tr('großes Talent', 'big talent') : p.rating >= 40 ? tr('solide', 'solid') : tr('noch roh', 'still raw'));
        return `<tr><td><b>${p.name}</b><small>${p.age}${tr(' J.', ' yrs')} · ${jobName(p.profession)}${p.parentName ? ` · ${tr('Sohn von', 'son of')} ${p.parentName}` : ''}</small></td><td>${POSITIONS[p.position]}</td>
          <td class="num">${p.rating}</td><td><em>${talent}</em></td>
          <td><button class="primary tiny" data-action="promote" data-value="${idx}" ${full ? 'disabled' : ''}>${tr('Hochziehen', 'Promote')}</button></td></tr>
          <tr class="bridge-row"><td colspan="5">${bridgeLine(this, c, idx)}</td></tr>`;
      })
      .join('');
    const alumni = c.alumni.length
      ? c.alumni.map((a) => tr(`<li>${a.name} – ${a.apps} Spiele, ${a.goals} Tore · ${a.role} (seit Saison ${a.season + 1})</li>`, `<li>${a.name} – ${a.apps} games, ${a.goals} goals · ${roleName(a.role)} (since season ${a.season + 1})</li>`)).join('')
      : `<li><em>${tr('noch niemand – der Verein ist jung', 'nobody yet – the club is young')}</em></li>`;
    // Unterreiter: A-Jugend, Jugendmannschaften (gemessen am Handy: beides zusammen 5,4 Bildschirmhöhen), Talente anderer Vereine,
    // Ehrenamt & Ehemalige.
    const sub = ['own', 'teams', 'scout', 'club'].includes(this.youthTab) ? this.youthTab : 'own';
    const scouts = scoutList(c).filter((k) => k.status === 'open').length;
    const subTabs = uiTabs([['own', tr('A-Jugend', 'U19s')], ['teams', tr('Jugendteams', 'Youth teams')], ['scout', tr('Andere Vereine', 'Other clubs'), scouts || null], ['club', tr('Ehrenamt & Ehemalige', 'Volunteers & alumni')]], sub, 'youthTab');
    if (sub === 'scout') return `${subTabs}${this.scoutBlock()}`;
    if (sub === 'teams') return `${subTabs}${this.academyBlock()}`;
    if (sub === 'club')
      return `${subTabs}
      ${this.staffBlock()}
      <h4>${tr('Ehemalige', 'Former players')}</h4>
      <ul class="plain">${alumni}</ul>`;
    return `${subTabs}
      <h4>${tr('A-Jugend (16–19)', 'U19s (16–19)')}</h4>
      ${prospects
        ? `<table class="squad prospects"><thead><tr><th>${tr('Talent', 'Talent')}</th><th>${tr('Pos.', 'Pos.')}</th><th>${tr('Stärke', 'Rating')}</th><th>${tr('Einschätzung', 'Assessment')}</th><th></th></tr></thead><tbody>${prospects}</tbody></table>
           <p class="empty">${tr('Talente entwickeln sich auch in der Jugend. Mit 20 wechseln sie zum Nachbarn, wenn du sie nicht hochziehst.', 'Talents develop in the youth team too. At 20 they leave for a neighbouring club if you do not promote them.')}${full ? tr(' Kader voll – erst Platz schaffen.', ' Squad full – make room first.') : ''}</p>
           <p class="empty">${tr(`Bis zu ${MAX_UP} dürfen bei der Ersten mittrainieren: Sie lernen schneller, und nach ${REIFE_WEEKS} Wochen kennen sie das Tempo – sonst sind sie nach dem Hochziehen erst einmal nervös. Ein Pate (ab ${PATE_AGE}) bringt ihnen noch mehr bei.`, `Up to ${MAX_UP} can train with the first team: they learn faster, and after ${REIFE_WEEKS} weeks they know the pace – otherwise they are nervous after promotion. A mentor (${PATE_AGE}+) teaches them even more.`)}</p>`
        : `<p class="empty">${tr('Kein Talent in der A-Jugend. Der nächste Jahrgang kommt zur neuen Saison.', 'No talent in the U19s. The next intake arrives with the new season.')}</p>`}`;
  },

  // Ehrenamt: jedes Amt selbst besetzen – aus dem Kader (umsonst) oder per Aushang (Pauschale).
  staffBlock() {
    const c = this.career;
    const off = !c.week || this.results;
    const deps = { playerOf: (cc, idx) => this.p(idx), squad: humanClub(c).squad };
    const effect = { ...Object.fromEntries(Object.entries(STAFF_ROLES).map(([id, r]) => [id, r.effect])), jugendleiter: tr('Je besser, desto mehr und bessere Talente.', 'The better, the more and better talents.') };
    const rows = STAFF_ROLE_IDS.map((role) => {
      const h = holderOf(c, role);
      const coachRole = role === 'cotrainer' || role === 'jugendleiter';
      const how = h ? (h.outside ? tr(`per Aushang · ${feeOf(role)} € Pauschale im Monat`, `via notice · €${feeOf(role)} allowance a month`) : h.playing ? tr('aus dem Kader, macht es nebenher', 'from the squad, does it on the side') : role === 'jugendleiter' && h.from == null ? tr('seit Jahren dabei', 'here for years') : tr('Ehemaliger', 'former player')) : '';
      const holderLine = h
        ? `<b>${h.name}</b>${role === 'jugendleiter' ? ` <span class="stars">${stars(quality5(h.quality))}</span>` : ''} <small>${how}</small>`
        : `<em>${tr('unbesetzt', 'vacant')}</em>`;
      const cands = squadCandidates(c, role, deps);
      const out = outsideCandidate(c, role);
      const pick = cands.length
        ? `<select data-staff-pick="${role}" ${off ? 'disabled' : ''}>${cands.map((x) => `<option value="${x.idx}">${x.name}${coachRole ? ` ${starText(quality5(x.quality))}` : ''}</option>`).join('')}</select>
           <button class="tiny" data-action="staffSquad" data-value="${role}" ${off ? 'disabled' : ''}>${tr('Aus dem Kader', 'From the squad')}</button>`
        : '';
      const broke = !canAffordOutside(c, role);
      const outside = `<button class="tiny" data-action="staffOutside" data-value="${role}" ${off || broke ? 'disabled' : ''} title="${tr(`${role === 'cotrainer' ? 'Übungsleiterpauschale' : 'Ehrenamtspauschale'} (steuerfrei)`, `${role === 'cotrainer' ? 'Coaching allowance' : 'Volunteer allowance'} (tax-free)`)}">${tr('Aushang', 'Notice')}: ${out.name}, ${out.age}${role === 'jugendleiter' ? ` ${stars(quality5(out.quality))}` : ''} · ${feeOf(role)} €${tr('/Monat', '/month')}</button>${broke ? `<small class="warn">${tr(`Kasse reicht nicht für den ersten Monat (${feeOf(role)} €).`, `Not enough in the kitty for the first month (€${feeOf(role)}).`)}</small>` : ''}`;
      const actions = h && role !== 'jugendleiter'
        ? `<button class="tiny" data-action="staffRelease" data-value="${role}" ${off ? 'disabled' : ''}>${tr('Amt abgeben', 'Release')}</button>`
        : `<div class="actions staff-pick">${pick}${h?.outside && role === 'jugendleiter' ? '' : outside}</div>`;
      return `<li data-role="${role}"><b>${roleLabelCap(role)}:</b> ${holderLine}<small> – ${effect[role]}</small>${actions}</li>`;
    }).join('');
    return `<h4>${tr('Ehrenamt', 'Volunteers')}</h4>
      <ul class="plain staff">${rows}</ul>
      <p class="empty">${tr(`Ohne Co-Trainer, Wirt oder Platzwart kostet dich jede Woche mehr Kraft. Wer zum Team an der Linie gehört, sitzt beim Spiel mit auf der Trainerbank. Ein Spieler ab ${STAFF_MIN_AGE} macht es umsonst nebenher, verlässt er den Verein, ist das Amt wieder frei. Auf den Aushang meldet sich jemand von außen, der die steuerfreie Pauschale bekommt (Trainer ${UEBUNGSLEITER_MONTH} €, sonst ${EHRENAMT_MONTH} € im Monat). Ist die Kasse leer, hört er auf.`, `Without an assistant manager, a bar manager or a groundsman every week costs you more energy. Everyone on the touchline team sits on the bench during matches. A player aged ${STAFF_MIN_AGE}+ does it for free on the side; if he leaves the club, the post is vacant again. Someone from outside answers the notice and gets the tax-free allowance (coach €${UEBUNGSLEITER_MONTH}, otherwise €${EHRENAMT_MONTH} a month). If the kitty runs dry, he quits.`)}</p>`;
  },

  // Jahrgänge E bis B: je Mannschaft ein Trainer und ein Trainingsschwerpunkt.
  academyBlock() {
    const c = this.career;
    const kids = [...(c.youth.kids ?? []), ...ownKids(c)];
    const teamsState = initTeams(c);
    const off = !c.week || this.results;
    const teams = TEAMS.map((t) => {
      const st = teamsState[t.id];
      const list = kids.filter((k) => teamOfAge(k.age)?.id === t.id).sort((a, b) => b.age - a.age);
      const rows = list
        .map((k) => `<li class="${k.own ? 'own' : ''}"><b>${k.name}</b>${k.own ? ` <span class="me-tag">${k.girl ? tr('Tochter', 'daughter') : tr('Sohn', 'son')}</span>` : ''} <small>${k.age}${tr(' J.', ' yrs')} · ${POSITIONS[k.position]}</small>
          <span class="stars" title="${tr('Einschätzung des Jugendleiters', 'Youth director\'s assessment')}">${stars(talentGuess(c, k))}</span><span class="me-bar mini"><i style="--v:${Math.round(k.joy * 100)}%"></i><small>${tr('Spaß', 'fun')}</small></span>${kidTags(c, k)}</li>`)
        .join('');
      const coach = st.coach;
      const coachLine = coach
        ? `<p class="yt-coach"><b>${tr('Trainer', 'Coach')}:</b> ${coach.kind === 'du' ? tr('du selbst', 'you') : coach.name} <span class="stars">${stars(quality5(coach.kind === 'du' ? selfQuality(c) : coach.quality))}</span> <small>${COACH_KINDS[coach.kind].label}${coach.licence ? ' · C-Lizenz' : ''}${coach.kind === 'du' ? tr(` · kostet dich ${SELF_ENERGY} Kraft pro Woche`, ` · costs you ${SELF_ENERGY} energy a week`) : ''}</small>
            ${st.course ? `<small class="course">${tr(`Lizenzkurs läuft – noch ${Math.max(1, st.course.until - c.round)} Wo.`, `Licence course running – ${Math.max(1, st.course.until - c.round)} wks left`)}</small>` : coach.kind !== 'du' && !coach.licence ? `<button class="tiny" data-action="youthCourse" data-value="${t.id}" ${off || c.cash < COURSE_COST ? 'disabled' : ''} title="${tr('Vier Wochen, danach deutlich besser', 'Four weeks, clearly better afterwards')}">${tr(`C-Lizenz-Kurs (${COURSE_COST} €)`, `C licence course (€${COURSE_COST})`)}</button>` : ''}</p>`
        : `<p class="yt-coach warn"><b>${tr('Kein Trainer!', 'No coach!')}</b> ${tr('Training fällt aus, die Kinder verlieren den Spaß. Ohne Trainer zum Saisonende wird das Team abgemeldet.', 'Training is cancelled, the kids lose interest. Still no coach at the end of the season and the team is withdrawn.')}</p>
           <div class="actions">${coachCandidates(c, t.id).map((cand) => `<button class="tiny" data-action="youthCoach" data-value="${t.id}:${cand.kind}" ${off ? 'disabled' : ''}>${COACH_KINDS[cand.kind].label}${cand.kind === 'du' ? '' : `: ${cand.name ?? this.p(cand.idx).name}`} <span class="stars">${stars(quality5(cand.quality))}</span></button>`).join('')}</div>`;
      const focusBtns = Object.entries(FOCUS)
        .map(([id, f]) => {
          const fit = FOCUS_FIT[t.id][id];
          return `<button class="${st.focus === id ? 'active' : ''}${fit < 0.7 ? ' early' : ''}" data-action="youthFocus" data-value="${t.id}:${id}" ${off ? 'disabled' : ''} aria-pressed="${st.focus === id}" title="${f.desc} – ${fitLabel(fit)}">${f.name}</button>`;
        })
        .join('');
      const fit = FOCUS_FIT[t.id][st.focus];
      return `<article class="youth-team"><h5>${t.name} <small>(${t.ages[0]}–${t.ages[1]}${tr(' J.', ' yrs')})</small></h5>
        ${coachLine}
        <div class="actions yt-focus">${focusBtns}</div>
        <p class="hint">${FOCUS[st.focus].name}: ${tr('für dieses Alter', 'for this age')} <b>${fitLabel(fit)}</b>.</p>
        ${youthLeagueLine(c, t.id)}
        ${rows ? `<ul class="plain">${rows}</ul>` : `<p class="empty">${tr('Keine Kinder in diesem Jahrgang.', 'No kids in this age group.')}</p>`}</article>`;
    }).join('');
    const last = c.youth.results?.at(-1);
    return `<h4>${tr('Jugendmannschaften', 'Youth teams')}</h4>
      <p class="empty">${tr('Jede Mannschaft hat ihren Trainer und ihren Schwerpunkt. Faustregel: Kleine spielen und lernen Technik, Große lernen Spielverständnis, Kondition und Turnierhärte. Mit 16 geht es in die A-Jugend – Mädchen ins Frauenteam, sobald es eins gibt.', 'Each team has its coach and its focus. Rule of thumb: little ones play and learn technique, older ones learn game sense, fitness and tournament toughness. At 16 they move up to the U19s – girls to the women\'s team once there is one.')}</p>
      <div class="youth-teams">${teams}</div>
      ${last ? `<p>${tr('Letzte Saison', 'Last season')}: ${last.results.map(resultLabel).join(' · ')}</p>` : ''}
      ${c.youth.nlz?.length ? `<p class="yt-nlz"><b>${tr('Aus unserer Jugend im Leistungszentrum', 'From our youth section to an academy')}:</b> ${c.youth.nlz.map((n) => tr(`${n.name} (${n.club}, Saison ${n.season}, ${n.amount.toLocaleString('de-DE')} € Ausbildungsentschädigung)`, `${n.name} (${n.club}, season ${n.season}, €${n.amount.toLocaleString('de-DE')} training compensation)`)).join(' · ')}</p>` : ''}`;
  },

  // Talente anderer Vereine (eigener Unterreiter der Jugend).
  scoutBlock() {
    const c = this.career;
    return `<h4>${tr('Talente bei anderen Vereinen', 'Talents at other clubs')}</h4>
      <p class="empty">${tr('Einmal pro Woche kannst du die Eltern eines Talents ansprechen. Kostet Kraft – und die anderen Vereine mögen das gar nicht.', 'Once a week you can approach a talent\'s parents. It costs energy – and the other clubs really don\'t like it.')}</p>
      <ul class="plain scout-kids">${scoutList(c)
        .map((k) => `<li><b>${k.name}</b> <small>${k.age}${tr(' J.', ' yrs')} · ${POSITIONS[k.position]} · ${k.club}</small> <span class="stars">${stars(talentGuess(c, k))}</span>
          ${k.status === 'open' ? `<button class="tiny" data-action="poachKid" data-value="${k.id}" ${!c.week || c.week.poached || this.results ? 'disabled' : ''}>${tr('Ansprechen', 'Approach')} (${tr('etwa', 'about')} ${Math.round(poachChance(c, k) * 100)} %)</button>` : `<small class="reply ${k.status === 'joined' ? 'ok' : 'no'}">${k.reply}</small>`}</li>`)
        .join('')}</ul>`;
  },
};

// A-Jugend: Mittrainieren (mit Reife) und Pate.
function bridgeLine(ui, c, idx) {
  const rec = c.players[idx] ?? {};
  const off = !c.week || ui.results;
  const full = !rec.trainsUp && trainingUp(c).length >= MAX_UP;
  const reife = Math.round(reifeOf(c, idx) * 100);
  const pate = pateOf(c, idx);
  const options = [pate, ...pateCandidates(c)].filter((x) => x != null);
  return `<span class="bridge"><button class="tiny${rec.trainsUp ? ' active' : ''}" data-action="trainUp" data-value="${idx}" aria-pressed="${!!rec.trainsUp}" ${off || full ? 'disabled' : ''}>${rec.trainsUp ? tr('trainiert bei der Ersten', 'trains with the first team') : tr('bei der Ersten mittrainieren', 'train with the first team')}</button>
    <span class="reife" title="${tr('Reife: kennt das Tempo der Herren', 'Readiness: knows the pace of senior football')}">${tr('Reife', 'Ready')} ${reife} %</span>
    <label>${tr('Pate', 'Mentor')}: <select data-pate="${idx}" ${off ? 'disabled' : ''}><option value="">${tr('keiner', 'none')}</option>${options.map((m) => `<option value="${m}" ${m === pate ? 'selected' : ''}>${ui.p(m).name} (${ui.p(m).age})</option>`).join('')}</select></label></span>`;
}

// Spielbetrieb eines Jugendteams: letztes Spiel, Platz, Tabelle zum Aufklappen.
function youthLeagueLine(c, id) {
  const t = youthLeague(c).teams[id];
  const g = t.games.at(-1);
  const score = g ? `${g.gf}:${g.ga} ${g.home ? tr('gegen', 'v') : tr('bei', 'at')} ${g.opp}` : tr('noch kein Spiel', 'no game yet');
  if (FESTIVAL_TEAMS.includes(id)) return `<p class="yt-league"><b>${tr('Spielfest', 'Festival')}:</b> ${score} <small>${tr('· ohne Tabelle (Kinderfußball-Reform)', '· no table (kids\' football reform)')}</small></p>`;
  if (!g) return `<p class="yt-league"><b>${tr('Kreisliga', 'District league')}:</b> ${score}</p>`;
  const rows = youthTable(c, id, tr('Wir', 'Us'))
    .map((r, i) => `<tr class="${r.own ? 'own' : ''}"><td>${i + 1}.</td><td>${r.name}</td><td>${r.p}</td><td>${r.gf}:${r.ga}</td><td><b>${r.w * 3 + r.d}</b></td></tr>`)
    .join('');
  return `<details class="yt-league"><summary><b>${tr('Kreisliga', 'District league')}:</b> ${tr(`Platz ${youthPos(c, id)} von 6`, `${youthPos(c, id)} of 6`)} · ${score}</summary>
    <table class="yt-table"><tr><th></th><th></th><th>${tr('Sp.', 'P')}</th><th>${tr('Tore', 'Goals')}</th><th>${tr('Pkt.', 'Pts')}</th></tr>${rows}</table></details>`;
}

// Merkmale eines Kindes (Entwicklung, Schule, Eltern, Fußballverbot) – eigene Zeile.
function kidTags(c, k) {
  if (k.own) return '';
  const tags = personaTags(k).map((t) => `<span class="kid-tag"${t.title ? ` title="${t.title}"` : ''}>${t.text}</span>`);
  if (k.stuetzpunkt) tags.unshift(`<span class="kid-tag star" title="${tr('Zusatztraining einmal pro Woche am DFB-Stützpunkt', 'Extra session once a week at the DFB centre')}">${tr('DFB-Stützpunkt', 'DFB centre')}</span>`);
  if ((k.banUntil ?? -1) > c.round) tags.push(`<span class="kid-tag warn">${tr('Fußballverbot', 'Football ban')}</span>`);
  return tags.length ? `<span class="kid-tags">${tags.join('')}</span>` : '';
}

// Können (0–1) als ein bis fünf Sterne.
const quality5 = (q) => Math.max(1, Math.min(5, Math.round(q * 5)));

// Fitness-Chip: nur, wenn jemand nicht ganz fit ist (Farbe UND Text).
function fitChip(c, idx) {
  const f = fitnessOf(c, idx);
  if (!fitnessShown(f)) return '';
  return `<span class="ui-chip" style="--c:${f < FIT_LOW ? '#d9534f' : '#e0b020'}" title="${tr('Fitness – unter 70 % steigt das Verletzungsrisiko', 'Fitness – below 70 % the injury risk goes up')}">${sign('heart')}${tr('Fitness', 'Fitness')} ${fitnessPct(f)} %</span>`;
}

// Kleine Plakette auf der Sammelkarte (Kopfzeile): Zahl + Farbe, Erklärung im Tooltip.
function fitBadge(c, idx) {
  const f = fitnessOf(c, idx);
  if (!fitnessShown(f)) return '';
  return `<span class="fit-badge${f < FIT_LOW ? ' low' : ''}" title="${tr('Fitness', 'Fitness')} ${fitnessPct(f)} %">${fitnessPct(f)} %</span>`;
}

// Was die Fitness ausmacht – in Worten.
function fitHint(c, idx, p) {
  const f = fitnessOf(c, idx);
  const cap = fitnessCap(p);
  const lines = [];
  if (f >= 0.95) lines.push(tr('Topfit.', 'Fully fit.'));
  else lines.push(tr('Startet mit weniger Puste und wird bis zum nächsten Spieltag ein Stück fitter.', 'Starts with less in the tank and gets a bit fitter by the next matchday.'));
  if (f < FIT_LOW) lines.push(tr('Unter 70 %: höheres Verletzungsrisiko – vielleicht lieber schonen.', 'Below 70 %: higher injury risk – maybe give him a rest.'));
  const legs = Math.round((c.players[idx]?.legs ?? 0) * 100); // camps.js
  if (legs) lines.push(tr(`Aus dem Trainingslager: Ausdauer +${legs}, lässt von Spieltag zu Spieltag nach.`, `From the training camp: stamina +${legs}, fading from matchday to matchday.`));
  if (cap < 0.98) lines.push(tr(`Mit ${p.age} sind mehr als ${Math.round(cap * 100)} % nicht mehr drin.`, `At ${p.age}, more than ${Math.round(cap * 100)} % is out of reach.`));
  if (SHIFT_JOBS.includes(p.profession)) lines.push(tr('Schichtarbeit: In manchen Wochen kommt er müde aus der Nachtschicht.', 'Shift work: some weeks he comes in tired from the night shift.'));
  return lines.join(' ');
}

// Spielerkarte im Kader: Formkurve der letzten Noten, Stärke über die Saisons,
// Auszeichnungen vom Kreisblatt.
// Feste Rückennummer (numbers.js): Auswahl aus den freien Nummern; eine vergebene Nummer tauscht mit ihrem Träger.
function numberBlock(c, idx) {
  const n = numberOf(c, idx);
  if (n == null) return '';
  const gone = new Set(retiredNumbers(c).map((r) => r.n));
  const opts = [];
  for (let x = 1; x <= NUMBER_MAX; x++) if (!gone.has(x)) opts.push(`<option value="${x}" ${x === n ? 'selected' : ''}>${x}</option>`);
  return `<p class="t-2 shirt-no"><label>${tr('Rückennummer', 'Shirt number')} <select data-shirtno="${idx}" data-testid="shirt-number">${opts.join('')}</select></label> <small>${tr('Trägt sie schon jemand, tauscht ihr.', 'If someone already wears it, the two swap.')}</small></p>`;
}

function playerCard(c, idx, p, r) {
  const gradeTxt = (g) => tr(g.toFixed(1).replace('.', ','), g.toFixed(1));
  const recent = r.recent ?? [];
  // Note 1 = sehr gut → hoher Balken, 6 = schwach → niedriger Balken.
  const bars = recent.length
    ? `<div class="form-bars">${recent.map((g) => `<span style="--h:${Math.round(((6 - g.grade) / 5) * 100)}%" class="${g.grade <= 2 ? 'good' : g.grade >= 4 ? 'bad' : ''}" title="${tr('Spieltag', 'Matchday')} ${g.round + 1}: ${gradeTxt(g.grade)}"><i></i><b>${gradeTxt(g.grade)}</b></span>`).join('')}</div>`
    : `<p class="hint">${tr('Noch keine Noten – erst ein paar Spiele machen.', 'No grades yet – play a few matches first.')}</p>`;
  const seasons = [...(r.seasons ?? []), { season: c.season, rating: p.rating, apps: r.apps, goals: r.goals, assists: r.assists, avg: r.graded ? r.gradeSum / r.graded : null, now: true }];
  const rows = seasons
    .map((x, i) => {
      const prev = seasons[i - 1]?.rating;
      const delta = prev == null ? '' : x.rating > prev ? ` <span class="up">+${x.rating - prev}</span>` : x.rating < prev ? ` <span class="down">${x.rating - prev}</span>` : '';
      const xg = x.now ? seasonXg({ an: r.an }) : seasonXg(x);
      return `<tr><td>${x.now ? tr('jetzt', 'now') : `S${x.season}`}</td><td class="num">${x.rating}${delta}</td><td class="num">${x.apps}</td><td class="num">${x.goals}</td><td class="num">${xg != null ? xgShort(xg) : '–'}</td><td class="num">${x.assists}</td><td class="num">${x.avg != null ? gradeTxt(x.avg) : '–'}</td></tr>`;
    })
    .join('');
  const awards = (r.awards ?? []).map((a) => `<li>${sign('star', '★')} ${awardLabel(a)}</li>`).join('');
  const total = r.total ? tr(`Karriere bei uns: ${r.total.apps + r.apps} Spiele, ${r.total.goals + r.goals} Tore, ${r.total.assists + r.assists} Vorlagen.`, `Career with us: ${r.total.apps + r.apps} games, ${r.total.goals + r.goals} goals, ${r.total.assists + r.assists} assists.`) : '';
  return `<div class="card-grid">
    <div><h4>${tr('Formkurve', 'Form')} <small>${tr('letzte Noten', 'recent grades')}</small></h4>${bars}</div>
    <div><h4>${tr('Fitness', 'Fitness')} ${fitnessPct(fitnessOf(c, idx))} %</h4><p class="hint">${fitHint(c, idx, p)}</p></div>
    <div><h4>${tr('Verlauf', 'History')}</h4><table class="mini"><thead><tr><th></th><th>${tr('Stärke', 'Rating')}</th><th>${tr('Sp.', 'Apps')}</th><th>${tr('Tore', 'Goals')}</th><th>xG</th><th>${tr('Vorl.', 'Ast.')}</th><th>Ø</th></tr></thead><tbody>${rows}</tbody></table>${playerLine(r)}<p class="hint">${total}</p></div>
    ${awards ? `<div><h4>${tr('Auszeichnungen', 'Awards')}</h4><ul class="awards">${awards}</ul></div>` : ''}
    ${jobPerk(p.profession) ? `<div><h4>${tr('Beruf', 'Job')}: ${jobName(p.profession)}</h4><p class="hint">${jobPerk(p.profession).label}</p></div>` : ''}
  </div>`;
}

// Spielweise auf dem Platz (Gameplay 2.0, Punkt 29): starker Fuß, Profil und Gewohnheiten – daran erkennt man ihn im Spiel.
function styleChips(p) {
  const chips = [`<span class="ui-chip plain">${footLabel(p)}</span>`];
  if (p.position !== 'gk') for (const id of profilesOf(p)) chips.push(`<span class="ui-chip plain" title="${PROFILES[id].desc}">${PROFILES[id].label}</span>`);
  for (const id of habitsOf(p)) chips.push(`<span class="ui-chip plain" title="${HABIT_INFO[id].desc}">${HABIT_INFO[id].label}</span>`);
  return `<p class="ui-section-title">${tr('Spielweise', 'Playing style')}</p><div class="ui-chips">${chips.join('')}</div>`;
}
