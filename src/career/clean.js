// Namen und Texte ungefährlich machen (technische Prüfung SEC-01): Die Oberfläche setzt Texte aus dem Spielstand als HTML ein. Statt an
// Hunderten Ausgabestellen wird deshalb an den zwei Eingängen gefiltert – beim Eintippen und beim Laden oder Einlesen eines Spielstands.
// Die Ersatzzeichen sehen fast gleich aus.
export const plain = (s) => String(s ?? '').replace(/</g, '‹').replace(/>/g, '›').replace(/"/g, '”');

// Im Gruppenchat steht absichtlich Fettschrift (career/tiger.js); alles andere mit „<“ ist kein Text des Spiels. Ein gerades
// Anführungszeichen kann nur zusammen mit „=“ etwas in ein Attribut schmuggeln; englische Texte benutzen es sonst ganz normal.
const safeText = (s) => {
  const t = s.includes('<') ? s.replace(/<(?!\/?b>)/g, '‹') : s;
  return t.includes('"') && t.includes('=') ? t.replace(/"/g, '”') : t;
};

// Alle Texte eines geladenen Spielstands, an Ort und Stelle.
export function cleanTexts(o) {
  for (const k of Object.keys(o)) {
    const v = o[k];
    if (typeof v === 'string') {
      const t = safeText(v);
      if (t !== v) o[k] = t;
    } else if (v && typeof v === 'object') cleanTexts(v);
  }
  return o;
}
