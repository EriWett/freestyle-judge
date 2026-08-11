export type FeatureType = "WAVE" | "HOLE" | "CUSTOM";
export type ApplicableFeature = FeatureType | "BOTH";
export type DirectionType = "LEFT_RIGHT" | "FRONT_BACK" | "ONE_DIRECTION" | "NONE";
export type RideDirection = "LEFT" | "RIGHT" | "FRONT" | "BACK" | "ONE" | "NONE";
export type RideStatus = "DRAFT" | "IN_PROGRESS" | "COMPLETE";
export type CountingMethod = "BEST" | "BEST_TWO" | "ALL";
export type DuplicatePolicy = "FIRST_PER_DIRECTION" | "ALLOW_REPEAT";
export interface LocalizedText { en: string; sv: string }
export interface ScoreTier { maxBaseScore?: number; value: number }
export type BonusCalculation =
  | { type: "FIXED"; value: number }
  | { type: "TIERED_BASE"; tiers: ScoreTier[] }
  | { type: "BASE_MULTIPLIER"; multiplier: number };
export interface BonusDefinition {
  id: string; name: string; description: LocalizedText | string; calculation: BonusCalculation;
  applicableTrickIds: string[]; enabled: boolean; isLink?: boolean;
}
export interface TrickDefinition {
  id: string; name: string; shortName: string; baseScore: number;
  directionScores?: Partial<Record<RideDirection, number>>; description: LocalizedText | string;
  directionType: DirectionType; applicableFeatures: ApplicableFeature[];
  eligibleBonusIds: string[]; category: string; enabled: boolean; sortOrder: number; ruleset: string;
}
export interface CompetitionPhase {
  id: string; name: string; ridesPerCompetitor: number; rideDurationSeconds: number;
  countingMethod: CountingMethod; advancingCompetitors: number; startOrder: string[];
}
export interface ScoringRuleSet {
  id: string; name: string; version: string; sourceUrl?: string;
  trickDefinitions: TrickDefinition[]; bonusDefinitions: BonusDefinition[];
  competitionDefaults: { phases: CompetitionPhase[]; duplicatePolicy: DuplicatePolicy };
}
export interface Competitor {
  id: string; startNumber: number; name: string; club: string; category: string;
  notes?: string; sortOrder: number;
}
export interface EventBonus { bonusId: string; linkedEventId?: string }
export interface RideEvent {
  id: string; trickId: string; direction: RideDirection; bonuses: EventBonus[];
  timestamp: number; order: number; calculatedPoints: number;
}
export interface Ride {
  id: string; competitionId: string; competitorId: string; phaseId: string; rideNumber: number;
  events: RideEvent[]; calculatedScore: number; status: RideStatus;
  startedAt?: string; completedAt?: string;
}
export interface CompetitionSettings {
  featureAccess: "ATTAINABLE" | "NON_ATTAINABLE"; duplicatePolicy: DuplicatePolicy; autosave: boolean;
}
export interface Competition {
  id: string; name: string; date: string; location: string; rulesetId: string;
  ruleSet: ScoringRuleSet; featureType: FeatureType; phases: CompetitionPhase[];
  categories: string[]; settings: CompetitionSettings; competitors: Competitor[]; rides: Ride[];
  createdAt: string; updatedAt: string;
}
export interface AppState { competitions: Competition[]; activeCompetitionId: string | null }
export function createId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
export function cloneRuleSet(ruleSet: ScoringRuleSet, id = ruleSet.id): ScoringRuleSet {
  return { ...structuredClone(ruleSet), id };
}
export function directionsFor(type: DirectionType): RideDirection[] {
  if (type === "LEFT_RIGHT") return ["LEFT", "RIGHT"];
  if (type === "FRONT_BACK") return ["FRONT", "BACK"];
  if (type === "ONE_DIRECTION") return ["ONE"];
  return ["NONE"];
}
export function directionLabel(direction: RideDirection): string {
  return ({ LEFT: "L", RIGHT: "R", FRONT: "Front", BACK: "Back", ONE: "", NONE: "" })[direction];
}
