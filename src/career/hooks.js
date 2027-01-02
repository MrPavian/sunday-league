// Einhängepunkte für neue Funktionsmodule (Alte Herren, Transfermarkt …): Ein Modul trägt sich in FEATURES ein und
// liefert, was es braucht – create, migrate, startWeek, finishRound, nextSeason(career, summary) –, statt career.js an
// vier Stellen zu ändern. Die Hooks laufen nach allem Bestehenden, in der Reihenfolge der Liste (neue Einträge hinten).
// Ältere Module (Fest, Tim, Platz …) hängen noch direkt in career.js; deren Reihenfolge bestimmt den Zufall und bleibt.
// Einträge als Namensraum-Import (`import * as x from './x.js'`), damit Kreisimporte mit career.js unschädlich sind.
import * as transfers from './transfers.js'; // Transfermarkt
import * as oldboys from './oldboys.js'; // Alte Herren
import * as women from './women.js'; // Frauenteam
import * as scouting from './scouting.js'; // Scouting
import * as teamtraining from './teamtraining.js'; // Trainingsplan
import * as turnout from './turnout.js'; // Trainingsbeteiligung
import * as playidea from './playidea.js'; // eingespielte Spielidee
import * as friendlies from './friendlies.js'; // Testspiele vor der Saison
import * as camps from './camps.js'; // Trainingslager und Werbereise (nach den Testspielen)
import * as referees from './referees.js'; // Schiedsrichter mit Gesicht
import * as rivals from './rivals.js'; // Rivalitäten
import * as chatlife from './chatlife.js'; // Chat-Leben
import * as coachload from './coachload.js'; // roter Bereich der Trainer-Balken
import * as bonuses from './bonuses.js'; // verdeckte Boni: Weltklasse, Führungsspieler, Star der Liga
import * as contracts from './contracts.js'; // Spielerverträge in den Profiligen
import * as pressure from './pressure.js'; // Vorstand und Erfolgsdruck
import * as nationalteams from './nationalteams.js'; // Turniere der Nationalteams (vor dem Vereinswechsel: erst abrechnen)
import * as clubchange from './clubchange.js';
import * as tickets from './tickets.js'; // Dauerkarten zur neuen Saison (nach dem Vereinswechsel) // Sommerwechsel in eine andere Liga
import * as coachrival from './coachrival.js'; // Trainer-Rivale (nach dem Vereinswechsel: Die neue Liga steht)
import * as numbers from './numbers.js'; // feste Rückennummern
import * as goalofmonth from './goalofmonth.js'; // Tor des Monats im Kreisblatt
import * as sponsormeet from './sponsormeet.js'; // Termine mit Sponsoren
import * as desk from './desk.js'; // Schreibtisch des Präsidenten
import * as clubbudget from './clubbudget.js'; // Haushaltsplan
import * as books from './books.js'; // Jahresrechnung
import * as members from './members.js'; // Mitglieder kommen und gehen (nach Vorstand und Vereinswechsel)
import * as wear from './wear.js'; // Zustand der Gebäude
import * as balance from './balance.js'; // Bilanz der Amtszeit (nach Kasse und Gebäuden)
import * as coachtalk from './coachtalk.js'; // Gespräch mit dem Trainer
import * as assembly from './assembly.js'; // Mitgliederversammlung
import * as stand from './stand.js'; // Gäste auf der Tribüne
import * as councils from './councils.js'; // feste Runden des Präsidenten
import * as pressroom from './pressroom.js'; // Presserunden des Präsidenten
import * as futureplan from './futureplan.js'; // Zukunftsplan
import * as experts from './experts.js'; // Beraterteam
import * as cabinet from './cabinet.js'; // Präsidium mit Gesichtern (nach dem Schreibtisch)
import * as standing from './standing.js'; // Ruf des Präsidenten (nach Versammlung, Runden und Zukunftsplan)
import * as election from './election.js'; // Wahlen (nach Versammlung, Präsidium und Ruf)
import * as investor from './investor.js'; // Retortenclub (nach dem Vereinswechsel: Die neue Liga steht)
export const FEATURES = [transfers, oldboys, women, scouting, teamtraining, referees, rivals, chatlife, coachload, bonuses, contracts, pressure, nationalteams, clubchange, tickets, coachrival, numbers, goalofmonth, investor, sponsormeet, assembly, desk, clubbudget, books, members, wear, balance, coachtalk, stand, councils, pressroom, futureplan, experts, cabinet, standing, election, playidea, friendlies, camps, turnout];

export function runHooks(name, career, ...args) {
  for (const f of FEATURES) f[name]?.(career, ...args);
}
