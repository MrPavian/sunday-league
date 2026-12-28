// Betreuerstab an der Trainerbank (ROADMAP 17): wer neben dem Trainer da ist. Reihenfolge = wer zuerst einen Sitzplatz bekommt.
// Nur Darstellung (render/bench.js); im eigenen Verein sitzt, wer wirklich angestellt ist (career/staff.js benchCrew).
export const CREW_ORDER = ['cotrainer', 'arzt', 'physio', 'masseur', 'torwart', 'athletik', 'zeugwart'];

// Andere Vereine: so viele Leute, wie es in der Liga üblich ist. SPIELWERTE; das bezahlte Trainerteam wie bei uns ab der
// Regionalliga (coachteam.js TEAM_FROM), der Arzt ab der 3. Liga.
const FROM = { masseur: 2, cotrainer: 4, zeugwart: 6, physio: 9, torwart: 9, athletik: 9, arzt: 10 };
export const crewAt = (level) => CREW_ORDER.filter((role) => level >= FROM[role]).map((role) => ({ role }));

// Spiele ohne Karriere (Testspiel, Kulisse): Liga aus der Platzgröße geschätzt.
const LEVEL_OF = { 5: 2, 7: 4, 9: 6, 11: 9 };
export const crewsOf = (match) => match?.benchCrew ?? [0, 1].map(() => crewAt(LEVEL_OF[match?.pitch?.format] ?? 1));
