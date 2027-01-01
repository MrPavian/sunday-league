import { tr } from '../core/i18n.js';
import { esc, kbd } from './ds.js';
import { halfLabel } from './Hud.js';
import { stepMatch } from '../sim/match.js';
import { createCommentator, tickerMinute } from '../sim/commentary.js';
import { answer, canManualSub, checkDecision, createTouchline, manualSubDecision, mentalityLabel } from '../sim/touchline.js';
import { shout, SHOUTS } from '../sim/coach.js';
import { systemsFor, tacticLabel } from '../sim/tactics.js';
import { setSystem } from '../sim/plan.js';
import { coachReviewHtml } from './coachReview.js';
import { matchVerdict } from '../sim/verdict.js';
import { createChanceLog, feedChances, XG } from '../sim/chances.js';
import { createOrderFeedback, feedOrderFeedback } from '../sim/orderfeedback.js';
import { pressureSvg, sceneCaption, sceneSvg, xgText } from './tickerPicture.js';

const hex = (n) => `#${(n ?? 0x888888).toString(16).padStart(6, '0')}`;
// Tempo: Spielsekunden pro echter Sekunde (1× ≈ eine Minute für das ganze Spiel).
const SPEEDS = [1, 3];

// Liveticker: Das eigene Spiel läuft simuliert im Zeitraffer, ein Kommentator
// beschreibt die Szenen. Wer keine Geduld hat, springt direkt zum Ergebnis.
export class Ticker {
  constructor(root) {
    this.root = root;
    root.addEventListener('click', (e) => {
      const t = e.target.closest('[data-action]');
      if (!t) return;
      if (t.dataset.action === 'speed') this.toggleSpeed();
      else if (t.dataset.action === 'skip') this.skip();
      else if (t.dataset.action === 'done') this.finish();
      else if (t.dataset.action === 'decide') this.decide(Number(t.dataset.value));
      else if (t.dataset.action === 'shout') this.call(t.dataset.value);
      else if (t.dataset.action === 'system') this.reshape(t.dataset.value);
      else if (t.dataset.action === 'stand') this.sit(t.dataset.value);
      else if (t.dataset.action === 'subs') this.subs();
      else if (t.dataset.action === 'scene') this.browse(Number(t.dataset.value));
    });
    window.addEventListener('keydown', (e) => {
      if (this.root.hidden) return;
      if (this.tl?.open && /^Digit[1-9]$/.test(e.code)) {
        e.preventDefault();
        this.decide(Number(e.code.slice(5)) - 1);
        return;
      }
      if (e.code === 'Enter') {
        e.preventDefault();
        if (this.match?.phase === 'ended') this.finish();
        else this.skip();
      } else if (e.code === 'Space') {
        e.preventDefault();
        this.toggleSpeed();
      }
    });
  }

  // prepared: { match, home, away } aus prepareMatch; onDone wird nach „Weiter" gerufen.
  // coachTeam: Index der eigenen Mannschaft – dann fragt der Ticker zwischendurch nach Entscheidungen.
  // stand: Pause des Präsidenten (career/stand.js) – der Ticker hält zur Halbzeit kurz an. onFail(Fehler): Das Spiel lässt sich nicht rechnen.
  show(prepared, { title = '', onDone, onFail = null, coachTeam = null, stand = null }) {
    this.stand = stand;
    this.pause = false;
    document.dispatchEvent(new Event('sl:match-start')); // offene Blätter wie „Was ist neu" schließen
    this.match = prepared.match;
    this.tl = coachTeam === null ? null : createTouchline(prepared.match, coachTeam);
    this.orderFb = coachTeam === null ? null : createOrderFeedback(prepared.match, coachTeam); // Taktik sichtbar (sim/orderfeedback.js)
    this.onDone = onDone;
    this.onFail = onFail;
    this.title = title;
    this.speed = 0;
    this.acc = 0;
    this.shown = 0;
    this.chances = this.match.chances = createChanceLog(this.match); // auch fürs Tor des Monats (career/goalofmonth.js)
    this.sceneIdx = null; // null: immer die neueste Szene
    this.scenesShown = -1;
    this.commentator = createCommentator(this.match, (Math.random() * 1e6) | 0); // nicht m.rng – das Ergebnis bleibt unverändert
    this.root.hidden = false;
    this.render();
    this.last = performance.now();
    cancelAnimationFrame(this.raf);
    this.raf = requestAnimationFrame((t) => this.frame(t));
  }

  hide() {
    cancelAnimationFrame(this.raf);
    this.root.hidden = true;
  }

  toggleSpeed() {
    this.speed = (this.speed + 1) % SPEEDS.length;
    this.updateControls();
  }

  // Alles auf einmal durchrechnen – der Ticker zeigt danach das ganze Spiel.
  // Offene Entscheidungen bekommen die erste Antwort („so weiter").
  skip() {
    const m = this.match;
    this.pause = false; // wer überspringt, bleibt in der Pause sitzen
    this.stand = null;
    // Offene Wechselauswahl (selbst wechseln) wird abgebrochen, nicht mit der ersten Wahl ausgeführt.
    const first = () => (this.tl.open.id.startsWith('manual-sub') ? this.tl.open.options.length - 1 : 0);
    try {
      while (this.tl?.open) this.decide(first(), false);
      while (m.phase !== 'ended') {
        this.step();
        while (this.tl?.open) this.decide(first(), false);
      }
      this.update();
    } catch (err) {
      this.fail(err);
    }
  }

  // Das Spiel lässt sich nicht weiterrechnen: Ticker zu, der Aufrufer meldet es (app/matchflow.js).
  fail(err) {
    if (!this.onFail) throw err;
    this.hide();
    this.onFail(err);
  }

  // Freier Zuruf zwischendurch – hält im Ticker gut zehn Fußballminuten.
  call(type) {
    const m = this.match;
    if (!this.tl || m.phase === 'ended' || !shout(m, type)) return;
    m.events.length = 0;
    this.commentator.lines.push({ minute: tickerMinute(m), text: tr(`Von der Seitenlinie: „${SHOUTS[type].label}“`, `From the touchline: “${SHOUTS[type].label}”`), kind: 'coach' });
    this.update();
  }

  // Systemwechsel von der Seitenlinie (plan.js setSystem): Die Spieler laufen ihre neuen Positionen an.
  reshape(system) {
    const m = this.match;
    if (!this.tl || m.phase === 'ended' || !setSystem(m, this.tl.team, system)) return;
    m.events.length = 0;
    const label = systemsFor(m.pitch.format)[system].label;
    this.commentator.lines.push({ minute: tickerMinute(m), text: tr(`Von der Seitenlinie: Umstellung auf ${label}`, `From the touchline: switching to ${label}`), kind: 'coach' });
    this.root.querySelector('.plans').textContent = m.teams.map((t, i) => `${t.short ?? t.name}: ${tacticLabel(m.plan?.[i], m.pitch.format)}`).join(' – ');
    this.update();
    this.updateControls();
  }

  // Selbst wechseln: Der Ticker hält an, bis gewählt ist (wie bei einer Entscheidung).
  subs() {
    if (!this.tl || this.tl.open || !manualSubDecision(this.tl)) return;
    this.updateControls();
  }

  decide(choice, resume = true) {
    if (!this.tl?.open) return;
    const line = answer(this.tl, choice);
    if (line) this.commentator.lines.push({ minute: tickerMinute(this.match), text: line, kind: 'coach' });
    if (!resume) return;
    this.update();
    this.updateControls();
    this.last = performance.now();
    cancelAnimationFrame(this.raf);
    this.raf = requestAnimationFrame((t) => this.frame(t));
  }

  // Präsident: Entscheidung in der Pause, danach läuft der Ticker weiter.
  sit(id) {
    if (!this.pause) return;
    const line = this.stand.pick(id);
    this.pause = false;
    this.stand = null;
    if (line) this.commentator.lines.push({ minute: tickerMinute(this.match), text: line, kind: 'coach' });
    this.update();
    this.updateControls();
    this.last = performance.now();
    cancelAnimationFrame(this.raf);
    this.raf = requestAnimationFrame((t) => this.frame(t));
  }

  finish() {
    if (this.match?.phase !== 'ended') return;
    const done = this.onDone;
    this.onDone = null;
    this.hide();
    done?.();
  }

  // Ältere oder neuere Szene im Bild zeigen; bei der neuesten folgt das Bild wieder dem Spiel.
  browse(delta) {
    const n = this.chances.scenes.length;
    if (!n) return;
    const cur = this.sceneIdx ?? n - 1;
    const next = Math.max(0, Math.min(n - 1, cur + delta));
    this.sceneIdx = next === n - 1 ? null : next;
    this.scenesShown = -1;
    this.updatePicture();
  }

  step() {
    const m = this.match;
    stepMatch(m, undefined, 1 / 60);
    feedChances(this.chances, m, m.events, tickerMinute(m));
    this.commentator.feed(m.events);
    const tip = this.orderFb && feedOrderFeedback(this.orderFb, m.events);
    if (tip) this.commentator.lines.push({ minute: tickerMinute(m), text: `${tr('Taktik', 'Tactics')}: ${tip}`, kind: 'coach' });
    if (this.tl) checkDecision(this.tl, m.events);
    if (this.stand && m.events.some((e) => e.type === 'halftime')) this.pause = true;
    m.events.length = 0;
  }

  frame(now) {
    try {
      this.tick(now);
    } catch (err) {
      this.fail(err);
    }
  }

  tick(now) {
    const m = this.match;
    const dt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    // Ganzes Spiel in etwa 60 s bei 1×, 20 s bei 3×.
    this.acc += dt * (m.duration / 60) * SPEEDS[this.speed] * 60;
    while (this.acc >= 1 && m.phase !== 'ended' && !this.tl?.open && !this.pause) {
      this.step();
      this.acc -= 1;
    }
    this.update();
    // Entscheidung offen: Der Ticker wartet, bis du gewählt hast.
    if (this.tl?.open || this.pause) {
      this.acc = 0;
      this.updateControls();
      return;
    }
    if (m.phase !== 'ended') this.raf = requestAnimationFrame((t) => this.frame(t));
  }

  render() {
    const m = this.match;
    const side = (t) => `<span class="team" style="--kit:${hex(m.teams[t].kit?.shirt)}"><i></i>${m.teams[t].name}</span>`;
    this.root.innerHTML = `
      <div class="ticker-panel">
        <div class="left">
        <header>
          <small>${this.title}</small>
          <div class="board">${side(0)}<b class="score">0 : 0</b>${side(1)}</div>
          <div class="clock"></div>
          <small class="xg"></small>
          <small class="plans">${m.teams.map((t, i) => `${t.short ?? t.name}: ${tacticLabel(m.plan?.[i], m.pitch.format)}`).join(' – ')}</small>
        </header>
        ${XG.on ? `<section class="picture">
          <div class="pressbox" title="${tr('Druck: Anteil der Zeit mit Ball im letzten Drittel; Kreise: Abschlüsse, Größe nach xG, gefüllt = Tor', 'Pressure: share of time on the ball in the final third; circles: shots, size by xG, filled = goal')}"><div class="press"></div><small>${tr('Druck und Chancen', 'Pressure and chances')}</small></div>
          <div class="scene"><p class="empty">${tr('Noch keine gefährliche Szene.', 'No dangerous moment yet.')}</p></div>
        </section>` : ''}
        </div>
        <div class="right">
        <ol class="lines" aria-live="polite" tabindex="0"></ol>
        <footer></footer>
        </div>
      </div>`;
    this.updateControls();
  }

  update() {
    const m = this.match;
    const lines = this.commentator.lines;
    const list = this.root.querySelector('.lines');
    // Neue Zeilen oben einfügen – das Neueste steht immer ganz oben.
    for (; this.shown < lines.length; this.shown++) {
      const l = lines[this.shown];
      const li = document.createElement('li');
      li.className = l.kind;
      li.innerHTML = `<span class="min">${l.minute}'</span><span class="txt"></span>`;
      li.querySelector('.txt').textContent = l.text;
      list.prepend(li);
    }
    this.root.querySelector('.score').textContent = `${m.score[0]} : ${m.score[1]}`;
    this.updatePicture();
    const clock = m.phase === 'ended' ? tr('Abpfiff', 'Full time') : m.phase === 'halftime' ? (m.extra ? tr('Pause · Verlängerung', 'Break · extra time') : tr('Halbzeit', 'Half-time')) : `${halfLabel(m)} · ${tickerMinute(m)}'`;
    this.root.querySelector('.clock').textContent = this.tl ? `${clock} · ${tr('Ausrichtung', 'Approach')}: ${mentalityLabel(m)}` : clock;
    if (m.phase === 'ended' && !this.endShown) this.updateControls();
  }

  updatePicture() {
    if (!XG.on) return;
    const m = this.match;
    const log = this.chances;
    const xg = this.root.querySelector('.xg');
    if (xg) xg.textContent = `xG ${xgText(log.xg[0])} : ${xgText(log.xg[1])}`;
    // Druck-Leiste: höchstens zweimal je Sekunde Spielzeit neu zeichnen.
    const tick = Math.floor(m.time * 2);
    if (tick !== this.pressTick || m.phase === 'ended') {
      this.pressTick = tick;
      const p = this.root.querySelector('.picture .press');
      if (p) p.innerHTML = pressureSvg(m, log);
    }
    const n = log.scenes.length;
    const box = this.root.querySelector('.picture .scene');
    if (!box || !n) return;
    const i = this.sceneIdx ?? n - 1;
    const s = log.scenes[i];
    // Neu zeichnen bei neuer Szene oder wenn der Ausgang feststeht (Tor, Parade kommen kurz nach dem Schuss).
    const key = `${n}:${i}:${s.result}`;
    if (key === this.scenesShown) return;
    this.scenesShown = key;
    box.innerHTML = `${sceneSvg(m, s)}
      <div class="cap"><button data-action="scene" data-value="-1" ${i ? '' : 'disabled'} aria-label="${tr('Vorige Szene', 'Previous scene')}">‹</button>
      <span>${sceneCaption(s)} <small>(${i + 1}/${n})</small></span>
      <button data-action="scene" data-value="1" ${i < n - 1 ? '' : 'disabled'} aria-label="${tr('Nächste Szene', 'Next scene')}">›</button></div>`;
  }

  updateControls() {
    const m = this.match;
    const foot = this.root.querySelector('footer');
    if (!foot) return;
    this.endShown = m.phase === 'ended';
    if (this.endShown) {
      const st = m.stats.teams;
      const poss = st[0].possession + st[1].possession || 1;
      foot.innerHTML = `
        <p class="stats">${tr('Schüsse', 'Shots')} ${st[0].shots}:${st[1].shots} · ${tr('Ballbesitz', 'Possession')} ${Math.round((st[0].possession / poss) * 100)}:${Math.round((st[1].possession / poss) * 100)} % · ${tr('Fouls', 'Fouls')} ${st[0].fouls}:${st[1].fouls}${XG.on ? ` · xG ${xgText(this.chances.xg[0])}:${xgText(this.chances.xg[1])}` : ''}</p>
        ${this.tl ? `<p class="verdict">${esc(matchVerdict(m, this.tl.team))}</p>${coachReviewHtml(m, this.tl.team)}` : ''}
        <button class="go" data-action="done">${tr('Weiter', 'Continue')}${kbd('Enter')}</button>`;
      return;
    }
    if (this.tl?.open) {
      const d = this.tl.open;
      foot.innerHTML = `
        <div class="decision">
          <p><b>${tr('Deine Entscheidung', 'Your call')}:</b> ${d.question}</p>
          <div class="options">${d.options.map((o, i) => `<button data-action="decide" data-value="${i}"><kbd>${i + 1}</kbd> ${o.label}</button>`).join('')}</div>
        </div>`;
      return;
    }
    if (this.pause) {
      foot.innerHTML = `
        <div class="decision">
          <p><b>${tr('Halbzeit auf der Tribüne', 'Half-time in the stand')}:</b> ${tr('Was machst du in der Pause?', 'What do you do at half-time?')}</p>
          <div class="options">${this.stand.options.map((o) => `<button data-action="stand" data-value="${o.id}" ${o.off ? 'disabled' : ''}>${esc(o.label)}${o.note ? ` (${esc(o.note)})` : ''}</button>`).join('')}</div>
        </div>`;
      return;
    }
    const calls = this.tl
      ? `<div class="calls"><span>${tr('Reinrufen', 'Shout')}:</span>${['press', 'back', 'forward', 'wide'].map((id) => `<button data-action="shout" data-value="${id}">${SHOUTS[id].short}</button>`).join('')}</div>`
      : '';
    // System umstellen (wie das Taktik-Blatt an der Seitenlinie).
    const cur = m.plan?.[this.tl?.team]?.system;
    const systems = this.tl
      ? `<div class="calls systems"><span>${tr('System', 'System')}:</span>${Object.entries(systemsFor(m.pitch.format)).map(([id, s]) => `<button data-action="system" data-value="${id}" aria-pressed="${cur === id}" class="${cur === id ? 'active' : ''}">${s.label}</button>`).join('')}</div>`
      : '';
    const subBtn = this.tl ? `<button data-action="subs" ${canManualSub(this.tl) ? '' : 'disabled'}>${tr('Wechseln', 'Substitute')}</button>` : '';
    foot.innerHTML = `${calls}${systems}${subBtn}
      <button data-action="speed">${tr('Tempo', 'Speed')}: ${SPEEDS[this.speed]}× <small class="kbd-hint">(${tr('Leertaste', 'Space')})</small></button>
      <button data-action="skip">${tr('Zum Ergebnis', 'Skip to result')}${kbd('Enter')}</button>`;
  }
}
