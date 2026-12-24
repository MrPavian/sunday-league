// Grätschen, Stochern, Fouls, Schürfwunden – und wer danach meckert.
import { cap1, contest, vs } from './skill.js';
import { tr } from '../core/i18n.js';
import { clamp, dist2d, len, rotate } from '../core/math.js';
import { hasTrait } from '../data/traits.js';
import { clampPlayer, defTired } from './actions.js';
import { getPlayer } from './players.js';
import { boxOut } from './boxplay.js';
import { landAcro } from './tricks.js';
import { hasProfile } from './profiles.js';
import { judgeDissent } from './referee.js';
import { callFoul, FOUL } from './fouls.js';
import { PINGPONG, STRENGTH_FX, strengthOf } from './strength.js';

const COMPLAINTS = {
  lost: tr(['Foul! Das war doch Foul!', 'Schiri! Ach, gibt ja keinen…', 'Hallo?! Mann gespielt!'], ['Foul! That was a foul!', 'Ref! Oh wait, there isn\'t one…', 'Hello?! You went for the man!']),
  offender: tr(['War doch Ball!', 'Den hab ich gar nicht berührt!', 'Der fällt ja schon beim Hingucken!'], ['I got the ball!', 'I never touched him!', 'He goes down if you look at him!']),
  lostRef: tr(['Schiri, das ist doch Foul!', 'Hast du Tomaten auf den Augen?!', 'Pfeif doch mal!'], ['Ref, that\'s a foul!', 'Are you blind?!', 'Blow your whistle for once!']),
  offenderRef: tr(['Schiri, das war Ball!', 'Was soll das denn?!', 'Der schauspielert doch!'], ['Ref, I got the ball!', 'What was that for?!', 'He\'s diving!']),
};

// Aufstehen in Sekunden: nach der Grätsche und nach dem Liegen (gefoult, umgerannt).
export const GET_UP = { tackle: 0.55, down: 0.6 };

// Balancing-QA V6a (docs/BALANCING-QA-16-V6-TECHNIK.md): Gegen die Grätsche half Technik bisher nicht – traf sie den Ball, war er
// immer weg. Jetzt kann ein Dribbler, der technisch besser ist als der Grätschende, den Ball noch wegziehen und über das Bein springen.
// Chance = k × Vorsprung (Technik gegen Zweikampf, bis 1 und darüber wie beim Stochern), höchstens max. k ist ein Spielwert (Messung).
// Schalter aus = Verhalten wie vorher.
export const SLIDE_DODGE = { on: true, k: 1, max: 0.5 };
export const slideDodge = (p, carrier) => clamp(SLIDE_DODGE.k * (cap1(carrier.attrs.technique) - cap1(p.attrs.tackling)) + contest(carrier.attrs.technique, p.attrs.tackling, SLIDE_DODGE.k), 0, SLIDE_DODGE.max);

// Stochern erobert den Ball (FIS 2.0 Folgeauftrag 2, Nutzerentscheid 2026-12-12, Ziel 45–55 % gewonnene Zweikämpfe). Schalter POKE_KEEP,
// aus = wie vorher. Diagnose (40 Spiele je Format, ausgewogen gegen ausgewogen): Stochern trifft den Ball in 20–34 % der Versuche,
// danach gewinnt die Mannschaft ihn nur in 45–58 % (er springt 3–5 m/s weg, oft zum Gegner) – je Versuch ~15–20 % Ballgewinn.
// Vergleich: Premier League 2025/26 etwa 59 % gewonnene Tackles (FootyMetrics), Bodenzweikämpfe Profis 45–55 %.
// Mit Schalter: getroffener Ball gegen einen Ballführenden wird mit min…max m/s zum Stochernden gezogen (nicht nach vorn durch
// den Gegner). Erste Fassung (nach vorn, 1–2 m/s) gemessen schlechter: Ballgewinn nach Treffer 45–58 % → 26–35 %. Spielwerte.
// lock: so lange (s) kommt der Ballführende danach nicht an den Ball – etwa die Erholzeit des Stochernden (0,28 + 0,25 s); mit
// lock 0 holte er ihn sich in ~50 % gleich zurück (PINGPONG.tackleLock ist 0).
// base: Grundwert der Gewinnchance beim Stochern (bisher 0,32, Spielwert). Gemessen (8 Spiele 7er + Großfeld): 25–27 % der Versuche
// erreichen den Ball nicht, sonst mittlere Gewinnchance 35–38 % – Regler zum stufenweisen Messen (Nutzerentscheid 2026-12-12).
// Stufen (mit DUEL): Grundwert 0,32 → gewonnene Zweikämpfe 33–35 %, 0,45 → 38–40 %, 0,55 → 40–43 % (Ziel 45–55 % knapp verfehlt);
// Ballrückgewinn in allen Stufen gleich. Eingeschaltet mit 0,55 (Nutzerentscheid 2026-12-12).
export const POKE_KEEP = { on: true, min: 1, max: 2, lock: 0.5, base: 0.55 };

export function startTackle(m, p) {
  if (p.state !== 'normal' || p.role === 'gk') return;
  const speed = Math.max(len(p.vel.x, p.vel.z) + 1.5, 6.5);
  p.state = 'tackle';
  p.stateTimer = 0.45;
  p.vel.x = p.facing.x * speed;
  p.vel.z = p.facing.z * speed;
  resetTackle(p);
  p.stamina = Math.max(0, p.stamina - 0.03);
  m.events.push({ type: 'slide', playerId: p.id });
}

// Zweikampf im Stehen: kurzer Ausfallschritt, Fuß dazwischen.
export function startPoke(m, p) {
  if (p.state !== 'normal' || p.role === 'gk') return;
  p.state = 'poke';
  p.stateTimer = 0.28;
  p.vel.x += p.facing.x * 1.5;
  p.vel.z += p.facing.z * 1.5;
  resetTackle(p);
  p.kickAnim = 0.3;
  m.events.push({ type: 'poke', playerId: p.id });
}

function resetTackle(p) {
  p.tackleWon = false;
  p.tackleHits = [];
  p.pending = null;
  p.charging = false;
  p.charge = 0;
}

export function stateMove(m, p, dt) {
  const { pitch, rng } = m;
  const damp = Math.exp(-(p.state === 'tackle' ? pitch.surface.slideDamp : 8) * dt);
  p.vel.x *= damp;
  p.vel.z *= damp;
  clampPlayer(pitch, p, p.pos.x + p.vel.x * dt, p.pos.z + p.vel.z * dt);
  if ((p.stateTimer -= dt) > 0) return;
  if (p.state === 'tackle') {
    p.state = 'recover';
    p.stateTimer = GET_UP.tackle;
    p.recoverFrom = 'tackle'; // für die Aufsteh-Animation
    const risk = pitch.surface.scrapeChance * (hasTrait(p, 'hart_im_nehmen') ? 0.5 : 1);
    if (rng.chance(risk)) injure(m, p);
  } else if (p.state === 'acro') {
    landAcro(m, p);
  } else if (p.state === 'poke') {
    p.state = 'recover';
    p.stateTimer = 0.25;
  } else if (p.state === 'down') {
    // Wer am Boden lag, steht auf (stützt sich hoch) – nicht von jetzt auf gleich.
    p.state = 'recover';
    p.stateTimer = GET_UP.down;
    p.recoverFrom = 'down';
  } else if (p.complainNext) {
    complain(m, p, p.complainNext);
  } else {
    p.state = 'normal';
    p.recoverFrom = null;
  }
}

// Meckerer bleiben kurz stehen und beschweren sich lautstark.
function complain(m, p, kind) {
  p.complainNext = null;
  p.state = 'complain';
  p.stateTimer = 1.3;
  m.events.push({ type: 'complain', playerId: p.id, line: m.rng.pick(COMPLAINTS[m.referee ? `${kind}Ref` : kind] ?? COMPLAINTS[kind]) });
  judgeDissent(m, p);
}

export function injure(m, p) {
  const label = m.pitch.surface.scrapeLabel;
  if (!label) return;
  if (p.injury) p.injury.severity = Math.min(3, p.injury.severity + 1);
  else p.injury = { type: 'scrape', label, severity: 1 };
  m.events.push({ type: 'scrape', playerId: p.id, label });
}

function knockBall(m, p, spread, minSpeed, maxSpeed, back = false) {
  const { ball, rng } = m;
  const face = back ? { x: -p.facing.x, z: -p.facing.z } : p.facing; // back: zu sich heranziehen (POKE_KEEP)
  const dir = rotate(face, rng.gauss() * spread * (1 - cap1(vs(m, p, 'tackling'))));
  const speed = rng.range(minSpeed, maxSpeed);
  ball.vel.x = dir.x * speed;
  ball.vel.y = 0.3;
  ball.vel.z = dir.z * speed;
  // Ping-Pong-Bremse C (pingpong-audit-2026-10.md, Variante „tacklelock“): Wem der Ball weggestochert/-gegrätscht wird, darf
  // ihn PINGPONG.tackleLock lang nicht per Berührung zurückholen. Nur der Verlierer (nicht jeder Gegner in 2,5 m wie im Audit).
  const lost = ball.lastTouch != null ? getPlayer(m, ball.lastTouch) : null;
  if (lost && lost.team !== p.team) lost.kickCooldown = Math.max(lost.kickCooldown, PINGPONG.tackleLock);
  ball.lastTouch = p.id;
  ball.lastAction = 'tackle';
  m.lastTouchTeam = p.team;
}

// Grätsche: Ball zuerst gespielt → sauber, Mann zuerst → Foul.
// Stochern: gewinnt den Ball je nach Zweikampf gegen Technik; wer nur den
// Gegner erwischt, riskiert ein Foul (Tritt, Schubser).
// Returns true when a foul interrupted play.
export function resolveTackles(m) {
  const { ball, rng, pitch } = m;
  for (const p of m.players) {
    const slide = p.state === 'tackle';
    if (!slide && p.state !== 'poke') continue;
    const reach = slide ? 0.95 : 1.0;
    if (!p.tackleWon && !ball.holder && ball.pos.y < 0.6 && dist2d(p.pos, ball.pos) < reach) {
      const opp = ball.lastTouch && getPlayer(m, ball.lastTouch);
      const contested = opp && opp.team !== p.team && dist2d(opp.pos, ball.pos) < 1.0;
      if (slide && SLIDE_DODGE.on && contested && slideDodge(p, opp) > 0 && rng.chance(slideDodge(p, opp))) {
        p.tackleWon = 'missed'; // Dribbler spitzelt den Ball weg und springt drüber: kein Ballgewinn, kein Kontakt
        p.tackleHits.push(opp.id);
      } else if (slide) {
        knockBall(m, p, 0.4, 4, 7);
        boxOut(m, p, 'tackle');
        p.tackleWon = true;
        m.events.push({ type: 'tackle', playerId: p.id });
      } else {
        const win = contested
          ? clamp((POKE_KEEP.on ? POKE_KEEP.base : 0.32) - defTired(p) + 0.45 * cap1(p.attrs.tackling) - 0.35 * cap1(opp.attrs.technique) + contest(p.attrs.tackling, opp.attrs.technique, 0.4) - (hasTrait(opp, 'ballsicher') ? 0.1 : 0) - (opp.shielding ? STRENGTH_FX.pokeShieldBase + STRENGTH_FX.pokeShieldPerStrength * strengthOf(opp) : 0) + STRENGTH_FX.poke * (strengthOf(p) - strengthOf(opp)) + (hasProfile(p, 'kaempfer') ? 0.08 : 0) + (hasProfile(opp, 'nervoes') ? 0.05 : 0), 0.1, 0.9)
          : 0.95;
        p.tackleWon = rng.chance(win) ? true : 'missed';
        if (p.tackleWon === true) {
          if (POKE_KEEP.on && contested) {
            knockBall(m, p, 0.5, POKE_KEEP.min, POKE_KEEP.max, true); // Ball zu sich gezogen statt weggespitzelt
            opp.kickCooldown = Math.max(opp.kickCooldown, POKE_KEEP.lock); // der Gestellte kommt nicht sofort wieder dran
          }
          else knockBall(m, p, 0.5, 3, 5);
          boxOut(m, p, 'tackle'); // im eigenen Strafraum manchmal ins Toraus (boxplay.js)
          m.events.push({ type: 'poke_won', playerId: p.id });
        }
      }
      if (p.tackleWon === true && contested && hasTrait(opp, 'meckerer') && opp.state === 'normal') {
        opp.state = 'recover';
        opp.stateTimer = 0.2;
        opp.complainNext = 'lost';
      }
    }
    for (const o of m.players) {
      if (o.team === p.team || o.state === 'down' || p.tackleHits.includes(o.id)) continue;
      if (dist2d(p.pos, o.pos) > (slide ? 0.7 : 0.6)) continue;
      p.tackleHits.push(o.id);
      let foul;
      if (slide) {
        const fromBehind = o.facing.x * p.facing.x + o.facing.z * p.facing.z > 0.5;
        foul = p.tackleWon !== true || rng.chance(0.12 * (1 - cap1(vs(m, p, 'tackling'))) + (fromBehind ? 0.2 : 0) + (o.shielding ? 0.25 : 0));
        o.state = 'down';
        o.stateTimer = foul ? 1.4 : 0.7;
        o.pending = null;
        o.charging = false;
        o.charge = 0;
        if (!foul && hasTrait(o, 'meckerer')) o.complainNext = 'lost';
        // Wer auf Beton umgesäbelt wird, steht auch nicht unversehrt auf.
        if (foul && rng.chance(pitch.surface.scrapeChance * 0.4)) injure(m, o);
      } else {
        foul = p.tackleWon !== true && rng.chance(0.3);
      }
      if (foul) {
        const fromBehind = o.facing.x * p.facing.x + o.facing.z * p.facing.z > 0.5;
        const res = callFoul(m, p, o, {
          kind: 'tackle',
          slide,
          attempt: true,
          hard: slide && fromBehind,
          sev: slide ? (fromBehind ? 0.35 : 0.12) : 0.03,
          serious: slide && fromBehind ? FOUL.seriousRed : 0, // Grätsche von hinten: grobes Foulspiel
          noAdvantage: true,
        });
        if (res === 'stopped') return true;
        // Nicht gesehen: der Gefoulte liegt trotzdem (siehe oben), das Spiel läuft weiter.
      }
    }
  }
  return false;
}
