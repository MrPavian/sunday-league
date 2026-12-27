// pruef.mjs: Prüffunktion aus seiten.mjs für beliebige Bildschirme (wurzel = Auswahl des Bereichs).
export const pruef = ([lang, wurzel]) => {
  const club = document.querySelector(wurzel), t = club.innerText, zeilen = [...new Set(t.split('\n').map((s) => s.trim()).filter(Boolean))], out = {};
  out.kaputt = zeilen.filter((z) => /undefined|NaN|\[object|\bnull\b|Infinity|\$\{/.test(z)).slice(0, 5);
  const de = /\b(der|die|das|und|ist|nicht|für|eine?r?|von|auf|noch|wird|sind|mit dem|euch|kein|heute|Woche|Spieler|Verein)\b/, en = /\b(the|and|with|your|you|are|week|player|for)\b/;
  out.sprache = zeilen.filter((z) => (lang === 'en' ? de : en).test(z)).slice(0, 12);
  out.ab = [];
  for (const el of club.querySelectorAll('*')) {
    if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) || !el.offsetParent) continue;
    const s = getComputedStyle(el); if (s.overflowX === 'visible' && s.overflowY === 'visible') continue; if (/(auto|scroll)/.test(s.overflowX + s.overflowY)) continue;
    if (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 3) out.ab.push(`${(el.className?.baseVal ?? el.className) || el.tagName}: „${el.textContent.trim().slice(0, 50)}“ ${el.scrollWidth}x${el.scrollHeight} in ${el.clientWidth}x${el.clientHeight}`);
  }
  out.ab = [...new Set(out.ab)].slice(0, 8);
  // Text ragt aus dem Kasten seines Knopfs/seiner Karte heraus
  out.raus = [...club.querySelectorAll('button, .m-card, .ui-chip, .chip, .badge')].filter((b) => b.offsetParent).filter((b) => { const r = b.getBoundingClientRect(), g = document.createRange(); g.selectNodeContents(b); const q = g.getBoundingClientRect(); return r.width > 0 && q.width > 0 && (q.right > r.right + 3 || q.left < r.left - 3) && getComputedStyle(b).overflowX === 'visible'; }).map((b) => `${b.className} „${b.textContent.trim().slice(0, 40)}“`).slice(0, 6);
  return out;
};
