// VEREIN (Vereinsmappe): Kasse, Verein (Name, Trikot, Wappen, Ausbau, Chronik), Museum.
// Methoden des Vereinsheims (this = Clubhouse), aus Clubhouse.js herausgelöst – Verhalten unverändert.
import { DIFFICULTIES, difficultyDesc, difficultyName, difficultyOf } from '../../career/difficulty.js';
import { plural, tr } from '../../core/i18n.js';
import { kitPreviewURL, patternColors, RETRO_IDS, RETRO_MODELS } from '../../render/kitPaint.js';
import { museum } from '../../career/museum.js';
import { achievementList } from '../../career/achievements.js';
import { clubLife, FEE_NAMES, neighborText } from '../../career/clublife.js';
import { BOOKS, lastYears, thisYear } from '../../career/books.js';
import { swingText } from '../../career/members.js';
import { condition, topic, topicNames } from '../../career/wear.js';
import { reviewHTML } from '../review.js';
import { button, esc, okSign, segmented, sign, tabs as uiTabs } from '../ds.js';
import { teamPhoto } from '../ClubScene.js';
import { CREST_BAND_TEXTS, CREST_COLORS, CREST_DIVISION_GROUPS, CREST_DIVISIONS, CREST_OVERLAYS, CREST_SHAPES, CREST_SYMBOL_GROUPS, CREST_SYMBOLS, crestExtras, crestOf, crestSVG, defaultCrest, THIRD_COLOR_DIVISIONS } from '../crest.js';
import { awayKitOf, clubById, humanClub, KIT_COLLARS, KIT_COLORS, KIT_PATTERNS, KIT_SLEEVES, kitEditable, updateCrest, setFounded, clampFounded, foundedRange, playerOf, table } from '../../career/career.js';
import { spielberichtStreng } from '../../career/spielbericht.js';
import { leagueTitle, niveauText, VERBAND_CHOICES, verbandLeagues } from '../../career/verband.js';
import { FINES, MEMBER_FEE, SLOTS } from '../../career/finances.js';
import { bought, buildParts, members, monthlyFee, real } from '../../career/etat.js';
import { auftreten, auftretenText, donateAmount, GOODS, goodName, kindLabel, LUX, luxName, MOVE, moveCost, priceOf, privat, salaryFactor, seasonIncome, TRIP, tripOpen, typus, typusDesc, typusName, upkeep, weeklyIncome } from '../../career/privat.js';
import { demandMul, priceRatio, prices, PROTEST, TICKETS, ticketsOn } from '../../career/tickets.js';
import { travelCost } from '../../career/travel.js';
import { freeKitLeft, kitPrice, OUTFITTER_SEASONS, outfitterDef, outfitterOf, outfitterOffers } from '../../career/outfitter.js';
import { shareChooser } from './shared.js';
import { buildBlock, buildCost, buildWeeks, capacity, facilities, FACILITIES, FACILITY_GROUPS, QUEUE_MAX } from '../../career/facilities.js';
import { CARE, careBlock, HELPER_EFFECT, HELPER_SLOTS, LANGPACHT_FEE, LANGPACHT_SEASONS, MIN_TERM, PACHT_SEASONS, angebotText, platzInfo, platz } from '../../career/platz.js';
import { arenaOf, BRANCHEN, bossOf, cancelCost, goalStatus, goalText, lineOf, onTable, relLabel, shirtSponsor, sponsorColor, sponsorDef, termChance, TERMS, termWeekly, TRAITS as SPONSOR_TRAITS, WISHES, wishCost, wishLabel } from '../../career/sponsors.js';
import { newWish } from '../../career/sponsorwish.js';
import { TALK } from '../../career/sponsortalk.js';
import { MEET } from '../../career/sponsormeet.js';
import { chronicleData, yearOf } from '../../career/sagas.js';
import { ANNALS, digest, nameOf, recall } from '../../career/annals.js';
import { coachPlaying, legacy, eraSummary } from '../../career/legacy.js';
import { kidWord, childAge, coachName, coachPerk, familyText, isPresident, STYLES } from '../../career/personal.js';
import { hiredAge } from '../../career/president.js';
import { STYLES as PLAY_STYLES } from '../../sim/tactics.js';
import { jobName } from '../../data/names.js';
import { CLUB_PERKS } from '../../data/jobs.js';
import { POSITIONS } from '../../sim/generator.js';
import { hex, first, euro } from './shared.js';
import { bandOf, BANDS, history, officialAssistants, pool, QUIRKS, refereeFor } from '../../career/referees.js';
import { REF_TRAITS } from '../../sim/referee.js';
import { portraitSVG } from '../portrait.js';
import { RIVAL, rivalLabel, rivalList } from '../../career/rivals.js';
import { nemesis, nemesisHere, record, rivalLook } from '../../career/coachrival.js';
import { HONOURS } from '../../career/legends.js';
import { RETIRE_MAX, RETIRE_MIN } from '../../career/numbers.js';
import { mementoText } from '../../career/afterwards.js';
import { elders, heavyOn, LIFEPATHS } from '../../career/farewell.js';
import { gateStats } from '../../career/attendance.js';
import { maxLevel } from '../../career/clubs.js';
import { licenseNeeds } from '../../career/license.js';
import { hasArtificial } from '../../career/kunstrasen.js';
import { groundLook, isLawn, MOWS, MOW_NAMES, OWN_GROUND, sceneName, scenesFor } from '../../render/venues/looks.js';
import { trustLabel, trustOf, weight } from '../../career/pressure.js';
import { deskOn } from '../../career/desk.js';

// Die Bilanz einer Amtszeit (balance.js): der Name zum Aufklappen, darunter die fünf Sätze und was bleibt.
const bookText = (b, when = '') => (b ? `<details data-testid="era-book"><summary>„${esc(b.name)}“${when}</summary><ul class="plain">${[...b.lines, ...b.stays].map((x) => `<li>${esc(x)}</li>`).join('')}</ul></details>` : '');

// Farbnamen für Vorleseprogramme (die Farbknöpfe haben sonst keine Beschriftung).
const COLOR_NAMES = tr(
  {
    0xf2efe6: 'Weiß', 0x1c1c1c: 'Schwarz', 0xc8352f: 'Rot', 0x8c2f2f: 'Dunkelrot', 0xe8742a: 'Orange', 0xe0b020: 'Gelb',
    0xd4af37: 'Gold', 0x2e6b3a: 'Dunkelgrün', 0x5cc46a: 'Hellgrün', 0x2f6fb5: 'Blau', 0x1d2b44: 'Dunkelblau', 0x4fa3e0: 'Hellblau',
    0x6b4f8c: 'Lila', 0x9a6b4f: 'Braun', 0x8a9096: 'Grau', 0xe8dcbc: 'Creme', 0xe07a9a: 'Rosa', 0x1a9090: 'Petrol',
    0x2ec0d0: 'Türkis', 0xb2d22e: 'Limette', 0x6e1f3a: 'Weinrot', 0xc9a43a: 'Altgold', 0xc4c9cf: 'Silber', 0x4a4f55: 'Anthrazit',
    0xd8ff2a: 'Neongelb', 0x39ff6a: 'Neongrün', 0xff7a1a: 'Neonorange', 0xff3fa4: 'Neonpink', 0x2ee6ff: 'Neontürkis',
    0xb44dff: 'Neonviolett',
  },
  {
    0xf2efe6: 'White', 0x1c1c1c: 'Black', 0xc8352f: 'Red', 0x8c2f2f: 'Dark red', 0xe8742a: 'Orange', 0xe0b020: 'Yellow',
    0xd4af37: 'Gold', 0x2e6b3a: 'Dark green', 0x5cc46a: 'Light green', 0x2f6fb5: 'Blue', 0x1d2b44: 'Navy', 0x4fa3e0: 'Light blue',
    0x6b4f8c: 'Purple', 0x9a6b4f: 'Brown', 0x8a9096: 'Grey', 0xe8dcbc: 'Cream', 0xe07a9a: 'Pink', 0x1a9090: 'Teal',
    0x2ec0d0: 'Turquoise', 0xb2d22e: 'Lime', 0x6e1f3a: 'Burgundy', 0xc9a43a: 'Old gold', 0xc4c9cf: 'Silver', 0x4a4f55: 'Charcoal',
    0xd8ff2a: 'Neon yellow', 0x39ff6a: 'Neon green', 0xff7a1a: 'Neon orange', 0xff3fa4: 'Neon pink', 0x2ee6ff: 'Neon cyan',
    0xb44dff: 'Neon violet',
  },
);
const swatchName = (label, col) => `aria-label="${label}: ${COLOR_NAMES[col] ?? hex(col)}"`;

// Unterseiten des Reiters Verein.

// Fotowand (ROADMAP Punkt 40): je Saison das Mannschaftsfoto; ein Tipp zeigt die Abschlusstabelle von damals.
function photoWall(c) {
  const seasons = [...(c.history ?? [])].filter((h) => h.photo).reverse();
  if (!seasons.length) return `<p class="empty">${tr('Nach der ersten Saison hängt hier das erste Mannschaftsfoto.', 'After the first season the first team photo hangs here.')}</p>`;
  return `<div class="photo-wall" data-testid="photo-wall">${seasons
    .map((h) => {
      const rows = (h.table ?? []).map((r, i) => `<tr class="${r.me ? 'me' : ''}"><td>${i + 1}.</td><td>${esc(r.name)}</td><td>${r.gd > 0 ? '+' : ''}${r.gd}</td><td><b>${r.pts}</b></td></tr>`).join('');
      return `<details class="photo-card"><summary>${teamPhoto(h.photo, h.season)}<span>${esc(h.league ?? '')} · ${h.pos}. ${tr('Platz', 'place')}${h.promoted ? tr(' · Aufstieg', ' · promoted') : h.relegated ? tr(' · Abstieg', ' · relegated') : ''}</span></summary>${rows ? `<table class="photo-table">${rows}</table>` : ''}</details>`;
    })
    .join('')}</div>`;
}

export const clubScreens = {
  profileCard() {
    const c = this.career;
    const k = c.coach;
    const me = k?.idx != null ? this.p(k.idx) : null;
    const profile = k
      ? `<div class="me-card"><h4>${tr('Du', 'You')} – ${isPresident(c) ? tr('Präsident', 'president') : coachPlaying(c) ? tr('Spielertrainer', 'player-manager') : tr('Trainer', 'manager')}${k.generation > 1 ? (isPresident(c) ? tr(` <small>(${k.generation}. Ära)</small>`, ` <small>(era no. ${k.generation})</small>`) : tr(` <small>(${k.generation}. Trainer-Ära)</small>`, ` <small>(manager era no. ${k.generation})</small>`)) : ''}</h4>
          <p><b>${coachName(c)}</b>${me ? ` · ${me.age}${tr(' J.', ' yrs')} · ${jobName(me.profession)}${coachPlaying(c) ? ` · ${POSITIONS[me.position]} · ${tr('Stärke', 'Rating')} ${me.rating}${niveauText(c, me.rating)}` : ''}` : ''}${k.oldBoys ? tr(' · kickt bei den Alten Herren', ' · plays for the old boys') : ''}</p>
          ${coachPerk(c) ? `<p data-testid="job-club">${tr('Dein Beruf hilft', 'Your job helps')}: ${CLUB_PERKS[coachPerk(c)].label}</p>` : ''}
          ${k.style && (coachPlaying(c) || k.mode !== 'coachOnly') ? `<p>${tr('Spielertyp', 'Player type')}: ${STYLES[k.style]?.name ?? ''}</p>` : ''}
          <p>${k.relation ? familyText(k.relation, k.children ?? []) : k.family}${k.flags.kasse ? tr(' · machst nebenbei die Vereinskasse', ' · also keeping the club accounts') : ''}${k.flags.familyAtGames ? tr(' · die Familie kommt sonntags mit', ' · the family comes along on Sundays') : ''}</p>
          ${(k.children ?? []).length ? `<ul class="plain">${k.children.map((ch) => {
            const age = childAge(c, ch);
            const where = ch.stopped ? tr('spielt keinen Fußball mehr', 'no longer plays football') : ch.inFrauen ? tr('spielt im Frauenteam', 'plays in the women\'s team') : ch.idx != null ? (c.youth.prospects.includes(ch.idx) ? tr('in der A-Jugend', 'in the U19s') : humanClub(c).squad.includes(ch.idx) ? tr('im Kader', 'in the squad') : tr('spielt woanders', 'plays elsewhere')) : age >= 16 && ch.sex === 'w' ? tr('wartet auf ein Frauenteam', 'waiting for a women\'s team') : tr(`kickt ab 16 mit (noch ${Math.max(0, 16 - age)} Jahre)`, `plays from 16 (${Math.max(0, 16 - age)} years to go)`);
            return `<li>${kidWord(ch).replace(/^./, (x) => x.toUpperCase())} ${ch.name}, ${age}${tr(' J.', ' yrs')} – ${where}</li>`;
          }).join('')}</ul>` : ''}
          ${this.meBars()}
          ${deskOn(c, 'pages') ? this.pastClubs() : this.trustLine()}
          <p class="empty">${isPresident(c) ? tr('Im Präsidium bleibt mehr Zeit für die Familie: kein Sonntag an der Linie, kein Training. Dafür zählt, wen du als Trainer geholt hast.', 'In the president\'s office there is more time for the family: no Sundays on the touchline, no training. What counts now is who you hired as manager.') : tr('Training, Scouting und Spieltage kosten Zeit mit der Familie. Unbesetzte Posten (Co-Trainer, Wirt, Platzwart) und Zusatzämter ziehen Energie. Ist einer der beiden Werte leer, fällst du zwei Wochen aus.', 'Training, scouting and matchdays cost family time. Empty posts (assistant, bar manager, groundsman) and extra duties drain energy. If either bar runs empty, you are out for two weeks.')}</p>
        </div>`
      : '';
    return profile;
  },

  // Verein (Menü flach, 2026-11-06): jede frühere Unterseite ist ein eigener Reiter.
  tab_me() {
    if (deskOn(this.career, 'pages')) return this.mePages();
    return `${isPresident(this.career) ? this.deskBlock() : ''}${this.profileCard()}${this.privatBlock()}${this.difficultyCard()}${isPresident(this.career) ? this.tab_office() : ''}`;
  },
  // Schwierigkeitsgrad (career/difficulty.js): jederzeit umstellbar.
  difficultyCard() {
    const cur = difficultyOf(this.career);
    return `<div class="me-card" data-testid="difficulty"><h4>${tr('Schwierigkeit', 'Difficulty')}</h4><div class="ui-row priv-row">${DIFFICULTIES.map((id) => button(difficultyName(id), { kind: id === cur ? 'primary' : 'ghost', action: 'careerLevel', value: id, 'data-testid': `difficulty-${id}` })).join('')}</div><p class="t-2">${difficultyDesc(cur)}</p></div>`;
  },
  // Privatleben des Trainers (privat.js): Konto, Auftreten, Typus, Besitz, Familie.
  privatBlock() {
    const c = this.career;
    const p = privat(c);
    if (!p) return '';
    const k = c.coach;
    const a = auftreten(c);
    const t = typus(c);
    const minus = p.wallet < 0;
    const tierRow = (kind) => {
      const cur = p.own[kind];
      const opts = GOODS[kind].tiers.map((_, i) => i).filter((i) => i !== cur && Math.abs(i - cur) <= 1); // nur eine Stufe hoch oder runter – sonst steht eine Wand gesperrter Knöpfe da
      const btn = (i) => {
        const cost = priceOf(c, kind, i);
        const afford = cost.net <= 0 || (!minus && p.wallet >= cost.net);
        const label = `${goodName(kind, i)} · ${cost.net >= 0 ? euro(cost.net) : `+${euro(-cost.net)}`}`;
        return button(label, { kind: 'ghost', action: 'privBuy', value: `${kind}:${i}`, disabled: !afford, 'data-testid': `priv-${kind}-${i}` });
      };
      return `<div class="priv-kind"><p class="t-cap">${kindLabel(kind)}: <b>${goodName(kind, cur)}</b>${GOODS[kind].tiers[cur].upkeep ? ` <small>(${tr('Unterhalt', 'upkeep')} ${euro(GOODS[kind].tiers[cur].upkeep)} ${tr('je Saison', 'per season')})</small>` : ''}</p><div class="ui-row priv-row">${opts.map(btn).join('')}</div></div>`;
    };
    const lux = Object.keys(LUX).map((id) => (p.lux.includes(id) ? button(`${luxName(id)} ${sign('check', '✓')} · ${tr('verkaufen', 'sell')} +${euro(LUX[id].price / 2)}`, { kind: 'ghost', action: 'privLuxSell', value: id }) : button(`${luxName(id)} · ${euro(LUX[id].price)}`, { kind: 'ghost', action: 'privLux', value: id, disabled: minus || p.wallet < LUX[id].price, 'data-testid': `priv-lux-${id}` }))).join('');
    const don = donateAmount(c);
    const partnerLine = k.relation !== 'single' && k.partnerName ? `<p class="t-2">${tr('An deiner Seite', 'By your side')}: <b>${esc(k.partnerName)}</b> <span class="ui-row priv-inline">${button(tr('Partnerin', 'Female partner'), { kind: k.partnerSex === 'm' ? 'ghost' : 'primary', action: 'privPartner', value: 'w' })}${button(tr('Partner', 'Male partner'), { kind: k.partnerSex === 'm' ? 'primary' : 'ghost', action: 'privPartner', value: 'm' })}</span></p>` : '';
    return `<div class="me-card priv-card" data-testid="privat"><h4>${tr('Privat', 'Private life')}</h4>
      <p><b data-testid="priv-wallet" class="${minus ? 'warn' : ''}">${euro(Math.round(p.wallet))}</b> ${tr('auf dem privaten Konto', 'in your private account')} · ${tr('Einkommen', 'income')} ${euro(seasonIncome(c))} ${tr('je Saison', 'per season')} <small>(${euro(weeklyIncome(c))} ${tr('je Spieltag', 'per matchday')})</small>${upkeep(c) ? ` · ${tr('Unterhalt', 'upkeep')} ${euro(upkeep(c))} ${tr('je Saison', 'per season')}` : ''}</p>
      ${salaryFactor(c) !== 1 ? `<p class="t-2" data-testid="priv-salary">${tr('Vertrag mit dem Verein', 'Contract with the club')}: <b>${salaryFactor(c) > 1 ? '+' : '−'}${Math.abs(Math.round((salaryFactor(c) - 1) * 100))} %</b> ${tr('zum Üblichen der Liga', 'against the usual in this league')}</p>` : ''}
      ${p.commute ? `<div class="priv-kind"><p class="t-cap">${tr('Du pendelst: Zweitwohnung am Platz', 'You commute: second flat near the ground')} <small>(${euro(MOVE.second)} ${tr('je Saison, zehrt an Kraft und Familie', 'per season, wears on energy and family')})</small></p><div class="ui-row priv-row">${button(`${tr('Umziehen', 'Move')} · ${euro(moveCost(c))}`, { action: 'privMove', disabled: minus || p.wallet < moveCost(c), 'data-testid': 'priv-move' })}</div></div>` : ''}
      ${minus ? `<p class="warn">${tr('Das Konto ist im Minus: Kaufen geht nicht, und zu Hause hängt der Haussegen schief.', 'The account is overdrawn: no buying, and it is causing trouble at home.')}</p>` : ''}
      <p class="t-2">${tr('Trainertyp', 'Manager type')}: <b data-testid="priv-type">${typusName(t)}</b> – ${typusDesc(t)}</p>
      <p class="t-2">${tr('Auftreten', 'Appearance')}: <b>${a.glanz}</b> <small>(${tr('üblich in dieser Liga', 'usual in this league')}: ${a.expect}–${a.expect + 2})</small> – ${auftretenText(c)}</p>
      ${partnerLine}
      ${tierRow('home')}${tierRow('car')}${tierRow('wear')}
      <div class="priv-kind"><p class="t-cap">${tr('Luxus', 'Luxury')}</p><div class="ui-row priv-row">${lux}${button(p.tripSeason === c.season ? `${tr('Fernreise', 'Long-haul trip')} ${sign('check', '✓')} ${tr('(diese Saison)', '(this season)')}` : `${tr('Fernreise mit der Familie', 'Long-haul trip with the family')} · ${euro(TRIP.price)}`, { kind: 'ghost', action: 'privTrip', disabled: !tripOpen(c), 'data-testid': 'priv-trip' })}</div></div>
      <div class="priv-kind"><p class="t-cap">${tr('Zurückgeben', 'Giving back')}${p.donated ? ` · ${tr('bisher gespendet', 'donated so far')} ${euro(p.donated)}` : ''}</p><div class="ui-row priv-row">${button(don ? `${tr('An die Vereinskasse spenden', 'Donate to the club')} · ${euro(don)}` : tr('An die Vereinskasse spenden', 'Donate to the club'), { action: 'privDonate', disabled: !don, 'data-testid': 'priv-donate' })}</div></div>
      <div class="priv-kind"><p class="t-cap">${LIFEPATHS.on ? tr('Schwere Ereignisse im ganzen Verein (Krankheit, Trennung, Todesfall)', 'Heavy events for the whole club (illness, separation, death)') : tr('Schwere Ereignisse (Trennung, Trauerfall)', 'Heavy events (separation, bereavement)')}</p><div class="ui-row priv-row">${button(tr('Können vorkommen', 'May occur'), { kind: p.heavy ? 'primary' : 'ghost', action: 'privHeavy', value: 1 })}${button(tr('Aus', 'Off'), { kind: p.heavy ? 'ghost' : 'primary', action: 'privHeavy', value: 0, 'data-testid': 'priv-heavy-off' })}</div></div>
      <p class="empty">${tr('Dein Geld, nicht das des Vereins. Was du kaufst, wirkt: Ein Zuhause entspannt die Familie, ein Auto spart Kraft, und dein Auftreten sollte zur Liga passen – zu dick aufgetragen stört die Kabine, zu schlicht im Profifußball den Vorstand.', 'Your money, not the club\'s. What you buy has an effect: a home relaxes the family, a car saves energy, and your appearance should fit the league – too flashy bothers the dressing room, too plain in professional football bothers the board.')}</p>
    </div>`;
  },
  tab_anlage() {
    return `${this.platzBlock()}${this.groundBlock()}${this.facilityBlock()}`;
  },
  // Umgebung und Mähmuster des eigenen Platzes (render/venues/looks.js OWN_GROUND).
  groundBlock() {
    const c = this.career, club = humanClub(c), scenes = OWN_GROUND.on ? scenesFor(club.venue, c.level) : [];
    if (!scenes.length) return '';
    const look = groundLook(club, club.venue, c.level), pick = (label, value, on) => button(label, { kind: on ? 'primary' : 'ghost', action: 'ownGround', value });
    const mow = look && isLawn(club.venue) && !hasArtificial(c, club) ? `<p class="t-cap">${tr('Mähmuster', 'Mowing pattern')}</p><div class="ui-row priv-row">${MOWS.map((m) => pick(MOW_NAMES[m], `mow:${m}`, look.mow === m)).join('')}</div>` : '';
    return `<details class="fac-group" data-testid="own-ground" data-keep="ground"${this.keepOpen?.ground ? ' open' : ''}><summary><h4 class="sub">${tr('Umgebung des Platzes', 'Around the ground')}${look ? `: ${sceneName(look.scene)}` : ''}</h4></summary>
      <div class="ui-row priv-row">${pick(tr('Wie immer', 'As usual'), 'scene:', !look)}${scenes.map((s) => pick(sceneName(s), `scene:${s}`, look?.scene === s)).join('')}</div>${mow}
      <p class="empty">${tr('Nur fürs Auge: Maße, Boden und Spiel bleiben gleich. Zu sehen beim nächsten Heimspiel.', 'For looks only: size, surface and play stay the same. You will see it at the next home match.')}</p></details>`;
  },
  tab_leben() {
    return `${this.clubLifeBlock()}${this.soulsBlock()}${this.festivalCard()}${this.rivalBlock()}${this.refereeBlock()}${this.chronicleBlock()}`;
  },
  // Trikot oben; der Wappen-Editor (viele Knöpfe) klappt erst auf Wunsch auf und bleibt dann offen.
  tab_kit() {
    return `${this.kitForm()}<details class="fac-group crest-more" data-keep="crest"${this.keepOpen?.crest ? ' open' : ''}><summary><h4 class="sub">${tr('Wappen', 'Crest')}</h4></summary>${this.crestBlock()}</details>`;
  },
  // Alter Name (Spielstände, Links): führt auf die Anlage.
  tab_club() {
    return this.tab_anlage();
  },

  // Zuschauer bei Heimspielen (attendance.js): Schnitt, Auslastung, Rekord, ausverkauft, draußen geblieben.
  gateBlock() {
    const c = this.career;
    const s = gateStats(c);
    if (!s || (!s.games && !s.record)) return `<p class="t-2 gate-line">${tr('Noch kein Heimspiel – hier stehen bald Zuschauerschnitt und Rekord.', 'No home game yet – average attendance and record will appear here.')}</p>`;
    const parts = [
      s.games ? tr(`Schnitt diese Saison: <b>${s.avg}</b> (${s.load} % ausgelastet)`, `Average this season: <b>${s.avg}</b> (${s.load} % full)`) : '',
      s.record ? tr(`Rekord: <b>${s.record.n}</b>${s.record.opp ? ` gegen ${esc(s.record.opp)}` : ''} (${s.record.season}. Saison)`, `Record: <b>${s.record.n}</b>${s.record.opp ? ` against ${esc(s.record.opp)}` : ''} (season ${s.record.season})`) : '',
      s.soldOut ? tr(`${s.soldOut}× ausverkauft, ${s.turnedAway} mussten draußen bleiben${s.lostEntry ? ` (entgangener Eintritt ${euro(s.lostEntry)})` : ''}`, `${s.soldOut}× sold out, ${s.turnedAway} turned away${s.lostEntry ? ` (lost gate money ${euro(s.lostEntry)})` : ''}`) : '',
      s.soldOut && s.next ? tr(`Nächster Schritt: ${s.next.name} (Platz für ${s.next.capacity})`, `Next step: ${s.next.name} (room for ${s.next.capacity})`) : '',
    ].filter(Boolean);
    const past = (s.seasons ?? []).slice(-3).map((x) => tr(`${x.season}. Saison: Ø ${x.avg}, max. ${x.max}${x.soldOut ? `, ${x.soldOut}× ausverkauft` : ''}`, `Season ${x.season}: avg ${x.avg}, max ${x.max}${x.soldOut ? `, ${x.soldOut}× sold out` : ''}`));
    return `<div class="gate-stats" data-testid="gate-stats"><p class="t-2">${parts.join(' · ')}</p>${past.length ? `<p class="t-2"><small>${past.join(' · ')}</small></p>` : ''}</div>`;
  },

  // Eintrittspreise und Dauerkarten (tickets.js), ab der Bezirksliga.
  ticketBlock() {
    const c = this.career;
    if (!ticketsOn(c)) return '';
    const pr = prices(c);
    const t = c.tickets ?? {};
    const pct = (f) => `${Math.round((f ?? 1) * 100)} %`;
    const row = (kind, label, eur) => `<div class="ui-row ticket-row" data-testid="ticket-${kind}"><span>${label}: <b>${euro(eur)}</b> <small>(${pct(t[kind])} ${tr('des Ligapreises', 'of the league price')})</small></span>${button('−', { kind: 'ghost', action: 'ticketPrice', value: `${kind}:-1`, 'data-testid': `ticket-${kind}-down` })}${button('+', { kind: 'ghost', action: 'ticketPrice', value: `${kind}:1`, 'data-testid': `ticket-${kind}-up` })}</div>`;
    const sold = t.sold?.season === c.season ? t.sold : null;
    const r = priceRatio(c);
    const fans = Math.round((demandMul(r) - 1) * 100);
    const hint = r === 1 ? tr('Ligaüblich.', 'Usual for the league.') : r < 1 ? tr(`Günstiger: etwa ${fans} % mehr Zuschauer – mehr Durst an der Theke, weniger je Karte.`, `Cheaper: about ${fans}% more spectators – more thirst at the bar, less per ticket.`) : tr(`Teurer: etwa ${-fans} % weniger Zuschauer. Lohnt sich nur, wenn sonst Leute draußen bleiben.`, `Dearer: about ${-fans}% fewer spectators. Only pays when people would otherwise be turned away.`);
    const protest = r >= PROTEST.from - 1e-9 ? tr(' Ab 150 % drohen Proteste der Fans: Spruchbänder, Auszüge, schlechte Stimmung im Verein.', ' From 150% on, fans may protest: banners, walkouts, a sour mood in the club.') : '';
    return `<div class="ticket-block" data-testid="tickets"><p class="t-cap">${tr('Eintrittspreise', 'Ticket prices')}</p>
      ${row('stand', pr.seats ? tr('Stehplatz', 'Standing') : tr('Eintritt', 'Entry'), pr.stand)}
      ${pr.seats ? row('seat', tr(`Sitzplatz (${Math.round(pr.seats * 100)} % der Plätze)`, `Seat (${Math.round(pr.seats * 100)}% of places)`), pr.seat) : ''}
      <p class="t-2">${hint}${protest}</p>
      <div class="ui-row">${button(t.dk ? tr('Dauerkarten: an', 'Season tickets: on') : tr('Dauerkarten anbieten', 'Offer season tickets'), { kind: t.dk ? 'primary' : 'ghost', action: 'seasonTickets', value: t.dk ? 0 : 1, 'data-testid': 'season-tickets' })}</div>
      <p class="t-2">${sold ? tr(`Diese Saison: ${sold.n} Dauerkarten für ${sold.games} Heimspiele verkauft (${euro(sold.amount)}). Die Inhaber kommen auch bei Regen.`, `This season: ${sold.n} season tickets sold for ${sold.games} home games (${euro(sold.amount)}). Holders turn up even in the rain.`) : tr(`Dauerkarten ${Math.round(TICKETS.dkDiscount * 100)} % unter der Tageskarte: Geld sofort, volle Ränge auch bei schlechtem Wetter. Verkauft wird zum Saisonstart bzw. sofort für die restlichen Heimspiele.`, `Season tickets ${Math.round(TICKETS.dkDiscount * 100)}% below the day price: money up front, full terraces even in bad weather. Sold at the start of the season, or now for the remaining home games.`)}</p></div>`;
  },

  // Rivalitäten (rivals.js): Punkte, Stufe, Gründe. Derby-Gegner der Liga steht in der Derby-Woche ohnehin im Mittelpunkt.
  rivalBlock() {
    const list = rivalList(this.career);
    const n = nemesis(this.career);
    // Trainer-Rivale (coachrival.js): Name, Verein, Bilanz.
    const coach = n ? `<p class="t-2 nemesis-line" data-testid="nemesis-line">${portraitSVG(rivalLook(n), { size: 40, shirt: clubById(this.career, n.club)?.kit?.shirt ?? 0x1c1c1c, label: n.name })}<b>${tr('Dein Trainer-Rivale', 'Your rival manager')}:</b> ${esc(n.name)} (${esc(n.clubName ?? '?')}${nemesisHere(this.career) ? '' : tr(', gerade woanders', ', elsewhere for now')}) · ${record(n)}${n.notes?.length ? `<br><small>${n.notes.map((x) => esc(x.text)).join(' · ')}</small>` : ''}</p>` : '';
    if (!list.length && !n) return '';
    const rows = list.map((r) => `<li class="oh-row rival-row" data-testid="rival-row"><span class="oh-name">${esc(r.name ?? '?')} <b class="rival-tag${r.pts >= RIVAL ? ' hot' : ''}">${rivalLabel(r.pts)}</b><small>${r.reasons.map((x) => esc(x.text)).join(' · ')}</small></span><span class="oh-meta"><i class="rival-bar" style="--v:${r.pts * 10}%"></i><small>${r.here ? tr('in deiner Liga', 'in your league') : tr('gerade woanders', 'elsewhere for now')}</small></span></li>`);
    return `<details class="rival-block"><summary>${tr('Rivalen', 'Rivals')} (${list.length + (n ? 1 : 0)})</summary>${coach}
      <p class="t-2">${tr('Rivalitäten wachsen aus Spitzen- und Kellerduellen, Rudelbildung, Wechseln zum Gegner und verlorenen Titelrennen. Ab „Rivale“ wird das Spiel wie ein Derby. Jeden Sommer kühlt es etwas ab.', 'Rivalries grow from top and bottom clashes, melees, players moving to the other side and lost title races. From “Rival” on, the match is played like a derby. Every summer things cool down a little.')}</p>
      <ul class="plain">${rows.join('')}</ul></details>`;
  },

  // Schiris der eigenen Ebene (referees.js): Gesicht, Art zu pfeifen, Eigenheit, Bilanz mit uns.
  refereeBlock() {
    const c = this.career;
    if ((c.level ?? 1) < 2) return '';
    const next = refereeFor(c);
    const rows = pool(c).map((r) => {
      const h = history(c, r.id);
      const rec = h ? tr(`${h.g} Sp. mit uns · ${h.w}-${h.d}-${h.l} · ${h.y} Gelb${h.r ? ` · ${h.r} Rot` : ''}`, `${h.g} gp with us · ${h.w}-${h.d}-${h.l} · ${h.y} yellow${h.r ? ` · ${h.r} red` : ''}`) : tr('noch nicht bei uns gepfiffen', 'not reffed us yet');
      return `<li class="oh-row ref-row" data-testid="ref-row">${portraitSVG(r.look, { size: 36, shirt: 0x1c1c1c, label: r.name })}<span class="oh-name">${esc(r.name)}${next?.id === r.id ? ` <b class="ref-next">${tr('pfeift Sonntag', 'reffing Sunday')}</b>` : ''}<small>${r.age}${tr(' J.', ' yrs')} · ${REF_TRAITS[r.trait].name} · ${QUIRKS[r.quirk].name}</small></span><span class="oh-meta"><small>${rec}</small></span></li>`;
    });
    const band = BANDS[bandOf(c.level)].name;
    return `<details class="ref-block"><summary>${tr(`Schiedsrichter im ${band}`, `Referees in the ${band}`)}</summary>
      <p class="t-2">${officialAssistants(c.level) ? tr('Mit Schiedsrichter-Assistenten vom Verband.', 'With assistant referees appointed by the association.') : tr('Die Linienrichter stellt der Heimverein – meist ein Ersatzspieler mit Fahne.', 'The home club provides the linesmen – usually a substitute with a flag.')}</p>
      <ul class="plain">${rows.join('')}</ul></details>`;
  },

  // Name, Kürzel und Trikot. Bei der Gründung (Karrierestart) ohne Bestellknopf – das macht der Gründungsknopf.
  kitForm(founding = false) {
    const c = this.career;
    const club = humanClub(c);
    const editable = founding || kitEditable(c);
    this.draft ??= { name: club.name, short: club.short, kit: { pattern: 'uni', second: 0xf2efe6, collar: 'standard', sleeves: 'main', ...club.kit }, awayKit: { ...awayKitOf(club) } };
    const away = this.kitSide === 'away';
    // Heim- oder Auswärtstrikot im Editor: d.kit ist der gerade bearbeitete Satz.
    const d = { ...this.draft, kit: this.draftKit() };
    // Gruppen: Vorlagen nach Farbzahl (1- bis 4-farbig) und Retro (vom Nutzer gewünscht, 2026-11-05; 4-farbig 2026-11-08).
    const groupOf = (id) => (RETRO_IDS.has(id) ? 'retro' : `f${patternColors(id)}`);
    const group = ['f1', 'f2', 'f3', 'f4', 'retro'].includes(this.kitGroup) ? this.kitGroup : groupOf(d.kit.pattern);
    const patternIds = Object.keys(KIT_PATTERNS).filter((id) => groupOf(id) === group);
    // Musterkacheln: Sind Haupt- und zweite Farbe gleich (Start: beides Weiß), malt die Kachel die zweite Farbe im Kontrast, damit das
    // Muster zu sehen ist (nur die Vorschau, das Trikot bleibt, wie es ist).
    const light = (v) => ((v >> 16) & 255) * 0.299 + ((v >> 8) & 255) * 0.587 + (v & 255) * 0.114 > 140;
    const tileKit = (id) => ({ ...d.kit, pattern: id, ...(d.kit.second == null || d.kit.second === d.kit.shirt ? { second: light(d.kit.shirt) ? 0x1d2b44 : 0xf2efe6 } : {}) });
    const mainSponsor = shirtSponsor(c);
    const sponsorShown = mainSponsor ? { id: mainSponsor.id, name: mainSponsor.name, color: sponsorColor(mainSponsor) } : null;
    const shirtCss = (k) => `url(${kitPreviewURL(k, sponsorShown)}) center / 100% 100%`;
    const swatches = (part, label) => `
      <div class="swatch-row"><span>${label}</span>${KIT_COLORS.map(
        (col) => `<button class="swatch ${d.kit[part] === col ? 'on' : ''}" style="background:${hex(col)}" data-action="kitColor" data-value="${part}:${col}" ${swatchName(label, col)} aria-pressed="${d.kit[part] === col}" ${editable ? '' : 'disabled'}></button>`,
      ).join('')}</div>`;
    return `
      <div class="club-form">
        <div class="kit-preview">
          <div class="shirt" style="background:${shirtCss(d.kit)}"></div>
          <div class="shorts" style="background:${hex(d.kit.shorts)}"></div>
          <div class="socks"><i style="background:${hex(d.kit.socks)}"></i><i style="background:${hex(d.kit.socks)}"></i></div>
          <b>${d.short}</b>
          <small class="sponsor-note">${sponsorShown ? tr(`Auf der Brust: ${sponsorShown.name}`, `On the chest: ${sponsorShown.name}`) : tr('Noch kein Trikotsponsor', 'No shirt sponsor yet')}</small>
        </div>
        <div class="fields kit-editor">
          ${editable ? '' : `<p class="warn">${tr('Die Trikots für diese Saison sind bestellt. Änderungen wieder vor dem ersten Spieltag der nächsten Saison.', 'This season\'s kits are ordered. Changes again before the first matchday of next season.')}</p>`}
          <section class="kit-sec"><h5>${tr('Satz und Name', 'Set and name')}</h5>
            <div class="swatch-row kit-side">${[['home', tr('Heim', 'Home')], ['away', tr('Auswärts', 'Away')]]
              .map(([id, label]) => `<button class="${(id === 'away') === away ? 'active' : ''}" data-action="kitSide" data-value="${id}">${label}</button>`)
              .join('')}</div>
            <label>${tr('Vereinsname', 'Club name')} <input data-field="name" value="${esc(d.name)}" maxlength="32" ${editable ? '' : 'disabled'}></label>
            <label>${tr('Kürzel', 'Short name')} <input data-field="short" value="${esc(d.short)}" maxlength="4" ${editable ? '' : 'disabled'}></label>
          </section>
          ${editable ? '' : `<details class="fac-group" data-keep="kitlook"${this.keepOpen?.kitlook ? ' open' : ''}><summary><h4 class="sub">${tr('Muster, Schnitt und Farben ansehen', 'View pattern, cut and colours')}</h4></summary>`}
          <section class="kit-sec"><h5>${tr('Muster', 'Pattern')}</h5>
            <div class="swatch-row kit-side">${[['f1', tr('1-farbig', '1 colour')], ['f2', tr('2-farbig', '2 colours')], ['f3', tr('3-farbig', '3 colours')], ['f4', tr('4-farbig', '4 colours')], ['retro', tr('Retro', 'Retro')]]
              .map(([id, label]) => `<button class="${group === id ? 'active' : ''}" data-action="kitGroup" data-value="${id}">${label}</button>`)
              .join('')}</div>
            <div class="pattern-grid">${patternIds
              .map((id) => `<button class="pattern-tile ${d.kit.pattern === id ? 'active' : ''}" data-action="kitPattern" data-value="${id}" ${editable ? '' : 'disabled'} title="${esc(RETRO_MODELS[id] ? `${tr('Vorbild', 'Inspired by')}: ${RETRO_MODELS[id]}` : KIT_PATTERNS[id])}"><i style="background:url(${kitPreviewURL(tileKit(id))}) center / 100% 100%"></i><span>${KIT_PATTERNS[id]}</span></button>`)
              .join('')}</div>
            ${RETRO_MODELS[d.kit.pattern] ? `<small class="pattern-model">${tr('Vorbild', 'Inspired by')}: ${RETRO_MODELS[d.kit.pattern]} – ${tr('frei einfärbbar, ohne Wappen und Logos', 'any colours, no crests or logos')}</small>` : ''}
          </section>
          <section class="kit-sec"><h5>${tr('Schnitt', 'Cut')}</h5>
            <div class="swatch-row"><span>${tr('Kragen', 'Collar')}</span>${Object.entries(KIT_COLLARS)
              .map(([id, label]) => `<button class="${(d.kit.collar ?? 'standard') === id ? 'active' : ''}" data-action="kitCollar" data-value="${id}" ${editable ? '' : 'disabled'}>${label}</button>`)
              .join('')}</div>
            <div class="swatch-row"><span>${tr('Ärmel', 'Sleeves')}</span>${Object.entries(KIT_SLEEVES)
              .map(([id, label]) => `<button class="${(d.kit.sleeves ?? 'main') === id ? 'active' : ''}" data-action="kitSleeves" data-value="${id}" ${editable ? '' : 'disabled'}>${label}</button>`)
              .join('')}</div>
          </section>
          <section class="kit-sec"><h5>${tr('Farben', 'Colours')}</h5>
            ${(() => {
              // Eine Palette statt bis zu sechs (Trikot-Editor übersichtlicher, ROADMAP 11.18 Punkt 3): erst wählen, was gefärbt wird.
              const parts = [['shirt', tr('Trikot', 'Shirt')], ...(patternColors(d.kit.pattern) >= 2 || d.kit.sleeves === 'second' ? [['second', tr('2. Farbe', '2nd colour')]] : []), ...(patternColors(d.kit.pattern) >= 3 ? [['third', tr('3. Farbe', '3rd colour')]] : []), ...(patternColors(d.kit.pattern) >= 4 ? [['fourth', tr('4. Farbe', '4th colour')]] : []), ['shorts', tr('Hose', 'Shorts')], ['socks', tr('Stutzen', 'Socks')]];
              const part = parts.some(([id]) => id === this.kitPart) ? this.kitPart : 'shirt';
              const chips = parts.map(([id, label]) => `<button class="kit-part${id === part ? ' active' : ''}" data-action="kitPart" data-value="${id}" aria-pressed="${id === part}"><i class="dot" style="background:${hex(d.kit[id] ?? d.kit.shirt)}"></i>${label}</button>`).join('');
              return `<div class="swatch-row kit-parts">${chips}</div>${swatches(part, parts.find(([id]) => id === part)[1])}`;
            })()}
          </section>
          ${editable ? '' : '</details>'}
          ${this.clubNote ? `<p class="warn">${this.clubNote}</p>` : ''}
          ${founding ? '' : editable
            ? `<button class="primary" data-action="saveClub">${tr(`Trikots bestellen <small>(neuer Satz ${kitPrice(c)} €${outfitterOf(c) ? ` bei ${outfitterDef(outfitterOf(c).id).name}` : ''}, Name gratis)</small>`, `Order kits <small>(new set €${kitPrice(c)}${outfitterOf(c) ? ` from ${outfitterDef(outfitterOf(c).id).name}` : ''}, name change free)</small>`)}</button>`
            : ''}
        </div>
      </div>`;
  },

  // Der im Editor gewählte Satz (Heim oder Auswärts) des Entwurfs.
  draftKit() {
    return this.kitSide === 'away' ? this.draft.awayKit : this.draft.kit;
  },

  // Landesverband: Auswahl nach Bundesland, darunter die Ligen von unten nach oben.
  verbandBlock() {
    const cur = this.career.verband ?? 'kanal';
    const opts = [`<option value="kanal"${cur === 'kanal' ? ' selected' : ''}>${tr('Kanalbezirk (erfunden)', 'Canal District (fictional)')}</option>`, ...VERBAND_CHOICES().map((o) => `<option value="${o.id}"${cur === o.id ? ' selected' : ''}>${esc(o.label)}</option>`)].join('');
    return `<div class="club-form verband-form"><label>${tr('Landesverband', 'State association')} <select data-verband>${opts}</select></label>
      <p class="t-2">${tr('Bestimmt die Namen der Ligen (Quelle: Spielklassen je Verband). Orte und Vereine bleiben erfunden.', 'Sets the league names (source: divisions per association). Towns and clubs stay fictional.')}</p>
      <p class="t-2 verband-leagues">${verbandLeagues(this.career)}</p></div>`;
  },

  // Gründungsversammlung: Zu Karrierebeginn legst du Name, Trikot und Wappen fest – die Erstausstattung ist frei.
  founding() {
    return `<div class="club-panel founding">
        <h2>${tr('Gründungsversammlung', 'Founding meeting')}</h2>
        <p class="lead">${tr('Bevor der Ball rollt: Wie heißt dein Verein, in welchen Farben läuft er auf, und was steht auf dem Wappen? Die ersten Trikots zahlt der Förderverein. Später kostet ein neuer Satz Geld, das Wappen bleibt immer änderbar.', 'Before a ball is kicked: what is your club called, what colours does it play in, and what goes on the crest? The supporters\' club pays for the first kits. Later a new set costs money; the crest can always be changed.')}</p>
        ${this.verbandBlock()}
        ${this.kitForm(true)}
        ${this.crestBlock(true)}
        <div class="actions founding-actions">
          <button class="primary" data-action="foundClub">${tr('Verein eintragen und loslegen', 'Register the club and get started')}</button>
        </div>
      </div>`;
  },

  crestAction(action, value) {
    const club = humanClub(this.career);
    // Reiter und Farbfach ändern nichts am Wappen: kein Entwurf nötig.
    if (action === 'crestTab') return void (this.crestTab = value);
    if (action === 'crestSlot') return void (this.crestSlot = value);
    const d = (this.crestDraft ??= structuredClone(crestOf(club)));
    if (action === 'crestShape') d.shape = value;
    else if (action === 'crestDivision') d.division = value;
    else if (action === 'crestOverlay') d.overlay = value;
    else if (action === 'crestSymbol') d.symbol = value;
    else if (action === 'crestColor') {
      const [slot, col] = value.split(':');
      d.colors[slot] = Number(col);
    } else if (action === 'crestBand') d.band = !d.band;
    else if (action === 'crestBandText') (d.band = true), (d.bandText = value);
    else if (action === 'crestStars') d.stars = !(d.stars ?? true);
    else if (action === 'crestYear') this.crestYear = clampFounded(this.career, value);
    else if (action === 'crestYearStep') this.crestYear = clampFounded(this.career, (this.crestYear ?? crestExtras(this.career).year) + Number(value));
    else if (action === 'crestRandom') {
      const seed = { id: `${club.id}-${Math.random()}`, kit: { shirt: d.colors.field, second: d.colors.second } };
      const pick = (list) => list[Math.floor(Math.random() * list.length)];
      const symbols = Object.keys(CREST_SYMBOLS).filter((id) => id !== 'keins');
      this.crestDraft = { ...defaultCrest(seed), shape: pick(Object.keys(CREST_SHAPES)), division: pick(Object.keys(CREST_DIVISIONS)), symbol: pick(symbols), overlay: Math.random() < 0.3 ? pick(Object.keys(CREST_OVERLAYS)) : 'keine', colors: { ...d.colors } };
    } else if (action === 'crestReset') (this.crestDraft = null), (this.crestYear = null);
    else if (action === 'crestSave') {
      if (JSON.stringify(d) !== JSON.stringify(crestOf(club))) updateCrest(this.career, d, this.crestYear);
      else if (this.crestYear != null) setFounded(this.career, this.crestYear);
      this.crestDraft = null;
      this.crestYear = null;
      this.crestNote = tr('Neues Wappen ist beim Schildermacher bestellt. Und schon auf der Anzeigetafel.', 'New crest ordered from the sign maker. Already on the scoreboard.');
      this.h.onChange();
    }
  },

  // Große Vorschau und Gründungsjahr darunter; auch zum Auffrischen beim Tippen im Jahresfeld (ohne Neuzeichnen).
  crestLive() {
    const founding = !!this.career.founding;
    const club = { ...humanClub(this.career), ...(founding && this.draft ? { name: this.draft.name || humanClub(this.career).name, short: this.draft.short || humanClub(this.career).short } : {}) };
    const d = this.crestDraft ?? crestOf(club);
    const extra = crestExtras(this.career);
    const year = this.crestYear ?? extra.year;
    return { club, d, extra, year, svg: crestSVG(d, { size: 120, short: club.short, year, stars: extra.stars, label: club.name }) };
  },

  // Wappen-Editor: Vorschau immer sichtbar, darunter Reiter Form / Muster / Farben / Symbol / Band & Jahr.
  crestBlock(founding = false) {
    const { club, d, extra, year, svg } = this.crestLive();
    const [yMin, yMax] = foundedRange(this.career);
    const tab = this.crestTab ?? 'form';
    const slot = this.crestSlot ?? 'field';
    const mini = (patch) => `<span aria-hidden="true" style="display:contents">${crestSVG({ ...d, ...patch, colors: d.colors }, { size: 30, short: club.short, year })}</span>`; // der Knopf daneben nennt den Namen
    const choice = (action, entries, current, patch) =>
      entries.map(([id, label]) => `<button class="crest-choice ${current === id ? 'active' : ''}" data-action="${action}" data-value="${id}" title="${label}" aria-pressed="${current === id}">${mini(patch(id))}<small>${label}</small></button>`).join('');
    const group = (title, body) => `<h4>${title}</h4><div class="crest-grid">${body}</div>`;
    const slots = tr({ field: 'Feld', second: 'Zweite Farbe', third: 'Dritte Farbe', symbol: 'Symbol', border: 'Rand & Band' }, { field: 'Field', second: 'Second colour', third: 'Third colour', symbol: 'Symbol', border: 'Border & band' });
    const tabs = [['form', tr('Form', 'Shape')], ['muster', tr('Muster', 'Pattern')], ['farben', tr('Farben', 'Colours')], ['symbol', tr('Symbol', 'Symbol')], ['band', tr('Band/Jahr', 'Band/Year')]];
    const panels = {
      form: group(tr('Schildform', 'Shield shape'), choice('crestShape', Object.entries(CREST_SHAPES), d.shape, (id) => ({ shape: id }))),
      muster:
        CREST_DIVISION_GROUPS.map((g) => group(g.label, choice('crestDivision', g.ids.map((id) => [id, CREST_DIVISIONS[id]]), d.division, (id) => ({ division: id })))).join('') +
        group(tr('Rand, Ring und Haupt (dritte Farbe)', 'Border, ring and chief (third colour)'), choice('crestOverlay', Object.entries(CREST_OVERLAYS), d.overlay ?? 'keine', (id) => ({ overlay: id }))),
      farben: `<h4>${tr('Farbfach wählen', 'Pick a colour slot')}</h4>
          <div class="swatch-row crest-slots">${Object.entries(slots).map(([id, label]) => `<button class="${slot === id ? 'active' : ''}" data-action="crestSlot" data-value="${id}"><i class="dot" style="background:${hex(d.colors[id])}"></i>${label}</button>`).join('')}</div>
          <div class="swatch-row">${CREST_COLORS.map((col) => `<button class="swatch ${d.colors[slot] === col ? 'on' : ''}" style="background:${hex(col)}" data-action="crestColor" data-value="${slot}:${col}" ${swatchName(slots[slot], col)} aria-pressed="${d.colors[slot] === col}"></button>`).join('')}</div>
          <p class="empty">${THIRD_COLOR_DIVISIONS.has(d.division) || (d.overlay ?? 'keine') !== 'keine' ? '' : tr('Die dritte Farbe braucht ein dreifarbiges Muster oder einen Rand/Ring (Reiter Muster).', 'The third colour needs a three-colour pattern or a border/ring (Pattern tab).')}</p>`,
      symbol: CREST_SYMBOL_GROUPS.map((g) => group(g.label, choice('crestSymbol', g.ids.map((id) => [id, CREST_SYMBOLS[id]]), d.symbol, (id) => ({ symbol: id })))).join('') + group(tr('Ohne Motiv', 'No emblem'), choice('crestSymbol', [['keins', CREST_SYMBOLS.keins]], d.symbol, (id) => ({ symbol: id }))),
      band: `<h4>${tr('Schriftband', 'Name band')}</h4>
          <div class="swatch-row"><button class="${d.band ? '' : 'active'}" data-action="crestBand" aria-pressed="${!d.band}" ${d.band ? '' : 'disabled'}>${tr('Ohne Band', 'No band')}</button>${Object.entries(CREST_BAND_TEXTS).map(([id, label]) => `<button class="${d.band && (d.bandText ?? 'short') === id ? 'active' : ''}" data-action="crestBandText" data-value="${id}">${label}</button>`).join('')}</div>
          <h4>${tr('Gründungsjahr', 'Founding year')}</h4>
          <div class="crest-year" data-testid="crest-year">
            <button data-action="crestYearStep" data-value="-10" aria-label="-10">−10</button><button data-action="crestYearStep" data-value="-1" aria-label="-1">−1</button>
            <input type="number" inputmode="numeric" min="${yMin}" max="${yMax}" step="1" value="${year}" data-crest-year aria-label="${tr('Gründungsjahr', 'Founding year')}">
            <button data-action="crestYearStep" data-value="1" aria-label="+1">+1</button><button data-action="crestYearStep" data-value="10" aria-label="+10">+10</button>
          </div>
          <p class="empty">${tr(`Von ${yMin} bis ${yMax}. Das Jahr steht im Schriftband („Jahr“ oder „Beides“), in der Vereinschronik und bestimmt die Jubiläen.`, `From ${yMin} to ${yMax}. The year appears on the name band ("Year" or "Both"), in the club chronicle and sets the anniversaries.`)}</p>
          <h4>${tr('Meistersterne', 'Champion stars')}</h4>
          <div class="swatch-row"><button data-action="crestStars" class="${d.stars ?? true ? 'active' : ''}" aria-pressed="${d.stars ?? true}" title="${tr('Ein Stern je Meisterschaft, bis zu fünf', 'One star per league title, up to five')}">${tr('Sterne über dem Wappen', 'Stars above the crest')} (${extra.stars})</button></div>`,
    };
    const dirty = !!this.crestDraft || this.crestYear != null;
    return `
      <div class="crest-editor" data-testid="crest-editor">
        <div class="crest-stage">
          <div class="crest-live" data-testid="crest-preview">${svg}</div>
          <div class="crest-side">
            <b>${esc(club.name)}</b>
            <small>${tr('gegründet', 'founded')} ${year}</small>
          </div>
          ${founding ? '' : `<button class="primary crest-apply" data-action="crestSave" title="${tr('Wappen übernehmen', 'Use this crest')}" ${dirty ? '' : 'disabled'}>${tr('Übernehmen', 'Apply')}</button>`}
        </div>
        <div class="crest-actions">
          <button data-action="crestRandom">${tr('Würfeln', 'Shuffle')}</button>
          ${dirty ? `<button data-action="crestReset">${tr('Verwerfen', 'Discard')}</button>` : ''}
        </div>
        ${this.crestNote && !dirty ? `<p class="empty crest-note">${this.crestNote}</p>` : ''}
        <div class="crest-options" data-testid="crest-options">
          ${uiTabs(tabs, tab, 'crestTab').replace('class="ui-tabs"', 'class="ui-tabs crest-tabs"')}
          <div class="crest-panel" data-tab="${tab}">${panels[tab] ?? panels.form}</div>
        </div>
      </div>`;
  },

  // Vereinschronik – zum Jubiläum als Festschrift.
  chronicleBlock() {
    const d = chronicleData(this.career);
    const title = d.festschrift ? tr(`Festschrift: ${d.festschrift.age} Jahre ${d.name}`, `Anniversary book: ${d.festschrift.age} years of ${d.name}`) : tr(`Chronik des ${d.name}`, `${d.name} chronicle`);
    if (!this.showChronicle) return `<p><button data-action="chronicle">${d.festschrift ? tr('Festschrift lesen', 'Read the anniversary book') : tr('Vereinschronik', 'Club chronicle')}</button> <small>${tr('gegründet', 'founded')} ${d.founded} · ${d.age} ${tr('Jahre', 'years')}</small></p>`;
    const seasons = d.seasons.length
      ? d.seasons.map((h) => `<tr><td>${h.year}</td><td>${h.league}</td><td class="num">${h.pos}.</td><td>${h.pos === 1 ? tr('Meister', 'Champions') : h.relegated ? tr('Abstieg', 'Relegated') : ''}</td><td>${h.topScorer ? `${h.topScorer.name} (${h.topScorer.goals})` : '–'}</td></tr>`).join('')
      : `<tr><td colspan="5"><em>${tr('Die erste Saison läuft noch.', 'The first season is still under way.')}</em></td></tr>`;
    const list = (arr, key, unit) => arr.filter((p) => p[key] > 0).map((p) => `<li>${p.name}${p.active ? '' : tr(' <small>(Ehemaliger)</small>', ' <small>(former)</small>')} – ${p[key]} ${unit}</li>`).join('') || `<li><em>${tr('noch keine', 'none yet')}</em></li>`;
    const events = d.events.length ? digest(d.events).map((e) => `<li><b>${yearOf(this.career, e.season)}</b> ${e.text}</li>`).join('') : `<li><em>${tr('Die großen Geschichten kommen noch.', 'The big stories are still to come.')}</em></li>`;
    const frauen = d.frauen ? `<p>${tr(`Frauenteam seit Saison ${d.frauen.founded}, Kapitänin ${d.frauen.captain}`, `Women's team since season ${d.frauen.founded}, captain ${d.frauen.captain}`)}${d.frauen.seasons.length ? ` · ${tr('Platzierungen', 'Finishes')}: ${d.frauen.seasons.map((s) => `${s.pos}.`).join(', ')}` : ''}</p>` : '';
    const pros = d.pros.length ? `<p>${tr('Aus der eigenen Jugend zu den Profis', 'From our youth to the pros')}: ${d.pros.map((p) => `${p.name} (${p.club})${p.back ? tr(' – zurück im Verein', ' – back at the club') : ''}`).join(', ')}</p>` : '';
    return `<div class="paper chronicle-paper">
        <div class="masthead">${title} <small>${tr('seit', 'since')} ${d.founded}</small></div>
        <p class="lead">${tr(`Gegründet ${d.founded} am Stammtisch einer Kneipe am Kanal – mit einem Ball, elf Leuten und keinem Tor.`, `Founded in ${d.founded} at the regulars' table of a pub by the canal – with one ball, eleven people and no goal.`)}</p>
        <h4>${tr('Saisons', 'Seasons')}</h4>
        <table class="stats season-table"><thead><tr><th>${tr('Jahr', 'Year')}</th><th>${tr('Liga', 'League')}</th><th>${tr('Platz', 'Pos.')}</th><th></th><th>${tr('Torschützenkönig', 'Top scorer')}</th></tr></thead><tbody>${seasons}</tbody></table>
        <div class="records"><div><h4>${tr('Rekordspieler', 'Most appearances')}</h4><ul>${list(d.topApps, 'apps', tr('Spiele', 'games'))}</ul></div><div><h4>${tr('Rekordtorschützen', 'Top scorers')}</h4><ul>${list(d.topGoals, 'goals', tr('Tore', 'goals'))}</ul></div></div>
        ${frauen}${pros}
        ${this.erasBlock()}
        ${ANNALS.on ? this.annalsBlock() : `<h4>${tr('Meilensteine', 'Milestones')}</h4><ul class="milestones">${events}</ul>`}
        <button data-action="chronicle">${tr('Zuklappen', 'Close')}</button>
      </div>`;
  },

  // Vereinsgedächtnis (annals.js): „Wichtig“ oder „Alles“ nach Jahren; das Neueste zuerst. Wer öfter vorkommt, ist
  // antippbar und zeigt alle seine Zeilen, auch aus früheren Vereinen.
  annalsBlock() {
    const c = this.career;
    const who = this.chroniclePerson;
    const own = humanClub(c).id;
    const rows = digest(recall(c, who ? { p: who } : { w: this.chronicleAll ? 1 : 3 }).filter((e) => who || e.club === own));
    const line = (e) => {
      let html = esc(e.text);
      for (const [id, name] of Object.entries(who ? {} : e.p ?? {})) if (recall(c, { p: id }).length > 1) html = html.replace(esc(name), (n) => `<button class="linkish" data-action="chroniclePerson" data-value="${id}">${n}</button>`);
      return `<li>${html}${e.club === own ? '' : ` <small>(${esc(e.clubName)})</small>`}</li>`;
    };
    const years = [...new Set(rows.map((e) => e.season))].map((s) => `<li><b>${yearOf(c, s)}</b><ul>${rows.filter((e) => e.season === s).map(line).join('')}</ul></li>`).join('');
    const head = who
      ? `<h4>${esc(nameOf(c, who))}</h4><button data-action="chroniclePerson" data-value="">${tr('Zurück zur Chronik', 'Back to the chronicle')}</button>`
      : `<h4>${tr('Meilensteine', 'Milestones')}</h4>${segmented('chronicle', [['', tr('Wichtig', 'Key events')], ['all', tr('Alles', 'Everything')]], this.chronicleAll ? 'all' : '', { action: 'chronicleAll' })}`;
    return `<div data-testid="annals">${head}<ul class="milestones annals">${years || `<li><em>${tr('Die großen Geschichten kommen noch.', 'The big stories are still to come.')}</em></li>`}</ul></div>`;
  },

  // Trainer-Ären: Wer saß wann an der Seitenlinie?
  erasBlock() {
    const c = this.career;
    const eras = legacy(c).eras;
    const since = c.coach?.since ?? 1;
    const h = c.hired;
    // Präsidium: an der Linie steht der eingestellte Trainer, die eigene Figur sitzt im Präsidium.
    const now = isPresident(c)
      ? h ? `<li><b>${yearOf(c, h.since)}–${tr('heute', 'today')}</b> ${esc(h.name)} <small>(${hiredAge(c)}, ${PLAY_STYLES[h.style].label})</small></li>` : `<li><b>${tr('heute', 'today')}</b> ${tr('Trainerstelle vakant', 'manager post vacant')}</li>`
      : c.coach?.idx != null ? `<li><b>${yearOf(c, since)}–${tr('heute', 'today')}</b> ${playerOf(c, c.coach.idx).name}${c.coach.generation > 1 ? tr(` <small>(${c.coach.generation}. Trainer-Ära)</small>`, ` <small>(manager era no. ${c.coach.generation})</small>`) : ''}</li>` : '';
    if (!eras.length && !isPresident(c)) return '';
    // Präsidenten stehen mit in der Reihe (Nachfolge im Präsidium, succession.js).
    const office = eras.some((e) => e.office === 'president');
    const chair = office && isPresident(c) ? `<li><b>${yearOf(c, c.coach.presidentSince ?? since)}–${tr('heute', 'today')}</b> ${esc(coachName(c))} <small>(${tr('Präsidium', 'president')})</small></li>` : '';
    return `<h4>${office ? tr('Trainer und Präsidium', 'Managers and presidents') : tr('Trainer', 'Managers')}</h4><ul class="milestones">${eras.map((e) => `<li><b>${yearOf(c, e.from)}–${yearOf(c, e.to)}</b> ${e.name}${e.office === 'president' ? tr(' (Präsidium)', ' (president)') : ''} – ${e.seasons} ${plural(e.seasons, 'Saison', 'Saisons', 'season', 'seasons')}${e.titles ? tr(`, ${e.titles}× Meister`, `, ${e.titles}× champions`) : ''}${eraSummary(e) ? `, ${esc(eraSummary(e))}` : ''}${e.how === 'extern' ? tr(`, dann Präsident – Nachfolger an der Linie: ${esc(e.successor)}`, `, then president – successor on the touchline: ${esc(e.successor)}`) : tr(', heute Ehrenpräsident', ', now honorary president')}${bookText(e.book)}</li>`).join('')}${chair}${now}</ul>`;
  },

  // Platz und Pacht: Zustand, Pflege (Ehrenamtliche oder Fachbetrieb) und der Vertrag mit der Gemeinde.
  platzBlock() {
    const c = this.career;
    const i = platzInfo(c);
    const bar = (label, v, text) => `<div class="me-bar ${v < 0.25 ? 'low' : v < 0.5 ? 'mid' : ''}"><span>${label}</span><i style="--v:${Math.round(v * 100)}%"></i><small>${text}</small></div>`;
    const v = i.vertrag;
    const typ = v ? { pacht: tr('Pacht von der Gemeinde', 'leased from the council'), langpacht: tr('Langzeitpacht', 'long-term lease'), eigen: real(tr('Eigentum des Vereins', 'owned by the club'), tr('Erbbaurecht über 99 Jahre', '99-year building right')) }[v.typ] : '';
    const term = !v ? '' : v.typ === 'eigen' ? '' : tr(` · läuft noch ${i.left} ${plural(i.left, 'Saison', 'Saisons', 'season', 'seasons')}`, ` · ${i.left} ${plural(i.left, 'season', 'seasons', 'season', 'seasons')} left`);
    const buyDisabled = c.cash < i.price;
    const contract = !v
      ? `<p class="empty">${tr('Im Hinterhof gibt es keinen Pachtvertrag – den schließt du erst mit einem richtigen Sportplatz ab.', 'There is no lease in the backyard – you only sign one once you have a proper sports ground.')}</p>`
      : `<ul class="plain">
        <li><b>${tr('Platz', 'Ground')}:</b> ${typ}${term}</li>
        <li><b>${tr('Kosten', 'Cost')}:</b> ${v.typ === 'eigen' ? real(tr('Grundsteuer und Unterhalt', 'property tax and upkeep'), tr('Erbbauzins und Unterhalt', 'ground rent and upkeep')) : `${euro(Math.round(i.perMatch * 10) / 10)} ${tr('je Heimspiel', 'per home game')} <small>(≈ ${euro(Math.round(i.perSeason))} ${tr('im Jahr', 'a year')}${c.staff?.platzwart ? tr(', Platzwart halbiert', ', halved by the groundsman') : ''})</small>`}</li>
        <li><b>${tr('Bauen', 'Building')}:</b> ${i.left >= MIN_TERM ? tr('erlaubt', 'allowed') : `<span class="warn">${real(tr(`erst ab ${MIN_TERM} Saisons Restlaufzeit oder mit eigenem Grund`, `only with ${MIN_TERM}+ seasons left or owned land`), tr(`erst ab ${MIN_TERM} Saisons Restlaufzeit oder mit Erbbaurecht`, `only with ${MIN_TERM}+ seasons left or a building right`))}</span>`}</li>
      </ul>
      ${i.angebot ? `<p class="reply ok">${angebotText(i.angebot)}</p><div class="ui-row">${button(`${tr('Verlängern', 'Renew')} (${PACHT_SEASONS} ${tr('Saisons', 'seasons')}, ${euro(Math.round(15 * i.angebot.mul * (c.staff?.platzwart ? 0.5 : 1) * 10) / 10)}/${tr('Spiel', 'game')})`, { action: 'pachtRenew' })}</div>` : ''}
      ${v.typ !== 'eigen' ? `<div class="ui-row">
        ${v.typ === 'pacht' || i.angebot ? button(`${tr('Langzeitpacht', 'Long-term lease')} (${LANGPACHT_SEASONS} ${tr('Saisons', 'seasons')}, −20 %, ${euro(LANGPACHT_FEE)})`, { action: 'pachtLong', disabled: c.cash < LANGPACHT_FEE }) : ''}
        ${i.kind !== 'none' ? button(`${real(tr('Grundstück kaufen', 'Buy the land'), tr('Erbbaurecht über 99 Jahre', '99-year building right'))} (${euro(i.price)})`, { action: 'pachtBuy', disabled: buyDisabled }) : ''}</div>
        <p class="empty">${real(tr('Wer kauft, zahlt keine Pacht mehr (nur Grundsteuer), baut ohne Genehmigungsgebühr und kann nicht gekündigt werden.', 'If you buy, you no longer pay rent (only property tax), build without permit fees and cannot be given notice.'), tr('Mit dem Erbbaurecht fällt die Pacht weg (nur ein kleiner Erbbauzins), ihr baut ohne Genehmigungsgebühr und könnt nicht gekündigt werden. Notar und Grundbuch zahlt der Verein.', 'With the building right you no longer pay rent (only a small ground rent), build without permit fees and cannot be given notice. The club pays the notary and the land register.'))}</p>` : ''}`;
    let care = '';
    if (i.kind === 'none') care = `<p class="empty">${tr('Hier gibt es keinen Rasen zu pflegen.', 'There is no grass to look after here.')}</p>`;
    else if (i.kind === 'kunst') care = `<p class="empty">${tr('Kunstrasen: kein Verschleiß, keine Platzsperre, nichts zu mähen.', 'Artificial turf: no wear, no closures, nothing to mow.')}</p>`;
    else {
      const p = platz(c);
      const rows = Object.entries(CARE)
        .filter(([, def]) => def.kinds.includes(i.kind))
        .map(([id, def]) => {
          const helperBlock = careBlock(c, id, 'helfer');
          const proBlock = careBlock(c, id, 'profi');
          const why = { done: tr('diese Woche erledigt', 'done this week'), gap: tr('noch nicht wieder nötig', 'not needed again yet'), fine: tr('nicht nötig', 'not needed'), weather: tr('bei dem Wetter sinnlos', 'pointless in this weather') }[helperBlock ?? proBlock];
          const btns = why && (helperBlock === 'done' || helperBlock === 'gap' || helperBlock === 'fine' || helperBlock === 'weather')
            ? `<small>${why}</small>`
            : `${button(`${tr('Helfer', 'Volunteers')}`, { action: 'care', value: `${id}:helfer`, disabled: helperBlock !== null })}${button(`${tr('Fachbetrieb', 'Contractor')} (${euro(def.cost)})`, { action: 'care', value: `${id}:profi`, disabled: proBlock !== null })}`;
          return `<li class="facility"><div><b>${def.name}</b><br><small>${def.desc}</small></div><div class="state">${btns}</div></li>`;
        })
        .join('');
      care = `<div class="me-bars">${bar(tr('Rasen', 'Pitch'), i.cond, i.label)}${bar(tr('Linien', 'Lines'), i.chalk, i.chalk >= 0.6 ? tr('frisch', 'fresh') : i.chalk >= 0.25 ? tr('blass', 'faded') : tr('kaum zu sehen', 'barely visible'))}</div>
        ${c.staff?.platzwart ? `<p class="empty">${tr('Der Platzwart mäht und zieht ab von selbst; Helfer arbeiten mit seiner Anleitung voll.', 'The groundsman mows and drags by himself; volunteers work at full effect under his guidance.')}</p>` : `<p class="empty">${tr(`Ehrenamtliche schaffen ${Math.round(HELPER_EFFECT * 100)} % (höchstens ${HELPER_SLOTS} Einsätze pro Woche), der Fachbetrieb 100 % gegen Bezahlung.`, `Volunteers manage ${Math.round(HELPER_EFFECT * 100)} % (at most ${HELPER_SLOTS} jobs per week), the contractor 100 % for a fee.`)}</p>`}
        <ul class="plain">${rows}</ul>
        <p class="empty">${tr('Je abgespielter der Platz, desto unebener springt der Ball. Nach viel Regen und bei schlechtem Zustand sperrt die Gemeinde den Platz: das Spiel wird am Mittwoch nachgeholt (weniger Zuschauer, mehr Absagen). Die Sommerpause erholt den Rasen.', 'The more worn the pitch, the more the ball bounces unevenly. After heavy rain and in poor condition the council closes the ground: the match is replayed on Wednesday (fewer spectators, more drop-outs). The summer break restores the grass.')}${i.sperren ? ` ${tr(`Bisher ${i.sperren}× gesperrt.`, `Closed ${i.sperren}× so far.`)}` : ''}</p>`;
    }
    return `<div class="facilities platz"><h4>${tr('Platz und Pacht', 'Pitch and lease')}</h4>${care}<h4 class="sub">${tr('Pachtvertrag', 'Lease')}</h4>${contract}</div>`;
  },

  // Ausrüster: laufender Vertrag oder zwei Angebote je Saison (outfitter.js).
  outfitterBlock() {
    const c = this.career;
    const o = outfitterOf(c);
    const terms = (d) => `${Math.round(d.discount * 100)} % ${tr('Rabatt auf Trikotsätze', 'off kit sets')}${d.freeFrom ? ` · ${tr(`ab der ${leagueTitle(c, d.freeFrom)} ein Satz je Saison gratis`, `one free set a season from the ${leagueTitle(c, d.freeFrom)} up`)}` : ''}`;
    if (o) {
      const d = outfitterDef(o.id);
      return `<div class="outfitter" data-testid="outfitter"><h4>${tr('Ausrüster', 'Kit supplier')}: ${d.name}</h4><small>${terms(d)} · ${tr(`bis Saison ${o.until}`, `until season ${o.until}`)}${freeKitLeft(c) ? ` · ${tr('Freiware diese Saison noch offen', 'free set still available this season')}` : ''}</small></div>`;
    }
    const offers = outfitterOffers(c).map((d) => `<button class="successor" data-action="outfitter" data-value="${d.id}"><b>${d.name}</b><small>${d.line}</small><small>${terms(d)} · ${OUTFITTER_SEASONS} ${tr('Saisons', 'seasons')}</small></button>`).join('');
    // Eingeklappt (Einstieg, ROADMAP 11.18 Punkt 3): Die Kasse war in der ersten Woche über fünf Bildschirme lang.
    return `<details class="fac-group cash-fold outfitter" data-testid="outfitter" data-keep="outfitter"${this.keepOpen?.outfitter ? ' open' : ''}><summary><h4 class="sub">${tr('Ausrüster gesucht', 'Looking for a kit supplier')} <small>${outfitterOffers(c).length} ${tr('Angebote', 'offers')}</small></h4></summary><small>${tr('Ein Ausrüstervertrag macht neue Trikotsätze billiger. Nur einer zur Zeit.', 'A supplier deal makes new kits cheaper. Only one at a time.')}</small>${offers}</details>`;
  },

  // Vorstand und Erfolgsdruck (pressure.js): Rückhalt, Ultimatum, frühere Vereine.
  trustLine(past = true) {
    const c = this.career;
    const v = trustOf(c);
    if (v == null || !weight(c)) return '';
    const u = c.board?.ultimatum;
    const who = isPresident(c) ? tr('Rückhalt bei den Mitgliedern', 'Backing from the members') : tr('Rückhalt im Vorstand', 'Backing from the board');
    return `<div class="trust" data-testid="trust" data-part="trust"><div class="attr-row"><span>${who}</span><i style="--v:${v}%"></i><b>${v}</b></div><p class="t-2">${trustLabel(v)}</p>${u ? `<p class="warn">${tr(`Ultimatum: noch ${u.left} Ligaspiele, ${u.pts}/${u.need} Punkte`, `Ultimatum: ${u.left} league games left, ${u.pts}/${u.need} points`)}</p>` : ''}${past ? this.pastClubs() : ''}</div>`;
  },
  // Frühere Vereine: Name und Saisons, dazu aufklappbar die Chronik von dort (clubchange.js hebt sie auf).
  pastClubs() {
    const c = this.career;
    const pastClub = (p) => `${esc(p.name)} (${p.from}–${p.to})`;
    const pastOld = (c.pastClubs ?? []).map((p) => (p.chronicle?.length || p.book
      ? `<details><summary>${pastClub(p)}</summary>${bookText(p.book, p.book && ` – ${esc(p.book.who)}, ${yearOf(c, p.book.from)}–${yearOf(c, p.book.to)}`)}<ul class="milestones">${digest(p.chronicle).map((e) => `<li><b>${yearOf(c, e.season)}</b> ${esc(e.text)}</li>`).join('')}</ul></details>`
      : `<p class="t-2">${pastClub(p)}</p>`)).join('');
    return pastOld ? `<div data-testid="past-clubs"><p class="t-2">${tr('Frühere Vereine', 'Former clubs')}:</p>${pastOld}</div>` : '';
  },

  // Vereinsheim, Sportplatz, Tribünen, Gastro ausbauen: Handwerker oder Arbeitseinsatz, mit Bauschlange.
  facilityBlock() {
    const c = this.career;
    const f = facilities(c);
    const why = {
      needs: (def) => `<small>${tr('braucht erst', 'needs first')}: ${def.needs.map((n) => FACILITIES[n].name).join(', ')}</small>`,
      ground: () => `<small>${tr('braucht einen richtigen Sportplatz', 'needs a proper sports ground')}</small>`,
      level: (def) => `<small>${tr(`erst ab der ${leagueTitle(c, def.minLevel)}`, `only from the ${leagueTitle(c, def.minLevel)} up`)}</small>`,
      land: () => `<small>${tr(`Pachtvertrag zu kurz (mind. ${MIN_TERM} Saisons) – verlängern oder kaufen`, `lease too short (${MIN_TERM}+ seasons) – renew or buy`)}</small>`,
    };
    const queueIdx = (id) => f.queue.findIndex((q) => q.id === id);
    const conditionTag = (id) => {
      const s = condition(c, id);
      return s ? ` <small${['marode', 'gesperrt'].includes(s.id) ? ' class="warn"' : ''}>${s.name}</small>` : '';
    };
    const row = ([id, def]) => {
      const built = f.built[id];
      const building = f.building?.id === id;
      const block = buildBlock(c, id);
      const qb = f.building ? buildBlock(c, id, { queued: true }) : null;
      const cost = buildCost(c, id, 'handwerker');
      const costE = buildCost(c, id, 'einsatz');
      const state = built
        ? f.dormant?.[id]
          ? `<span class="warn">${tr('stillgelegt – keine Kasse für die Nebenkosten', 'mothballed – no money for running costs')}</span>`
          : `<span class="ok">${tr('steht seit Saison', 'built in season')} ${built}</span>${conditionTag(id)}`
        : building
          ? `<span class="warn">${tr('im Bau, noch', 'under construction,')} ${f.building.weeks} ${plural(f.building.weeks, 'Woche', 'Wochen', 'week', 'weeks')}${tr('', ' to go')}</span>`
          : queueIdx(id) >= 0
            ? `<span class="warn">${tr('vorgemerkt', 'queued')} (${queueIdx(id) + 1})</span>${button(tr('Streichen', 'Remove'), { action: 'dequeue', value: id })}`
            : block === null
              ? `${button(`${bought(id) ? tr(...bought(id)) : tr('Handwerker', 'Builders')} (${euro(cost)})`, { action: 'build', value: `${id}:handwerker`, disabled: c.cash < cost })}${bought(id) ? '' : button(`${tr('Arbeitseinsatz', 'Work party')} (${euro(costE)}, ${buildWeeks(c, id, 'einsatz')} ${tr('Wo.', 'wks')})`, { action: 'build', value: `${id}:einsatz`, disabled: c.cash < costE })}`
              : block === 'building' && qb === null && f.queue.length < QUEUE_MAX
                ? `${button(`${tr('Vormerken', 'Queue')} (${euro(cost)})`, { action: 'enqueue', value: `${id}:handwerker` })}`
                : block === 'building'
                  ? `<small>${tr('erst die laufende Baustelle fertig machen', 'finish the current building work first')}</small>`
                  : (why[block] ?? (() => ''))(def);
      const extra = def.land && !built ? ` · ${tr('Genehmigung der Gemeinde', 'council permit')}` : '';
      return `<li class="facility${built ? ' built' : ''}"><div><b>${def.name}</b> <small>${buildWeeks(c, id, 'handwerker')} ${plural(buildWeeks(c, id, 'handwerker'), 'Woche', 'Wochen', 'week', 'weeks')}${def.upkeep ? ` · ${euro(def.upkeep)}${tr('/Woche Nebenkosten', '/week running costs')}` : ''}${extra}</small><br><small>${def.desc}</small>${built || building ? '' : this.grantLine(id)}</div><div class="state">${state}</div></li>`;
    };
    // Drei Themen statt zehn Gruppen untereinander (Menü flach, 2026-11-06).
    const THEMES = [
      [tr('Platz und Stadion', 'Pitch and stadium'), ['platz', 'tribuene', 'umfeld', 'gastro']],
      [tr('Mannschaft', 'Team'), ['training', 'team', 'medizin']],
      [tr('Verein', 'Club'), ['heim', 'buero', 'jugend']],
    ];
    const groupHtml = (g) => {
      const rows = Object.entries(FACILITIES).filter(([, d]) => (d.group ?? 'heim') === g.id && (d.minLevel ?? 1) <= maxLevel(c)).map(row).join(''); // alte Spielstände: keine Profi-Ausbauten
      // Aufklappbar (ROADMAP 11.11): offen ist nur die Gruppe, in der gerade gebaut wird oder etwas in der Warteschlange steht.
      const ids = Object.entries(FACILITIES).filter(([, d]) => (d.group ?? 'heim') === g.id && (d.minLevel ?? 1) <= maxLevel(c)).map(([id]) => id);
      const open = ids.includes(f.building?.id) || f.queue.some((q) => ids.includes(q.id)) || this.facOpen === g.id;
      const done = ids.filter((id) => f.built[id]).length;
      return rows ? `<details class="fac-group" data-group="${g.id}"${open ? ' open' : ''}><summary><h4 class="sub">${g.name} <small>${done}/${ids.length}${g.id === 'tribuene' ? ` · ${tr('Fassungsvermögen', 'capacity')}: ${capacity(c)}` : ''}</small></h4></summary>${g.id === 'tribuene' ? this.gateBlock() + this.ticketBlock() : ''}<ul class="plain">${rows}</ul></details>` : '';
    };
    const byId = Object.fromEntries(FACILITY_GROUPS.map((g) => [g.id, g]));
    const groups = THEMES.map(([name, ids]) => {
      const inner = ids.map((id) => byId[id] && groupHtml(byId[id])).filter(Boolean).join('');
      return inner ? `<p class="t-cap fac-theme">${name}</p>${inner}` : '';
    }).join('');
    // Profiligen (license.js): Was die Zulassung für die Liga darüber verlangt – rechtzeitig bauen, ein Stadion dauert.
    const lv = c.level ?? 1;
    const needs = c.pro && lv >= 7 && lv < maxLevel(c) ? licenseNeeds(c, Math.max(9, lv + 1)) : [];
    const lic = needs.length ? `<div class="license" data-testid="license"><p class="t-2"><b>${tr(`Zulassung ${leagueTitle(c, Math.max(9, lv + 1))}`, `Licence ${leagueTitle(c, Math.max(9, lv + 1))}`)}</b> – ${tr('wird am Saisonende geprüft', 'checked at the end of the season')}</p><ul class="plain">${needs.map((x) => `<li>${okSign(x.ok)} ${x.label}</li>`).join('')}</ul></div>` : '';
    return `<div class="facilities"><h4>${tr('Vereinsheim und Anlage ausbauen', 'Upgrade clubhouse and grounds')} <small>${tr('Kasse', 'Kitty')}: ${euro(c.cash)}</small></h4>
      ${lic}${f.note ? `<p class="reply ok">${f.note}</p>` : ''}${this.renovationBlock()}${groups}</div>`;
  },

  // Sanierung (wear.js): das eine Thema dieser Saison, für Handwerker oder in Eigenarbeit.
  renovationBlock() {
    const c = this.career;
    const t = topic(c);
    if (!t) return '';
    return `<div class="license" data-testid="renovation"><p class="t-2"><b>${tr(`Sanieren: ${t.name}`, `Renovate: ${t.name}`)}</b> – ${t.bad ? `<span class="warn">${tr('marode, halbe Wirkung, und es kann etwas kaputtgehen', 'run-down, half the effect, and something may break')}</span>` : tr('abgenutzt, wirkt noch voll', 'worn, still works fully')}</p>
      <p class="t-2">${topicNames(t)}. ${tr(`Eigenarbeit hält nicht so lange. Ein Thema je Saison, das Bauen geht nebenher weiter.`, `Doing it yourselves does not last as long. One topic a season, building carries on as usual.`)}</p>
      <p>${button(`${tr('Handwerker', 'Builders')} (${euro(t.cost)})`, { action: 'renovate', value: 'handwerker', disabled: c.cash < t.cost })}${button(`${tr('Eigenarbeit', 'Do it yourselves')} (${euro(t.diy)})`, { action: 'renovate', value: 'einsatz', disabled: c.cash < t.diy })}</p></div>`;
  },

  // Echte Baukosten (etat.js): was der Ausbau insgesamt kostet und wer ihn bezahlt.
  grantLine(id) {
    const c = this.career;
    const p = buildParts(c, id);
    if (!p) return '';
    const club = buildCost(c, id, 'handwerker'); // mit Genehmigung und Handwerker-Vorteil
    if (!p.lsb) return `<br><small class="grants">${tr('Kosten', 'Cost')} ${euro(club)}, ${tr('dafür gibt es keinen Zuschuss', 'no grants for this')}</small>`;
    return `<br><small class="grants">${tr('Baukosten', 'Total cost')} ${euro(club + p.lsb + p.town)}: ${tr('Sportbund', 'sports federation')} ${euro(p.lsb)}${p.town ? ` · ${tr('Gemeinde', 'council')} ${euro(p.town)}` : ''} · <b>${tr('ihr', 'you')} ${euro(club)}</b></small>`;
  },

  // Vereinsleben: was die Entscheidungen rund ums Vereinsheim dauerhaft verändert haben.
  clubLifeBlock() {
    const c = this.career;
    const l = clubLife(c);
    const t = l.treasurer && humanClub(c).squad.includes(l.treasurer.idx) ? this.p(l.treasurer.idx).name : c.coach?.flags?.kasse ? tr('du selbst', 'you') : tr('der zweite Vorsitzende', 'the vice-chairman');
    const people = members(c);
    const fee = real(`${euro(MEMBER_FEE + l.fee)} ${tr('pro Spieler und Spieltag', 'per player per matchday')}`, people ? tr(`${people} Mitglieder, ${euro(monthlyFee(c))} im Monat`, `${people} members, ${euro(monthlyFee(c))} a month`) : tr(`${euro(monthlyFee(c))} je Spieler im Monat`, `${euro(monthlyFee(c))} per player a month`));
    return `<div class="facilities clublife"><h4>${tr('Vereinsleben', 'Club life')}</h4><ul class="plain">
      <li><b>${tr('Beitrag', 'Membership fee')}:</b> ${fee} <small>(${FEE_NAMES[l.fee]} · ${tr('beschließt die Jahreshauptversammlung', 'set at the annual general meeting')})</small></li>
      ${swingText(c) ? `<li><b>${tr('Mitglieder', 'Members')}:</b> ${swingText(c)}</li>` : ''}
      <li><b>${tr('Förderverein', 'Supporters\' club')}:</b> ${l.supporters} ${plural(l.supporters, 'Mitglied', 'Mitglieder', 'member', 'members')} <small>(${euro(l.supporters)}${tr('/Woche', '/week')})</small></li>
      <li><b>${tr('Kassenwart', 'Treasurer')}:</b> ${t}</li>
      <li><b>${tr('Nachbarschaft', 'Neighbourhood')}:</b> ${neighborText(l.neighbors)}</li>
    </ul></div>`;
  },

  // Ältere Mitglieder und der Schalter für schwere Ereignisse im ganzen Verein (farewell.js, ROADMAP 79).
  soulsBlock() {
    if (!LIFEPATHS.on) return '';
    const c = this.career;
    const on = heavyOn(c);
    const list = elders(c).map((e) => `<li><b>${esc(e.name)}</b> (${e.age}) ${e.who}</li>`).join('');
    return `<div class="facilities souls" data-testid="souls"><h4>${tr('Gute Seelen des Vereins', 'The good souls of the club')}</h4>
      ${list ? `<ul class="plain">${list}</ul>` : ''}
      <p class="t-cap">${tr('Schwere Ereignisse (Krankheit, Trennung, Todesfall)', 'Heavy events (illness, separation, death)')}</p>
      <div class="ui-row">${button(tr('Können vorkommen', 'May occur'), { kind: on ? 'primary' : 'ghost', action: 'privHeavy', value: 1 })}${button(tr('Aus', 'Off'), { kind: on ? 'ghost' : 'primary', action: 'privHeavy', value: 0 })}</div>
    </div>`;
  },

  // Vereinsmuseum: Vitrine, Rekorde, Legenden, Archiv.
  tab_museum() {
    const c = this.career;
    const club = humanClub(c);
    const mu = museum(c);
    const empty = (t) => `<p class="empty">${t}</p>`;
    const trophies = mu.trophies.length
      ? `<ul class="vitrine">${mu.trophies.map((t) => `<li><span class="cup"></span><b>${t.name}</b><small>${tr('Saison', 'Season')} ${t.season}</small></li>`).join('')}</ul>`
      : empty(tr('Die Vitrine ist noch leer. Der Staublappen liegt bereit.', 'The trophy cabinet is still empty. The duster is ready.'));
    const awards = mu.awards.length ? `<ul class="plain">${mu.awards.map((a) => `<li>${sign('star', '★')} ${a.name} – ${a.kind === 'season' ? tr('Spieler der Saison', 'Player of the Season') : tr('Spieler des Monats', 'Player of the Month')} (S${a.season})</li>`).join('')}</ul>` : empty(tr('Noch keine Auszeichnung vom Kreisblatt.', 'No District Gazette award yet.'));
    const coachList = (c.coachAwards ?? []).filter((a) => a.human); // Trainer des Monats / der Saison (coachawards.js)
    const coachAwards = coachList.length ? `<ul class="plain">${coachList.map((a) => `<li>${sign('star', '★')} ${a.name} – ${a.kind === 'season' ? tr('Trainer der Saison', 'Manager of the Season') : tr('Trainer des Monats', 'Manager of the Month')} (S${a.season})</li>`).join('')}</ul>` : '';
    const records = mu.records.length ? `<ul class="plain">${mu.records.map((r) => `<li><b>${r.label}:</b> ${r.text}</li>`).join('')}</ul>` : empty(tr('Rekorde entstehen mit der Zeit.', 'Records come with time.'));
    const legends = mu.legends.length ? `<ol class="plain">${mu.legends.map((l) => `<li><span>${l.name}${l.active ? '' : ` <small>(${tr('ehemalig', 'former')})</small>`}</span><b>${l.goals} ${plural(l.goals, 'Tor', 'Tore', 'goal', 'goals')} · ${l.apps} ${plural(l.apps, 'Spiel', 'Spiele', 'app', 'apps')}</b></li>`).join('')}</ol>` : empty(tr('Noch keine Legenden.', 'No legends yet.'));
    // Vereinslegenden (legends.js): verabschiedete Ehemalige mit ihrer Ehrung.
    const honoured = mu.honoured.length ? `<h5>${tr('Verabschiedet', 'Honoured on retirement')}</h5><ul class="plain" data-testid="club-legends">${mu.honoured.map((l) => `<li><span>${esc(l.name)}${l.gone ? ' †' : ''} <small>(${HONOURS[l.honour] ?? ''}, S${l.season}${l.board ? tr(', im Vorstand', ', on the board') : ''})</small></span> <b>${l.apps} ${plural(l.apps, 'Spiel', 'Spiele', 'app', 'apps')} · ${l.goals} ${plural(l.goals, 'Tor', 'Tore', 'goal', 'goals')}</b></li>`).join('')}</ul>` : '';
    // Gesperrte Rückennummern (numbers.js): Freigabe von Hand nach drei Saisons, von selbst nach zehn.
    const retired = mu.retired.length ? `<h5>${tr('Gesperrte Rückennummern', 'Retired shirt numbers')}</h5><ul class="plain" data-testid="retired-numbers">${mu.retired.map((r) => `<li><span><b>${r.n}</b> ${esc(r.name)} <small>(S${r.season})</small></span> ${r.canRelease ? button(tr('Wieder vergeben', 'Issue again'), { kind: 'ghost', action: 'releaseNumber', value: r.n, 'data-testid': 'release-number' }) : `<small>${tr(`Freigabe ab S${r.season + RETIRE_MIN}`, `can be released from S${r.season + RETIRE_MIN}`)}</small>`}</li>`).join('')}</ul><p class="t-2">${tr(`Nach ${RETIRE_MAX} Saisons wird eine gesperrte Nummer von selbst wieder frei.`, `After ${RETIRE_MAX} seasons a retired number becomes free again by itself.`)}</p>` : '';
    const kits = `<div class="archive">${mu.kits.map((k) => `<figure><span class="kit-mini" style="background:url(${kitPreviewURL(k.kit)}) center/100% 100%"></span><figcaption>S${k.season}${k.now ? tr(' (aktuell)', ' (current)') : ''}</figcaption></figure>`).join('')}</div>`;
    const crests = mu.crests.length ? `<div class="archive">${mu.crests.map((k) => `<figure>${crestSVG(k.crest, { size: 40, short: club.short, year: crestExtras(c).year })}<figcaption>S${k.season}${k.now ? tr(' (aktuell)', ' (current)') : ''}</figcaption></figure>`).join('')}</div>` : '';
    const ach = achievementList(c);
    // Geschafftes offen, der Rest zugeklappt (ROADMAP 61): Zu Beginn standen hier fünf Bildschirme mit lauter Leerstellen.
    const achUl = (xs) => `<ul class="achievements" data-testid="achievements">${xs.map((a) => `<li class="${a.got ? 'got' : 'open'}"><b>${a.got ? sign('star', '★') : sign('starOpen', '☆')} ${esc(a.name)}</b><small>${esc(a.text)}${a.got ? ` · ${a.got.year}` : ''}</small></li>`).join('')}</ul>`;
    const got = ach.list.filter((a) => a.got);
    const todo = ach.list.filter((a) => !a.got);
    const achievements = `<p class="ach-count">${ach.count} / ${ach.total}</p>${got.length ? achUl(got) : ''}${todo.length ? `<details class="fac-group ach-open" data-keep="ach"${this.keepOpen?.ach ? ' open' : ''}><summary><h4 class="sub">${tr('Noch zu holen', 'Still to earn')} <small>${todo.length}</small></h4></summary>${achUl(todo)}</details>` : ''}`;
    return `<div class="museum">
      <section><h4>${tr('Vitrine', 'Trophy cabinet')}</h4>${trophies}</section>
      <section><h4>${tr('Erfolge', 'Achievements')}</h4>${achievements}</section>
      <section><h4>${tr('Ehrentafel', 'Roll of honour')}</h4>${awards}${coachAwards}</section>
      <section><h4>${tr('Rekorde', 'Records')}</h4>${records}</section>
      <section><h4>${tr('Vereinslegenden', 'Club legends')}</h4>${legends}${honoured}${retired}</section>
      ${mu.memory.length ? `<section data-testid="in-memory"><h4>${tr('In Erinnerung', 'In memory')}</h4><ul class="plain">${mu.memory.map((d) => `<li><span>${esc(d.name)} <small>(${d.what}${d.apps ? `, ${d.apps} ${plural(d.apps, 'Spiel', 'Spiele', 'game', 'games')}` : ''})</small>${d.memento ? `<br><small>${mementoText(d)}</small>` : ''}</span> <small>${tr(`gestorben in Saison ${d.season} mit ${d.age} Jahren`, `died in season ${d.season}, aged ${d.age}`)}</small></li>`).join('')}</ul></section>` : ''}
      <section><h4>${tr('Fotowand', 'Photo wall')}</h4>${photoWall(c)}</section>
      <section><h4>${tr('Trikot- und Wappenarchiv', 'Kit and crest archive')}</h4>${kits}${crests}</section>
      ${(c.reviews ?? []).length ? `<section><h4>${tr('Sonderhefte', 'Season specials')}</h4>${[...c.reviews].reverse().map((r) => `<details><summary>${r.year}/${String(r.year + 1).slice(2)} · ${r.headline}</summary>${reviewHTML(r, { page: r.season })}</details>`).join('')}</section>` : ''}
    </div>`;
  },

  tab_cash() {
    const c = this.career;
    const club = humanClub(c);
    const termWord = (t) => (t === 1 ? tr('1 Saison', '1 season') : tr(`${t} Saisons`, `${t} seasons`));
    const willing = (p) => (p >= 0.7 ? tr('gern', 'gladly') : p >= 0.45 ? tr('vielleicht', 'maybe') : tr('eher nicht', 'unlikely'));
    const offers = c.offers
      .map((o, i) => {
        if (!onTable(c, o)) return '';
        const wish = newWish(sponsorDef(o.id) ?? o, c.season);
        const terms = TERMS.map((t) => {
          const refused = (o.refused ?? []).includes(t);
          const hint = t > 1 ? ` <small>(${willing(termChance(o, t))})</small>` : '';
          return `<button class="${t === 1 ? 'primary' : ''}" data-action="sponsor" data-value="${i}:${t}" ${refused ? 'disabled' : ''}>${tr('Unterschreiben', 'Sign')} · ${termWord(t)} · ${euro(termWeekly(o, t))}${hint}</button>`;
        }).join('');
        return `<article class="rumor" style="--c:${o.renew ? '#5cc46a' : '#c9a227'}"><div class="who"><b>${o.name}</b> <em>${SLOTS[o.slot]}${o.renew ? tr(' · Verlängerung', ' · renewal') : ''}</em>
          <small>${BRANCHEN[o.branche ?? sponsorDef(o.id)?.branche] ?? ''} · ${lineOf(o)} · ${bossOf(o)}, ${SPONSOR_TRAITS[o.trait]?.name ?? SPONSOR_TRAITS.treu.name}</small></div>
          <p>${euro(o.weekly)} ${TALK.on ? tr('pro Spieltag', 'per matchday') : tr('pro Spieltag bei 1 Saison; länger gebunden gibt es weniger pro Woche, dafür ist der Vertrag sicher.', 'per matchday on 1 season; a longer commitment pays less per week but is secure.')}</p>
          <p>${tr('Bonus', 'bonus')} ${euro(o.bonus)} ${tr('bei', 'for')}: ${goalText(o.goal)}</p>
          <p class="wish">${tr('Wunsch', 'Wish')}: ${wishLabel(wish)}</p>
          <div class="actions">${TALK.on ? `${button(o.talk ? tr('Weiterreden', 'Carry on talking') : tr('Gespräch führen', 'Hold talks'), { kind: 'primary', action: 'talkOpen', value: o.id })}${button(`${tr('Unterschreiben', 'Sign')} · ${euro(o.talk?.offer.weekly ?? o.weekly)}`, { action: 'talkQuick', value: o.id })}` : terms}${o.negotiated || TALK.on ? '' : `<button data-action="negotiate" data-value="${i}">${tr('Nachverhandeln', 'Negotiate')}</button>`}<button data-action="sponsorDecline" data-value="${i}">${tr('Ablehnen', 'Decline')}</button></div></article>`;
      })
      .join('');
    const talkAt = this.talkOffer();
    const active = c.sponsors.length
      ? c.sponsors
          .map((s, i) => {
            const g = goalStatus(c, s.goal);
            const left = s.left ?? 1;
            const term = s.term ?? 1;
            const wish = s.wish;
            const w = WISHES[wish?.kind];
            const cost = wishCost(wish, s.weekly);
            const wishState = !wish
              ? ''
              : wish.done
                ? `<span class="ok">${tr('erfüllt', 'done')}</span>`
                : w.kind === 'spiel'
                  ? `<small>${wish.count} / ${wish.n}</small>`
                  : `<button data-action="sponsorWish" data-value="${i}">${w.act}${cost ? ` (${euro(cost)})` : TALK.on && w.evening ? '' : ` (${tr('gratis', 'free')})`}${TALK.on && w.evening ? tr(' · ein Trainingsabend fällt aus', ' · one training evening is lost') : ''}</button>`;
            const penalty = cancelCost(c, s);
            const ask = this.cancelAsk === i;
            const tags = [BRANCHEN[s.branche ?? sponsorDef(s.id)?.branche] ?? '', s.exclusive ? tr('Konkurrenzschutz', 'exclusivity') : '', arenaOf(c) && c.arena.id === s.id ? c.arena.name : ''].filter(Boolean).join(' · ');
            return `<li class="sponsor"><b>${s.name}</b> <small>${SLOTS[s.slot]}${s.seasons ? tr(` · ${s.seasons + 1}. Saison zusammen`, ` · season ${s.seasons + 1} together`) : ''}${tags ? ` · ${tags}` : ''}</small><br>
              <small>${tr('Vertrag', 'Contract')}: ${term > 1 ? tr(`Saison ${term - left + 1} von ${term}`, `season ${term - left + 1} of ${term}`) : tr('läuft bis Saisonende', 'runs to the end of the season')}</small><br>
              ${euro(s.weekly)}${tr('/Spieltag', '/matchday')}${s.pause > 0 ? tr(` <em>(setzt ${s.pause} Wochen aus)</em>`, ` <em>(pausing for ${s.pause} weeks)</em>`) : s.owed ? tr(` <em>(schuldet ${euro(s.owed)})</em>`, ` <em>(owes ${euro(s.owed)})</em>`) : ''}
              <div class="goal"><small>${tr('Saisonziel', 'Season goal')}: ${goalText(s.goal)} · ${tr('Bonus', 'bonus')} ${euro(s.bonus)} · ${g.text}${g.ok ? ` ${sign('check', '✓')}` : ''}</small>
                <span class="meter"><i class="${g.ok ? 'ok' : ''}" style="width:${g.pct}%"></i></span></div>
              ${wish ? `<div class="wish"><small>${tr('Wunsch', 'Wish')}: ${wishLabel(wish)}</small> ${wishState}</div>` : ''}
              <span class="rel"><i style="width:${s.rel ?? 50}%"></i></span><small>${bossOf(s)} ${tr('ist', 'is')} ${relLabel(s.rel ?? 50)} (${s.rel ?? 50}/100)</small>
              <div class="actions">${this.meetButtons(s, i)}<button data-action="sponsorCancel" data-value="${i}">${ask ? tr(`Wirklich kündigen? Strafe ${euro(penalty)}`, `Really terminate? Penalty ${euro(penalty)}`) : tr('Kündigen', 'Terminate')}</button></div></li>`;
          })
          .join('')
      : `<li><em>${tr('noch keine Sponsoren', 'no sponsors yet')}</em></li>`;
    const sinners = Object.entries(c.fines)
      .filter(([idx]) => club.squad.includes(Number(idx)))
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([idx, amount]) => `<li>${this.p(Number(idx)).name} <b>${euro(amount)}</b></li>`)
      .join('');
    const ledger = c.ledger
      .slice(-12)
      .reverse()
      .map((e) => `<li><span>${tr('ST', 'MD')} ${e.round} · ${e.text}</span><b class="${e.amount < 0 ? 'minus' : 'plus'}">${e.amount > 0 ? '+' : ''}${euro(e.amount)}</b></li>`)
      .join('');
    return `
      <div class="cash-head"><span>${tr('Mannschaftskasse', 'Team kitty')}</span><b class="${c.cash < 0 ? 'minus' : ''}">${euro(c.cash)}</b>
        ${arenaOf(c) ? `<small>${tr('Sportplatz', 'Ground')}: ${arenaOf(c)}</small>` : ''}
        <small>${tr('Ziel: Saisonabschlussfahrt (Kegeltour: Verein zahlt', 'Goal: end-of-season trip (bowling trip: club pays')} ${euro(travelCost(c, 'kegeltour').club)})${c.spirit ? tr(' · Stimmung nach der letzten Fahrt: bestens (weniger Absagen)', ' · spirits after the last trip: excellent (fewer drop-outs)') : ''}</small></div>
      ${shareChooser(c)}
      ${this.outfitterBlock()}
      <div class="cash-grid">
        <section><h4>${sign('contract')}${tr('Sponsoren', 'Sponsors')}</h4><ul class="plain">${active}</ul>
          ${c.sponsorNote ? `<p class="reply ok">${c.sponsorNote}</p>` : ''}${talkAt != null ? this.sponsorTalk(talkAt) : offers ? `<h4>${c.round === 0 ? tr('Angebote für diese Saison', 'Offers for this season') : tr('Interessenten', 'Interested firms')}</h4><div class="rumors">${offers}</div>` : c.round === 0 || MEET.on ? '' : `<p class="empty">${tr('Neue Angebote gibt es vor der nächsten Saison.', 'New offers come before next season.')}</p>`}${talkAt != null ? '' : this.meetBlock()}</section>
        <section><h4>${tr('Sünderkartei', 'Hall of shame')}</h4><ol class="plain">${sinners || `<li><em>${tr('alle brav', 'all well behaved')}</em></li>`}</ol>
          <details class="fac-group cash-fold"><summary><h4 class="sub">${tr('Strafenkatalog', 'Fines list')}</h4></summary><ul class="plain fines">${FINES.map((f) => `<li>${f.strict && spielberichtStreng(c) ? f.strict : f.label} <b>${euro(f.amount)}</b></li>`).join('')}</ul></details></section>
        <section><details class="fac-group cash-fold"><summary><h4 class="sub">${tr('Kassenbuch', 'Ledger')} <small>${(c.ledger ?? []).length} ${tr('Buchungen', 'entries')}</small></h4></summary><ul class="plain ledger">${ledger || `<li><em>${tr('noch keine Buchungen', 'no entries yet')}</em></li>`}</ul></details></section>
      </div>
      ${this.booksBlock()}`;
  },

  // Jahresrechnung (books.js): dieses Jahr bis heute, das letzte in Worten, die letzten zehn als Balken.
  booksBlock() {
    if (!BOOKS.on) return '';
    const years = lastYears(this.career);
    const now = thisYear(this.career);
    const signed = (v) => `<b class="${v < 0 ? 'minus' : 'plus'}">${v > 0 ? '+' : v < 0 ? '-' : ''}${euro(Math.abs(Math.round(v)))}</b>`;
    const top = Math.max(1, ...years.flatMap((y) => [y.in, y.out]));
    const width = (v) => Math.max(1, Math.round((v / top) * 100));
    const [last] = years;
    return `<section class="books" data-testid="books"><h4>${tr('Jahresrechnung', 'Annual accounts')}</h4>
      ${now ? `<p>${tr('Diese Saison bisher', 'This season so far')}: ${tr('Einnahmen', 'income')} ${euro(Math.round(now.in))}, ${tr('Ausgaben', 'spending')} ${euro(Math.round(now.out))}, ${tr('bleibt', 'leaves')} ${signed(now.in - now.out)}</p>` : ''}
      ${last ? `<p>${tr('Saison', 'Season')} ${last.s}: ${last.up ? `${tr('Am meisten brachte', 'The biggest income was')} ${esc(last.up[0])} (${euro(last.up[1])})` : ''}${last.up && last.down ? ', ' : ''}${last.down ? `${tr('am meisten kostete', 'the biggest cost was')} ${esc(last.down[0])} (${euro(last.down[1])})` : ''}.</p>
      <ul class="plain">${years.map((y) => `<li><span>${tr('S', 'S')}${y.s}</span><span class="bars" role="img" aria-label="${tr('Einnahmen', 'Income')} ${euro(y.in)}, ${tr('Ausgaben', 'spending')} ${euro(y.out)}"><i class="in" style="width:${width(y.in)}%"></i><i class="out" style="width:${width(y.out)}%"></i></span>${signed(y.in - y.out)}</li>`).join('')}</ul>
      <small>${tr('Grün: Einnahmen, rot: Ausgaben, rechts was übrig blieb.', 'Green: income, red: spending, right: what was left.')}</small>` : `<p><small>${tr('Der erste Abschluss kommt nach dieser Saison.', 'The first accounts follow after this season.')}</small></p>`}</section>`;
  },
};
