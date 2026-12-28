// Frauenvornamen nach Geburtsjahrgang (Frauenteam, women.js): die 20 häufigsten ersten Vornamen der Mädchen je Jahrgang,
// Rangliste von Knud Bielefeld (keine amtliche Statistik; Auswertung von Geburtsmeldungen), abgerufen 2026-10-29:
// https://www.beliebte-vornamen.de/jahrgang/j1985 (…/j1990, j1995, j2000, j2005, j2010).
// Gewählt wird die Liste des nächstgelegenen Jahrgangs; Englisch nimmt die englische Liste (origins.js girlName).
export const GIRLS_BY_YEAR = {
  1985: ['Julia', 'Stefanie', 'Jennifer', 'Katharina', 'Sarah', 'Anna', 'Sandra', 'Katrin', 'Nadine', 'Franziska', 'Christina', 'Claudia', 'Jessica', 'Nina', 'Annika', 'Melanie', 'Carolin', 'Daniela', 'Christin', 'Nicole'],
  1990: ['Julia', 'Sarah', 'Jennifer', 'Katharina', 'Lisa', 'Christina', 'Jessica', 'Anna', 'Laura', 'Melanie', 'Sabrina', 'Vanessa', 'Nadine', 'Janina', 'Sandra', 'Annika', 'Nina', 'Stefanie', 'Franziska', 'Jana'],
  1995: ['Laura', 'Anna', 'Sarah', 'Julia', 'Lisa', 'Lena', 'Katharina', 'Jana', 'Annika', 'Jennifer', 'Alina', 'Jessica', 'Marie', 'Sophie', 'Vanessa', 'Nina', 'Jasmin', 'Michelle', 'Luisa', 'Kim'],
  2000: ['Anna', 'Lea', 'Sarah', 'Hannah', 'Michelle', 'Laura', 'Lisa', 'Lara', 'Lena', 'Julia', 'Johanna', 'Marie', 'Leonie', 'Annika', 'Katharina', 'Sophie', 'Antonia', 'Emily', 'Alina', 'Melina'],
  2005: ['Leonie', 'Hannah', 'Anna', 'Lea', 'Lena', 'Laura', 'Emily', 'Lara', 'Sophie', 'Marie', 'Julia', 'Sarah', 'Lilly', 'Emma', 'Lina', 'Johanna', 'Nele', 'Alina', 'Luisa', 'Sophia'],
  2010: ['Mia', 'Hannah', 'Lena', 'Lea', 'Emma', 'Anna', 'Leonie', 'Lilly', 'Emily', 'Lina', 'Laura', 'Marie', 'Sarah', 'Sophia', 'Lara', 'Sophie', 'Maja', 'Amelie', 'Luisa', 'Johanna'],
};
const YEARS = Object.keys(GIRLS_BY_YEAR).map(Number);
export const girlsOfYear = (year) => GIRLS_BY_YEAR[YEARS.reduce((best, y) => (Math.abs(y - year) < Math.abs(best - year) ? y : best), YEARS[0])];

// Dieselbe Quelle für ältere Jahrgänge (abgerufen 2026-12-28: …/jahrgang/j1940, j1945, j1950, j1955, j1960): die gute Seele am Zaun
// (farewell.js). Eigene Liste, damit die Namen im Frauenteam bleiben, wie sie sind.
const ELDERLY = {
  1940: ['Karin', 'Ingrid', 'Helga', 'Renate', 'Elke', 'Ursula', 'Erika', 'Christa', 'Gisela', 'Monika', 'Hannelore', 'Inge', 'Christel', 'Rosemarie', 'Ingeborg', 'Brigitte', 'Bärbel', 'Waltraud', 'Jutta', 'Ute'],
  1945: ['Renate', 'Monika', 'Karin', 'Ursula', 'Brigitte', 'Ingrid', 'Elke', 'Bärbel', 'Christa', 'Helga', 'Gisela', 'Hannelore', 'Jutta', 'Barbara', 'Heike', 'Christel', 'Erika', 'Marion', 'Angelika', 'Anke'],
  1950: ['Brigitte', 'Renate', 'Karin', 'Angelika', 'Monika', 'Ursula', 'Ingrid', 'Marion', 'Barbara', 'Gisela', 'Helga', 'Jutta', 'Hannelore', 'Gabriele', 'Birgit', 'Christa', 'Marianne', 'Bärbel', 'Maria', 'Elke'],
  1955: ['Angelika', 'Monika', 'Birgit', 'Petra', 'Sabine', 'Brigitte', 'Gabriele', 'Karin', 'Susanne', 'Ute', 'Barbara', 'Renate', 'Maria', 'Jutta', 'Ulrike', 'Cornelia', 'Ursula', 'Ingrid', 'Marion', 'Silvia'],
  1960: ['Sabine', 'Susanne', 'Petra', 'Birgit', 'Gabriele', 'Andrea', 'Martina', 'Ute', 'Heike', 'Angelika', 'Bettina', 'Karin', 'Angela', 'Monika', 'Christine', 'Cornelia', 'Brigitte', 'Marina', 'Silvia', 'Barbara'],
};
export const elderlyOfYear = (year) => ELDERLY[Math.min(1960, Math.max(1940, Math.round(year / 5) * 5))];
