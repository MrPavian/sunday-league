import { DIFFICULTIES, difficultyDesc, difficultyName } from '../career/difficulty.js';
import { tr } from '../core/i18n.js';
import { HAIR_COLORS, jobKey, jobName, PROFESSIONS, SKIN_TONES } from '../data/names.js';
import { plain } from '../career/clean.js';
import { CLUB_PERKS, clubPerk, jobPerk } from '../data/jobs.js';
import { TRAITS } from '../data/traits.js';
import { createCoachPlayer, RELATIONS, STYLES } from '../career/personal.js';
import { POSITIONS } from '../sim/generator.js';
import { esc, hex } from './ds.js';
import { portraitSVG } from './portrait.js';
import { figurePreviewURL } from '../render/figurePreview.js';

// Trainer-Editor (ROADMAP Punkt 45): Frisuren der Spielfigur (render/player/model.js FRISUREN), Größe und Statur.
const HAIRSTYLES = tr(
  { short: 'Kurz', sidepart: 'Seitenscheitel', spiky: 'Stachelig', buzz: 'Raspel', long: 'Lang', curly: 'Locken', coils: 'Kurze Locken', afro: 'Afro', undercut: 'Undercut', mohawk: 'Irokese', mullet: 'Vokuhila', bun: 'Dutt', ponytail: 'Zopf' },
  { short: 'Short', sidepart: 'Side parting', spiky: 'Spiky', buzz: 'Buzz cut', long: 'Long', curly: 'Curly', coils: 'Tight curls', afro: 'Afro', undercut: 'Undercut', mohawk: 'Mohawk', mullet: 'Mullet', bun: 'Bun', ponytail: 'Ponytail' },
);
const HEIGHTS = [[0.95, tr('klein', 'short')], [1, tr('mittel', 'average')], [1.05, tr('groß', 'tall')]];
const BUILDS = [[0, tr('sportlich', 'athletic')], [0.35, tr('normal', 'average')], [0.75, tr('kräftig', 'stocky')]];
const BOOTS = tr(
  { klassik: 'Schwarzer Klassiker', zweifarbig: 'Zweifarbig', neon: 'Neon', weiss: 'Weiß', retro: 'Retro mit Streifen', hoch: 'Hoher Schaft' },
  { klassik: 'Black classic', zweifarbig: 'Two-tone', neon: 'Neon', weiss: 'White', retro: 'Retro with stripe', hoch: 'High collar' },
);
const PREVIEW_KIT = { shirt: 0xf2efe6, shorts: 0x1c1c1c, socks: 0xf2efe6, pattern: 'uni' };

const ATTR_LABELS = tr({ pace: 'Tempo', stamina: 'Ausdauer', technique: 'Technik', passing: 'Passen', shooting: 'Schuss', tackling: 'Zweikampf', heading: 'Kopfball', keeping: 'Torwart', strength: 'Körper' }, { pace: 'Pace', stamina: 'Stamina', technique: 'Technique', passing: 'Passing', shooting: 'Shooting', tackling: 'Tackling', heading: 'Heading', keeping: 'Goalkeeping', strength: 'Strength' });
const JOBS = PROFESSIONS.filter((j) => !j.startsWith('Azubi') && !j.startsWith('Student')).sort((a, b) => jobName(a).localeCompare(jobName(b)));

// Neue Karriere: Du legst deinen Spielertrainer selbst an.
export class CoachCreator {
  constructor(root) {
    this.root = root;
    this.data = {
      mode: 'player', // 'player' = Spielertrainer, 'coachOnly' = Trainer, 'president' = Präsident (beide ohne eigene Spielerfigur im Kader)
      first: '',
      last: '',
      age: 32,
      relation: 'beziehung',
      difficulty: 'normal', // Schwierigkeitsgrad (career/difficulty.js)
      profession: '', // leer – du trägst deinen Beruf selbst ein (sonst „Angestellter")
      style: 'spielmacher',
      look: { skin: SKIN_TONES[1], hair: HAIR_COLORS[1], bald: false, beard: false, halbglatze: false, style: 'short', height: 1, belly: 0.35, boots: 'klassik' },
      children: [],
    };
    this.error = '';
    root.addEventListener('click', (e) => this.onClick(e));
    root.addEventListener('input', (e) => this.onInput(e));
    root.addEventListener('keydown', (e) => e.stopPropagation()); // Tippen soll das Spiel nicht steuern
  }

  show({ onDone, onCancel, seed = 7, successor = null, office = false }) {
    this.successor = successor; // Vereinsname, wenn ein Nachfolger angelegt wird
    this.office = office; // der Nachfolger übernimmt das Präsidium (succession.js)
    if (office) this.data.mode = 'president';
    else if (successor && this.data.mode === 'president') this.data.mode = 'coachOnly';
    this.seed = seed; // derselbe Seed wie die neue Karriere: Vorschau = echter Spieler
    this.onDone = onDone;
    this.onCancel = onCancel;
    this.root.hidden = false;
    this.root.innerHTML = '';
    this.root.scrollTop = 0;
    this.render();
    this.root.querySelector('#cc-first')?.focus();
  }

  hide() {
    this.root.hidden = true;
  }

  onInput(e) {
    const t = e.target;
    const f = t.dataset.field;
    if (!f) return;
    if (f === 'age') this.data.age = Number(t.value);
    else if (f.startsWith('child-')) {
      const [, i, key] = f.split('-');
      this.data.children[Number(i)][key] = key === 'age' ? Number(t.value) : t.value;
    } else this.data[f] = t.value;
    if (f === 'age' || f.startsWith('child-')) this.renderPreview();
    if (f === 'profession') this.root.querySelector('#cc-job-info').innerHTML = this.jobInfo();
  }

  // Was der eingetippte Beruf bringt: im Verein immer, auf dem Platz nur, wer selbst spielt.
  jobInfo() {
    const job = jobKey(this.data.profession);
    const club = clubPerk(job);
    const perk = this.data.mode === 'player' ? jobPerk(job) : null;
    const own = perk?.medic || perk?.mood ? null : perk; // steht schon als Hilfe für den Verein da
    const lines = [club && `<b>${tr('Im Verein', 'At the club')}:</b> ${CLUB_PERKS[club].label}`, own && `<b>${tr('Auf dem Platz', 'On the pitch')}:</b> ${own.label}`].filter(Boolean);
    if (lines.length) return lines.join('<br>');
    if (job?.trim()) return tr('Dieser Beruf bringt keinen Vorteil – und keinen Nachteil.', 'This job brings no advantage – and no disadvantage.');
    return tr('Viele Berufe helfen dem Verein, zum Beispiel Ergotherapeut, Sozialarbeiter oder Elektriker.', 'Many jobs help the club, for example occupational therapist, social worker or electrician.');
  }

  onClick(e) {
    const t = e.target.closest('[data-action]');
    if (!t) return;
    const { action, value } = t.dataset;
    const d = this.data;
    if (action === 'startMode') {
      d.mode = value;
      d.age = Math.max(d.mode === 'player' ? 18 : 25, Math.min(d.mode === 'player' ? 55 : 70, d.age)); // Spielertrainer 18–55, Trainer und Präsident 25–70
    } else if (action === 'style') d.style = value;
    else if (action === 'relation') d.relation = value;
    else if (action === 'careerLevel') d.difficulty = value;
    else if (action === 'skin') d.look.skin = Number(value);
    else if (action === 'hair') d.look.hair = Number(value);
    else if (action === 'bald') (d.look.bald = !d.look.bald), (d.look.halbglatze = false);
    else if (action === 'halbglatze') (d.look.halbglatze = !d.look.halbglatze), (d.look.bald = false);
    else if (action === 'hairstyle') (d.look.style = value), (d.look.bald = false), (d.look.halbglatze = false);
    else if (action === 'height') d.look.height = Number(value);
    else if (action === 'build') d.look.belly = Number(value);
    else if (action === 'boots') d.look.boots = value;
    else if (action === 'beard') d.look.beard = !d.look.beard;
    else if (action === 'addChild' && d.children.length < 3) d.children.push({ name: '', age: 6, sex: 'm' });
    else if (action === 'removeChild') d.children.splice(Number(value), 1);
    else if (action === 'childSex') {
      const [i, sex] = value.split(':');
      d.children[Number(i)].sex = sex;
    } else if (action === 'cancel') return this.onCancel?.();
    else if (action === 'done') return this.submit();
    this.render();
  }

  submit() {
    const d = this.data;
    d.first = plain(d.first.trim());
    d.last = plain(d.last.trim());
    if (!d.first || !d.last) {
      this.error = tr('Vor- und Nachname fehlen noch.', 'First and last name are still missing.');
      return this.render();
    }
    d.children.forEach((k, i) => (k.name = plain(k.name.trim()) || `${tr('Kind', 'Child')} ${i + 1}`));
    this.onDone?.({ ...structuredClone(d), profession: jobKey(plain(d.profession)) });
  }

  render() {
    const d = this.data;
    const styles = Object.entries(STYLES)
      .map(([id, st]) => `<button type="button" class="style ${d.style === id ? 'on' : ''}" data-action="style" data-value="${id}"><b>${st.name}</b><small>${POSITIONS[st.role]}</small><span>${st.desc}</span></button>`)
      .join('');
    const relations = Object.entries(RELATIONS)
      .map(([id, label]) => `<button type="button" class="${d.relation === id ? 'active' : ''}" data-action="relation" data-value="${id}">${label}</button>`)
      .join('');
    const swatch = (action, colors, current) =>
      colors.map((col) => `<button type="button" class="swatch ${current === col ? 'on' : ''}" style="background:${hex(col)}" data-action="${action}" data-value="${col}" aria-label="${tr('Farbe', 'Colour')}"></button>`).join('');
    const only = d.mode !== 'player';
    const pres = d.mode === 'president';
    const modes = `<div class="styles modes" role="group" aria-label="${tr('Startmodus', 'Start mode')}">
        <button type="button" class="style ${!only ? 'on' : ''}" data-action="startMode" data-value="player" aria-pressed="${!only}"><b>${tr('Spielertrainer', 'Player-manager')}</b><span>${tr('Du stehst selbst im Kader (von der KI gesteuert) – mit Karriereende, Kindern und Nachfolge.', 'You are in the squad yourself (AI-controlled) – with career end, children and succession.')}</span></button>
        <button type="button" class="style ${only && !pres ? 'on' : ''}" data-action="startMode" data-value="coachOnly" aria-pressed="${only && !pres}"><b>${tr('Nur Trainer', 'Manager only')}</b><span>${tr('Du stehst nur an der Seitenlinie. Keine eigene Spielerfigur im Kader, keine Einsätze.', 'You only stand on the touchline. No player figure of your own in the squad, no appearances.')}</span></button>
        ${this.successor ? '' : `<button type="button" class="style ${pres ? 'on' : ''}" data-action="startMode" data-value="president" aria-pressed="${pres}"><b>${tr('Präsident', 'President')}</b><span>${tr('Du entscheidest über Geld, Ausbau, Sponsoren und Saisonziele und stellst den Trainer ein. Aufstellung und Taktik macht er, du schaust von der Tribüne zu.', 'You decide on money, expansion, sponsors and season targets and hire the manager. He picks the team and the tactics, you watch from the stand.')}</span></button>`}
      </div>`;
    const children = d.children
      .map(
        (k, i) => `<div class="child-row">
          <input id="cc-child-${i}-name" data-field="child-${i}-name" value="${esc(k.name)}" placeholder="${tr('Name', 'Name')}" aria-label="${tr('Name des Kindes', 'Child’s name')}" maxlength="14">
          <label>${tr('Alter', 'Age')} <input id="cc-child-${i}-age" type="number" min="0" max="25" data-field="child-${i}-age" value="${k.age}"></label>
          <button type="button" class="${k.sex === 'm' ? 'active' : ''}" data-action="childSex" data-value="${i}:m">${tr('Sohn', 'Son')}</button>
          <button type="button" class="${k.sex === 'w' ? 'active' : ''}" data-action="childSex" data-value="${i}:w">${tr('Tochter', 'Daughter')}</button>
          <button type="button" class="tiny" data-action="removeChild" data-value="${i}" aria-label="${tr('Kind entfernen', 'Remove child')}">×</button>
        </div>`,
      )
      .join('');
    // Neuzeichnen ersetzt alles – Scrollposition merken, sonst springt jede Farbwahl nach oben.
    const panel = this.root.querySelector('.club-panel');
    const keep = [this.root.scrollTop, panel?.scrollTop ?? 0, document.scrollingElement?.scrollTop ?? 0];
    this.root.innerHTML = `
      <div class="club-panel creator">
        <h2>${this.office ? tr('Neu an der Spitze', 'The new president') : this.successor ? tr('Der neue Trainer', 'The new manager') : pres ? tr('Dein Präsident', 'Your president') : only ? tr('Dein Trainer', 'Your manager') : tr('Dein Spielertrainer', 'Your player-manager')}</h2>
        <p class="lead">${this.office ? tr(`Eine neue Ära beim ${this.successor}. Der Trainer bleibt, das Präsidium bekommt ein neues Gesicht.`, `A new era at ${this.successor}. The manager stays, there is a new face in the president's office.`) : this.successor ? (only ? tr(`Eine neue Ära beim ${this.successor}. Der Neue steht nur an der Seitenlinie.`, `A new era at ${this.successor}. The new manager stays on the touchline.`) : tr(`Eine neue Ära beim ${this.successor}. Bis 45 spielt der Neue selbst mit.`, `A new era at ${this.successor}. Up to 45, the new manager plays too.`)) : pres ? tr('Du führst einen Freizeitverein vom Präsidium aus. Name, Trikot und Wappen legst du gleich danach fest, dann stellst du den ersten Trainer ein.', 'You run a recreational club from the president\'s office. You choose the name, kit and crest right after this, then you hire the first manager.') : only ? tr('Du trainierst einen Freizeitverein von der Seitenlinie – ohne selbst zu spielen. Name, Trikot und Wappen des Vereins legst du gleich danach fest.', 'You manage a recreational club from the touchline – without playing yourself. You choose the club name, kit and crest right after this.') : tr('Du trainierst einen Freizeitverein – und stehst selbst mit auf dem Platz. Name, Trikot und Wappen des Vereins legst du gleich danach fest.', 'You manage a recreational club – and play in the team yourself. You choose the club name, kit and crest right after this.')}</p>
        ${this.office ? '' : `<h4>${tr('Wie willst du starten?', 'How do you want to start?')}</h4>
        ${modes}`}
        ${this.successor ? '' : `<h4>${tr('Schwierigkeit', 'Difficulty')} <small>– ${tr('später unter Verein → Du umstellbar', 'can be changed later under Club → Me')}</small></h4>
        <div class="styles modes diff-choice" role="group" aria-label="${tr('Schwierigkeit', 'Difficulty')}">${DIFFICULTIES.map((id) => `<button type="button" class="style ${d.difficulty === id ? 'on' : ''}" data-action="careerLevel" data-value="${id}" aria-pressed="${d.difficulty === id}" data-testid="diff-${id}"><b>${difficultyName(id)}</b><span>${difficultyDesc(id)}</span></button>`).join('')}</div>`}
        <div class="creator-grid">
          <section>
            <div class="row">
              <label>${tr('Vorname', 'First name')} <input id="cc-first" data-field="first" value="${esc(d.first)}" maxlength="16" autocomplete="off"></label>
              <label>${tr('Nachname', 'Last name')} <input id="cc-last" data-field="last" value="${esc(d.last)}" maxlength="20" autocomplete="off"></label>
            </div>
            <div class="row">
              <label>${tr('Alter', 'Age')} <input id="cc-age" type="number" min="${only ? 25 : 18}" max="${only ? 70 : 55}" data-field="age" value="${d.age}"></label>
              <label>${tr('Beruf', 'Job')} <input id="cc-job" data-field="profession" value="${esc(d.profession)}" list="cc-jobs" maxlength="28" placeholder="${tr('z. B. Elektriker', 'e.g. electrician')}"></label>
              <datalist id="cc-jobs">${JOBS.map((j) => `<option value="${esc(jobName(j))}">`).join('')}</datalist>
            </div>
            <p class="hint" id="cc-job-info" aria-live="polite">${this.jobInfo()}</p>
            <h4>${tr('Beziehung', 'Relationship')}</h4>
            <div class="choice">${relations}</div>
            <h4>${tr('Kinder <small>– Söhne kommen mit 16 in die A-Jugend, Töchter ins Frauenteam</small>', 'Children <small>– sons join the U19s at 16, daughters the women\'s team</small>')}</h4>
            ${children || `<p class="empty">${tr('Keine Kinder.', 'No children.')}</p>`}
            ${d.children.length < 3 ? `<button type="button" data-action="addChild">${tr('+ Kind', '+ Child')}</button>` : ''}
            <h4>${tr('Aussehen', 'Appearance')}</h4>
            <div class="swatch-row"><span>${tr('Haut', 'Skin')}</span>${swatch('skin', SKIN_TONES, d.look.skin)}</div>
            <div class="swatch-row"><span>${tr('Haare', 'Hair')}</span>${swatch('hair', HAIR_COLORS, d.look.hair)}</div>
            <div class="choice">
              <button type="button" class="${d.look.bald ? 'active' : ''}" data-action="bald">${tr('Glatze', 'Bald')}</button>
              <button type="button" class="${d.look.halbglatze ? 'active' : ''}" data-action="halbglatze">${tr('Halbglatze', 'Receding')}</button>
              <button type="button" class="${d.look.beard ? 'active' : ''}" data-action="beard">${tr('Bart', 'Beard')}</button>
            </div>
            <div class="swatch-row"><span>${tr('Frisur', 'Hairstyle')}</span></div>
            <div class="choice hairstyles">${Object.entries(HAIRSTYLES).map(([id, label]) => `<button type="button" class="${!d.look.bald && !d.look.halbglatze && d.look.style === id ? 'active' : ''}" data-action="hairstyle" data-value="${id}">${label}</button>`).join('')}</div>
            <div class="swatch-row"><span>${tr('Größe', 'Height')}</span></div>
            <div class="choice">${HEIGHTS.map(([v, label]) => `<button type="button" class="${d.look.height === v ? 'active' : ''}" data-action="height" data-value="${v}">${label}</button>`).join('')}</div>
            <div class="swatch-row"><span>${tr('Statur', 'Build')}</span></div>
            <div class="choice">${BUILDS.map(([v, label]) => `<button type="button" class="${d.look.belly === v ? 'active' : ''}" data-action="build" data-value="${v}">${label}</button>`).join('')}</div>
            <div class="swatch-row"><span>${tr('Schuhe', 'Boots')}</span></div>
            <div class="choice hairstyles">${Object.entries(BOOTS).map(([id, label]) => `<button type="button" class="${d.look.boots === id ? 'active' : ''}" data-action="boots" data-value="${id}">${label}</button>`).join('')}</div>
          </section>
          <section>
            ${only ? '' : `<h4>${tr('Spielertyp', 'Player type')}</h4><div class="styles">${styles}</div>`}
            <div class="preview"></div>
          </section>
        </div>
        ${this.error ? `<p class="warn">${this.error}</p>` : ''}
        <div class="actions">
          <button type="button" data-action="cancel">${tr('Zurück', 'Back')}</button>
          <button type="button" class="primary" data-action="done">${this.successor ? tr('Amt übernehmen', 'Take charge') : tr('Karriere starten', 'Start career')}</button>
        </div>
      </div>`;
    this.root.scrollTop = keep[0];
    const fresh = this.root.querySelector('.club-panel');
    if (fresh) fresh.scrollTop = keep[1];
    if (document.scrollingElement && keep[2]) document.scrollingElement.scrollTop = keep[2];
    this.renderPreview();
  }

  renderPreview() {
    const el = this.root.querySelector('.preview');
    if (!el) return;
    const d = this.data;
    // Figur wie im Spiel (render/figurePreview.js); ohne WebGL nur das Porträt.
    const fig = figurePreviewURL(d.look, PREVIEW_KIT);
    const figure = fig ? `<img class="cc-figure" src="${fig}" width="120" height="180" alt="${tr('Vorschau deiner Figur', 'Preview of your figure')}">` : '';
    if (d.mode !== 'player') {
      const pres = d.mode === 'president';
      el.innerHTML = `${figure}<div class="portrait-row">${portraitSVG(d.look, { size: 72, label: pres ? tr('Dein Präsident', 'Your president') : tr('Dein Trainer', 'Your manager') })}<div><p><b>${esc(`${d.first || tr('Du', 'You')} ${d.last}`.trim())}</b> · ${d.age}${tr(' J.', ' yrs')}</p><p class="empty">${pres ? tr('Als Präsident zählt kein Spielerwert – nur wie du aussiehst und wen du als Trainer holst.', 'As a president there is no player rating – only how you look and who you hire as manager.') : tr('Als Trainer zählt kein Spielerwert – nur wie du aussiehst und wen du an der Linie spielen lässt.', 'As a manager there is no player rating – only how you look and who you let play.')}</p></div></div>`;
      return;
    }
    const p = createCoachPlayer({ ...d, first: d.first || tr('Du', 'You'), last: d.last }, this.seed);
    const attrs = Object.entries(ATTR_LABELS)
      .filter(([k]) => p.position === 'gk' || k !== 'keeping')
      .map(([k, label]) => `<div class="me-bar"><span>${label}</span><i style="--v:${Math.round(p.attrs[k] * 100)}%"></i><small>${Math.round(p.attrs[k] * 100)}</small></div>`)
      .join('');
    const trait = p.traits[0] ? `<p>${tr('Besonderheit', 'Special trait')}: <b>${TRAITS[p.traits[0]].name}</b> <small>– ${TRAITS[p.traits[0]].desc}</small></p>` : '';
    el.innerHTML = `${figure}<p><b>${esc(p.name)}</b> · ${p.age}${tr(' J.', ' yrs')} · ${POSITIONS[p.position]} · ${tr('Stärke', 'Rating')} <b>${p.rating}</b></p>${trait}<div class="me-bars">${attrs}</div>`;
  }
}
