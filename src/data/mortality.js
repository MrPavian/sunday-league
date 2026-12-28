// Sterberaten nach Alter und Geschlecht: Statistisches Bundesamt, Sterbetafel 2022/2024, Deutschland, einjährige
// Sterbewahrscheinlichkeit q(x) je 100 000 Menschen im Alter 18 bis 100 (abgerufen 2026-12-28):
// https://www.lifetable.de/File/GetDocument/data%5CDEU%5CDEU000020222024CU1.pdf
// Die Zahlen gelten unverändert für jedes Alter (Nutzerentscheid 2026-12-28): Niemand wird bei der Auslosung bevorzugt.
const FROM = 18;
const MEN = [
  38, 46, 46, 44, 45, 45, 42, 45, 48, 49, 47, 50, 53, 54, 62, 65, 78, 81, 91, 101, 105, 123, 131, 136, 158, 167, 183, 194, 219, 241, 263, 285, 330, 358, 405, 435, 478, 537, 595, 666, 745, 825,
  927, 1023, 1143, 1271, 1422, 1543, 1680, 1850, 2000, 2182, 2332, 2568, 2757, 3020, 3259, 3626, 3872, 4248, 4641, 5217, 5811, 6355, 7092, 7878, 8951, 9995, 11376, 13053, 14740, 16793, 18727,
  21101, 23758, 25980, 28369, 30698, 33622, 36315, 38767, 39954, 42042,
];
const WOMEN = [
  19, 20, 19, 21, 19, 16, 20, 18, 20, 21, 23, 24, 25, 29, 34, 34, 40, 46, 47, 52, 62, 68, 68, 79, 82, 93, 99, 105, 119, 136, 148, 164, 185, 200, 217, 240, 270, 295, 327, 364, 397, 443, 501, 553,
  612, 678, 764, 829, 930, 1000, 1092, 1202, 1306, 1437, 1590, 1740, 1904, 2164, 2375, 2688, 2966, 3348, 3774, 4183, 4796, 5347, 6201, 7156, 8317, 9749, 11205, 12812, 14688, 16817, 19055, 21260,
  23609, 26132, 28572, 31111, 33983, 35873, 37226,
];

// Wahrscheinlichkeit, in diesem Lebensjahr zu sterben (0–1). Unter 18 immer 0: Kinder und Jugendliche sind ausgenommen
// (Nutzerentscheid 2026-12-27). Über 100 gilt der letzte Wert der Tafel.
export function deathRate(age, female = false) {
  if (!(age >= FROM)) return 0;
  const list = female ? WOMEN : MEN;
  return list[Math.min(list.length - 1, Math.floor(age) - FROM)] / 100000;
}
