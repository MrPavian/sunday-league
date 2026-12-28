// Jede Großbuchstaben-Konstante (Schalter wie MOTION, Tabellen) muss dort importiert oder angelegt sein, wo sie benutzt wird.
// Anlass: main.js benutzte MOTION ohne Import; das Spiel blieb beim ersten Zuruf stehen, und kein Test führt main.js aus.
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const files = readdirSync('src', { recursive: true }).map((f) => `src/${f}`.replaceAll('\\', '/')).filter((f) => f.endsWith('.js'));
// Kommentare und Texte weg; Einsätze in `…${NAME}…` bleiben stehen.
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"/g, "''").replace(/(^|[^:\\])\/\/.*$/gm, '$1');
const missing = (code, names) => names.filter((n) => new RegExp(`(?<![.\\w$'-])${n}\\s*[.[(]`).test(code) && !new RegExp(`import[^;]*\\b${n}\\b[^;]*from|(?:const|let|var|function|class)\\s+(?:[^;=]*[,{\\s])?${n}\\b|,\\s*${n}\\s*=`).test(code));

describe('Importe', () => {
  const code = new Map(files.map((f) => [f, strip(readFileSync(f, 'utf8'))]));
  const names = [...new Set([...code.values()].flatMap((c) => [...c.matchAll(/export const ([A-Z][A-Z0-9_]{2,})\b/g)].map((m) => m[1])))];

  it('findet einen fehlenden Import', () => {
    expect(missing('if (call) a(), MOTION.talk && b();', ['MOTION'])).toEqual(['MOTION']);
    expect(missing("import { MOTION } from ''; MOTION.talk;", ['MOTION'])).toEqual([]);
  });

  it('keine Datei benutzt eine Konstante, die sie nicht kennt', () => {
    expect(names.length).toBeGreaterThan(100);
    expect([...code].flatMap(([f, c]) => missing(c, names).map((n) => `${f}: ${n}`))).toEqual([]);
  });
});
