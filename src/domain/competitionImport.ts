import type { Competition } from "./models";

type Check = (value: unknown) => boolean;
const string: Check = value => typeof value === "string";
const number: Check = Number.isFinite;
const bool: Check = value => typeof value === "boolean";
const optional = (check: Check): Check => value => value === undefined || check(value);
const list = (check: Check): Check => value => Array.isArray(value) && value.every(check);
const oneOf = (...options: string[]): Check => value => typeof value === "string" && options.includes(value);
const record = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);
const fields = (schema: Record<string, Check>): Check => value =>
  record(value) && Object.entries(schema).every(([key, check]) => check(value[key]));
const positiveInteger: Check = value => typeof value === "number" && Number.isSafeInteger(value) && value > 0;
const description: Check = value => string(value) || fields({ en: string, sv: string })(value);
const policy = oneOf("FIRST_PER_DIRECTION", "ALLOW_REPEAT");
const phase = fields({
  id: string, name: string, ridesPerCompetitor: positiveInteger, rideDurationSeconds: number,
  countingMethod: oneOf("BEST", "BEST_TWO", "ALL"), advancingCompetitors: number, startOrder: list(string)
});
const calculation: Check = value => {
  if (!record(value)) return false;
  switch (value.type) {
    case "FIXED": return number(value.value);
    case "BASE_MULTIPLIER": return number(value.multiplier);
    case "TIERED_BASE": return list(fields({ value: number, maxBaseScore: optional(number) }))(value.tiers);
    default: return false;
  }
};
const trick = fields({
  id: string, name: string, shortName: string, description, baseScore: number,
  directionScores: optional(value => record(value) && Object.values(value).every(number)),
  directionType: oneOf("LEFT_RIGHT", "FRONT_BACK", "ONE_DIRECTION", "NONE"),
  applicableFeatures: list(oneOf("WAVE", "HOLE", "CUSTOM", "BOTH")), eligibleBonusIds: list(string),
  category: string, enabled: bool, sortOrder: number, ruleset: string
});
const bonus = fields({
  id: string, name: string, description, calculation, applicableTrickIds: list(string), enabled: bool, isLink: optional(bool)
});
const rideEvent = fields({
  id: string, trickId: string, direction: oneOf("LEFT", "RIGHT", "FRONT", "BACK", "ONE", "NONE"),
  bonuses: list(fields({ bonusId: string, linkedEventId: optional(string) })),
  timestamp: number, order: number, calculatedPoints: number
});
const competition = fields({
  id: string, name: string, date: string, location: string, rulesetId: string, createdAt: string, updatedAt: string,
  ruleSet: fields({ id: string, name: string, version: string, sourceUrl: optional(string),
    trickDefinitions: list(trick), bonusDefinitions: list(bonus),
    competitionDefaults: fields({ phases: list(phase), duplicatePolicy: policy })
  }),
  featureType: oneOf("WAVE", "HOLE", "CUSTOM"), categories: list(string),
  phases: value => Array.isArray(value) && value.length > 0 && value.every(phase),
  settings: fields({ featureAccess: oneOf("ATTAINABLE", "NON_ATTAINABLE"), duplicatePolicy: policy, autosave: bool }),
  competitors: list(fields({ id: string, name: string, startNumber: number, club: string,
    category: string, notes: optional(string), sortOrder: number })),
  rides: list(fields({ id: string, competitionId: string, competitorId: string, phaseId: string, rideNumber: number,
    events: list(rideEvent), calculatedScore: number, status: oneOf("DRAFT", "IN_PROGRESS", "COMPLETE"),
    startedAt: optional(string), completedAt: optional(string) }))
});

export function isCompetition(value: unknown): value is Competition {
  return competition(value);
}
