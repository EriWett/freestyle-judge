import type { BonusDefinition, CompetitionPhase, DirectionType, RideDirection, ScoringRuleSet, TrickDefinition } from "../../domain/models";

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
    description: "Paddel eller hand får användas för start eller avslut, men inte under övriga delen av tricket.",
    calculation: { type: "TIERED_BASE", tiers: [{ maxBaseScore: 30, value: 10 }, { maxBaseScore: 90, value: 30 }, { value: 50 }] },
    applicableTrickIds: ["*"], enabled: true
  },
  {
    id: SUPER_CLEAN,
    name: "Super Clean",
    description: "Hela tricket utförs utan paddel eller hand.",
    calculation: { type: "TIERED_BASE", tiers: [{ maxBaseScore: 30, value: 10 }, { maxBaseScore: 90, value: 10 }, { value: 10 }] },
    applicableTrickIds: ["*"], enabled: true
  },
  {
    id: AIR,
    name: "Air",
    description: "Båten är helt fri från vattnet vid någon punkt i tricket.",
    calculation: { type: "TIERED_BASE", tiers: [{ maxBaseScore: 30, value: 10 }, { maxBaseScore: 90, value: 30 }, { value: 40 }] },
    applicableTrickIds: ["*"], enabled: true
  },
  {
    id: HUGE,
    name: "Huge",
    description: "Air med den distans som tävlingsledningen fastställer vid första briefing.",
    calculation: { type: "TIERED_BASE", tiers: [{ maxBaseScore: 30, value: 20 }, { maxBaseScore: 90, value: 40 }, { value: 50 }] },
    applicableTrickIds: ["*"], enabled: true
  },
  {
    id: LINK,
    name: "Link",
    description: "Två trick utförs direkt efter varandra i en sammanhängande rörelse. Bonus ges till båda tricken.",
    calculation: { type: "TIERED_BASE", tiers: [{ maxBaseScore: 30, value: 10 }, { maxBaseScore: 90, value: 20 }, { value: 30 }] },
    applicableTrickIds: ["*"], enabled: true, isLink: true
  },
  {
    id: STYLE,
    name: "Style",
    description: "Extra svårighet eller amplitud enligt ICF Appendix 3. Inte tillgänglig för grundvärde 30 eller lägre.",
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
  description: string,
  directionScores?: Partial<Record<RideDirection, number>>
): TrickDefinition {
  return {
    id, name, shortName: name, baseScore, directionScores, description, directionType,
    applicableFeatures: ["BOTH"], eligibleBonusIds, category, enabled: true,
    sortOrder: 0, ruleset: "icf-2026"
  };
}

const moves: TrickDefinition[] = [
  move("shuvit", "Shuvit", 5, "LEFT_RIGHT", [AIR, HUGE, LINK], "Basic", "Två motroterande 180-gradersrotationer."),
  move("spin", "Spin", 10, "LEFT_RIGHT", NO_STYLE, "Basic", "Minst 360 graders plan rotation."),
  move("roundhouse", "Roundhouse", 15, "LEFT_RIGHT", NO_STYLE, "Wave", "180 graders rotation runt fören på grönt vatten."),
  move("back-roundhouse", "Back Roundhouse", 20, "LEFT_RIGHT", NO_STYLE, "Wave", "180 graders rotation runt aktern på grönt vatten."),
  move("blunt", "Blunt", 50, "LEFT_RIGHT", ALL, "Wave", "Brant 180 graders rotation runt fören."),
  move("back-blunt", "Back Blunt", 70, "LEFT_RIGHT", ALL, "Wave", "Brant 180 graders rotation runt aktern."),
  move("pan-am", "Pan Am", 110, "LEFT_RIGHT", BUILT_IN_AIR, "Wave", "Aerial rotation över 90 grader runt fören."),
  move("back-pan-am", "Back Pan Am", 130, "LEFT_RIGHT", BUILT_IN_AIR, "Wave", "Aerial rotation över 90 grader runt aktern."),
  move("donkey-flip", "Donkey Flip", 80, "LEFT_RIGHT", BUILT_IN_AIR, "Aerial", "Aerial 360 graders längsrotation."),
  move("air-screw", "Air Screw", 140, "LEFT_RIGHT", BUILT_IN_AIR, "Aerial", "Aerial längsrotation där minst halva rotationen är fri från vattnet."),
  move("felix", "Felix", 40, "LEFT_RIGHT", [LINK, STYLE], "Aerial", "360 graders spin där minst halva tricket är inverterat."),
  move("flip-turn", "Flip Turn", 90, "LEFT_RIGHT", BUILT_IN_AIR, "Aerial", "Horisontell rotation följd av brant akterrotation."),
  move("helix", "Helix", 150, "LEFT_RIGHT", BUILT_IN_AIR, "Aerial", "270 graders spin, minst 180 grader inverterat."),
  move("pirouette", "Pirouette", 25, "LEFT_RIGHT", ALL, "Vertical", "Horisontell rotation på fören eller aktern."),
  move("cartwheel", "Cartwheel", 30, "LEFT_RIGHT", NO_STYLE, "Vertical", "Minst två sammanhängande vertikala ändar."),
  move("split-wheel", "Split-wheel", 40, "LEFT_RIGHT", ALL, "Vertical", "Två vertikala ändar sammanbundna med horisontell rotation."),
  move("woo-tricky", "Woo Tricky", 120, "LEFT_RIGHT", CLEAN_AIR_STYLE, "Vertical", "Tre sammanhängande ändar med start på aktern."),
  move("tricky-woo", "Tricky Woo", 160, "LEFT_RIGHT", CLEAN_AIR_STYLE, "Vertical", "Tre sammanhängande ändar med start på fören."),
  move("tricky-loop", "Tricky-Loop", 180, "LEFT_RIGHT", ALL, "Combo", "Tricky-sekvens som flyter direkt in i frontloop."),
  move("loop", "Loop", 60, "FRONT_BACK", ALL, "Vertical", "Front- eller backflip i feature.", { FRONT: 60, BACK: 90 }),
  move("space-godzilla", "Space Godzilla", 100, "LEFT_RIGHT", BUILT_IN_AIR, "Aerial", "Aerial loop med minst 90 graders twist."),
  move("mc-nasty", "Mc Nasty / Pistol Flip", 120, "LEFT_RIGHT", ALL, "Combo", "Rotation eller halv barrel roll som flyter in i loop."),
  move("three-point-loop", "Three Point Loop", 170, "LEFT_RIGHT", ALL, "Combo", "Backflip som flyter direkt in i frontflip."),
  move("lunar-orbit", "Lunar Orbit", 150, "LEFT_RIGHT", ALL, "Combo", "Rotation som flyter in i cartwheel-ände eller backloop."),
  move("lunar-loop", "Lunar-Loop", 170, "LEFT_RIGHT", ALL, "Combo", "Lunar Orbit-sekvens som fortsätter in i frontloop."),
  move("phonics-monkey", "Phonics Monkey", 140, "LEFT_RIGHT", CLEAN_AIR_STYLE, "Combo", "Pirouette följd av frontloop i en rörelse."),
  move("trophy-1", "Trophy Move 1", 60, "NONE", ALL, "Trophy", "Övrigt definierat trick på grundnivå."),
  move("trophy-2", "Trophy Move 2", 120, "NONE", ALL, "Trophy", "Övrigt definierat trick på hög nivå."),
  move("trophy-3", "Trophy Move 3", 180, "NONE", ALL, "Trophy", "Övrigt definierat trick på expertnivå."),
  move("entry-1", "Entry 1", 30, "NONE", ALL, "Entry", "Basic entry move."),
  move("entry-2", "Entry 2", 50, "NONE", ALL, "Entry", "Intermediate entry move."),
  move("entry-3", "Entry 3", 80, "NONE", ALL, "Entry", "Expert entry move."),
  move("gedi-flip", "Gedi Flip", 160, "LEFT_RIGHT", ALL, "Combo", "Aerial rotation som landar på aktern och flyter in i backloop."),
  move("vada-flip", "Vada Flip", 180, "LEFT_RIGHT", ALL, "Combo", "Aerial rotation som landar på fören och flyter in i frontloop."),
  move("side-kick", "Side Kick", 80, "LEFT_RIGHT", BUILT_IN_AIR, "Aerial", "Aerial rotation och direkt motrotation."),
  move("sasquatch", "Sasquatch", 80, "ONE_DIRECTION", BUILT_IN_AIR, "Aerial", "Aerial rotation runt båtens korta axel."),
  move("silly-flip", "Silly Flip", 170, "LEFT_RIGHT", BUILT_IN_AIR, "Aerial", "Aerial längsrotation följd av rotation runt korta axeln.")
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
  sourceUrl: "https://www.canoeicf.com/sites/default/files/2026_icf_canoe_freestyle_rules_appendices.pdf",
  trickDefinitions: moves,
  bonusDefinitions: icf2026Bonuses,
  competitionDefaults: { phases, duplicatePolicy: "FIRST_PER_DIRECTION" }
};
