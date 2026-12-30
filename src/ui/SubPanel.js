import { tr } from '../core/i18n.js';
import { MATCH_INJURIES } from '../sim/knocks.js';
import { POSITIONS } from '../sim/generator.js';
import { oopInfo, oopText } from '../sim/position.js';
import { PROFILES, profilesOf } from '../sim/profiles.js';
import { footLabel, HABIT_INFO, habitsOf } from '../sim/habits.js';
import { trickLine } from '../sim/tricks.js';
import { planSubs, plannedSubs, requestSub, subsLeft, windowsLeft } from '../sim/squad.js';
import { benchAdvice, outAdvice } from '../sim/subadvice.js';
import { esc, kbd, sign } from './ds.js';

const hex = (n) => (typeof n === 'number' ? `#${n.toString(16).padStart(6, '0')}` : '#2f6f3a');
const bar = (v) => `<span class="sub-stamina" style="--v:${Math.round(Math.max(0, Math.min(1, v)) * 100)}%"></span>`;

const lastName = (p) => p?.name.split(' ').at(-1) ?? '';
// Platz einer Position auf der Tafel in Prozent, Angriff nach oben. Seitlich wie die Aufstellung im Vereinsheim (clubhouse/team.js);
// die Reihen der Feldspieler füllen die Höhe über dem Torwart, damit sich die Marken nicht überdecken.
export const pitchSpot = (e, field) => {
  const maxZ = Math.max(...field.map((p) => Math.abs(p.formationEntry.z)));
  const xs = field.filter((p) => p.formationEntry.role !== 'gk').map((p) => p.formationEntry.x);
  const lo = Math.min(...xs), hi = Math.max(...xs);
  const row = field.map((p) => p.formationEntry).filter((f) => f.role !== 'gk' && Math.abs(f.x - e.x) < 0.09).sort((a, b) => a.z - b.z);
  const x = row.length >= 5 ? 12 + (row.indexOf(e) * 76) / (row.length - 1) : 50 + e.z * (maxZ > 0.56 ? 38 / maxZ : 70); // Fünferreihe: gleichmäßig
  return [x, e.role === 'gk' ? 91 : hi > lo ? 70 - ((e.x - lo) / (hi - lo)) * 60 : 40];
};

// Auswechseln: Wer raus, wer rein? Das Spiel steht, solange die Tafel offen ist.
// Getauscht wird bei der nächsten Unterbrechung. Tastatur: ←/→ Spalte, ↑/↓ Spieler,
// Enter oder noch mal die Wechseltaste bestätigt, Esc bricht ab.
export class SubPanel {
  constructor(root) {
    this.root = root;
    this.match = null;
    this.dragSetup(root);
    root.addEventListener('click', (e) => {
      const t = e.target.closest('[data-action]');
      if (!t || !this.match || performance.now() - (this.openedAt ?? 0) < 350) return;
      if (performance.now() - (this.droppedAt ?? 0) < 400) return; // Klick nach dem Loslassen eines gezogenen Spielers
      const { action, value } = t.dataset;
      if (action === 'out') {
        if (this.queue.some((q) => q.outId === value)) return; // schon eingeplant
        this.outId = value;
        this.inList();
        this.inId = this.bestIn ?? this.inId; // neuer Kandidat raus – neuer Vorschlag rein
      }
      else if (action === 'in') {
        if (this.queue.some((q) => q.inId === value)) return;
        this.inId = value;
      } else if (action === 'add') this.add();
      else if (action === 'unqueue') this.queue.splice(Number(value), 1);
      else if (action === 'confirm') return this.confirm();
      else if (action === 'auto') return this.auto();
      else if (action === 'cancel') return this.close();
      this.render();
    });
    window.addEventListener('keydown', (e) => {
      if (!this.isOpen) return;
      const lists = { out: this.outList(), in: this.inList() };
      if (e.code === 'Escape') this.close();
      else if (e.code === 'Enter') this.confirm();
      else if (e.code === 'Space' || e.code === 'NumpadAdd') this.add();
      else if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') this.col = this.col === 'out' ? 'in' : 'out';
      else if (e.code === 'ArrowUp' || e.code === 'ArrowDown') {
        const list = lists[this.col];
        const key = this.col === 'out' ? 'outId' : 'inId';
        const i = list.findIndex((p) => p.id === this[key]);
        const next = list[(i + (e.code === 'ArrowUp' ? -1 : 1) + list.length) % list.length];
        if (next) this[key] = next.id;
      } else return;
      e.preventDefault();
      e.stopPropagation();
      if (this.isOpen) this.render();
    });
    root.hidden = true;
  }

  // Ziehen und Ablegen (Nutzerwunsch 2026-11-09): einen Spieler von der Bank auf den ziehen, der raus soll (oder umgekehrt).
  // Mit der Maus nach ein paar Pixeln Bewegung, am Handy nach kurzem Halten (sonst scrollt die Liste wie gewohnt). Abgelegt
  // wird das Paar sofort eingeplant; Tippen und Tastatur funktionieren weiter wie bisher.
  dragSetup(root) {
    const LONG = 220; // ms Halten am Touchscreen
    const MOVE = 8; // px, ab denen die Maus zieht
    let d = null;
    const cardAt = (x, y) => document.elementFromPoint(x, y)?.closest?.('.sub-card[data-action]');
    const end = () => {
      clearTimeout(d?.timer);
      d?.ghost?.remove();
      d?.card.classList.remove('dragging');
      root.querySelectorAll('.drop-target').forEach((el) => el.classList.remove('drop-target'));
      root.classList.remove('sub-dragging');
      d = null;
    };
    const begin = (e) => {
      d.active = true;
      const r = d.card.getBoundingClientRect();
      const g = d.card.cloneNode(true);
      g.classList.add('sub-ghost');
      g.style.width = `${r.width}px`;
      g.style.left = `${r.left}px`;
      g.style.top = `${r.top}px`;
      d.dx = d.x0 - r.left;
      d.dy = d.y0 - r.top;
      root.appendChild(g);
      d.ghost = g;
      d.card.classList.add('dragging');
      root.classList.add('sub-dragging');
      navigator.vibrate?.(10);
      move(e);
    };
    const move = (e) => {
      if (!d?.active) return;
      d.ghost.style.left = `${e.clientX - d.dx}px`;
      d.ghost.style.top = `${e.clientY - d.dy}px`;
      root.querySelectorAll('.drop-target').forEach((el) => el.classList.remove('drop-target'));
      const t = cardAt(e.clientX, e.clientY);
      if (t && t.dataset.action !== d.kind) t.classList.add('drop-target');
      // Am Rand der Tafel mitscrollen (Handy: Raus und Rein stehen untereinander).
      const panel = root.querySelector('.sub-panel');
      const pr = panel?.getBoundingClientRect();
      if (pr) panel.scrollTop += e.clientY < pr.top + 48 ? -12 : e.clientY > pr.bottom - 48 ? 12 : 0;
    };
    root.addEventListener('pointerdown', (e) => {
      const card = e.target.closest('.sub-card[data-action]');
      if (!card || !this.match || e.button > 0) return;
      d = { card, kind: card.dataset.action, id: card.dataset.value, x0: e.clientX, y0: e.clientY, touch: e.pointerType !== 'mouse', active: false };
      if (d.touch) d.timer = setTimeout(() => d && !d.active && begin({ clientX: d.x0, clientY: d.y0 }), LONG);
    });
    root.addEventListener('pointermove', (e) => {
      if (!d) return;
      if (!d.active) {
        const far = Math.hypot(e.clientX - d.x0, e.clientY - d.y0) > MOVE;
        if (far && d.touch) return end(); // Finger bewegt sich vor dem Halten: normales Scrollen
        if (far) begin(e);
        return;
      }
      e.preventDefault();
      move(e);
    });
    // Während des Ziehens am Touchscreen nicht scrollen.
    root.addEventListener('touchmove', (e) => d?.active && e.preventDefault(), { passive: false });
    window.addEventListener('pointerup', (e) => {
      if (!d) return;
      if (d.active) {
        const t = cardAt(e.clientX, e.clientY);
        if (t && t.dataset.action !== d.kind) this.dropPair(d.kind === 'out' ? d.id : t.dataset.value, d.kind === 'in' ? d.id : t.dataset.value);
        this.droppedAt = performance.now();
      }
      end();
    });
    window.addEventListener('pointercancel', end);
    root.addEventListener('contextmenu', (e) => d && e.preventDefault()); // langes Drücken öffnet kein Menü
  }

  // Abgelegtes Paar einplanen (wie „+ Weiterer Wechsel"); ist nur noch ein Wechsel frei, bleibt es als gewählter Wechsel stehen.
  dropPair(outId, inId) {
    if (!this.match || this.queue.some((q) => q.outId === outId || q.inId === inId)) return;
    this.outId = outId;
    this.inId = inId;
    if (this.room() > 1) this.add();
    this.render();
  }

  get isOpen() {
    return !this.root.hidden;
  }

  // Auswechseln dürfen nur Feldspieler, die nicht ohnehin verletzt runter müssen.
  // Reihenfolge nach Rat: Wer am ehesten raus sollte, wer jetzt am besten passt.
  outList() {
    this.outTips = new Map(outAdvice(this.match, this.team).map((a) => [a.player.id, a.reasons]));
    const queued = new Set((this.queue ?? []).map((q) => q.outId));
    return outAdvice(this.match, this.team).map((a) => a.player).filter((p) => !queued.has(p.id));
  }

  inList() {
    const out = this.match.players.find((p) => p.id === this.outId) ?? null;
    const queued = new Set((this.queue ?? []).map((q) => q.inId));
    const advice = benchAdvice(this.match, this.team, out).filter((a) => !queued.has(a.player.id));
    this.inTips = new Map(advice.map((a) => [a.player.id, a.reasons]));
    this.bestIn = advice[0]?.player.id ?? null;
    return advice.map((a) => a.player);
  }

  // Mehrere Wechsel auf einmal (vom Nutzer gewünscht 2026-11-05): das gewählte Paar in die Liste, dann das nächste wählen.
  // Alle gehen bei der nächsten Unterbrechung zusammen – in den Profiligen eine Wechselgelegenheit.
  room() {
    return subsLeft(this.match, this.team) - this.queue.length;
  }
  add() {
    if (!this.outId || !this.inId || this.room() <= 0) return;
    this.queue.push({ outId: this.outId, inId: this.inId });
    const outs = this.outList();
    this.outId = (outs.find((p) => p.role !== 'gk') ?? outs[0])?.id ?? null;
    this.inList();
    this.inId = this.bestIn;
  }

  open(match, team, onClose) {
    this.openedAt = performance.now(); // Tipp zum Öffnen soll nicht gleich einen Knopf im Blatt treffen
    this.match = match;
    this.team = team;
    this.onClose = onClose;
    this.col = 'out';
    this.queue = plannedSubs(match, team).map((q) => ({ ...q })); // schon angemeldete Wechsel bleiben in der Liste
    const outs = this.outList();
    // Vorschlag: wer am ehesten raus sollte, dazu der, der jetzt am besten passt.
    this.outId = (outs.find((p) => p.role !== 'gk') ?? outs[0])?.id ?? null;
    this.inList();
    this.inId = this.bestIn;
    // Vom Co-Trainer vorgeschlagen („Selbst aussuchen“): genau dieses Paar vorauswählen.
    const hint = match.subHint;
    match.subHint = null;
    if (hint && outs.some((p) => p.id === hint.outId) && this.inList().some((p) => p.id === hint.inId)) {
      this.outId = hint.outId;
      this.inList();
      this.inId = hint.inId;
    }
    this.root.hidden = false;
    this.render();
  }

  close() {
    this.root.hidden = true;
    this.match = null;
    const done = this.onClose;
    this.onClose = null;
    done?.();
  }

  confirm() {
    if (!this.match) return;
    const pairs = [...this.queue];
    if (this.outId && this.inId && this.room() > 0) pairs.push({ outId: this.outId, inId: this.inId });
    if (pairs.length) planSubs(this.match, this.team, pairs);
    this.close();
  }

  auto() {
    if (!this.match) return;
    requestSub(this.match, this.team);
    this.close();
  }

  render() {
    const m = this.match;
    const left = subsLeft(m, this.team);
    const rule = m.subRule ?? { limit: Infinity, reentry: false };
    const outs = this.outList();
    const ins = this.inList();
    const hurt = m.players.filter((p) => p.team === this.team && p.mustLeave);
    const win = windowsLeft(m, this.team);
    const winText = Number.isFinite(win) ? tr(` · noch ${win} von ${rule.windows} Gelegenheiten (Halbzeit zählt nicht)`, ` · ${win} of ${rule.windows} windows left (half-time does not count)`) : '';
    const ruleText = Number.isFinite(rule.limit)
      ? tr(`Noch ${left} von ${rule.limit} Wechseln${winText} · raus ist raus`, `${left} of ${rule.limit} substitutions left${winText} · once off, stays off`)
      : tr('Beliebig oft wechseln · raus ist raus', 'Unlimited substitutions · once off, stays off');
    const swapOutRole = outs.find((p) => p.id === this.outId)?.role ?? null;
    const row = (p, kind, selected, tag = 'button') => {
      const knock = p.knock ? ` <em class="sub-knock">${sign('medic', '✚')} ${esc(MATCH_INJURIES[p.knock.kind]?.label ?? '')}</em>` : '';
      const role = POSITIONS[kind === 'out' ? p.role : p.position] ?? '';
      const prof = [footLabel(p), ...profilesOf(p).map((id) => PROFILES[id].label), ...habitsOf(p).map((id) => HABIT_INFO[id].label), trickLine(p)].filter(Boolean).join(' · ');
      // Positionsfremd: draußen gilt die aktuelle Rolle, auf der Bank die Rolle des Ausgewählten.
      const target = kind === 'out' ? p.role : swapOutRole;
      const info = kind === 'out' ? p.oop : target ? oopInfo(p, target, p.posFam?.[target] ?? 0) : null;
      const oop = info ? `<small class="sub-oop" title="${esc(oopText(info))}">${sign('warn', '⚠')} ${esc(oopText(info))}</small>` : '';
      const tips = (kind === 'out' ? this.outTips : this.inTips)?.get(p.id) ?? [];
      const tip = tips.length ? `<small class="sub-tip ${kind}">${kind === 'in' ? tr('Passt jetzt', 'Good call now') : tr('Raus?', 'Take off?')}: ${esc(tips.join(', '))}</small>` : '';
      // Als Spielerkarte: Kopf in Vereinsfarbe, Name, Position, Kraftbalken; gewählt = Stempel.
      const mark = selected ? `<span class="m-stamp sub-mark${kind === 'in' ? ' ok' : ''}" style="--tilt:-8deg">${kind === 'in' ? tr('Rein', 'On') : tr('Raus', 'Off')}</span>` : '';
      const act = tag === 'button' ? `data-action="${kind}" data-value="${p.id}" aria-pressed="${selected}"` : '';
      return `<${tag} class="sub-row sub-card${selected ? ' active' : ''}${this.col === kind ? ' col' : ''}" ${act}><span class="sub-name">${esc(p.name)}${knock}</span><small>${esc(role)}</small>${prof ? `<small class="sub-prof">${esc(prof)}</small>` : ''}${oop}${tip}${bar(p.stamina)}${mark}</${tag}>`;
    };
    const swapOut = outs.find((p) => p.id === this.outId);
    const swapIn = ins.find((p) => p.id === this.inId);
    const swap = swapOut && swapIn ? { out: swapOut, in: swapIn } : null;
    const noWindow = win <= 0 && m.phase !== 'halftime';
    const blocked = left <= 0 ? tr('Alle Wechsel aufgebraucht.', 'All substitutions used.') : noWindow ? tr('Alle Wechselgelegenheiten aufgebraucht – nur noch in der Halbzeit.', 'All substitution windows used – only at half-time now.') : !ins.length && !this.queue.length ? tr('Keiner mehr auf der Bank, der rein kann.', 'Nobody left on the bench who can come on.') : '';
    const byId = (id) => m.players.find((p) => p.id === id) ?? m.bench[this.team].find((p) => p.id === id);
    const queueHtml = this.queue.length ? `<ul class="sub-queue" aria-live="polite">${this.queue.map((q, i) => `<li>${sign('swap', '⇄')} <b>${esc(byId(q.outId)?.name ?? '')}</b> ${tr('raus', 'off')} · <b>${esc(byId(q.inId)?.name ?? '')}</b> ${tr('rein', 'on')} <button class="linkish" data-action="unqueue" data-value="${i}" aria-label="${tr('Entfernen', 'Remove')}">${sign('cross', '✕')}</button></li>`).join('')}</ul>` : '';
    // Wer auf dem Platz steht, an seiner Position (ROADMAP 2): Die Marken ziehen und tippen sich wie die Karten der Bank.
    const field = m.players.filter((p) => p.team === this.team && p.formationEntry);
    const token = (p) => {
      const q = this.queue.find((x) => x.outId === p.id);
      const free = outs.includes(p);
      const [x, y] = pitchSpot(p.formationEntry, field);
      const tips = this.outTips.get(p.id)?.length > 0;
      const act = free ? `data-action="out" data-value="${p.id}" aria-pressed="${p.id === this.outId}"` : 'disabled';
      const cls = [p.id === this.outId && 'active', this.col === 'out' && 'col', free && tips && 'tip', !free && 'gone'].filter(Boolean).join(' ');
      const label = `${p.name}, ${POSITIONS[p.role] ?? ''}, ${tr('Kraft', 'energy')} ${Math.round(p.stamina * 100)} %`;
      return `<button class="sub-token sub-card ${cls}" ${act} style="--x:${x.toFixed(1)}%;--y:${y.toFixed(1)}%" aria-label="${esc(label)}"><span class="lp-shirt">${p.knock || p.mustLeave ? sign('medic', '✚') : p.shirtNo ?? ''}</span><span class="lp-name">${q ? `${sign('swap', '⇄')} ${esc(lastName(byId(q.inId)))}` : esc(lastName(p))}</span>${bar(p.stamina)}</button>`;
    };
    const canAdd = !!(this.outId && this.inId) && this.room() > 1;
    const total = this.queue.length + (this.outId && this.inId && this.room() > 0 ? 1 : 0);
    this.root.style.setProperty('--kit', hex(m.teams[this.team].kit?.shirt)); // am Rahmen: gilt auch für die gezogene Marke
    this.root.innerHTML = `
      <div class="sub-panel" role="dialog" aria-label="${tr('Auswechseln', 'Substitution')}">
        <header><h3>${tr('Auswechseln', 'Substitution')}</h3><small>${ruleText}</small></header>
        ${hurt.map((p) => `<p class="sub-hurt">${sign('medic', '✚')} ${tr(`${esc(p.name)} ist verletzt und geht beim nächsten Stopp runter.`, `${esc(p.name)} is injured and comes off at the next stoppage.`)}</p>`).join('')}
        ${blocked ? `<p class="sub-blocked">${blocked}</p>` : `
        <div class="sub-cols">
          <div><h4>${tr('Raus', 'Off')}</h4><div class="sub-pitch"><i class="lp-mid"></i>${field.map(token).join('')}</div>${swapOut ? row(swapOut, 'out', true, 'div') : ''}</div>
          <div><h4>${tr('Rein', 'On')}</h4>${ins.map((p) => row(p, 'in', p.id === this.inId)).join('')}</div>
        </div>
        ${swap ? `<p class="sub-swap" aria-live="polite">${sign('swap', '⇄')} <b>${esc(swap.out.name)}</b> ${tr('raus', 'off')} · <b>${esc(swap.in.name)}</b> ${tr('rein', 'on')}</p>` : ''}`}
        ${queueHtml}
        <footer>
          ${blocked ? '' : `<button class="primary" data-action="confirm" data-testid="sub-confirm" ${total ? '' : 'disabled'}>${total > 1 ? tr(`${total} Wechsel`, `${total} substitutions`) : tr('Wechseln', 'Substitute')}${kbd('Enter')}</button><button data-action="add" data-testid="sub-add" ${canAdd ? '' : 'disabled'}>${tr('+ Weiterer Wechsel', '+ Another change')}${kbd(tr('Leertaste', 'Space'))}</button><button data-action="auto">${tr('Automatisch: der Müdeste', 'Automatic: the most tired')}</button>`}
          <button data-action="cancel">${tr('Zurück', 'Back')}${kbd('Esc')}</button>
        </footer>
        <p class="hint">${tr('Spieler von der Bank auf den ziehen, der raus soll (am Handy kurz halten, dann ziehen) – oder antippen. Das Spiel steht, solange du hier bist. Gewechselt wird beim nächsten Stopp.', 'Drag a bench player onto the one who should come off (on a phone, hold briefly, then drag) – or tap. The match is paused while you are here. The change happens at the next stoppage.')}</p>
      </div>`;
  }
}
