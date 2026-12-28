import { MATCH_INJURIES } from '../sim/knocks.js';
import { quote, tr } from '../core/i18n.js';
import { findAnyPlayer } from '../sim/squad.js';
import { REF_TRAITS } from '../sim/referee.js';
import { attackDir } from '../sim/match.js';
import { shootoutScore } from '../sim/shootout.js';
import { footballMinute } from '../sim/minute.js';
import { addedMinute } from '../sim/officials.js';
import { crestOf, crestSVG } from './crest.js';
import { SHOUTS } from '../sim/coach.js';
import { orderLabel } from '../sim/commands.js';
import { tacticLabel } from '../sim/tactics.js';
import { bondOf, isBad, isGood } from '../sim/bonds.js';
import { hex } from './ds.js';


// Anzeige in "Fußballminuten": die Spielzeit wird auf 90 Minuten hochgerechnet.
export const matchMinute = (match, t) => footballMinute(match, t);
// „1. Halbzeit" / „Verlängerung" für die Uhr.
export const halfLabel = (match) => (match.extra ? tr('Verlängerung', 'Extra time') : `${match.half}${tr('. Halbzeit', match.half === 1 ? 'st half' : 'nd half')}`);

const HISTORY = 12; // so viele Einblendungen bleiben zum Nachlesen

const TOAST_OUT_MS = 160; // Dauer des Ausblendens (Spielwert, wie --dur-out)

export class Hud {
  constructor(root) {
    root.innerHTML = `
      <div class="scoreboard">
        <div class="board">
          <span class="team" data-t="0"></span>
          <span class="score"><b></b><i>:</i><b></b></span>
          <span class="team" data-t="1"></span>
        </div>
        <span class="clock"></span>
      </div>
      <div class="venue"></div>
      <div class="storyline" hidden><span></span></div>
      <div class="toast" hidden></div>
      <div class="coach-bubble" hidden></div>
      <div class="call-bubble" aria-hidden="true" hidden></div>
      <div class="flash"></div>
      <div class="edge left"></div>
      <div class="edge right"></div>
      <div class="help">${helpText()}      </div>`;
    this.root = root;
    this.$ = (sel) => root.querySelector(sel);
    this.toastTimer = 0;
    this.spectator = false; // Präsidium: von der Tribüne zuschauen, keine Zurufe und Wechsel
    this.refreshHelp = () => (this.$('.help').innerHTML = helpText(this.spectator));
  }

  init(match) {
    this.spectator = match.humanTeam == null;
    this.match = match;
    this.history = []; // Einblendungen zum Nachlesen (Spielinfo, Barrierefreiheit ROADMAP 58)
    this.refreshHelp();
    // Tastenhilfe: zum Anpfiff sichtbar, nach einigen Sekunden weg (vom Nutzer gemeldet: sie überlagerte die Anzeigetafel);
    // H blendet sie wieder ein und aus.
    this.$('.help').classList.remove('hidden');
    this.helpTimer = HELP_SECONDS;
    const r = match.referee;
    this.introPending = match.surprise ? match.surprise.text : match.derby ? `DERBY! ${r ? `${tr('Schiri', 'Referee')}: ${r.name}` : tr('Heute wird es heiß.', 'It is going to get heated.')}` : r ? `${tr('Schiri heute', 'Referee today')}: ${r.name} (${REF_TRAITS[r.trait].name})` : null;
    match.teams.forEach((t, i) => {
      const el = this.root.querySelector(`.team[data-t="${i}"]`);
      const crest = t.crest ?? crestOf({ id: t.name, kit: t.clubKits?.kit ?? t.kit });
      el.innerHTML = `${crestSVG(crest, { size: 20, label: t.name })}<span class="full">${t.name}</span><span class="short">${t.short ?? t.name}</span>`;
      el.style.setProperty('--kit', hex(t.kit.shirt));
    });
    this.$('.venue').innerHTML = `${match.pitch.name} · ${match.pitch.surface.name}${r ? ` · ${tr('Schiri', 'Referee')}: ${r.name}` : ''}<br><small>${match.teams.map((t, i) => `<span class="nb">${t.short ?? t.name}: ${tacticLabel(match.plan?.[i], match.pitch.format)}</span>`).join(' – ')}</small>`;
    // Laufschrift mit den Anlässen dieser Partie (career/storylines.js, Punkt 34): läuft zum Anpfiff einige Male durch, dann weg.
    // Bei einer Schweigeminute erst danach (main.js stepSilence).
    this.showStories(match.tribute && match.humanTeam !== null ? [] : match.stories);
    this.toastQueue = [];
    this.hideToast();
    this.refName = r?.name ?? null;
    this.edgeKey = null;
    for (const w of ['rain', 'fog', 'snow', 'frost']) document.body.classList.remove(`weather-${w}`);
  }

  // Links und rechts am Bildschirmrand: wo ist unser Tor, wohin greifen wir an?
  updateEdges(match) {
    const team = match.humanTeam;
    const show = team !== null && team !== undefined;
    const s = show ? attackDir(match, team) : 1;
    const key = `${show}:${s}`;
    if (key === this.edgeKey) return;
    this.edgeKey = key;
    const [l, r] = [this.$('.edge.left'), this.$('.edge.right')];
    l.hidden = r.hidden = !show;
    if (!show) return;
    const kit = hex(match.teams[team].kit.shirt);
    const attack = `<span>${tr('ANGRIFF', 'ATTACK')}</span><b>${s > 0 ? '▶' : '◀'}</b>`;
    const own = `<span>${tr('EIGENES TOR', 'OWN GOAL')}</span>`;
    l.innerHTML = s > 0 ? own : attack;
    r.innerHTML = s > 0 ? attack : own;
    l.className = `edge left ${s > 0 ? 'own' : 'attack'}`;
    r.className = `edge right ${s > 0 ? 'attack' : 'own'}`;
    l.style.setProperty('--kit', kit);
    r.style.setProperty('--kit', kit);
  }

  lightning() {
    const el = this.$('.flash');
    el.classList.remove('on');
    void el.offsetWidth; // Animation neu starten
    el.classList.add('on');
  }

  toggleHelp() {
    this.helpTimer = 0; // selbst gewählt: bleibt, wie es ist
    this.$('.help').classList.toggle('hidden');
  }

  // Wichtige Meldungen (Tor) werden nicht von Kleinkram überschrieben.
  // Schlüsselszenen-Modus: Zeitraffer läuft („· Zeitraffer“ an der Uhr).
  setFastForward(on) {
    if (on === this.ff) return;
    this.ff = on;
    const c = this.$('.clock');
    c.dataset.ff = ` · ${tr('Zeitraffer', 'fast-forward')}`;
    c.classList.toggle('ff', on);
  }

  toast(text, seconds = 2, priority = 1) {
    if (this.toastTimer > 0 && priority < this.toastPriority) return;
    if (this.match && this.history && this.history.at(-1)?.text !== text) {
      this.history.push({ text, minute: matchMinute(this.match, this.match.time) });
      if (this.history.length > HISTORY) this.history.shift();
    }
    this.toastPriority = priority;
    const el = this.$('.toast');
    el.textContent = text;
    el.classList.toggle('long', text.length > 40);
    // Animationskurven (ROADMAP 59): erscheinen mit ease-out, wichtige Meldungen (Tor) mit leichtem Nachfedern („back“).
    clearTimeout(this.toastOut);
    for (const c of ['pop', 'big', 'out']) el.classList.toggle(c, false);
    void el.offsetWidth; // Animation neu starten
    el.classList.toggle('pop', true);
    el.classList.toggle('big', priority >= 3);
    el.hidden = false;
    this.toastTimer = seconds;
  }

  // Meldung, die nicht verloren gehen darf (Stadionsprecher): Läuft gerade eine wichtigere, wartet sie und kommt danach.
  // Die Einblendungen zählen in Bildzeit, Zeitgeber in Echtzeit – bei langsamem Bild ging eine zeitlich abgepasste Meldung sonst unter.
  toastQueued(text, seconds = 2, priority = 1) {
    if (this.toastTimer > 0 && priority < this.toastPriority) {
      this.toastQueue = [...(this.toastQueue ?? []), { text, seconds, priority }].slice(-3);
      return;
    }
    this.toast(text, seconds, priority);
  }

  showStories(stories = []) {
    const line = this.$('.storyline');
    line.hidden = !stories.length;
    line.querySelector('span').textContent = stories.map((x) => x.text).join('   ·   ');
    const lap = Math.max(10, stories.reduce((n, x) => n + x.text.length, 0) * 0.16);
    line.style.setProperty('--story-dur', `${lap.toFixed(1)}s`);
    this.storyTimer = stories.length ? Math.max(STORY_SECONDS, lap) : 0; // mindestens einmal ganz durch
  }

  hideToast() {
    const el = this.$('.toast');
    this.toastTimer = 0;
    const next = this.toastQueue?.shift();
    if (next) return this.toast(next.text, next.seconds, next.priority);
    // Verschwinden mit ease-in, danach ausblenden (bei reduzierter Bewegung sofort).
    if (el.hidden) return;
    el.classList.toggle('pop', false);
    el.classList.toggle('big', false);
    el.classList.toggle('out', true);
    clearTimeout(this.toastOut);
    const reduced = typeof document !== 'undefined' && document.documentElement.dataset.motion === 'reduced';
    this.toastOut = setTimeout(() => ((el.hidden = true), el.classList.toggle('out', false)), reduced ? 0 : TOAST_OUT_MS);
  }

  // Zuruf eines Spielers (render/calls.js): kleine Blase über seinem Kopf. at: Lage im Bild {x, y} (0…1) oder null.
  showCall(call, at) {
    const b = this.$('.call-bubble');
    const seen = !!call && !!at && at.x > 0.04 && at.x < 0.96 && at.y > 0.16 && at.y < 0.86;
    if (b.hidden === seen) b.hidden = !seen;
    if (!seen) return;
    if (b.textContent !== call.text) b.textContent = call.text;
    b.style.left = `${(at.x * 100).toFixed(2)}%`;
    b.style.top = `${(at.y * 100).toFixed(2)}%`;
  }

  handleEvents(match) {
    const short = (team) => match.teams[team].short;
    for (const e of match.events) {
      if (e.type === 'shout' || (e.type === 'order' && e.by === 'card')) {
        const b = this.$('.coach-bubble');
        // Zuruf in wechselnden Worten (sim/coach.js calls, ROADMAP 11.18 Punkt 9); der Knopf behält seine Beschriftung.
        const calls = e.type === 'shout' ? SHOUTS[e.shout]?.calls : null; // Anweisungen der Lagekarte sind keine Zurufe
        const said = e.type === 'shout' ? (e.on ? (calls?.length ? calls[(this.shoutN = (this.shoutN ?? -1) + 1) % calls.length] : SHOUTS[e.shout].label) : tr(`Schluss mit ${SHOUTS[e.shout].short}!`, `Enough ${SHOUTS[e.shout].short.toLowerCase()}!`)) : `${orderLabel(e.group, e.value)}!`;
        b.textContent = tr(`„${said}“`, `“${said}”`);
        b.hidden = false;
        b.classList.remove('pop');
        void b.offsetWidth; // Animation neu starten
        b.classList.add('pop');
        clearTimeout(this.bubbleTimer);
        this.bubbleTimer = setTimeout(() => (b.hidden = true), 1600);
      }
      if (e.type === 'tactic_switch' && (e.team === match.humanTeam || (match.manager && e.team === match.coachTeam))) this.toast(tr(`${e.minute}′ Umgeschaltet: ${e.name}`, `${e.minute}′ Switched: ${e.name}`), 2.4, 2);
      const p = e.playerId && findAnyPlayer(match, e.playerId);
      const first = p ? p.name.split(' ')[0] : '';
      if (e.type === 'goal') {
        const scorer = e.scorerId && findAnyPlayer(match, e.scorerId);
        const kind = e.ownGoal ? tr('EIGENTOR!', 'OWN GOAL!') : e.via === 'header' ? tr('KOPFBALLTOR!', 'HEADED GOAL!') : tr('TOR!', 'GOAL!');
        const assist = e.assistId && findAnyPlayer(match, e.assistId);
        const bond = bondOf(match, scorer, assist);
        if (isGood(bond)) setTimeout(() => this.toast(tr(`Kumpels unter sich: ${assist.name.split(' ')[0]} → ${scorer.name.split(' ')[0]}`, `Mates in tandem: ${assist.name.split(' ')[0]} → ${scorer.name.split(' ')[0]}`), 2, 2), 2500);
        else if (isBad(bond)) setTimeout(() => this.toast(tr(`Ausgerechnet ${assist.name.split(' ')[0]} legt auf – abgeklatscht wird trotzdem nicht.`, `${assist.name.split(' ')[0]} of all people sets it up – still no high five.`), 2.4, 2), 2500);
        const story = scorer?.story?.former ? tr(' – ausgerechnet der Ex!', ' – the old boy, of all people!') : scorer?.story?.nemesis ? tr(' – schon wieder der!', ' – him again!') : scorer?.story?.exClub ? tr(' – gegen den Ex-Verein!', ' – against his old club!') : '';
        this.toast(`${kind} ${scorer?.name ?? ''}${story}`, 2.4, 3);
      } else if (e.type === 'grab') this.toast(tr(`${first} hält am Trikot fest …`, `${first} grabs a shirt …`), 0.9);
      else if (e.type === 'snub' && p && (p.team === match.humanTeam || p.team === match.coachTeam) && match.time - (this.lastSnub ?? -99) > 15) {
        this.lastSnub = match.time;
        const o = findAnyPlayer(match, e.otherId);
        this.toast(tr(`${first} übersieht ${o?.name.split(' ')[0]} – schon wieder.`, `${first} ignores ${o?.name.split(' ')[0]} – again.`), 1.6, 1);
      } else if (e.type === 'late_arrival') this.toast(tr(`${first} ist endlich da – der Stau hat sich aufgelöst.`, `${first} has finally arrived – the traffic cleared.`), 2.2, 2);
      else if (e.type === 'whiff') this.toast(tr(`Luftloch von ${first}!`, `Air shot from ${first}!`), 1.4);
      else if (e.type === 'foul') {
        const victim = findAnyPlayer(match, e.victimId);
        const de = { hold: 'Festhalten', shirt: 'Trikotzupfen', push: e.offensive ? 'Stürmerfoul' : 'Schubsen', trip: 'Beinstellen' }[e.kind] ?? 'Foul';
        const en = { hold: 'Holding', shirt: 'Shirt pull', push: e.offensive ? 'Attacker foul' : 'Push', trip: 'Trip' }[e.kind] ?? 'Foul';
        const what = e.penalty ? tr('ELFMETER', 'PENALTY') : e.dogso ? tr('Notbremse', 'Professional foul') : null;
        this.toast(what ? tr(`${what}! ${de} von ${first}`, `${what}! ${en} by ${first}`) : tr(`${de} von ${first}! Freistoß für ${short(victim.team)}`, `${en} by ${first}! Free kick to ${short(victim.team)}`), 1.8, 2);
      } else if (e.type === 'car') this.toast(tr(`Ans Auto, ${first}! Ball für ${short(e.team)}`, `Off a car, ${first}! Ball to ${short(e.team)}`), 1.8, 2);
      else if (e.type === 'out') {
        const text = tr({ throwin: 'Einwurf', corner: 'Ecke', goalkick: 'Abstoß' }, { throwin: 'Throw-in', corner: 'Corner', goalkick: 'Goal kick' })[e.restart];
        this.toast(`${text} ${short(e.team)}`, 1.2);
      } else if (e.type === 'complain') this.toast(`${first}: ${quote(e.line)}`, 1.6, 2);
      else if (e.type === 'card') {
        const text = e.color === 'yellow' ? tr(`Gelb für ${p.name}${e.reason === 'meckern' ? ' – wegen Meckern' : ''}`, `Yellow for ${p.name}${e.reason === 'meckern' ? ' – for dissent' : ''}`) : e.color === 'red' ? tr(`ROT! ${p.name} – ${e.reason === 'dogso' ? 'Notbremse' : 'grobes Foul'}`, `RED! ${p.name} – ${e.reason === 'dogso' ? 'professional foul' : 'serious foul play'}`) : tr(`GELB-ROT! ${p.name} muss runter`, `SECOND YELLOW! ${p.name} is off`);
        this.toast(text, 2, 3);
      } else if (e.type === 'no_call') this.toast(tr('Schiri lässt laufen!', 'Ref waves play on!'), 1.2, 2);
      else if (e.type === 'advantage') this.toast(tr('Vorteil!', 'Advantage!'), 1.4, 2);
      else if (e.type === 'advantage_over' && !e.ok) this.toast(tr('Kein Vorteil – Rückpfiff, Freistoß', 'No advantage – back for the free kick'), 1.6, 2);
      else if (e.type === 'var_check') this.toast(e.what === 'goal' ? tr('VAR prüft das Tor …', 'VAR is checking the goal …') : tr('VAR: Der Schiri sieht sich die Szene an', 'VAR: the ref will review the incident'), 3, 3);
      else if (e.type === 'var_over' && e.what === 'goal' && !e.ok) this.toast(tr('KEIN TOR – Abseits', 'NO GOAL – offside'), 2.4, 3);
      else if (e.type === 'no_goal') this.toast(tr('Kein Tor – aus der eigenen Hälfte geschossen! Abstoß', 'No goal – shot from inside their own half! Goal kick'), 2, 3);
      else if (e.type === 'post') this.toast(tr('Pfosten!', 'Off the post!'), 1.2);
      else if (e.type === 'bar') this.toast(tr('Latte!', 'Off the bar!'), 1.2);
      else if (e.type === 'header' && e.onGoal) this.toast(tr(`Kopfball ${first}!`, `Header from ${first}!`), 0.9);
      else if (e.type === 'tackle') this.toast(tr(`Saubere Grätsche, ${first}!`, `Clean tackle, ${first}!`), 1.1);
      else if (e.type === 'scrape') this.toast(tr(`Autsch! ${e.label} für ${first}`, `Ouch! ${e.label} for ${first}`), 1.8);
      else if (e.type === 'save') this.toast(tr(`${first} pariert!`, `Saved by ${first}!`), 1.2);
      else if (e.type === 'miscontrol') this.toast(tr(`Verspringt ${first}…`, `Bad touch, ${first}…`), 1);
      else if (e.type === 'halftime') this.toast(tr(`HALBZEIT ${match.score[0]}:${match.score[1]} – Seitenwechsel, jetzt Angriff nach ${match.humanTeam !== null && attackDir(match, match.humanTeam) > 0 ? 'links' : 'rechts'}`, `HALF-TIME ${match.score[0]}-${match.score[1]} – switching ends, now attacking to the ${match.humanTeam !== null && attackDir(match, match.humanTeam) > 0 ? 'left' : 'right'}`), 3.5, 4);
      else if (e.type === 'added_time') this.toast(tr(`Nachspielzeit: ${e.minutes} ${e.minutes === 1 ? 'Minute' : 'Minuten'}`, `Added time: ${e.minutes} ${e.minutes === 1 ? 'minute' : 'minutes'}`), 2);
      else if (e.type === 'sub_requested') this.toast(tr('Wechsel angemeldet – beim nächsten Stopp', 'Substitution requested – at the next stoppage'), 1.4, 2);
      else if (e.type === 'sub') {
        const out = findAnyPlayer(match, e.outId);
        const inn = findAnyPlayer(match, e.inId);
        this.toast(e.forced ? tr(`${out.name.split(' ')[0]} muss raus – ${inn.name.split(' ')[0]} kommt`, `${out.name.split(' ')[0]} has to come off – ${inn.name.split(' ')[0]} on`) : tr(`Wechsel ${short(e.team)}: ${inn.name.split(' ')[0]} für ${out.name.split(' ')[0]}`, `Sub ${short(e.team)}: ${inn.name.split(' ')[0]} for ${out.name.split(' ')[0]}`), 1.8, 2);
      } else if (e.type === 'injury') {
        const p = findAnyPlayer(match, e.playerId);
        const label = MATCH_INJURIES[e.kind]?.label ?? '';
        this.toast(e.out ? tr(`${p.name.split(' ')[0]} bleibt liegen – ${label}. Das sieht nicht gut aus.`, `${p.name.split(' ')[0]} stays down – ${label}. That does not look good.`) : tr(`${p.name.split(' ')[0]} humpelt weiter (${label})`, `${p.name.split(' ')[0]} limps on (${label})`), 2.2, 3);
      } else if (e.type === 'ai_coach' && match.manager && e.team !== match.coachTeam) {
        this.toast(tr(`Drüben stellt der Trainer um: ${orderLabel(e.group, e.value)}`, `Their manager changes things: ${orderLabel(e.group, e.value)}`), 2.5, 1);
      } else if (e.type === 'coach_followup' && e.text) {
        this.toast(`${e.result === 'better' ? '✓' : '✗'} ${e.text}`, 3, 2);
      } else if (e.type === 'injury_off') {
        const p = findAnyPlayer(match, e.playerId);
        this.toast(tr(`${p.name.split(' ')[0]} geht vom Platz – kein Wechsel mehr möglich, ${short(e.team)} in Unterzahl`, `${p.name.split(' ')[0]} goes off – no subs left, ${short(e.team)} down to ${match.players.filter((q) => q.team === e.team).length}`), 2.6, 4);
      } else if (e.type === 'incident') this.toast(e.text, e.stage === 'start' ? 3.5 : 2.5, 5);
      else if (e.type === 'lightning') this.lightning();
      else if (e.type === 'end') this.toast(match.shootout?.done ? tr(`ENTSCHIEDEN – ${short(shootoutScore(match.shootout)[0] > shootoutScore(match.shootout)[1] ? 0 : 1)} gewinnt im Elfmeterschießen`, `DECIDED – ${short(shootoutScore(match.shootout)[0] > shootoutScore(match.shootout)[1] ? 0 : 1)} win on penalties`) : tr('ABPFIFF', 'FULL TIME'), 3, 9);
      else if (e.type === 'setpiece' && e.kind === 'penalty') this.toast(tr('ELFMETER!', 'PENALTY!'), 2.4, 4);
      else if (e.type === 'extratime_start') this.toast(tr(`VERLÄNGERUNG – ${match.score[0]}:${match.score[1]} nach der regulären Spielzeit`, `EXTRA TIME – ${match.score[0]}-${match.score[1]} after normal time`), 3, 6);
      else if (e.type === 'extratime_half') this.toast(tr('Seitenwechsel in der Verlängerung', 'Switching ends in extra time'), 2.5, 4);
      else if (e.type === 'fulltime_draw') this.toast(tr(`Unentschieden – ${match.pitch.id === 'halle' ? 'Siebenmeterschießen' : 'Elfmeterschießen'}!`, 'All square – penalties!'), 2.5, 6);
      else if (e.type === 'shootout_kick') this.toast(tr(`${findAnyPlayer(match, e.shooterId).name} läuft an …`, `${findAnyPlayer(match, e.shooterId).name} steps up …`), 3, 5);
      else if (e.type === 'pen_goal') this.toast(tr(`Drin! ${p?.name ?? ''}`, `Scored! ${p?.name ?? ''}`), 1.4, 6);
      else if (e.type === 'pen_miss') this.toast(tr(`Nicht drin! ${p?.name ?? ''}`, `Missed! ${p?.name ?? ''}`), 1.4, 6);
    }
  }

  update(match, dt) {
    if (this.introPending) {
      this.toast(this.introPending, 2.5, 2);
      this.introPending = null;
    }
    for (const w of ['rain', 'fog', 'snow', 'frost']) document.body.classList.toggle(`weather-${w}`, match.weather === w);
    const r = match.referee;
    if (r && r.name !== this.refName) {
      // Ersatzschiri übernimmt: Kopfzeile nachziehen.
      if (this.refName) this.$('.venue').textContent = `${match.pitch.name} · ${match.pitch.surface.name} · ${tr('Schiri', 'Referee')}: ${r.name}`;
      this.refName = r.name;
    }
    this.updateEdges(match);
    const [a, b] = match.score;
    const [da, db] = this.root.querySelectorAll('.score b');
    if (da.textContent !== String(a)) da.textContent = a;
    if (db.textContent !== String(b)) db.textContent = b;
    const so = match.shootout;
    if (so) {
      // Elfmeterschießen: Punkte je Schütze (● drin, ○ vorbei) statt Uhr.
      const dots = (t) => so.kicks[t].map((k) => (k ? '●' : '○')).join('') || '–';
      const [pa, pb] = shootoutScore(so);
      this.$('.clock').textContent = `${tr('i. E.', 'pens')} ${pa}:${pb} · ${dots(0)} | ${dots(1)}`;
    } else {
      const plus = addedMinute(match); // Nachspielzeit läuft (officials.js)
      this.$('.clock').textContent = `${halfLabel(match)} · ${matchMinute(match, match.time)}${plus ? `+${plus}` : ''}'`;
    }

    if (this.toastTimer > 0 && (this.toastTimer -= dt) <= 0) this.hideToast();
    if (this.helpTimer > 0 && (this.helpTimer -= dt) <= 0) this.$('.help').classList.add('hidden');
    if (this.storyTimer > 0 && (this.storyTimer -= dt) <= 0) this.$('.storyline').hidden = true;
  }
}

export const STORY_SECONDS = 24; // mindestens so lange läuft die Laufschrift nach dem Anpfiff (Spielzeit am Bildschirm, Spielwert)

export const HELP_SECONDS = 8; // so lange steht die Tastenhilfe nach dem Anpfiff (Spielwert)

// Tastenhilfe für den Trainer an der Seitenlinie (feste Belegung).
function helpText(spectator = false) {
  if (spectator)
    return tr('<b>C</b> Tempo · <b>N</b> Ton · <b>G</b> Effekte · <b>F2</b> Screenshot · <b>H</b> Hilfe · <b>Esc</b> Menü', '<b>C</b> tempo · <b>N</b> sound · <b>G</b> effects · <b>F2</b> screenshot · <b>H</b> help · <b>Esc</b> menu');
  return tr(
    '<b>1–4</b> Zurufe · <b>X</b> Auswechseln · <b>C</b> Tempo · <b>N</b> Ton · <b>G</b> Effekte · <b>F2</b> Screenshot · <b>H</b> Hilfe · <b>Esc</b> Menü',
    '<b>1–4</b> shouts · <b>X</b> substitute · <b>C</b> tempo · <b>N</b> sound · <b>G</b> effects · <b>F2</b> screenshot · <b>H</b> help · <b>Esc</b> menu',
  );
}
