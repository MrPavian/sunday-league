// Liveticker: macht aus den Spielereignissen kurze Kommentarzeilen – für simulierte
// Partien, die man nicht selbst spielt. Nutzt einen eigenen Zufall, damit der
// Ticker das Ergebnis nicht verändert.
import { talkLines } from './halftalk.js';
import { MOMENTS } from './touchline.js';
import { hypot } from '../core/math.js';
import { TRICKS } from './tricks.js';
import { MATCH_INJURIES } from './knocks.js';
import { bondOf, isBad, isGood } from './bonds.js';
import { quote, tr } from '../core/i18n.js';
import { extraMinutes, footballMinute, matchMinutes, minute90 } from './minute.js';
import { createRng } from '../core/rng.js';
import { assistantsOn } from './officials.js';
import { attackDir } from './players.js';
import { findAnyPlayer } from './squad.js';

export const tickerMinute = (m, t = m.time) => footballMinute(m, t);
const scoreText = (m) => tr(`${m.score[0]}:${m.score[1]}`, `${m.score[0]}-${m.score[1]}`);
const last = (p) => p.name.split(' ').slice(1).join(' ') || p.name;

const pools = {
  save: tr(
    ['{gk} ist unten und hält.', '{gk} pariert stark!', 'Glanzparade von {gk}!', '{gk} faustet den Ball weg.', '{gk} ist zur Stelle.', '{gk} reißt die Arme hoch – gehalten!', 'Mit der Fußspitze! {gk} lenkt ihn um den Pfosten.', '{gk} bleibt lange stehen und hat ihn.'],
    ['{gk} gets down and saves.', 'Strong save from {gk}!', 'Superb stop by {gk}!', '{gk} punches it clear.', '{gk} is equal to it.', '{gk} throws up an arm – saved!', 'With the toes! {gk} turns it round the post.', '{gk} stays big and keeps it out.'],
  ),
  punch: tr(['{gk} steigt hoch und faustet den Ball weg!', 'Fäuste raus – {gk} klärt im Getümmel.', '{gk} faustet, der Ball fliegt bis zur Mittellinie.', '{gk} faustet beidhändig, die Abwehr atmet durch.', 'Weg mit dem Ding – {gk} boxt ihn raus.'], ['{gk} rises and punches it away!', 'Fists out – {gk} clears in the crowd.', '{gk} punches, the ball flies to halfway.', '{gk} punches with both fists, the defence breathes again.', 'Get rid – {gk} boxes it clear.']),
  high: tr(['{gk} pflückt den Ball aus der Luft.', 'Hoch gesprungen – {gk} hat ihn.', '{gk} holt sich den hohen Ball.', '{gk} kommt raus und fängt die Flanke.', 'Sicher in der Luft: {gk}.'], ['{gk} plucks it out of the air.', 'Up he goes – {gk} has it.', '{gk} claims the high ball.', '{gk} comes off the line and catches the cross.', 'Safe hands in the air: {gk}.']),
  catch: tr(['{gk} fängt sicher.', 'Kein Problem für {gk}.', '{gk} packt zu.', '{gk} nimmt ihn auf und schaut sich um.', 'Gefangen. {gk} lässt sich Zeit.', '{gk} hält fest, als wäre es ein Ei.'], ['{gk} holds on comfortably.', 'No trouble for {gk}.', '{gk} gathers it.', '{gk} gathers and looks up.', 'Caught. {gk} takes their time.', '{gk} holds on as if it were an egg.']),
  wide: tr(['Knapp vorbei!', 'Drüber. Weit drüber.', 'Vorbei – der Ball rollt bis zum Zaun.', 'Das war eher eine Flanke.', 'Am langen Pfosten vorbei.', 'Der Ball landet im Gebüsch hinterm Tor.', 'Zu viel Rücklage – drüber.', 'Abgefälscht und vorbei.'], ['Just wide!', 'Over. Well over.', 'Wide – the ball rolls all the way to the fence.', 'That was more of a cross.', 'Past the far post.', 'The ball ends up in the bushes behind the goal.', 'Leaning back too far – over.', 'Deflected and wide.']),
  block: tr(['Geblockt! {p} wirft sich rein.', '{p} ist dazwischen – der Schuss prallt ab.', 'Hängen geblieben an {p}.', '{p} stellt sich in den Weg. Mutig.'], ['Blocked! {p} throws themselves in the way.', '{p} gets in the way – the shot rebounds.', 'Charged down by {p}.', '{p} stands in the way. Brave.']),
  crowd: tr(['Die Zuschauer am Zaun springen auf.', 'Vom Vereinsheim her hupt jemand.', 'Am Grill wird kurz nicht gewendet – alle schauen hin.', 'Die paar Fans hinterm Tor singen sich warm.'], ['The fans by the fence leap up.', 'Someone honks a horn by the clubhouse.', 'Nobody turns the sausages for a moment – all eyes on the pitch.', 'The handful of fans behind the goal start singing.']),
  bench: tr(['Auf der Bank {team} springen alle auf.', 'Die Bank von {team} stürmt fast aufs Feld.', 'Der Betreuer von {team} wirft die Wasserflasche in die Luft.'], ['The {team} bench are all on their feet.', 'The {team} bench nearly storm the pitch.', 'The {team} physio throws the water bottle in the air.']),
  groan: tr(['Ein Stöhnen geht über den Platz.', 'Auf der Bank schlagen sie die Hände vors Gesicht.', 'So nah dran! Die Zuschauer raufen sich die Haare.'], ['A groan goes round the ground.', 'Hands over faces on the bench.', 'So close! The crowd can\'t believe it.']),
  captain: tr(['{c} klatscht in die Hände: „Weiter, Kopf hoch!"', 'Kapitän {c} sammelt die Mannschaft am Mittelkreis.', '{c} brüllt die Abwehr zusammen.'], ['{c} claps: "Come on, heads up!"', 'Captain {c} gathers the team at the centre circle.', '{c} bellows at the defence.']),
  quiet: tr(
    [
      '{team} schiebt den Ball hinten rum. Vorne wartet man auf Ideen.',
      'Viel Mittelfeld, wenig Strafraum.',
      '{team} hat mehr vom Spiel, aber keinen Plan.',
      'Einer ruft „Hintermann!“ – ein bisschen zu spät.',
      'Ruhige Phase. Am Spielfeldrand wird über Bratwurst diskutiert.',
      '{team} drückt jetzt aufs Tempo.',
      'Zweikampf an der Seitenlinie. Keiner will zurückstecken.',
      'Ein Zuschauer ruft: „Spielt doch mal flach!“',
      'Der Ball ist mehr in der Luft als auf dem Boden.', '{team} sortiert sich neu.', 'Die Ersatzbank zählt die Minuten.', 'Langer Ball, kurzer Applaus.'],
    [
      '{team} knock it around at the back. Up front they are waiting for ideas.',
      'Lots of midfield, not much penalty box.',
      '{team} have more of the ball but no plan.',
      'Someone shouts "Man on!" – a little too late.',
      'A quiet spell. On the touchline they are debating sausages.',
      '{team} are upping the tempo now.',
      'A tussle on the touchline. Nobody wants to back down.',
      'A spectator shouts: "Keep it on the floor!"',
      'The ball spends more time in the air than on the ground.', '{team} are regrouping.', 'The bench is counting the minutes.', 'Long ball, short applause.'],
  ),
};

// Zusatz für den Torjubel (Punkt 34, Anlässe aus career/storylines.js): Was macht dieses Tor besonders? n – Tore des Spielers in diesem Spiel (mit diesem).
// Nur beim ersten Tor im Spiel; leer, wenn nichts. Ohne Zustand, damit Liveticker und Sprecher dasselbe sagen können.
export function goalStoryLine(p, n = 1) {
  const s = p?.story;
  if (!s || n !== 1) return '';
  if (s.debut) return tr(' Tor beim Debüt!', ' A goal on his debut!');
  if (s.dry) return tr(` Endlich! Nach ${s.dry} Spielen ohne Tor.`, ` At last! After ${s.dry} games without a goal.`);
  if (s.goalMark) return tr(` Sein ${s.goalMark}. Tor für den Verein!`, ` His ${s.goalMark}th goal for the club!`);
  if (s.run) return tr(` Die Serie hält: ${s.run + 1} Spiele in Folge mit Tor.`, ` The run goes on: ${s.run + 1} games in a row with a goal.`);
  return '';
}

// Stimmen am Platz und Wetter im Text (ROADMAP 56, Teil 2): Zuschauer und Bank nach Toren (in der Schlussphase immer), der
// Kapitän nach dem Gegentor, ein Stöhnen nach Pfosten und Latte, das Wetter beim Anpfiff. Nur Text, Zufall des Tickers.
export const VOICES = { on: true };
const WEATHER_LINE = {
  rain: ['Es regnet, der Ball springt flach und schnell.', 'It is raining – the ball skids low and quick.'],
  snow: ['Schnee auf dem Platz, die Linien sind kaum zu sehen.', 'Snow on the pitch – the lines are hard to make out.'],
  fog: ['Nebel – vom anderen Tor sieht man nur die Umrisse.', 'Fog – from one goal you can barely see the other.'],
  frost: ['Der Boden ist hart gefroren, jeder Sturz tut weh.', 'The ground is frozen hard – every fall hurts.'],
  leaves: ['Laub auf dem Rasen, der Ball bleibt gern mal liegen.', 'Leaves on the grass – the ball likes to stop dead.'],
};

const DAWDLE = {
  goalkick: [
    ['{p} legt sich den Ball hin. Nein, doch lieber auf die andere Seite.', '{p} hat beim Abstoß plötzlich alle Zeit der Welt.', 'Abstoß {team}. {p} bindet sich erst mal den Schuh.'],
    ['{p} places the ball. No, the other side after all.', '{p} suddenly has all the time in the world over the goal kick.', 'Goal kick {team}. {p} ties a bootlace first.'],
  ],
  throwin: [
    ['{p} trocknet den Ball am Trikot ab. Gründlich.', 'Einwurf {team} – {p} lässt ihn liegen, das soll ein anderer machen.', '{p} sucht beim Einwurf lange nach einer Anspielstation. Von der Bank gegenüber: „Uhr anhalten, Schiri!“'],
    ['{p} dries the ball on his shirt. Thoroughly.', 'Throw-in {team} – {p} leaves it for someone else to take.', '{p} takes an age to find a man with the throw. From the other bench: "Stop the clock, ref!"'],
  ],
};

export function createCommentator(m, seed = 1) {
  const rng = createRng(seed * 7919 + 17);
  const lines = [];
  let pendingShot = null; // { id, team, time, dist, header }
  let lastLine = 0;
  let dawdled = -99;
  let started = false;
  // Nachname – bei Doppelungen im Spiel mit Initiale („J. Wagner").
  const everyone = [...m.players, ...m.bench.flat()];
  const surname = (p) => {
    if (!p) return '?';
    const l = last(p);
    return everyone.some((o) => o !== p && last(o) === l) ? `${p.name[0]}. ${l}` : l;
  };
  const pick = (arr, vars) => arr[rng.int(0, arr.length - 1)].replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
  const who = (id) => findAnyPlayer(m, id);
  const team = (t) => m.teams[t]?.short ?? m.teams[t]?.name ?? '?';
  const add = (text, kind = 'info') => {
    lines.push({ minute: tickerMinute(m), text, kind });
    lastLine = m.time;
  };
  const keeperOf = (t) => m.players.find((p) => p.team === t && p.role === 'gk');

  const shotLine = (s) => {
    const p = who(s.id);
    const name = surname(p);
    if (s.header) return tr(`Kopfball ${name}!`, `Header from ${name}!`);
    if (s.acro === 'fallrueck') return pick(tr(['FALLRÜCKZIEHER von {p}!', '{p} hebt ab – Fallrückzieher!'], ['BICYCLE KICK from {p}!', '{p} takes off – overhead kick!']), { p: name });
    if (s.acro === 'seitfall') return pick(tr(['Seitfallzieher von {p}!', '{p} legt sich quer in die Luft – Seitfallzieher!'], ['Scissor kick from {p}!', '{p} goes horizontal – scissor kick!']), { p: name });
    if (s.dist > 14) return tr(`${name} versucht es aus ${s.dist} Metern …`, `${name} tries his luck from ${s.dist} metres …`);
    return pick(tr(['{p} zieht ab!', 'Schuss von {p}!', '{p} hält einfach drauf!'], ['{p} lets fly!', 'Shot from {p}!', '{p} just hits it!']), { p: name });
  };
  const resolveShot = (outcome, gkId) => {
    const s = pendingShot;
    pendingShot = null;
    if (!s) return;
    const gk = surname(who(gkId) ?? keeperOf(1 - s.team));
    if (outcome === 'punch') add(`${shotLine(s)} ${pick(pools.punch, { gk })}`, 'chance');
    else if (outcome === 'high') add(`${shotLine(s)} ${pick(pools.high, { gk })}`, 'chance');
    else if (outcome === 'save') add(`${shotLine(s)} ${pick(pools.save, { gk })}`, 'chance');
    else if (outcome === 'catch') add(`${shotLine(s)} ${pick(pools.catch, { gk })}`, 'chance');
    else if (outcome === 'block') add(`${shotLine(s)} ${pick(pools.block, { p: surname(who(gkId)) })}`, 'chance');
    else if (outcome === 'post') add(`${shotLine(s)} ${tr('Pfosten!', 'Off the post!')}`, 'chance');
    else if (outcome === 'bar') add(`${shotLine(s)} ${tr('An die Latte!', 'Off the bar!')}`, 'chance');
    if (VOICES.on && (outcome === 'post' || outcome === 'bar') && rng.chance(0.5)) add(pick(pools.groan, {}), 'info');
    else if (outcome === 'wide' && (s.dist < 9 || rng.chance(0.2))) add(`${shotLine(s)} ${pick(pools.wide, {})}`, 'chance');
  };

  let talkShown = false;
  function feed(events) {
    // Halbzeitansprache (halftalk.js, Punkt 37): Wer reagiert wie – zu Beginn der zweiten Halbzeit.
    if (!talkShown && m.talk && m.half === 2 && m.phase === 'play') {
      talkShown = true;
      for (const t of [0, 1]) for (const line of talkLines(m, t)) add(line, 'info');
    }
    if (!started) {
      started = true;
      const where = m.pitch?.name ? tr(` – ${m.pitch.name}`, ` – ${m.pitch.name}`) : '';
      add(tr(`Anpfiff! ${m.teams[0].name} gegen ${m.teams[1].name}${where}.`, `Kick-off! ${m.teams[0].name} v ${m.teams[1].name}${where}.`), 'whistle');
      if (VOICES.on && WEATHER_LINE[m.weather]) add(tr(...WEATHER_LINE[m.weather]), 'info');
      if (m.surprise) add(m.surprise.text, 'info');
      for (const st of m.stories ?? []) add(st.text, 'info'); // Anlässe dieser Partie (career/storylines.js)
    }
    for (const e of events) {
      switch (e.type) {
        case 'shot': {
          resolveShot('wide');
          const p = who(e.playerId);
          const goalX = attackDir(m, p?.team ?? 0) * m.pitch.halfLength;
          const dist = p ? Math.round(hypot(goalX - p.pos.x, p.pos.z)) : 10;
          pendingShot = { id: e.playerId, team: p?.team ?? 0, time: m.time, dist, acro: e.acro };
          break;
        }
        case 'header':
          if (e.onGoal) {
            resolveShot('wide');
            const p = who(e.playerId);
            pendingShot = { id: e.playerId, team: p?.team ?? 0, time: m.time, dist: 6, header: true };
          }
          break;
        case 'save':
        case 'catch':
          if (pendingShot) resolveShot(e.punch ? 'punch' : e.high ? 'high' : e.type, e.playerId);
          break;
        case 'block':
          if (pendingShot) resolveShot('block', e.playerId);
          break;
        case 'post':
        case 'bar':
          if (pendingShot) resolveShot(e.type);
          else add(e.type === 'post' ? tr('Pfosten! Da hat nicht viel gefehlt.', 'Off the post! That was close.') : tr('Latte! Das Gebälk wackelt noch.', 'Off the bar! The woodwork is still shaking.'), 'chance');
          break;
        case 'deflected':
          if (pendingShot) pendingShot.touched = true;
          break;
        case 'goal': {
          const touched = pendingShot?.touched && e.via === 'shoot';
          pendingShot = null;
          const p = who(e.scorerId);
          const a = e.assistId && who(e.assistId);
          const name = surname(p);
          let text;
          if (e.ownGoal) text = tr(`Eigentor! ${name} lenkt den Ball ins eigene Netz. ${scoreText(m)}.`, `Own goal! ${name} turns it into his own net. ${scoreText(m)}.`);
          else {
            const how =
              e.acro === 'fallrueck'
                ? tr(' per FALLRÜCKZIEHER – was für ein Ding', ' with a BICYCLE KICK – what a goal')
                : e.acro === 'seitfall'
                  ? tr(' per Seitfallzieher – sehenswert', ' with a scissor kick – a beauty')
                  : e.via === 'header'
                ? tr(' per Kopf', ' with a header')
                : e.via === 'dribble'
                  ? tr(' – eiskalt eingeschoben', ' – slotted home coolly')
                  : ['save', 'block', 'tackle'].includes(e.via)
                    ? tr(' im Nachschuss', ' on the rebound')
                    : touched
                      ? tr(' – unhaltbar abgefälscht', ' with a wicked deflection')
                      : '';
            text = tr(`TOOOR für ${team(e.team)}! ${name} trifft${how}. ${scoreText(m)}.`, `GOAL for ${team(e.team)}! ${name} scores${how}. ${scoreText(m)}.`);
            if (a) text += tr(` Vorlage: ${surname(a)}.`, ` Assist: ${surname(a)}.`);
            const bond = bondOf(m, p, a);
            if (isGood(bond)) text += tr(' Die beiden sind Kumpels – blind verstanden.', ' Those two are mates – they found each other blindfolded.');
            else if (isBad(bond)) text += tr(' Ausgerechnet vom Rivalen aufgelegt. Abgeklatscht wird nicht.', ' Set up by his rival, of all people. No high five.');
            if (p?.story?.former) text += tr(' Ausgerechnet der Ex! Er jubelt demonstrativ vor der alten Bank.', ' The old boy, of all people! He celebrates right in front of his old bench.');
            else if (p?.story?.nemesis) text += tr(` Schon wieder ${name} – das ${p.story.nemesis + 1}. Tor gegen dieses Team.`, ` ${name} again – his goal number ${p.story.nemesis + 1} against this lot.`);
            else if (p?.story?.exClub) text += tr(' Gegen den Ex-Verein! Er hält sich den Finger vor den Mund.', ' Against his old club! Finger to the lips.');
            text += goalStoryLine(p, m.stats?.players?.[e.scorerId ?? e.playerId]?.goals ?? 1); // Debüt, Flaute, Jubiläum, Serie (Punkt 34)
          }
          add(text, 'goal');
          if (VOICES.on) {
            const late = minute90(m) >= 80;
            if (late || rng.chance(0.4)) add(late || rng.chance(0.5) ? pick(pools.crowd, {}) : pick(pools.bench, { team: team(e.team) }), 'info');
            const cap = m.players.find((q) => q.captain && q.team !== e.team && q.state !== 'off');
            if (cap && rng.chance(0.35)) add(pick(pools.captain, { c: surname(cap) }), 'info');
          }
          break;
        }
        case 'var_check': {
          const p = surname(who(e.playerId));
          if (e.what === 'goal') add(pick(tr(['Der Ball ist drin, aber der Schiri hat den Finger am Ohr. Stand {p} im Abseits?', 'Jubel bei {t}, doch der Videoassistent prüft noch: War {p} zu früh gestartet?'], ['The ball is in, but the referee has a finger to his ear. Was {p} offside?', '{t} are celebrating, but the VAR is still checking: did {p} go too early?']), { p, t: team(e.team) }), 'foul');
          else add(pick(tr(['Der Schiri zeichnet einen Bildschirm in die Luft. Er sieht sich den Einsatz von {p} noch einmal an.', 'Der Videoassistent meldet sich: Da war doch was von {p}! Der Schiri läuft zum Bildschirm.'], ['The referee draws a screen in the air. He will have another look at the challenge by {p}.', 'The VAR steps in: there was something from {p}! The referee runs to the monitor.']), { p }), 'foul');
          break;
        }
        case 'var_over':
          if (e.what !== 'goal') add(tr('Der Schiri kommt vom Bildschirm zurück und entscheidet neu.', 'The referee is back from the monitor and changes the call.'), 'foul');
          else add(e.ok ? tr('Gleiche Höhe, alles in Ordnung: Das Tor zählt!', 'Level, nothing wrong with it: the goal stands!') : tr(`Kein Tor! ${surname(who(e.playerId))} stand beim Pass im Abseits.`, `No goal! ${surname(who(e.playerId))} was offside when the pass was played.`), 'foul');
          break;
        case 'offside': {
          if (e.var) break; // steht schon bei var_over
          const p = who(e.playerId);
          const line = assistantsOn(m) ? tr('{p} läuft durch, aber die Fahne ist oben: Abseits.', '{p} runs through, but the flag is up: offside.') : tr('{p} läuft durch, aber der Schiri pfeift: Abseits.', '{p} runs through, but the referee blows: offside.');
          add(pick([...tr(['Pfiff – {p} stand im Abseits.', 'Abseits! {p} war zu früh gestartet.'], ['Whistle – {p} was offside.', 'Offside! {p} went too early.']), line], { p: surname(p) }), 'foul');
          break;
        }
        case 'offside_missed': {
          const p = who(e.playerId);
          const line = assistantsOn(m) ? tr('Das war Abseits, ganz knapp – aber die Fahne bleibt unten. {p} läuft weiter.', 'That was offside, only just – but the flag stays down. {p} carries on.') : tr('Das war Abseits – aber ohne Linienrichter sieht der Schiri es nicht. {p} läuft weiter.', 'That was offside – but with no linesman the referee misses it. {p} carries on.');
          add(pick([line, tr('Die Abwehr hebt die Arme: Abseits! Der Schiri lässt laufen.', 'The defence raise their arms: offside! The referee waves play on.')], { p: surname(p) }), 'foul');
          break;
        }
        case 'foul': {
          const p = who(e.playerId);
          const v = who(e.victimId);
          const a = { p: surname(p), v: surname(v) };
          if (e.penalty) add(pick(tr(['ELFMETER! {p} legt {v} im Strafraum.', 'Strafstoß! {p} holt {v} von den Beinen.', 'Der Pfiff ist eindeutig: Elfmeter nach Foul von {p} an {v}.'], ['PENALTY! {p} brings down {v} in the box.', 'Spot kick! {p} takes {v}\'s legs away.', 'No doubt about it: penalty after {p} fouls {v}.']), a), 'foul');
          else if (e.dogso) add(pick(tr(['Notbremse! {p} stoppt {v} als letzter Mann.', '{p} zieht die Notbremse gegen {v} – klare Torchance dahin.'], ['Professional foul! {p} stops {v} as the last man.', '{p} pulls the emergency brake on {v} – a clear chance gone.']), a), 'foul');
          else if (e.offensive) add(pick(tr(['Stürmerfoul! {p} schubst {v} weg. Freistoß.', '{p} stößt {v} im Luftduell – Freistoß für die Abwehr.'], ['Foul by the attacker! {p} shoves {v}. Free kick.', '{p} pushes {v} in the air – free kick to the defence.']), a), 'foul');
          else if (e.kind === 'hold') add(tr(`${surname(p)} hält ${surname(v)} am Trikot fest – Freistoß.`, `${surname(p)} tugs ${surname(v)}'s shirt – free kick.`), 'foul');
          else if (e.kind === 'shirt') add(pick(tr(['{p} zieht {v} am Trikot zurück. Freistoß.', '{v} will weg – {p} hält ihn fest. Pfiff.'], ['{p} pulls {v} back by the shirt. Free kick.', '{v} is off – {p} drags him back. Whistle.']), a), 'foul');
          else if (e.kind === 'push') add(pick(tr(['{p} schubst {v} – Freistoß.', 'Rempler von {p} gegen {v}. Der Schiri pfeift.'], ['{p} shoves {v} – free kick.', 'A barge from {p} on {v}. The ref blows.']), a), 'foul');
          else if (e.kind === 'trip') add(pick(tr(['{p} stellt {v} das Bein. Freistoß.', '{v} kommt an {p} nicht vorbei – und stolpert über dessen Bein.'], ['{p} sticks a leg out and trips {v}. Free kick.', '{v} cannot get past {p} – and goes over his leg.']), a), 'foul');
          else add(pick(tr(['Foul von {p} an {v}. Freistoß.', '{p} erwischt {v} am Knöchel. Freistoß.', '{p} geht zu hart rein – {v} liegt.'], ['Foul by {p} on {v}. Free kick.', '{p} catches {v} on the ankle. Free kick.', '{p} goes in too hard – {v} is down.']), a), 'foul');
          break;
        }
        case 'coachclash':
          add(e.n > 1 ? tr('Schon wieder! Die beiden Trainer stehen Nase an Nase an der Seitenlinie. Der Schiri läuft rüber.', 'Again! The two managers are nose to nose on the touchline. The referee runs over.') : pick(tr(['An der Seitenlinie fliegen die Fetzen: Die Trainer gehen aufeinander los, der Schiri trennt sie.', 'Die beiden Trainer brüllen sich an, Nase an Nase. Der Schiri muss dazwischen.'], ['Sparks fly on the touchline: the managers go for each other and the referee separates them.', 'The two managers are screaming at each other, nose to nose. The referee has to step in.'])), 'foul');
          break;
        case 'coachcard':
          add(e.color === 'red' ? tr(`Rot für den Trainer von ${team(e.team)}! Er muss auf die Tribüne, der Co-Trainer übernimmt.`, `Red for the ${team(e.team)} manager! He is sent to the stand, the assistant takes over.`) : tr(`Gelb für den Trainer von ${team(e.team)}.`, `Yellow for the ${team(e.team)} manager.`), 'foul');
          break;
        case 'advantage': {
          const a = { p: surname(who(e.playerId)), v: surname(who(e.victimId)) };
          add(pick(tr(['Foul von {p} an {v} – aber Vorteil! Der Schiri winkt weiter.', 'Vorteil! {v} bleibt am Ball, der Schiri lässt laufen.'], ['Foul by {p} on {v} – but advantage! The ref waves play on.', 'Advantage! {v} keeps the ball, the ref lets it run.']), a), 'foul');
          break;
        }
        case 'advantage_over':
          if (!e.ok) add(tr('Der Vorteil ist weg – Rückpfiff, Freistoß am Tatort.', 'The advantage is gone – back for the free kick.'), 'foul');
          break;
        case 'injury': {
          const p = who(e.playerId);
          const label = MATCH_INJURIES[e.kind]?.label ?? '';
          add(e.out ? pick(tr(['{p} bleibt liegen und hält sich das Bein. {l}. Für ihn geht es nicht weiter.', 'Autsch. {p} ({l}) muss behandelt werden – das war es für heute.'], ['{p} stays down clutching his leg. {l}. He cannot carry on.', 'Ouch. {p} ({l}) needs treatment – that is it for today.']), { p: surname(p), l: label }) : tr(`${surname(p)} hat was abbekommen (${label}) – humpelt aber weiter.`, `${surname(p)} took a knock (${label}) – but limps on.`), 'foul');
          break;
        }
        case 'surge':
          add(tr(`Das Tor setzt bei ${team(e.team)} noch mal Kräfte frei – auf einmal laufen sie wieder.`, `That goal gives ${team(e.team)} fresh legs – suddenly they are running again.`));
          break;
        case 'jitters':
          add(tr(`Nur noch ein Tor Vorsprung – bei ${team(e.team)} flattern jetzt die Nerven.`, `Just one goal in it now – nerves are fraying for ${team(e.team)}.`));
          break;
        case 'tactic_switch':
          add(tr(`${team(e.team)} stellt um: „${e.name}“.`, `${team(e.team)} switch to "${e.name}".`), 'info');
          break;
        case 'second_wind':
          add(tr(`${surname(who(e.playerId))} hat die zweite Luft gefunden und zieht noch mal an.`, `${surname(who(e.playerId))} has found his second wind and picks up the pace again.`));
          break;
        case 'injury_off':
          add(tr(`${surname(who(e.playerId))} geht vom Platz, kein Wechsel mehr möglich – ${team(e.team)} spielt in Unterzahl.`, `${surname(who(e.playerId))} goes off with no subs left – ${team(e.team)} are a man down.`), 'red');
          break;
        case 'sub':
          if (e.forced) add(tr(`Verletzungsbedingter Wechsel bei ${team(e.team)}: ${surname(who(e.inId))} kommt für ${surname(who(e.outId))}.`, `Injury substitution for ${team(e.team)}: ${surname(who(e.inId))} replaces ${surname(who(e.outId))}.`));
          else if (rng.chance(0.5)) add(tr(`Wechsel bei ${team(e.team)}: ${surname(who(e.inId))} für ${surname(who(e.outId))}.`, `Substitution for ${team(e.team)}: ${surname(who(e.inId))} for ${surname(who(e.outId))}.`));
          break;
        case 'no_goal':
          add(tr(`${surname(who(e.playerId))} trifft aus der eigenen Hälfte – zählt aber nicht. Abstoß.`, `${surname(who(e.playerId))} scores from inside their own half – but it doesn't count. Goal kick.`), 'foul');
          break;
        case 'no_call':
          if (rng.chance(0.35)) add(m.referee ? tr(`${surname(who(e.playerId))} legt ${surname(who(e.victimId))} um – der Schiri lässt laufen.`, `${surname(who(e.playerId))} takes out ${surname(who(e.victimId))} – the ref waves play on.`) : tr(`${surname(who(e.victimId))} beschwert sich – ohne Schiri geht es einfach weiter.`, `${surname(who(e.victimId))} complains – with no ref, play just goes on.`), 'foul');
          break;
        case 'card': {
          const name = surname(who(e.playerId));
          const late = e.late ? tr(' Nachträglich, nach dem Vorteil.', ' Shown after the advantage.') : '';
          if (e.color === 'yellow') add(tr(`Gelb für ${name}.${late}`, `Yellow card for ${name}.${late}`), 'card');
          else if (e.color === 'red') add(e.reason === 'dogso' ? tr(`Rot! ${name} sieht für die Notbremse die Rote Karte.${late}`, `Red card! ${name} is sent off for the professional foul.${late}`) : tr(`Rot! ${name} fliegt nach einem groben Foul vom Platz.${late}`, `Red card! ${name} is sent off for serious foul play.${late}`), 'red');
          else add(tr(`Gelb-Rot! ${name} muss vom Platz.${late}`, `Second yellow! ${name} is sent off.${late}`), 'red');
          break;
        }
        case 'setpiece':
          if (e.kind === 'corner' && rng.chance(0.6)) add(tr(`Ecke für ${team(e.team)}.`, `Corner to ${team(e.team)}.`));
          // Zeitspiel (touchline.js MOMENTS.clock): Knappe Führung kurz vor Schluss, und auf einmal hat es keiner mehr eilig. Nur Text.
          else if (MOMENTS.clock && DAWDLE[e.kind] && minute90(m) >= 82 && m.score[e.team] - m.score[1 - e.team] === 1 && m.time - dawdled > m.duration * 0.05) {
            dawdled = m.time;
            add(pick(tr(...DAWDLE[e.kind]), { p: surname(who(e.playerId)), team: team(e.team) }));
          }
          break;
        case 'car':
          add(tr(`Der Ball knallt gegen einen Kotflügel. Parkplatzregel: Freistoß für ${team(e.team)}.`, `The ball smacks into a wing mirror. Car park rules: free kick to ${team(e.team)}.`), 'incident');
          break;
        case 'incident':
          if (e.text) add(e.text, 'incident');
          break;
        case 'trick': {
          const p = surname(who(e.playerId));
          const v = surname(who(e.victimId));
          const t = TRICKS[e.trick]?.label ?? '';
          if (!e.victimId) {
            if (e.ok && rng.chance(0.4)) add(pick(tr(['{p} zeigt einen {t} – einfach so, fürs Publikum.', 'Kunststück von {p}: {t}. Die Zuschauer klatschen.'], ['{p} shows off a {t} – just for the crowd.', 'Party trick from {p}: a {t}. The crowd applauds.']), { p, t }));
          } else if (e.ok && rng.chance(0.6)) add(pick(tr(['{p} lässt {v} mit einem {t} stehen!', '{t} von {p} – {v} sucht noch den Ball.', 'Oha, {p}! {t}, und {v} ist aus dem Spiel.'], ['{p} leaves {v} for dead with a {t}!', 'What a {t} from {p} – {v} is still looking for the ball.', 'Ooh, {p}! A {t}, and {v} is out of the game.']), { p, v, t }), 'chance');
          else if (!e.ok && rng.chance(0.35)) add(pick(tr(['{p} will es mit einem {t} versuchen – hängen geblieben.', 'Zu viel gewollt: {p} verstolpert den {t}.'], ['{p} tries a {t} – and gets stuck.', 'Too clever by half: {p} fluffs the {t}.']), { p, t }));
          break;
        }
        case 'combo': {
          const a = surname(who(e.playerId));
          const w = surname(who(e.wallId));
          if (e.kind === 'onetwo' && rng.chance(0.7)) add(pick(tr(['Doppelpass {a} – {w} – {a}! Die Abwehr schaut hinterher.', '{a} spielt {w} an, läuft durch und bekommt ihn direkt zurück.', 'Schön kombiniert: {a} und {w} mit dem Doppelpass.'], ['One-two {a} – {w} – {a}! The defence is left watching.', '{a} plays it to {w}, keeps running and gets it straight back.', 'Lovely combination: {a} and {w} with the one-two.']), { a, w }), 'chance');
          else if (e.kind === 'layoff' && rng.chance(0.5)) add(pick(tr(['{a} lässt prallen, dreht ab – und {w} schickt ihn in die Tiefe.', 'Ablage, Abdrehen, Steilpass: {w} findet {a} hinter der Abwehr.'], ['{a} lays it off, spins – and {w} sends the ball in behind.', 'Lay-off, spin, through ball: {w} finds {a} behind the defence.']), { a, w }), 'chance');
          else if (e.kind === 'cutback' && rng.chance(0.5)) add(pick(tr(['{a} geht bis zur Grundlinie und legt flach zurück auf {w}.', 'Rückpass in den Rückraum – {w} läuft ein.'], ['{a} gets to the byline and cuts it back for {w}.', 'Cut-back into the danger zone – {w} arrives.']), { a, w }), 'chance');
          break;
        }
        case 'bandenpass': {
          const a = surname(who(e.playerId));
          const w = e.targetId ? surname(who(e.targetId)) : '';
          if (e.kind === 'shot' && rng.chance(0.5)) add(pick(tr(['{a} versucht es über die Bande – der Abpraller soll es richten.', '{a} zieht über die Bande ab, am Verteidiger vorbei.'], ['{a} tries it off the boards, around the defender.', '{a} shoots off the boards to get past the defender.']), { a }), 'chance');
          else if (e.kind === 'pass' && rng.chance(0.5)) add(pick(tr(['{a} spielt über die Bande auf {w} – der Gegner schaut zu.', 'Bandenpass von {a}: {w} wird freigespielt.', '{a} nimmt die Bande als Mitspieler und findet {w}.'], ['{a} plays it off the boards to {w} – the marker is left standing.', 'Board pass from {a}: {w} is found.', '{a} uses the boards as a team-mate and finds {w}.']), { a, w }), 'chance');
          break;
        }
        case 'miscontrol':
          // Über den Fuß gesprungen (nerves.js, Punkt 31)
          if (e.kind === 'unterfuss' && rng.chance(0.5)) add(tr(`Der Ball springt ${surname(who(e.playerId))} über den Fuß – der Platz ist schuld, sagt er.`, `The ball bobbles over ${surname(who(e.playerId))}'s foot – the pitch's fault, he says.`));
          break;
        case 'shaken': {
          // Verunsichert nach vergebener Großchance bzw. Torwartpatzer (nerves.js, Punkt 31)
          const n = surname(who(e.playerId));
          add(e.keeper ? tr(`${n} schaut lange auf den Boden. Der Ball war haltbar – das weiß er.`, `${n} stares at the ground for a while. That one was saveable – and he knows it.`) : tr(`${n} schlägt die Hände vors Gesicht. Die muss er machen – jetzt zittert der Fuß.`, `${n} buries his face in his hands. He has to score that – now his foot is shaking.`));
          break;
        }
        case 'whiff':
          if (rng.chance(0.5)) add(tr(`Luftloch von ${surname(who(e.playerId))}! Der Ball bleibt einfach liegen.`, `Air shot from ${surname(who(e.playerId))}! The ball just sits there.`));
          break;
        case 'scrape':
          add(tr(`${surname(who(e.playerId))} schürft sich das Knie auf. Weiter geht's.`, `${surname(who(e.playerId))} takes the skin off his knee. Play on.`), 'foul');
          break;
        case 'tackle':
          if (rng.chance(0.15)) add(tr(`Saubere Grätsche von ${surname(who(e.playerId))}.`, `Clean sliding tackle from ${surname(who(e.playerId))}.`));
          break;
        case 'complain':
          if (e.line && rng.chance(0.3)) add(`${surname(who(e.playerId))}: ${quote(e.line)}`);
          break;
        case 'added_time':
          add(tr(`Der vierte Offizielle hebt die Tafel: ${e.minutes} ${e.minutes === 1 ? 'Minute' : 'Minuten'} Nachspielzeit.`, `The fourth official raises the board: ${e.minutes} ${e.minutes === 1 ? 'minute' : 'minutes'} of added time.`), 'info');
          break;
        case 'halftime':
          resolveShot('wide');
          add(tr(`Halbzeit. Es steht ${scoreText(m)}. Kurz durchschnaufen, Wasser aus dem Kanister.`, `Half-time. It's ${scoreText(m)}. A breather and some water from the jerry can.`), 'whistle');
          break;
        case 'extratime_start':
          resolveShot('wide');
          add(tr(`Nach ${matchMinutes(m)} Minuten ${scoreText(m)}. Verlängerung! Zweimal ${extraMinutes(m) / 2} Minuten, die Beine werden schwer.`, `${scoreText(m)} after ${matchMinutes(m)} minutes. Extra time! Two halves of ${extraMinutes(m) / 2} minutes, and the legs are getting heavy.`), 'whistle');
          break;
        case 'extratime_half':
          resolveShot('wide');
          add(tr(`Seitenwechsel in der Verlängerung. Es steht ${scoreText(m)}.`, `Ends swapped in extra time. It's ${scoreText(m)}.`), 'whistle');
          break;
        case 'end':
          resolveShot('wide');
          add(tr(`Abpfiff! Endstand ${m.teams[0].short ?? m.teams[0].name} ${scoreText(m)} ${m.teams[1].short ?? m.teams[1].name}.`, `Full time! ${m.teams[0].short ?? m.teams[0].name} ${scoreText(m)} ${m.teams[1].short ?? m.teams[1].name}.`), 'whistle');
          break;
        default:
          break;
      }
    }
    // Schuss ohne Torwart, Pfosten oder Tor: nach anderthalb Sekunden ist er vorbei.
    if (pendingShot && m.time - pendingShot.time > 1.5) resolveShot('wide');
    // Lange nichts passiert? Dann ein Satz zur Lage.
    if (m.phase === 'play' && m.time - lastLine > m.duration / 9) {
      const st = m.stats.teams;
      const t = st[0].possession >= st[1].possession ? 0 : 1;
      add(pick(pools.quiet, { team: team(t) }));
    }
    return lines;
  }

  return { feed, lines };
}
