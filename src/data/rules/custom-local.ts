import type { BonusDefinition, ScoringRuleSet, TrickDefinition } from "../../domain/models";

const bonuses: BonusDefinition[] = [
  { id: "local-clean", name: "Clean", description: { en: "A clear and controlled execution.", sv: "Tydligt och kontrollerat utförande." }, calculation: { type: "FIXED", value: 10 }, applicableTrickIds: ["*"], enabled: true },
  { id: "local-air", name: "Air", description: { en: "The boat leaves the water.", sv: "Båten lämnar vattnet." }, calculation: { type: "FIXED", value: 20 }, applicableTrickIds: ["*"], enabled: true },
  { id: "local-style", name: "Style", description: { en: "Additional style or difficulty.", sv: "Extra stil eller svårighet." }, calculation: { type: "FIXED", value: 15 }, applicableTrickIds: ["*"], enabled: true },
  { id: "local-link", name: "Link", description: { en: "Two tricks connect without a pause.", sv: "Två trick sitter ihop utan paus." }, calculation: { type: "FIXED", value: 10 }, applicableTrickIds: ["*"], enabled: true, isLink: true }
];

function trick(id: string, name: string, score: number, directionType: TrickDefinition["directionType"], feature: TrickDefinition["applicableFeatures"], category: string, sortOrder: number): TrickDefinition {
  return {
    id, name, shortName: name, baseScore: score, description: { en: "A freely editable local trick.", sv: "Fritt redigerbart lokalt trick." },
    directionType, applicableFeatures: feature, eligibleBonusIds: bonuses.map((bonus) => bonus.id),
    category, enabled: true, sortOrder, ruleset: "custom-local"
  };
}

export const customLocalRuleSet: ScoringRuleSet = {
  id: "custom-local",
  name: "Custom / Local",
  version: "1.0",
  trickDefinitions: [
    trick("local-spin", "Spin", 10, "LEFT_RIGHT", ["BOTH"], "Basics", 0),
    trick("local-surf", "Surf", 5, "FRONT_BACK", ["WAVE"], "Basics", 1),
    trick("local-side-surf", "Side surf", 5, "LEFT_RIGHT", ["HOLE"], "Basics", 2),
    trick("local-shuvit", "Shuvit", 15, "LEFT_RIGHT", ["WAVE"], "Wave", 3),
    trick("local-cartwheel", "Cartwheel", 30, "LEFT_RIGHT", ["HOLE"], "Vertical", 4),
    trick("local-loop", "Loop", 50, "FRONT_BACK", ["HOLE"], "Vertical", 5),
    trick("local-roll", "Roll", 10, "LEFT_RIGHT", ["BOTH"], "Play", 6),
    trick("local-hand-roll", "Hand roll", 25, "LEFT_RIGHT", ["BOTH"], "Play", 7),
    trick("local-paddle-spin", "Paddle spin", 15, "NONE", ["BOTH"], "Play", 8),
    trick("local-mystery", "Mystery move", 40, "NONE", ["CUSTOM"], "Play", 9)
  ],
  bonusDefinitions: bonuses,
  competitionDefaults: {
    duplicatePolicy: "ALLOW_REPEAT",
    phases: [{ id: "heat", name: "Alla", ridesPerCompetitor: 3, rideDurationSeconds: 45, countingMethod: "BEST", advancingCompetitors: 0, startOrder: [] }]
  }
};

export const availableRuleSets = [customLocalRuleSet];
