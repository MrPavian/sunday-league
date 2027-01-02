import { transferNews } from '../career/transfers.js';
import { setDifficulty } from '../career/difficulty.js';
import { tr } from '../core/i18n.js';
import { museum } from '../career/museum.js';
import { seasonReview } from '../career/review.js';
import { shareReview } from './review.js';
import { shareReviewPage } from './reviewpage.js';
import { GROUP_LABELS, SIMPLE } from '../sim/commands.js';
import { adviceMode, coachLevel, homeView, setCoachLevel, setWallView } from './prefs.js';
import { applyAdvice, weekAdvice } from '../intel/advice.js';
import { button, haptic, icon, sign, tabs as uiTabs } from './ds.js';
import { TacticBoard } from './TacticBoard.js';
import { bindFlips, phone } from './world.js';
import { crestExtras, crestOf, crestSVG } from './crest.js';
import { appointStaff, releaseStaff } from '../career/staff.js';

// Was im Vereinsheim scrollt (je nach Bildschirmgröße das Fenster, der Inhalt oder die Mappe).
const SCROLLERS = '.club-panel, .club-main, .club-body, .club-folder, .folder-sheet';
const scrollKey = (el) => SCROLLERS.split(', ').find((sel) => el.matches(sel));
import { buy, buyLux, donate, sellLux, setHeavy, setPartnerSex, takeTrip, moveHome } from '../career/privat.js';
import { setSquadExtra, setVerband, argueRumor, askRumor, currentLineup, humanClub, updateClub, updateCrest, setFounded, clampFounded, foundedRange, setClubTactic, setClubPlan, setTaker, maxSquad, recruit, releasePlayer, scoutRumor, talkRumor, nudge, playerOf, resetLineup, setLineupSlot, seasonOver, table } from '../career/career.js';
import { verbandLeagues } from '../career/verband.js';
import { extend as extendContract, releaseWithPay } from '../career/contracts.js';
import { setCaptain, setVice } from '../career/captain.js';
import { setWaive } from '../career/license.js';
import { setSummerMove, takeOver } from '../career/clubchange.js';
import { CLUB_STEPS, OFFER_STEP, startTutorial, stopTutorial, tutorialActive, TutorialBubble } from './Tutorial.js';
import { setPrice, setSeasonTickets, TICKETS } from '../career/tickets.js';
import { hireTeam, releaseTeam } from '../career/coachteam.js';
import { registerReserve, withdrawReserve } from '../career/reserve.js';
import { addSwitch, applyPreset, deletePreset, removeSwitch, savePreset, setSwitch } from '../career/tacticpresets.js';
import { appointCoach, startCourse } from '../career/youthteams.js';
import { acceptSponsor, bookTrip } from '../career/finances.js';
import { kitPrice, signOutfitter } from '../career/outfitter.js';
import { setTripShare } from '../career/travel.js';
import { tripChoose } from '../career/trip.js';
import { build, dequeue, enqueue } from '../career/facilities.js';
import { renovate } from '../career/wear.js';
import { buyGround, care, longLease, playAnyway, renew } from '../career/platz.js';
import { watchClub } from '../career/scouting.js';
import { cancelSponsor, declineOffer, fulfillWish, negotiate } from '../career/sponsors.js';
import { inviteTrialist, runStation, startTraining } from '../career/training.js';
import { promoteProspect } from '../career/youth.js';
import { setPate, toggleTrainUp } from '../career/bridge.js';
import { resolveEvent } from '../career/events.js';
import { legacy, resolveLegacy, stepDown, succeed, successionCandidates } from '../career/legacy.js';
import { officeCandidates, officeChoice } from '../career/succession.js';
import { releaseNumber, setNumber } from '../career/numbers.js';
import { acceptNatCoach, declineNatCoach, quitNatCoach, togglePick } from '../career/natcoach.js';
import { fireCoach, firstHire, setPresidentGoal } from '../career/president.js';
import { isPresident } from '../career/personal.js';
import { askWirt, buyRound, playDart, setTactic, talk } from '../career/pub.js';
import { poachKid, setYouthFocus } from '../career/academy.js';
import { supportDream } from '../career/pub.js';
import { clubScreens } from './clubhouse/club.js';
import { officeScreens } from './clubhouse/office.js';
import { homeScreens } from './clubhouse/home.js';
import { phoneScreens } from './clubhouse/phone.js';
import { pubCast, pubScreens } from './clubhouse/pub.js';
import { PubView } from '../render/pub/PubView.js';
import { yearOf } from '../career/sagas.js';
import { toggleIdea } from '../career/playidea.js';
import { talkTo } from '../career/turnout.js';
import { setOwnGround } from '../render/venues/looks.js';
import { plan as trainPlanOf, setPlan as setTrainingPlan } from '../career/teamtraining.js';
import { seasonScreens } from './clubhouse/season.js';
import { festivalScreens } from './clubhouse/festival.js';
import { campScreens } from './clubhouse/camps.js';
import { sponsorTalkScreens } from './clubhouse/sponsortalk.js';
import { deskScreens } from './clubhouse/desk.js';
import { teamScreens } from './clubhouse/team.js';
import { transferScreens } from './clubhouse/transfers.js';
import { oldBoysScreens } from './clubhouse/oldboys.js';
import { womenScreens } from './clubhouse/women.js';
import { hex, dartPoints, leagueName } from './clubhouse/shared.js';


// UI 2.0: höchstens zwei Ebenen – Bereich (Leiste) und Tab. Jeder alte Tab gehört genau einem
// Bereich; data-action="tab" mit einem alten Tab-Namen funktioniert deshalb weiter.
const AREAS = [
  { id: 'home', icon: 'home', label: () => tr('Heute', 'Today'), tabs: ['home'] },
  { id: 'team', icon: 'team', label: () => tr('Mannschaft', 'Squad'), short: () => tr('Team', 'Squad'), tabs: ['squad', 'transfers', 'lineup', 'training'] }, // Transfers als eigener Reiter (vom Nutzer: zu versteckt, 2026-11-15)
  { id: 'season', icon: 'season', label: () => tr('Saison', 'Season'), tabs: ['table', 'fixtures', 'cup'] },
  // Menü-Aufräumen (Nutzerentscheid 2026-11-06, „flach, höchstens zwei Ebenen"): keine Unterreiter mehr im Verein; Präsidium steht
  // unter „Du", Jugend, Frauen und Alte Herren zusammen unter „Teams" (Mannschaft).
  // Reiter zusammengelegt (ROADMAP 11.18 Punkt 3, vom Nutzer gewünscht 2026-11-15): je vier statt sechs, siehe MERGED.
  { id: 'club', icon: 'club', label: () => tr('Verein', 'Club'), tabs: ['cash', 'leben', 'kit', 'me'] },
  { id: 'pub', icon: 'pub', label: () => tr('Kneipe', 'Pub'), tabs: ['pub'] },
  { id: 'phone', icon: 'phone', label: () => tr('Handy', 'Phone'), tabs: ['chat'] },
];
const TAB_LABELS = () => ({
  chat: tr('Chatgruppe', 'Group chat'),
  pub: tr('Kneipe', 'Pub'),
  squad: tr('Kader', 'Squad'),
  lineup: tr('Aufstellung', 'Line-up'),
  tactic: tr('Taktik', 'Tactics'),
  transfers: tr('Transfers', 'Transfers'),
  training: tr('Training', 'Training'),
  youth: tr('Jugend', 'Youth'),
  teams: tr('Teams', 'Teams'),
  anlage: tr('Anlage', 'Grounds'),
  leben: tr('Vereinsleben', 'Club life'),
  kit: tr('Trikot & Wappen', 'Kit & crest'),
  me: tr('Du', 'You'),
  table: tr('Tabelle', 'Table'),
  cup: tr('Turnier', 'Cup'),
  club: tr('Verein', 'Club'),
  museum: tr('Museum', 'Museum'),
  office: tr('Präsidium', 'President'),
  oldboys: tr('Alte Herren', 'Old boys'),
  women: tr('Frauen', 'Women'),
  cash: tr('Kasse', 'Kitty'),
  fixtures: tr('Spielplan', 'Fixtures'),
});
// Symbole vor den Reitern (ds.js sign, ROADMAP 72 d)
const TAB_SIGNS = { squad: 'team', transfers: 'transfer', lineup: 'board', tactic: 'whistle', training: 'cone', teams: 'shoe', table: 'table', fixtures: 'calendar', cup: 'cup', cash: 'money', anlage: 'stadium', leben: 'paper', museum: 'cup', kit: 'crest', me: 'person' };
const tabSign = (t) => (TAB_SIGNS[t] ? sign(TAB_SIGNS[t]) : '');
const visibleTabs = (area) => area.tabs;
// Zusammengelegte Reiter: Ein Reiter zeigt mehrere Teile untereinander, jeder mit Überschrift. Die alten Namen (tactic, transfers,
// anlage, museum) bleiben als Teile und als Sprungziel erhalten (resolveTab, part).
export const MERGED = { lineup: ['lineup', 'tactic'], training: ['training', 'teams'], cash: ['cash', 'anlage'], leben: ['leben', 'museum'] };
const MERGED_LABELS = () => ({ training: tr('Training & Teams', 'Training & teams'), lineup: tr('Aufstellung & Taktik', 'Line-up & tactics'), cash: tr('Kasse & Anlage', 'Kitty & grounds'), leben: tr('Vereinsleben & Museum', 'Club life & museum') });
const PART_OF = Object.fromEntries(Object.entries(MERGED).flatMap(([tab, parts]) => parts.slice(1).map((p) => [p, tab])));
// Alte Reiter-Namen (Knöpfe, Spielstände, Tests) führen auf die neuen Reiter; focus = welcher Teil oben steht.
const CLUB_SUB_TAB = { me: 'me', anlage: 'anlage', leben: 'leben', trikot: 'kit', wappen: 'kit' };
export function resolveTab(tab, clubSub = null) {
  if (tab === 'club') return resolveTab(CLUB_SUB_TAB[clubSub] ?? 'anlage');
  if (PART_OF[tab]) return { tab: PART_OF[tab], part: tab };
  if (tab === 'office') return { tab: 'me' };
  if (tab === 'youth' || tab === 'women' || tab === 'oldboys') return { tab: 'training', part: 'teams', focus: tab };
  return { tab };
}
export const areaOfTab = (tab) => AREAS.find((a) => a.tabs.includes(resolveTab(tab).tab)) ?? AREAS[0];
export const CLUB_AREAS = AREAS;

// Vereinsheim: Chatgruppe, Kader, Tabelle, Spielplan – und der nächste Spieltag.
export class Clubhouse {
  constructor(root, handlers) {
    this.root = root;
    this.h = handlers;
    this.tab = 'home';
    this.lastTab = {}; // je Bereich der zuletzt offene Tab
    this.flipped = {}; // umgedrehte Spielerkarten (nur Ansicht)
    // Karten umdrehen: Knopf überall, Wischen nur im Kartenstapel (im Profil blättert Wischen weiter).
    bindFlips(root, (id, on) => ((this.flipped[id] = on), haptic('tap')), { scope: '.squad-deck' });
    this.busy = null;
    // Tutorial-Sprechblase (Tutorial.js): liegt über allem, nur solange das Vereinsheim offen ist.
    // Ohne Browser (Unit-Tests mit Attrappe als root) gibt es keine Blase.
    this.tut = typeof document === 'undefined' ? { show() {}, hide() {}, open: false } : new TutorialBubble(document.body.appendChild(document.createElement('div')));
    // Aufgeklappte Ausbaugruppe merken (club.js facilityBlock), damit sie nach dem Neuzeichnen offen bleibt.
    root.addEventListener('toggle', (e) => {
      const g = e.target?.closest?.('details.fac-group');
      if (g && g.dataset.keep) (this.keepOpen ??= {})[g.dataset.keep] = g.open;
      else if (g) this.facOpen = g.open ? g.dataset.group : this.facOpen === g.dataset.group ? null : this.facOpen;
    }, true);
    root.addEventListener('click', (e) => {
      const t = e.target.closest('[data-action]');
      if (!t || this.busy || this.suppressClick) return;
      if (t.classList.contains('m-card-open') && performance.now() - Number(root.dataset.swiped ?? 0) < 400) return; // war ein Wischen
      const { action, value } = t.dataset;
      if (action === 'tab') {
        const r = resolveTab(value, this.clubSub);
        this.tab = r.tab;
        if (r.focus) this.teamsFocus = r.focus;
        if (r.tab === 'me') this.mePage = 'week'; // ein Sprungziel blättert weiter (render)
        this.partFocus = t.dataset.part ?? r.part ?? null; // Vereinsheim-Szene: Vitrine → Museum, Taktiktafel → Taktik
      }
      else if (action === 'area') {
        const area = AREAS.find((a) => a.id === value) ?? AREAS[0];
        this.tab = this.lastTab[area.id] ?? area.tabs[0];
      }
      else if (action === 'playerCard') {
        this.openPlayer = Number(value);
        this.pulled = true; // Karte kommt einmal aus dem Stapel nach vorn
        this.profileTab = 'overview';
        this.confirmRelease = null;
      } else if (action === 'playerBack') this.openPlayer = null;
      else if (action === 'profileTab') this.profileTab = value;
      else if (action === 'youthTab') this.youthTab = value;
      else if (action === 'mePage') this.mePage = value;
      else if (action === 'paperPage') this.paperPage = value;
      else if (action === 'playerStep') this.stepPlayer(Number(value));
      else if (action === 'squadSort') this.squadSort = value;
      else if (action === 'wallView') setWallView(value);
      else if (action === 'slotPick' || action === 'benchPick') this.lineupPick(action === 'slotPick' ? { slot: Number(value) } : { idx: Number(value) });
      else if (action === 'pickCancel') this.pick = null;
      else if (action === 'poachKid') {
        poachKid(this.career, value);
        this.h.onChange();
      } else if (action === 'youthFocus') {
        const [team, focus] = String(value).includes(':') ? String(value).split(':') : [null, value];
        setYouthFocus(this.career, focus, team);
        this.h.onChange();
      } else if (action === 'youthCoach') {
        const [team, kind] = String(value).split(':');
        appointCoach(this.career, team, kind, (idx) => playerOf(this.career, idx).name);
        this.h.onChange();
      } else if (action === 'staffSquad') {
        const sel = this.root.querySelector(`select[data-staff-pick="${value}"]`);
        if (sel) appointStaff(this.career, value, { idx: Number(sel.value) }, { playerOf: (c, idx) => playerOf(c, idx), squad: humanClub(this.career).squad });
        this.h.onChange();
      } else if (action === 'staffOutside') {
        appointStaff(this.career, value, 'outside');
        this.h.onChange();
      } else if (action === 'staffRelease') {
        releaseStaff(this.career, value);
        this.h.onChange();
      } else if (action === 'youthCourse') {
        startCourse(this.career, value);
        this.h.onChange();
      }
      else if (action === 'chronicle') (this.showChronicle = !this.showChronicle, this.chroniclePerson = '');
      else if (action === 'chronicleAll') this.chronicleAll = value === 'all';
      else if (action === 'chroniclePerson') this.chroniclePerson = value;
      else if (action === 'kitSide') this.kitSide = value;
      else if (action.startsWith('natCoach')) {
        // Nationaltrainer (natcoach.js): Anfrage, Kaderwahl, Rücktritt.
        const c = this.career;
        if (action === 'natCoachAccept') acceptNatCoach(c);
        else if (action === 'natCoachDecline') declineNatCoach(c);
        else if (action === 'natCoachQuit') quitNatCoach(c);
        else if (action === 'natCoachPick') togglePick(c, Number(value));
        else if (action === 'natCoachAuto' && c.natCoach) c.natCoach.pick = null;
        this.natSquadOpen = action === 'natCoachPick' || action === 'natCoachAuto';
        this.h.onChange();
      }
      else if (action === 'kitColor') {
        const [part, color] = value.split(':');
        this.draftKit()[part] = Number(color);
      } else if (action === 'kitPattern') {
        const k = this.draftKit();
        k.pattern = value;
        k.third ??= 0x1d2b44; // dritte Farbe für Retro-Muster: Dunkelblau als Start
        k.fourth ??= 0xe0b020; // vierte Farbe (4-farbige Vorlagen): Gelb als Start
      } else if (action === 'kitGroup') this.kitGroup = value;
      else if (action === 'kitPart') this.kitPart = value; // Trikot-Editor: welche Farbe gerade gewählt wird
      else if (action === 'clubSub') {
        this.clubSub = value; // alte Unterseiten des Vereins: jetzt eigene Reiter (aus dem Präsidium direkt zum Ausbau)
        const r = resolveTab('club', value);
        this.tab = r.tab;
        this.partFocus = r.part ?? null;
      }
      else if (action === 'kitCollar') this.draftKit().collar = value;
      else if (action === 'kitSleeves') this.draftKit().sleeves = value;
      else if (action.startsWith('crest')) this.crestAction(action, value);
      else if (action.startsWith('fest')) this.festAction(action, value);
      else if (action.startsWith('lager')) this.lagerAction(action, value);
      else if (action === 'foundClub') {
        updateClub(this.career, this.draft ?? {}, { free: true });
        if (this.crestDraft) updateCrest(this.career, this.crestDraft, this.crestYear);
        else if (this.crestYear != null) setFounded(this.career, this.crestYear);
        delete this.career.founding;
        this.career.tutorial = { offer: true }; // Tutorial anbieten (Heute, ganz oben)
        this.draft = null;
        this.crestDraft = null;
        this.crestYear = null;
        this.tab = 'home';
        this.h.onChange();
        if (firstHire(this.career)) return this.h.onHireCoach(false); // als Präsident begonnen: gleich den ersten Trainer einstellen
      } else if (action === 'saveClub') {
        const res = updateClub(this.career, this.draft);
        this.clubNote = res === 'nocash' ? tr(`Zu wenig in der Kasse – ein neuer Trikotsatz kostet ${kitPrice(this.career)} €.`, `Not enough in the kitty – a new kit costs €${kitPrice(this.career)}.`) : tr('Bestellt!', 'Ordered!');
        if (res !== 'nocash') this.draft = null;
        this.h.onChange();
      } else if (action === 'negotiate') {
        negotiate(this.career, Number(value));
        this.h.onChange();
      } else if (action === 'build') {
        const [id, mode] = value.split(':');
        build(this.career, id, mode);
        this.h.onChange();
      } else if (action === 'renovate') {
        renovate(this.career, value);
        this.h.onChange();
      } else if (action === 'enqueue') {
        const [id, mode] = value.split(':');
        enqueue(this.career, id, mode);
        this.h.onChange();
      } else if (action === 'dequeue') {
        dequeue(this.career, value);
        this.h.onChange();
      } else if (action === 'care') {
        const [id, mode] = value.split(':');
        care(this.career, id, mode);
        this.h.onChange();
      } else if (action === 'pachtRenew' || action === 'pachtLong' || action === 'pachtBuy') {
        (action === 'pachtRenew' ? renew : action === 'pachtLong' ? longLease : buyGround)(this.career);
        this.h.onChange();
      } else if (action === 'adviceApply') {
        applyAdvice(this.career, weekAdvice(this.career, adviceMode())); // Co-Trainer-Hinweis (intel/advice.js, AFS Phase 12)
        this.h.onChange();
      } else if (action === 'oppCounter') {
        const [g, v] = String(value).split(':'); // Gegenmittel gegen die Handschrift des Gegners (career/patterns.js, Punkt 30)
        setClubPlan(this.career, g, v);
        this.h.onChange();
      } else if (action === 'oppWatch') {
        const club = this.career.clubs.find((x) => x.id === value);
        this.oppNote = (club && watchClub(this.career, club)) || '';
        this.h.onChange();
      } else if (action === 'playAnyway') {
        playAnyway(this.career);
        this.h.onChange();
      } else if (action === 'sponsor') {
        const [i, term] = value.split(':');
        acceptSponsor(this.career, Number(i), Number(term) || 1);
        this.h.onChange();
      } else if (action === 'deal' || action.startsWith('talk')) {
        this.talkAction(action, value); // Sponsorengespräch (clubhouse/sponsortalk.js)
        this.h.onChange();
      } else if (action.startsWith('meet')) {
        this.meetAction(action, value); // Termine mit Sponsoren (clubhouse/sponsortalk.js)
        this.h.onChange();
      } else if (action === 'sponsorDecline') {
        declineOffer(this.career, Number(value));
        this.h.onChange();
      } else if (action === 'sponsorWish') {
        const res = fulfillWish(this.career, Number(value));
        if (res === 'nocash') this.career.sponsorNote = tr('Zu wenig in der Kasse für diesen Wunsch.', 'Not enough in the kitty for that wish.');
        this.h.onChange();
      } else if (action === 'sponsorCancel') {
        // Erst nachfragen (zeigt die Vertragsstrafe), beim zweiten Klick wird gekündigt.
        if (this.cancelAsk === Number(value)) {
          if (cancelSponsor(this.career, Number(value)) === 'nocash') this.career.sponsorNote = tr('Zu wenig in der Kasse für die Vertragsstrafe.', 'Not enough in the kitty for the contract penalty.');
          this.cancelAsk = null;
        } else this.cancelAsk = Number(value);
        this.h.onChange();
      } else if (action === 'ownGround') {
        const [part, v] = value.split(':'), club = humanClub(this.career);
        setOwnGround(club, club.venue, { [part]: v || null }); // eigener Platz (render/venues/looks.js)
        this.h.onChange();
      } else if (action === 'tplanIdea') {
        toggleIdea(this.career, value); // einstudierte Spielideen (career/playidea.js)
        this.h.onChange();
      } else if (action === 'turnoutTalk') {
        talkTo(this.career, Number(value)); // Trainingsbeteiligung (career/turnout.js)
        this.h.onChange();
      } else if (action === 'tplanDays' || action === 'tplanFocus' || action === 'tplanKeeper') {
        // Trainingsplan (career/teamtraining.js)
        setTrainingPlan(this.career, action === 'tplanDays' ? { days: Number(value) } : action === 'tplanFocus' ? { focus: value } : { keeper: !trainPlanOf(this.career).keeper });
        this.h.onChange();
      } else if (action === 'training') {
        startTraining(this.career);
        this.h.onChange();
      } else if (action === 'station') {
        runStation(this.career, value);
        this.h.onChange();
      } else if (action === 'invite') {
        inviteTrialist(this.career, Number(value));
        this.h.onChange();
      } else if (action === 'pubFocus') {
        if (this.pubDragged) return void (this.pubDragged = false); // war ein Wischen, kein Antippen
        this.pubFocus = value; // Person im Raum angetippt (clubhouse/pub.js)
        this.render();
        this.pubView?.focus(value); // hochkant: die Kamera fährt hin
      } else if (action === 'pubRound') {
        buyRound(this.career);
        this.h.onChange();
      } else if (action === 'pubTalk') {
        talk(this.career, Number(this.pubPick), value);
        this.h.onChange();
      } else if (action === 'pubDream') {
        supportDream(this.career, Number(this.pubPick));
        this.h.onChange();
      } else if (action === 'pubTactic') {
        setTactic(this.career, value);
        this.h.onChange();
      } else if (action === 'pubWirt') {
        askWirt(this.career);
        this.h.onChange();
      } else if (action === 'dartStart') {
        this.dart = { throws: [], t0: performance.now() };
        this.render();
        this.animateDart();
      } else if (action === 'dartThrow' && this.dart) {
        this.dart.throws.push(dartPoints(this.dartPos()));
        if (this.dart.throws.length >= 3) {
          const sum = this.dart.throws.reduce((a, b) => a + b, 0);
          this.dart = null;
          playDart(this.career, sum);
          this.h.onChange();
        } else this.render(), this.animateDart();
      } else if (action === 'reviewshare') {
        shareReview(seasonReview(this.career));
      } else if (action === 'reviewpage') {
        // Leer = laufende Saison, sonst ein archiviertes Sonderheft (club.js).
        const c = this.career;
        const r = value === '' || value == null ? seasonReview(c) : (c.reviews ?? []).find((x) => String(x.season) === String(value));
        const me = humanClub(c);
        if (r) shareReviewPage(r, { crest: crestSVG(crestOf(me), { size: 56, short: me.short, ...crestExtras(c), label: me.name }) });
      } else if (action === 'tipsoff') {
        this.career.tipsOff = true;
        this.career.week.chat = this.career.week.chat.filter((m) => !m.tip);
        this.h.onChange();
      } else if (action === 'notice') {
        resolveEvent(this.career, Number(value), 'notice');
        haptic('confirm');
        this.h.onChange();
      } else if (action === 'eventFold') {
        this.eventFold = { week: `${this.career.season}:${this.career.round}`, state: value };
      } else if (action === 'event') {
        resolveEvent(this.career, Number(value));
        this.eventFold = { week: `${this.career.season}:${this.career.round}`, state: 'open' }; // Ergebnis einmal zeigen
        haptic('confirm');
        this.h.onChange();
      } else if (action === 'trainUp') {
        toggleTrainUp(this.career, Number(value));
        this.h.onChange();
      } else if (action === 'promote') {
        promoteProspect(this.career, Number(value), maxSquad(this.career));
        this.h.onChange();
      } else if (action === 'legacy') {
        resolveLegacy(this.career, Number(value));
        this.handover = null;
        this.h.onChange();
      } else if (action === 'stepDown') {
        if (!this.confirmStepDown) {
          this.confirmStepDown = true;
          this.render();
          return;
        }
        this.confirmStepDown = false;
        stepDown(this.career);
        this.handover = null;
        this.h.onChange();
      } else if (action === 'handover') {
        this.handover = value || null;
        this.render();
      } else if (action === 'successor') {
        const office = this.handover === 'office' && officeChoice(this.career); // das Präsidium übergeben (succession.js)
        const cand = (office ? officeCandidates : successionCandidates)(this.career)[Number(value)];
        if (cand?.type === 'neu') return this.h.onNewCoach(office);
        if (cand?.type === 'extern') return this.h.onHireCoach(true); // selbst Präsident werden, Trainer engagieren
        if (cand) succeed(this.career, cand, null, { office });
        this.handover = null;
        this.h.onChange();
      } else if (action === 'fireCoach') {
        if (!this.confirmFire) {
          this.confirmFire = true;
          this.render();
          return;
        }
        this.confirmFire = false;
        fireCoach(this.career);
        this.partFocus = 'coach'; // dorthin, wo man den Nachfolger holt
        this.h.onChange();
      } else if (action === 'hireCoach') {
        return this.h.onHireCoach(false);
      } else if (action.startsWith('desk')) {
        this.deskAction(action, value); // Schreibtisch des Präsidenten (clubhouse/desk.js)
        this.h.onChange();
      } else if (action === 'presidentGoal') {
        setPresidentGoal(this.career, value);
        this.h.onChange();
      } else if (action === 'tripChoose') {
        tripChoose(this.career, Number(value));
        this.h.onChange();
      } else if (action === 'outfitter') {
        signOutfitter(this.career, value);
        this.h.onChange();
      } else if (action === 'tripShare') {
        setTripShare(this.career, Number(value));
        this.h.onChange();
      } else if (action === 'trip') {
        bookTrip(this.career, value);
        this.h.onChange();
      } else if (action === 'scout') {
        scoutRumor(this.career, Number(value));
        this.h.onChange();
      } else if (action === 'recruit') {
        recruit(this.career, Number(value));
        this.h.onChange();
      } else if (action === 'askAround') {
        askRumor(this.career, Number(value));
        this.h.onChange();
      } else if (action === 'talk') {
        talkRumor(this.career, Number(value));
        this.h.onChange();
      } else if (action === 'argue') {
        const [i, arg] = String(value).split(':');
        argueRumor(this.career, Number(i), arg);
        this.h.onChange();
      } else if (action === 'squadLimit') {
        setSquadExtra(this.career, Number(value));
        this.h.onChange();
      } else if (action === 'release') {
        // Zweiter Klick bestätigt (Browser-Dialoge sind nicht überall erlaubt).
        if (this.confirmRelease !== Number(value)) {
          this.confirmRelease = Number(value);
          this.render();
          return;
        }
        this.confirmRelease = null;
        releaseWithPay(this.career, Number(value)); // Profiligen: mit Abfindung (contracts.js), sonst wie bisher
        this.h.onChange();
      } else if (action === 'presetSave') {
        const name = this.root.querySelector('[data-preset-name]')?.value ?? '';
        const r = savePreset(this.career, name);
        this.presetNote = r.ok ? null : r.reason === 'name' ? tr('Bitte einen Namen eingeben.', 'Please enter a name.') : tr('Alle Plätze belegt – erst eine Vorlage löschen.', 'All slots used – delete a preset first.');
        this.h.onChange();
      } else if (action === 'presetApply') {
        applyPreset(this.career, value);
        this.presetNote = null;
        this.h.onChange();
      } else if (action === 'reserveRegister') {
        registerReserve(this.career);
        this.h.onChange();
      } else if (action === 'reserveWithdraw') {
        if (this.confirmWithdraw !== true) {
          this.confirmWithdraw = true; // zweiter Klick bestätigt
          this.render();
          return;
        }
        this.confirmWithdraw = false;
        withdrawReserve(this.career);
        this.h.onChange();
      } else if (action === 'teamHire') {
        const [role, id] = String(value).split(':');
        hireTeam(this.career, role, id);
        this.h.onChange();
      } else if (action === 'teamRelease') {
        releaseTeam(this.career, value);
        this.h.onChange();
      } else if (action === 'switchAdd') {
        addSwitch(this.career);
        this.h.onChange();
      } else if (action === 'switchRemove') {
        removeSwitch(this.career, value);
        this.h.onChange();
      } else if (action === 'presetDelete') {
        deletePreset(this.career, value);
        this.h.onChange();
      } else if (action === 'takeOver') {
        takeOver(this.career, value); // nach der Entlassung: neuer Verein (clubchange.js)
        this.h.onChange();
      } else if (action === 'summerMove') {
        setSummerMove(this.career, value); // Sommer-Anfrage annehmen oder wieder absagen (clubchange.js)
        this.h.onChange();
      } else if (action === 'privBuy') {
        const [kind, tier] = String(value).split(':');
        if (buy(this.career, kind, Number(tier))) this.h.onChange(); // Privatleben (privat.js)
      } else if (action === 'privLux') {
        if (buyLux(this.career, value)) this.h.onChange();
      } else if (action === 'privLuxSell') {
        if (sellLux(this.career, value)) this.h.onChange();
      } else if (action === 'privTrip') {
        if (takeTrip(this.career)) this.h.onChange();
      } else if (action === 'privDonate') {
        if (donate(this.career)) this.h.onChange();
      } else if (action === 'careerLevel') {
        if (setDifficulty(this.career, value)) this.h.onChange(); // Schwierigkeitsgrad (difficulty.js)
      } else if (action === 'privMove') {
        if (moveHome(this.career)) this.h.onChange();
      } else if (action === 'privHeavy') {
        setHeavy(this.career, Number(value) === 1);
        this.h.onChange();
      } else if (action === 'privPartner') {
        if (setPartnerSex(this.career, value)) this.h.onChange();
      } else if (action === 'ticketPrice') {
        const [kind, dir] = String(value).split(':');
        setPrice(this.career, kind, Number(dir) * TICKETS.step); // Eintrittspreise (tickets.js)
        this.h.onChange();
      } else if (action === 'releaseNumber') {
        releaseNumber(this.career, Number(value)); // gesperrte Rückennummer wieder vergeben (numbers.js)
        this.h.onChange();
        this.render();
      } else if (action === 'seasonTickets') {
        setSeasonTickets(this.career, Number(value) === 1);
        this.h.onChange();
      } else if (action === 'waiveUp') {
        setWaive(this.career, Number(value) === 1); // Aufstiegsverzicht (license.js)
        this.h.onChange();
      } else if (action === 'makeCaptain') {
        setCaptain(this.career, Number(value)); // Kapitän bestimmen (career/captain.js, Punkt 41)
        this.h.onChange();
      } else if (action === 'makeVice') {
        setVice(this.career, Number(value)); // Ersatzkapitän (career/captain.js, Punkt 44)
        this.h.onChange();
      } else if (action === 'extendContract') {
        const [idx, years] = String(value).split(':').map(Number);
        extendContract(this.career, idx, years);
        this.h.onChange();
      } else if (action === 'tacticSystem' || action === 'tacticStyle') {
        const { format } = currentLineup(this.career);
        setClubTactic(this.career, format, action === 'tacticSystem' ? { system: value } : { style: value });
        this.h.onChange();
      } else if (action === 'planOrder') {
        const cur = humanClub(this.career).tactic?.orders?.[t.dataset.group];
        setClubPlan(this.career, t.dataset.group, cur === value ? null : value);
        this.h.onChange();
      } else if (action === 'planSimple') {
        for (const [g, v] of Object.entries(SIMPLE[value].orders)) setClubPlan(this.career, g, v);
        this.playedCard = value;
        haptic('select');
        this.h.onChange();
      } else if (action === 'planReset') {
        for (const g of Object.keys(GROUP_LABELS)) setClubPlan(this.career, g, null);
        this.h.onChange();
      } else if (action === 'planLevel') {
        setCoachLevel(coachLevel() === 'profi' ? 'einsteiger' : 'profi');
        this.render();
      } else if (action === 'tableRow') {
        this.tableOpen = this.tableOpen === value ? null : value;
      } else if (action === 'calRound') {
        this.calRound = Number(value);
      } else if (action === 'calMonth') {
        this.calMonth = (this.calMonth ?? 0) + Number(value);
        this.calRound = null;
      } else if (action === 'phone-open' || action === 'phone-lock') {
        this.phoneView = action === 'phone-open' ? 'app' : 'lock';
        if (this.phoneView === 'app') haptic('tap');
      } else if (action === 'autoLineup') {
        resetLineup(this.career);
        this.h.onChange();
      } else if (action === 'nudge') {
        nudge(this.career, Number(value));
        haptic('tap');
        this.h.onChange();
      } else if (action.startsWith('ah')) {
        if (this.ahAction(action, value)) this.h.onChange(); // Alte Herren (clubhouse/oldboys.js)
      } else if (action.startsWith('wo')) {
        if (this.woAction(action, value)) this.h.onChange(); // Frauenteam (clubhouse/women.js)
      } else if (action.startsWith('tf')) {
        if (this.tfAction(action, value, t)) this.h.onChange(); // Transfermarkt (clubhouse/transfers.js)
      } else if (action in this.h) return this.h[action](value);
      this.render();
    });
  }

  // Ziehen auf dem Spielfeld (Maus und Finger, Pointer Events). Erst ab 8 px Bewegung – ein
  // kurzer Tipp bleibt ein Tipp. Kein Animations-Loop: der Geist folgt pointermove.
  bindDrag() {
    const pitch = this.root.querySelector('.lineup2');
    if (!pitch) return;
    let drag = null;
    const parse = (v) => {
      const [kind, n] = v.split(':');
      return kind === 'slot' ? { slot: Number(n) } : { idx: Number(n) };
    };
    pitch.addEventListener('pointerdown', (e) => {
      const el = e.target.closest('[data-drag]');
      if (!el || e.button > 0) return;
      drag = { el, from: parse(el.dataset.drag), x: e.clientX, y: e.clientY, ghost: null };
    });
    pitch.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      if (!drag.ghost) {
        if (Math.hypot(dx, dy) < 8) return;
        drag.ghost = drag.el.cloneNode(true);
        drag.ghost.classList.add('lp-ghost');
        const r = drag.el.getBoundingClientRect();
        Object.assign(drag.ghost.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px` });
        document.body.appendChild(drag.ghost);
        drag.el.setPointerCapture?.(e.pointerId);
        drag.el.classList.add('dragging');
      }
      drag.ghost.style.transform = `translate(${dx}px, ${dy}px)`;
      e.preventDefault();
    });
    const end = (e) => {
      if (!drag) return;
      const d = drag;
      drag = null;
      if (!d.ghost) return; // war ein Tipp – der Klick-Handler übernimmt
      d.ghost.remove();
      d.el.classList.remove('dragging');
      this.suppressClick = true;
      setTimeout(() => (this.suppressClick = false), 0);
      const target = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-drop]');
      if (!target || target.dataset.drop === d.el.dataset.drag) return;
      const to = parse(target.dataset.drop);
      if (d.from.idx != null && to.idx != null) return; // Bank auf Bank: nichts zu tun
      this.pick = null;
      this.applyLineup(d.from, to);
      this.render();
    };
    pitch.addEventListener('pointerup', end);
    pitch.addEventListener('pointercancel', (e) => {
      if (drag?.ghost) drag.ghost.remove();
      drag?.el.classList.remove('dragging');
      drag = null;
    });
  }

  // Im Spielerprofil nach links/rechts wischen: nächster/voriger Spieler.
  bindProfileSwipe() {
    const el = this.root.querySelector('[data-swipe="player"]');
    if (!el) return;
    let start = null;
    el.addEventListener('pointerdown', (e) => (start = e.pointerType === 'mouse' ? null : { x: e.clientX, y: e.clientY }));
    el.addEventListener('pointerup', (e) => {
      if (!start) return;
      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      start = null;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) {
        this.stepPlayer(dx < 0 ? 1 : -1);
        this.render();
      }
    });
  }

  // Wandkalender: waagrecht wischen = Monat blättern.
  bindCalSwipe() {
    const el = this.root.querySelector('[data-swipe="cal"]');
    if (!el) return;
    let start = null;
    el.addEventListener('pointerdown', (e) => (start = e.pointerType === 'mouse' ? null : { x: e.clientX, y: e.clientY }));
    el.addEventListener('pointerup', (e) => {
      if (!start) return;
      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      start = null;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) {
        const before = this.calMonth;
        this.calMonth = Math.max(0, (this.calMonth ?? 0) + (dx < 0 ? 1 : -1));
        this.calRound = null;
        this.suppressClick = true;
        setTimeout(() => (this.suppressClick = false), 0);
        if (this.calMonth !== before) this.render();
      }
    });
  }

  // Neuzeichnen ersetzt das ganze Fenster – ohne das hier springt jede Farbwahl nach oben.
  saveScroll() {
    const els = [this.root, ...this.root.querySelectorAll(SCROLLERS)];
    return { page: document.scrollingElement?.scrollTop ?? 0, list: els.map((el) => [el === this.root ? null : scrollKey(el), el.scrollTop]).filter(([, top]) => top > 0) };
  }

  restoreScroll({ page, list }) {
    for (const [key, top] of list) {
      const el = key == null ? this.root : this.root.querySelector(key);
      if (el) el.scrollTop = top;
    }
    if (document.scrollingElement && page) document.scrollingElement.scrollTop = page;
  }

  renderFounding() {
    const scroll = this.shownTab === 'founding' ? this.saveScroll() : null;
    this.shownTab = 'founding';
    this.root.classList.remove('see-through');
    this.root.innerHTML = this.founding();
    if (scroll) this.restoreScroll(scroll);
    this.bindClubForm();
  }

  bindClubForm() {
    // Gründungsjahr tippen: übernommen wird beim Verlassen des Feldes bzw. mit Enter.
    // Beim Tippen nur Vorschau auffrischen (Neuzeichnen würde das Feld verlieren); beim Verlassen auf den Bereich klemmen.
    this.root.querySelectorAll('input[data-crest-year]').forEach((el) => {
      const sync = (commit) => {
        const [lo, hi] = foundedRange(this.career);
        const raw = Number(el.value);
        if (el.value === '' || !Number.isFinite(raw) || (!commit && (raw < lo || raw > hi))) return commit && (el.value = String(this.crestYear ?? crestExtras(this.career).year));
        this.crestYear = clampFounded(this.career, raw);
        this.crestDraft ??= structuredClone(crestOf(humanClub(this.career)));
        if (commit) el.value = String(this.crestYear);
        const live = this.crestLive();
        this.root.querySelector('.crest-live').innerHTML = live.svg;
        this.root.querySelector('.crest-side small').textContent = `${tr('gegründet', 'founded')} ${live.year}`;
        this.root.querySelector('[data-action="crestSave"]')?.removeAttribute('disabled');
      };
      el.addEventListener('input', () => sync(false));
      el.addEventListener('change', () => sync(true));
    });
    // Landesverband bei der Gründung (verband.js): bestimmt die Ligennamen.
    this.root.querySelector('select[data-verband]')?.addEventListener('change', (e) => {
      setVerband(this.career, e.target.value);
      const hint = this.root.querySelector('.verband-leagues');
      if (hint) hint.textContent = verbandLeagues(this.career);
    });
    this.root.querySelectorAll('input[data-field]').forEach((el) =>
      el.addEventListener('input', () => {
        this.draft[el.dataset.field] = el.value;
      }),
    );
  }

  bindPub() {
    // Hochkant: seitlich durch den Raum wischen (render/pub/PubView.js drag); ab 6 px gilt es als Wischen, nicht als Antippen.
    const stage = this.root.querySelector('[data-pub-stage]');
    if (stage) {
      let from = null;
      let moved = 0;
      stage.addEventListener('pointerdown', (e) => {
        from = e.clientX;
        moved = 0;
        this.pubDragged = false;
      });
      stage.addEventListener('pointermove', (e) => {
        if (from == null) return;
        const dx = e.clientX - from;
        from = e.clientX;
        moved += Math.abs(dx);
        if (moved > 6) {
          this.pubDragged = true;
          this.pubView?.drag(dx);
        }
      });
      const end = () => {
        from = null;
        setTimeout(() => (this.pubDragged = false), 0); // der Klick nach dem Loslassen kommt vorher an
      };
      stage.addEventListener('pointerup', end);
      stage.addEventListener('pointercancel', end);
      stage.addEventListener('pointerleave', end);
    }
    const sel = this.root.querySelector('select[data-pub-pick]');
    sel?.addEventListener('change', () => {
      this.pubPick = Number(sel.value);
      this.render();
    });
  }

  // Rückennummer im Spielerprofil ändern (numbers.js).
  bindNumbers() {
    this.root.querySelectorAll('select[data-shirtno]').forEach((sel) =>
      sel.addEventListener('change', () => {
        setNumber(this.career, Number(sel.dataset.shirtno), Number(sel.value));
        this.h.onChange();
        this.render();
      }),
    );
  }

  // Auswahllisten: feste Schützen (Taktiktafel), Pate je Talent (A-Jugend).
  bindPate() {
    this.root.querySelectorAll('select[data-taker]').forEach((sel) =>
      sel.addEventListener('change', () => {
        setTaker(this.career, sel.dataset.taker, sel.value === '' ? null : Number(sel.value));
        this.h.onChange();
      }),
    );
    this.root.querySelectorAll('select[data-pate]').forEach((sel) =>
      sel.addEventListener('change', () => {
        setPate(this.career, Number(sel.dataset.pate), sel.value === '' ? null : Number(sel.value));
        this.h.onChange();
        this.render();
      }),
    );
  }

  // Taktik: Umschalt-Regeln (Minute, Spielstand, Vorlage).
  bindSwitches() {
    this.root.querySelectorAll('select[data-switch]').forEach((sel) =>
      sel.addEventListener('change', () => {
        setSwitch(this.career, sel.dataset.switch, sel.dataset.field, sel.value);
        this.h.onChange();
        this.render();
      }),
    );
  }

  bindLineup() {
    this.bindDrag();
    this.bindProfileSwipe();
    this.root.querySelectorAll('select[data-slot]').forEach((sel) =>
      sel.addEventListener('change', () => {
        setLineupSlot(this.career, Number(sel.dataset.slot), Number(sel.value));
        this.h.onChange();
        this.render();
      }),
    );
  }

  // Spieler mit aktueller Entwicklung und Alter.
  p(idx) {
    return playerOf(this.career, idx);
  }

  show(career, { results = null } = {}) {
    this.career = career;
    this.results = results;
    this.paperPage = 'front'; // Montagsausgabe (clubhouse/mondaypaper.js)
    this.oppNote = null;
    this.busy = null;
    this.root.hidden = false;
    this.render();
  }

  hide() {
    this.root.hidden = true;
    this.syncPub3d(true);
    this.tut.hide();
  }

  // Tour durchs Vereinsheim: der aktuelle Schritt als Sprechblase; „Weiter“ öffnet den Reiter des nächsten Schritts.
  syncTutorial() {
    const c = this.career;
    if (this.root.hidden || c.founding || this.busy) return this.tut.hide();
    if (c.tutorial?.offer && !this.results) {
      const answer = (yes) => {
        if (yes) startTutorial(c);
        else stopTutorial(c);
        this.tab = CLUB_STEPS(c)[0].tab;
        this.h.onChange();
        this.render();
      };
      return this.tut.show(OFFER_STEP(c), { onNext: () => answer(true), onStop: () => answer(false), nextLabel: tr('Ja, gern', 'Yes, please'), stopLabel: tr('Nein, danke', 'No, thanks') });
    }
    if (!tutorialActive(c, 'club')) return this.tut.hide();
    const steps = CLUB_STEPS(c);
    const i = Math.min(c.tutorial.club, steps.length - 1);
    this.tut.show(steps[i], {
      index: i,
      total: steps.length,
      onNext: () => {
        if (i + 1 >= steps.length) stopTutorial(c, 'club');
        else c.tutorial.club = i + 1;
        this.openPlayer = null;
        this.pick = null;
        const next = steps[Math.min(i + 1, steps.length - 1)];
        this.tab = next.tab;
        this.partFocus = next.part ?? null;
        this.h.onChange();
        this.render();
      },
      onStop: () => {
        stopTutorial(c);
        this.h.onChange();
        this.render();
      },
    });
  }

  // 3D-Kneipe (render/pub/PubView.js): solange die Bühne im Reiter steht; main.js rendert sie statt des Platzes.
  // Neu gebaut, wenn sich Woche oder Besetzung ändern.
  syncPub3d(off = false) {
    const stage = !off && this.root.querySelector('[data-pub-stage]');
    const c = this.career;
    const key = stage ? `${c.season}:${c.round}:${pubCast(c).join(',')}:${c.staff?.wirt?.idx ?? ''}` : null;
    if (this.pubView && this.pubViewKey !== key) {
      this.pubView.dispose();
      this.pubView = null;
    }
    if (!stage || this.pubView) return;
    const club = humanClub(c);
    const titles = (c.history ?? []).filter((h) => h.pos === 1).map((h) => yearOf(c, h.season));
    this.pubView = new PubView({ club, wirt: c.staff?.wirt ? { look: playerOf(c, c.staff.wirt.idx).look } : null, cast: pubCast(c).map((idx) => ({ id: idx, look: playerOf(c, idx).look })), titles, seed: c.seed ?? 1 });
    this.pubViewKey = key;
    this.pubView.focus(this.pubFocus ?? 'heinz');
  }

  // Android-Zurück-Taste: erst Auswahl/Spielerkarte schließen, dann zurück auf „Heute".
  // false = nichts mehr zurückzunehmen (dann geht es ins Hauptmenü).
  back() {
    if (this.busy) return true;
    if (this.career?.founding) return false; // Gründung bleibt offen, geht beim nächsten Mal weiter
    if (this.pick) this.pick = null;
    else if (this.openPlayer != null) this.openPlayer = null;
    else if (this.tab !== 'home') this.tab = 'home';
    else return false;
    this.render();
    return true;
  }

  setBusy(text) {
    this.busy = text;
    this.render();
  }

  // Inhalt des Reiters; zusammengelegte Reiter zeigen ihre Teile untereinander.
  tabBody(labels) {
    const parts = MERGED[this.tab];
    if (!parts) return this[`tab_${this.tab}`]();
    return parts.map((t, i) => `<section class="tab-part" data-part="${t}">${i ? `<h3 class="teams-head">${tabSign(t)}${labels[t]}</h3>` : ''}${this[`tab_${t}`]()}</section>`).join('');
  }

  // Sprung auf einen Teil eines zusammengelegten Reiters (z. B. „Taktik“): einmal hinscrollen, Eingeklapptes öffnen.
  // Liegt das Ziel auf einer anderen Unterseite von „Du“, wird erst dorthin geblättert (true = schon neu gezeichnet).
  jump() {
    if (!this.partFocus) return false;
    const goal = this.root.querySelector?.(`[data-part="${this.partFocus}"]:not([data-action])`);
    const page = goal?.closest?.('[data-page][hidden]')?.dataset.page;
    if (page) {
      this.mePage = page;
      this.render();
      return true;
    }
    if (goal?.matches?.('details')) goal.open = true;
    goal?.scrollIntoView?.({ block: 'start' });
    this.partFocus = null;
    return false;
  }

  render() {
    const c = this.career;
    const club = humanClub(c);
    if (c.founding) return this.tut.hide(), this.renderFounding();
    const over = seasonOver(c);
    const roundNo = Math.min(c.round + 1, c.fixtures.length);
    const rt = resolveTab(this.tab, this.clubSub); // z. B. nach dem Spiel der Alten Herren: tab = 'oldboys'
    this.tab = rt.tab;
    if (rt.focus) this.teamsFocus = rt.focus;
    if (rt.part) this.partFocus = rt.part;
    if (this.tab === 'home' || !this[`tab_${this.tab}`]) this.tab = 'home';
    const area = areaOfTab(this.tab);
    this.lastTab[area.id] = this.tab;
    const w = c.week;
    // Offene Entscheidungen als Zähler: Gruppe (Handy), Aushang (Heute).
    const badges = { team: !this.results && area.id !== 'team' ? transferNews(c).fresh : 0, phone: w?.event && w.event.choice === null && !this.results ? 1 : 0, home: w?.notice && w.notice.choice === null && !this.results && area.id !== 'home' ? 1 : 0, club: !this.results && area.id !== 'club' ? this.deskCount() : 0 };
    const rail = AREAS.map(
      (a) => `<button class="rail-btn" data-action="area" data-value="${a.id}" aria-current="${a.id === area.id ? 'page' : 'false'}">${icon(a.icon, 26)}${a.short ? `<span class="rail-long">${a.label()}</span><span class="rail-short">${a.short()}</span>` : `<span>${a.label()}</span>`}${badges[a.id] ? `<b class="ui-badge">${badges[a.id]}</b>` : ''}</button>`,
    ).join('');
    const labels = { ...TAB_LABELS(), ...MERGED_LABELS() };
    const partLabels = TAB_LABELS();
    // Bereich „Verein" ist die Vereinsmappe: Register statt Reiterleiste, Inhalt in der Kartonmappe.
    const folder = area.id === 'club';
    const areaTabs = visibleTabs(area);
    const sub = areaTabs.length > 1
      ? folder
        ? `<div class="m-tabs folder-tabs${areaTabs.length > 3 ? ` tabs-grid${areaTabs.length === 4 ? ' grid2' : ''}` : ''}" role="tablist">${areaTabs.map((t) => `<button role="tab" aria-selected="${t === this.tab}" data-action="tab" data-value="${t}">${tabSign(t)}${labels[t]}</button>`).join('')}</div>`
        : uiTabs(areaTabs.map((t) => [t, `${tabSign(t)}${labels[t]}`]), this.tab, 'tab').replace('class="ui-tabs"', `class="ui-tabs${areaTabs.length > 3 ? ` tabs-grid${areaTabs.length === 4 ? ' grid2' : ''}` : ''}"`)
      : '';
    // Kneipe: Der 3D-Raum liegt hinter der Bühne, das Vereinsheim ist dort durchsichtig.
    this.root.classList.toggle('see-through', this.tab === 'pub' && homeView() !== 'klassisch');
    // Neuer Bereich/Tab: Inhalt blendet einmal kurz ein (nicht bei jedem Neuzeichnen).
    const enter = this.shownTab !== this.tab;
    this.shownTab = this.tab;
    const scroll = enter ? null : this.saveScroll();
    this.root.innerHTML = `
      <div class="club-panel club2" style="--kit:${hex(club.kit.shirt)}">
        <nav class="club-rail" aria-label="${tr('Bereiche', 'Sections')}">${rail}</nav>
        <div class="club-main">
          <header class="club-top">
            <div class="club-id">${crestSVG(crestOf(club), { size: 34, short: club.short, ...crestExtras(this.career), label: club.name })}<div><h2>${club.name}</h2>
            <small>${leagueName(c)} · ${tr('Saison', 'Season')} ${c.season} · ${over ? tr('Saison beendet', 'Season over') : `${this.results ? tr('Ergebnisse', 'Results') : `<span class="wide">${tr('Woche vor', 'Week before')}</span>`} <span class="nowrap">${tr('Spieltag', 'matchday')} ${roundNo} / ${c.fixtures.length}</span>`}</small></div></div>
            <div class="club-tools">${this.h.onSettings ? button(icon('gear'), { kind: 'ghost icon', action: 'onSettings', 'aria-label': tr('Einstellungen', 'Settings'), title: tr('Einstellungen', 'Settings') }) : ''}${button(icon('exit'), { kind: 'ghost icon', action: 'onMenu', 'aria-label': tr('Hauptmenü', 'Main menu'), title: tr('Hauptmenü', 'Main menu') })}</div>
          </header>
          ${sub}
          <div class="club-body ${area.id === 'home' ? 'is-home' : 'tab'}${folder ? ' in-folder' : ''}${enter ? ' enter' : ''}">${area.id === 'home' ? this.hub() : folder ? `<div class="m-folder club-folder"><div class="folder-sheet">${this.tabBody(partLabels)}</div></div>` : this.tabBody(partLabels)}</div>
        </div>
      </div>`;
    if (scroll) this.restoreScroll(scroll);
    if (this.jump()) return;
    this.bindLineup();
    // Nach der Entscheidung das Ergebnis zeigen: Bei langen Texten lag es unterhalb des sichtbaren Teils der Karte.
    const pin = this.root.querySelector('.phone-stage.open .wa-pinned');
    const reply = pin?.querySelector('.reply');
    if (reply) pin.scrollTop += reply.getBoundingClientRect().top - pin.getBoundingClientRect().top - pin.querySelector('.label').offsetHeight - 10; // 10: Innenrand und etwas Luft unter der stehenden Kopfzeile
    // Chat im Handy: beim Öffnen unten anfangen (neueste Nachricht), wie im echten Messenger.
    const wa = this.root.querySelector('.phone-stage.open .wa-body');
    if (wa) wa.scrollTop = wa.scrollHeight;
    this.bindPub();
    this.syncPub3d();
    this.bindPate();
    this.bindNumbers();
    this.bindSwitches();
    this.bindCalSwipe();
    this.bindClubForm();
    const slot = this.root.querySelector('.club-tboard');
    if (slot && this.boardData) {
      this.tboard ??= new TacticBoard();
      slot.appendChild(this.tboard.el);
      this.tboard.update(this.boardData.formation, this.boardData.target);
    }
    this.syncTutorial();
  }

}

// Bildschirme je Bereich (src/ui/clubhouse/*): Methoden mit demselben this wie oben.
Object.assign(Clubhouse.prototype, homeScreens, teamScreens, transferScreens, oldBoysScreens, womenScreens, seasonScreens, clubScreens, officeScreens, phoneScreens, pubScreens, festivalScreens, campScreens, sponsorTalkScreens, deskScreens);
