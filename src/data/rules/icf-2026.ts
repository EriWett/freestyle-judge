import type { BonusDefinition, CompetitionPhase, DirectionType, LocalizedText, RideDirection, ScoringRuleSet, TrickDefinition } from "../../domain/models";

const CLEAN = "clean";
const SUPER_CLEAN = "super-clean";
const AIR = "air";
const HUGE = "huge";
const LINK = "link";
const STYLE = "style";
const ALL = [CLEAN, SUPER_CLEAN, AIR, HUGE, LINK, STYLE];
const NO_STYLE = [CLEAN, SUPER_CLEAN, AIR, HUGE, LINK];
const BUILT_IN_AIR = [CLEAN, SUPER_CLEAN, HUGE, LINK, STYLE];
const CLEAN_AIR_STYLE = [CLEAN, AIR, HUGE, LINK, STYLE];

export const icf2026Bonuses: BonusDefinition[] = [
  {
    id: CLEAN,
    name: "Clean",
    description: { en: "The paddle or hand may start or finish the move, but must remain clearly unused during the rest of it.", sv: "Paddel eller hand får användas för start eller avslut, men ska vara tydligt oanvänd under resten av tricket." },
    calculation: { type: "TIERED_BASE", tiers: [{ maxBaseScore: 30, value: 10 }, { maxBaseScore: 90, value: 30 }, { value: 50 }] },
    applicableTrickIds: ["*"], enabled: true
  },
  {
    id: SUPER_CLEAN,
    name: "Super Clean",
    description: { en: "The full move is executed without using the paddle or hand; both must remain clearly unused.", sv: "Hela tricket utförs utan paddel eller hand; båda ska förbli tydligt oanvända." },
    calculation: { type: "TIERED_BASE", tiers: [{ maxBaseScore: 30, value: 10 }, { maxBaseScore: 90, value: 10 }, { value: 10 }] },
    applicableTrickIds: ["*"], enabled: true
  },
  {
    id: AIR,
    name: "Air",
    description: { en: "At some point during the move, the boat does not touch the water.", sv: "Båten är helt fri från vattnet vid någon punkt under tricket." },
    calculation: { type: "TIERED_BASE", tiers: [{ maxBaseScore: 30, value: 10 }, { maxBaseScore: 90, value: 30 }, { value: 40 }] },
    applicableTrickIds: ["*"], enabled: true
  },
  {
    id: HUGE,
    name: "Huge",
    description: { en: "Air with the minimum distance set by the chief judge at the competition's first briefing.", sv: "Air med den minsta distans som huvuddomaren fastställer vid tävlingens första briefing." },
    calculation: { type: "TIERED_BASE", tiers: [{ maxBaseScore: 30, value: 20 }, { maxBaseScore: 90, value: 40 }, { value: 50 }] },
    applicableTrickIds: ["*"], enabled: true
  },
  {
    id: LINK,
    name: "Link",
    description: { en: "Two moves are performed consecutively in one fluid motion. The bonus is awarded to both moves.", sv: "Två trick utförs direkt efter varandra i en sammanhängande rörelse. Bonusen ges till båda tricken." },
    calculation: { type: "TIERED_BASE", tiers: [{ maxBaseScore: 30, value: 10 }, { maxBaseScore: 90, value: 20 }, { value: 30 }] },
    applicableTrickIds: ["*"], enabled: true, isLink: true
  },
  {
    id: STYLE,
    name: "Style",
    description: { en: "Awarded when the move adds specified amplitude or difficulty under ICF Appendix 3. Moves worth 30 points or less are not eligible.", sv: "Ges när tricket uppfyller angiven amplitud eller extra svårighet enligt ICF Appendix 3. Trick värda 30 poäng eller mindre är inte berättigade." },
    calculation: { type: "TIERED_BASE", tiers: [{ maxBaseScore: 30, value: 0 }, { maxBaseScore: 90, value: 20 }, { value: 30 }] },
    applicableTrickIds: ["*"], enabled: true
  }
];

function move(
  id: string,
  name: string,
  baseScore: number,
  directionType: DirectionType,
  eligibleBonusIds: string[],
  category: string,
  description: LocalizedText,
  directionScores?: Partial<Record<RideDirection, number>>
): TrickDefinition {
  return {
    id, name, shortName: name, baseScore, directionScores, description, directionType,
    applicableFeatures: ["BOTH"], eligibleBonusIds, category, enabled: true,
    sortOrder: 0, ruleset: "icf-2026"
  };
}

const moves: TrickDefinition[] = [
  move("shuvit", "Shuvit", 5, "LEFT_RIGHT", [AIR, HUGE, LINK], "Basic", { en: "Two consecutive 180° horizontal rotations in opposite directions, ending in the same surf position without a pause.", sv: "Två sammanhängande 180° horisontella rotationer i motsatta riktningar, utan paus och med avslut i samma surfposition." }),
  move("spin", "Spin", 10, "LEFT_RIGHT", NO_STYLE, "Basic", { en: "At least a 360° horizontal rotation with the boat held between 0° and 45° vertical.", sv: "Minst 360° horisontell rotation med kajaken mellan 0° och 45° vertikal vinkel." }),
  move("roundhouse", "Roundhouse", 15, "LEFT_RIGHT", NO_STYLE, "Wave", { en: "A 180° bow rotation on green water at 0°–45° vertical, clear of the foam pile at one point, landing backwards.", sv: "En 180° rotation runt fören på grönt vatten vid 0°–45° vertikal vinkel, fri från skummet vid något tillfälle och med landning bakåt." }),
  move("back-roundhouse", "Back Roundhouse", 20, "LEFT_RIGHT", NO_STYLE, "Wave", { en: "A 180° stern rotation on green water at 0°–45° vertical, clear of the foam pile at one point, landing forwards.", sv: "En 180° rotation runt aktern på grönt vatten vid 0°–45° vertikal vinkel, fri från skummet vid något tillfälle och med landning framåt." }),
  move("blunt", "Blunt", 50, "LEFT_RIGHT", ALL, "Wave", { en: "A 180° bow rotation on green water at 45°–90° vertical, clear of the foam pile at one point, landing backwards.", sv: "En 180° rotation runt fören på grönt vatten vid 45°–90° vertikal vinkel, fri från skummet vid något tillfälle och med landning bakåt." }),
  move("back-blunt", "Back Blunt", 70, "LEFT_RIGHT", ALL, "Wave", { en: "A 180° stern rotation on green water at 45°–90° vertical, clear of the foam pile at one point, landing forwards.", sv: "En 180° rotation runt aktern på grönt vatten vid 45°–90° vertikal vinkel, fri från skummet vid något tillfälle och med landning framåt." }),
  move("pan-am", "Pan Am", 110, "LEFT_RIGHT", BUILT_IN_AIR, "Wave", { en: "An elevated aerial bow rotation above 90° vertical, clear of the foam pile at one point.", sv: "En förhöjd luftburen rotation runt fören över 90° vertikal vinkel, fri från skummet vid något tillfälle." }),
  move("back-pan-am", "Back Pan Am", 130, "LEFT_RIGHT", BUILT_IN_AIR, "Wave", { en: "An elevated aerial stern rotation above 90° vertical, clear of the foam pile at one point.", sv: "En förhöjd luftburen rotation runt aktern över 90° vertikal vinkel, fri från skummet vid något tillfälle." }),
  move("donkey-flip", "Donkey Flip", 80, "LEFT_RIGHT", BUILT_IN_AIR, "Aerial", { en: "A 360° longitudinal-axis rotation that is aerial for part, but less than half, of the move.", sv: "En 360° rotation runt kajakens längdaxel som är luftburen under en del, men mindre än halva, tricket." }),
  move("air-screw", "Air Screw", 140, "LEFT_RIGHT", BUILT_IN_AIR, "Aerial", { en: "A 360° longitudinal-axis rotation that is aerial for at least 180° of the move.", sv: "En 360° rotation runt kajakens längdaxel som är luftburen under minst 180° av tricket." }),
  move("felix", "Felix", 40, "LEFT_RIGHT", [LINK, STYLE], "Aerial", { en: "A 360° spin with the boat inverted for at least 180°; the move is not eligible for Air.", sv: "En 360° spin där kajaken är inverterad under minst 180°; tricket är inte berättigat till Air." }),
  move("flip-turn", "Flip Turn", 90, "LEFT_RIGHT", BUILT_IN_AIR, "Aerial", { en: "More than 90° horizontal rotation flows into a stern rotation above 45° vertical, with the boat aerial at one point.", sv: "Mer än 90° horisontell rotation flyter in i en akterrotation över 45° vertikal vinkel, med kajaken luftburen vid något tillfälle." }),
  move("helix", "Helix", 150, "LEFT_RIGHT", BUILT_IN_AIR, "Aerial", { en: "A 270° spin with at least 180° inverted and the boat aerial at one point.", sv: "En 270° spin med minst 180° inverterat och kajaken luftburen vid något tillfälle." }),
  move("pirouette", "Pirouette", 25, "LEFT_RIGHT", ALL, "Vertical", { en: "A 330° horizontal rotation on the bow or stern above 45° vertical; above 30° in OC1.", sv: "En 330° horisontell rotation på fören eller aktern över 45° vertikal vinkel; över 30° i OC1." }),
  move("cartwheel", "Cartwheel", 30, "LEFT_RIGHT", NO_STYLE, "Vertical", { en: "At least two consecutive ends in the same rotational direction, both between 45° and 100° vertical.", sv: "Minst två sammanhängande ändar i samma rotationsriktning, båda mellan 45° och 100° vertikal vinkel." }),
  move("split-wheel", "Split-wheel", 40, "LEFT_RIGHT", ALL, "Vertical", { en: "At least two consecutive 45°–100° ends linked by at least 160° horizontal rotation near the first end's vertical point.", sv: "Minst två sammanhängande ändar på 45°–100°, länkade med minst 160° horisontell rotation nära den första ändens vertikala punkt." }),
  move("woo-tricky", "Woo Tricky", 120, "LEFT_RIGHT", CLEAN_AIR_STYLE, "Vertical", { en: "At least three 45°–100° consecutive ends beginning on the stern, with the linking rotations flowing in the same direction.", sv: "Minst tre sammanhängande ändar på 45°–100° med start på aktern och länkningsrotationerna i samma riktning." }),
  move("tricky-woo", "Tricky Woo", 160, "LEFT_RIGHT", CLEAN_AIR_STYLE, "Vertical", { en: "At least three 45°–100° consecutive ends beginning on the bow, with the linking rotations flowing in the same direction.", sv: "Minst tre sammanhängande ändar på 45°–100° med start på fören och länkningsrotationerna i samma riktning." }),
  move("tricky-loop", "Tricky-Loop", 180, "LEFT_RIGHT", ALL, "Combo", { en: "A three-end Tricky sequence that flows directly from the final bow end into a front loop.", sv: "En Tricky-sekvens med tre ändar som flyter direkt från den sista föränden in i en frontloop." }),
  move("loop", "Loop", 60, "FRONT_BACK", ALL, "Vertical", { en: "A complete front or back flip initiated and finished within ±20° of horizontal.", sv: "En komplett front- eller backflip som startar och avslutas inom ±20° horisontell vinkel." }, { FRONT: 60, BACK: 90 }),
  move("space-godzilla", "Space Godzilla", 100, "LEFT_RIGHT", BUILT_IN_AIR, "Aerial", { en: "An aerial loop with an additional twist of at least 90° during the flip.", sv: "En luftburen loop med minst 90° extra twist under flippen." }),
  move("mc-nasty", "Mc Nasty / Pistol Flip", 120, "LEFT_RIGHT", ALL, "Combo", { en: "At least 150° horizontal rotation, or half a barrel roll, flowing into a front loop or Space Godzilla.", sv: "Minst 150° horisontell rotation, eller en halv barrel roll, som flyter in i en frontloop eller Space Godzilla." }),
  move("three-point-loop", "Three Point Loop", 170, "LEFT_RIGHT", ALL, "Combo", { en: "A back flip initiated within ±20° that flows directly from the bow end into a front flip finishing within ±20°.", sv: "En backflip startad inom ±20° som flyter direkt från föränden in i en frontflip och avslutas inom ±20°." }),
  move("lunar-orbit", "Lunar Orbit", 150, "LEFT_RIGHT", ALL, "Combo", { en: "From front surf, at least 180° horizontal rotation above 30° vertical flows into a bow cartwheel end or a back loop.", sv: "Från frontsurf flyter minst 180° horisontell rotation över 30° vertikal vinkel in i en cartwheel-förände eller backloop." }),
  move("lunar-loop", "Lunar-Loop", 170, "LEFT_RIGHT", ALL, "Combo", { en: "A Lunar Orbit entry that continues directly from the bow end into a front loop.", sv: "En Lunar Orbit-inledning som fortsätter direkt från föränden in i en frontloop." }),
  move("phonics-monkey", "Phonics Monkey", 140, "LEFT_RIGHT", CLEAN_AIR_STYLE, "Combo", { en: "A cross-bow-stroke pirouette from front surf followed by a front loop in one fluid motion.", sv: "En pirouette initierad med cross-bow-stroke från frontsurf, följd av en frontloop i en sammanhängande rörelse." }),
  move("trophy-1", "Trophy Move 1", 60, "NONE", ALL, "Trophy", { en: "A move that does not meet another move definition in the appendix.", sv: "Ett trick som inte uppfyller någon annan trickdefinition i appendixen." }),
  move("trophy-2", "Trophy Move 2", 120, "NONE", ALL, "Trophy", { en: "A move outside the listed definitions that demonstrates a high level of skill.", sv: "Ett trick utanför de listade definitionerna som bygger på hög skicklighetsnivå." }),
  move("trophy-3", "Trophy Move 3", 180, "NONE", ALL, "Trophy", { en: "A move outside the listed definitions that demonstrates an expert level of skill.", sv: "Ett trick utanför de listade definitionerna som bygger på expertnivå." }),
  move("entry-1", "Entry 1", 30, "NONE", ALL, "Entry", { en: "A basic-skill entry move; all bonuses are applicable.", sv: "Ett entry-trick på grundnivå; alla bonusar är tillåtna." }),
  move("entry-2", "Entry 2", 50, "NONE", ALL, "Entry", { en: "An intermediate-skill entry move; all bonuses are applicable.", sv: "Ett entry-trick på mellannivå; alla bonusar är tillåtna." }),
  move("entry-3", "Entry 3", 80, "NONE", ALL, "Entry", { en: "An expert-skill entry move; all bonuses are applicable.", sv: "Ett entry-trick på expertnivå; alla bonusar är tillåtna." }),
  move("gedi-flip", "Gedi Flip", 160, "LEFT_RIGHT", ALL, "Combo", { en: "From front surf, an aerial 180° rotation at 45°–100° lands on the stern and flows directly into a back loop.", sv: "Från frontsurf landar en luftburen 180° rotation vid 45°–100° på aktern och flyter direkt in i en backloop." }),
  move("vada-flip", "Vada Flip", 180, "LEFT_RIGHT", ALL, "Combo", { en: "From front surf, an aerial 360° rotation at 45°–100° lands on the bow and flows directly into a front loop.", sv: "Från frontsurf landar en luftburen 360° rotation vid 45°–100° på fören och flyter direkt in i en frontloop." }),
  move("side-kick", "Side Kick", 80, "LEFT_RIGHT", BUILT_IN_AIR, "Aerial", { en: "An aerial longitudinal-axis rotation and immediate counter-rotation, reaching at least 90° and landing within 20° of the start angle.", sv: "En luftburen rotation runt längdaxeln med omedelbar motrotation, minst 90° vinkel och landning inom 20° från startvinkeln." }),
  move("sasquatch", "Sasquatch", 80, "ONE_DIRECTION", BUILT_IN_AIR, "Aerial", { en: "From front surf, an aerial short-axis rotation reaches at least 60° and returns to front surf while staying aligned with the flow.", sv: "Från frontsurf når en luftburen rotation runt kortaxeln minst 60° och återgår till frontsurf i linje med strömmen." }),
  move("silly-flip", "Silly Flip", 170, "LEFT_RIGHT", BUILT_IN_AIR, "Aerial", { en: "At least 180° aerial longitudinal-axis rotation followed by a short-axis rotation, landing with the stern facing upstream.", sv: "Minst 180° luftburen rotation runt längdaxeln följd av rotation runt kortaxeln, med landning där aktern pekar uppströms." })
].map((trick, index) => ({ ...trick, sortOrder: index }));

const phases: CompetitionPhase[] = [
  { id: "heat", name: "Heat", ridesPerCompetitor: 3, rideDurationSeconds: 45, countingMethod: "BEST_TWO", advancingCompetitors: 10, startOrder: [] },
  { id: "semifinal", name: "Semifinal", ridesPerCompetitor: 3, rideDurationSeconds: 45, countingMethod: "BEST_TWO", advancingCompetitors: 5, startOrder: [] },
  { id: "final", name: "Final", ridesPerCompetitor: 3, rideDurationSeconds: 45, countingMethod: "BEST", advancingCompetitors: 0, startOrder: [] }
];

export const icf2026RuleSet: ScoringRuleSet = {
  id: "icf-2026",
  name: "ICF 2026",
  version: "2026.1",
  sourceUrl: "https://www.canoeicf.com/sites/default/files/2026_cfr_appendices_track_change.pdf",
  trickDefinitions: moves,
  bonusDefinitions: icf2026Bonuses,
  competitionDefaults: { phases, duplicatePolicy: "FIRST_PER_DIRECTION" }
};
