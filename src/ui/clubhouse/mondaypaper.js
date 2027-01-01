// Montagsausgabe im Vereinsheim (career/mondaypaper.js): Titelseite mit Schlagzeile, Ergebnissen und Tabelle, dahinter die Seite „Vermischtes“.
import { tr } from '../../core/i18n.js';
import { mediumOf } from '../../career/pressroom.js';
import { esc } from '../ds.js';

const section = (title, body, id) => (body ? `<section${id ? ` data-testid="${id}"` : ''}><h4>${title}</h4>${body}</section>` : '');
const list = (items) => (items.length ? `<ul class="plain">${items.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : '');
const game = (g) => tr(`${g.home} (${g.places[0]}.) gegen ${g.away} (${g.places[1]}.)`, `${g.home} (no. ${g.places[0]}) v ${g.away} (no. ${g.places[1]})`);

// p – Ausgabe aus mondayPaper, page – 'front' oder 'back', sheet – Ergebnisse und Tabelle (home.js)
export function paperHtml(p, page = 'front', sheet) {
  const tab = (id, text) => `<button type="button" class="news-tab" data-action="paperPage" data-value="${id}" aria-current="${page === id}">${text}</button>`;
  const tabs = `<nav class="news-tabs" aria-label="${tr('Seiten', 'Pages')}">${tab('front', tr('Titelseite', 'Front page'))}${tab('back', tr('Vermischtes', 'More news'))}</nav>`;
  if (page === 'front') return `${tabs}<div class="lead" data-testid="paper-lead"><h3>${esc(p.title)}</h3><p>${esc(p.text)}</p></div>${sheet}`;
  const next = [p.next.mine, p.next.top].filter(Boolean).map(game);
  return `${tabs}<div class="columns" data-testid="paper-back">
    ${section(tr('Aus der Liga', 'Around the league'), list(p.around))}
    ${section(tr('Nächster Spieltag', 'Next matchday'), list(next))}
    ${p.talk ? section(tr('Der Präsident im Gespräch', 'The president in the press'), `<p><b>${esc(p.talk.text)}</b> <small>(${esc(mediumOf(p.talk.medium).name)})</small></p>`, 'paper-talk') : ''}
    ${section(tr('Aus dem Verein', 'Club news'), list(p.news))}
    ${section(tr('Leserbrief', 'Letter to the editor'), `<p>${tr(`„${esc(p.letter.text)}“`, `"${esc(p.letter.text)}"`)}<br><small>${esc(p.letter.from)}</small></p>`)}
    ${section(tr('Kleinanzeigen', 'Small ads'), list(p.ads))}
  </div>`;
}
