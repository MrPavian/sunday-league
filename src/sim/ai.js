// KI: Wer läuft an, wer sichert ab, wer deckt, wer läuft sich frei.
// FIS 2.0 Schritt 3: Der Inhalt liegt in sim/ai/*.js (Mannschaft, ohne Ball, am Ball, Standards, Torwart, gemeinsame Werte).
// Diese Datei bleibt die öffentliche Schnittstelle mit denselben Exporten wie vorher.

export { ACUTE_SHOT, ACUTE_Z, BOX_RUN_FROM, OFFSIDE_MARGIN, STRETCH, WIDE_LANE, aiSkill, keeperReaction, keeperZone } from './ai/common.js';
export { LINES, ZONE_SHIFT, updateTactics } from './ai/team.js';
export { ANTICIPATE, BIG_CROSS, BOX_ATTACK, SUPPORT_FREE, anchor, laneScore } from './ai/support.js';
export { CARRY_PASS, CLEAR_CHANCE, CLEAR_ZONE, LONG_FREE, OFFSIDE_SENSE, PRESS_OUT, SHOT_RANGE, outfieldIntent, strikerFree, throughTarget } from './ai/decide.js';
export { CORNER_RUN, FREE_KICK, LONG_THROW, THROWIN, cornerSpots, cornerStart, freeKickChoice, longThrowPlan, longThrowReady, longThrowSpots, longThrowTarget, throwInOffers } from './ai/setplays.js';
export { CROSS_MARK_GAP, KEEPER_CLAIM, KEEPER_CROSS_Z, keeperIntent } from './ai/keeper.js';
