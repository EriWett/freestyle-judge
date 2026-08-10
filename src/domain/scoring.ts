import type { BonusDefinition, CompetitionPhase, Competitor, EventBonus, Ride, RideDirection, ScoringRuleSet, TrickDefinition } from "./models";
import { directionsFor } from "./models";

export interface ValidationWarning { code: string; message: string; eventId?: string }
export interface BonusBreakdown { bonusId: string; name: string; points: number; linkedEventId?: string }
export interface EventScoreBreakdown {
  eventId: string; trickId: string; trickName: string; direction: RideDirection;
  basePoints: number; bonusPoints: number; total: number; bonuses: BonusBreakdown[]; valid: boolean;
}
export interface RideScoreResult { basePoints: number; bonusPoints: number; total: number; events: EventScoreBreakdown[]; warnings: ValidationWarning[] }
export interface PhaseScoreResult { total: number; countingRideIds: string[]; orderedRideIds: string[] }
export interface ClassRankingEntry { competitor: Competitor; rides: Ride[]; result: PhaseScoreResult; rank: number }
export interface ClassRankingGroup { classKey: string; className: string; entries: ClassRankingEntry[] }

export function scoreForDirection(trick: TrickDefinition, direction: RideDirection): number {
  return trick.directionScores?.[direction] ?? trick.baseScore;
}
export function calculateBonusPoints(definition: BonusDefinition, baseScore: number): number {
  const calculation = definition.calculation;
  if (calculation.type === "FIXED") return calculation.value;
  if (calculation.type === "BASE_MULTIPLIER") return Math.round(baseScore * calculation.multiplier);
  return calculation.tiers.find((candidate) => candidate.maxBaseScore === undefined || baseScore <= candidate.maxBaseScore)?.value ?? 0;
}
function bonusIsEligible(definition: BonusDefinition, trick: TrickDefinition): boolean {
  const applies = definition.applicableTrickIds.includes("*") || definition.applicableTrickIds.includes(trick.id);
  return definition.enabled && applies && trick.eligibleBonusIds.includes(definition.id);
}
function validateLink(bonus: EventBonus, eventIndex: number, ride: Ride, ruleSet: ScoringRuleSet): boolean {
  if (!bonus.linkedEventId) return false;
  const linkedIndex = ride.events.findIndex((event) => event.id === bonus.linkedEventId);
  if (linkedIndex < 0 || Math.abs(linkedIndex - eventIndex) !== 1) return false;
  const linkedEvent = ride.events[linkedIndex];
  const linkDefinition = ruleSet.bonusDefinitions.find((definition) => definition.id === bonus.bonusId && definition.isLink);
  const linkedTrick = ruleSet.trickDefinitions.find((trick) => trick.id === linkedEvent.trickId);
  if (!linkDefinition || !linkedTrick || !bonusIsEligible(linkDefinition, linkedTrick)) return false;
  return linkedEvent.bonuses.some((linkedBonus) => linkedBonus.bonusId === bonus.bonusId && linkedBonus.linkedEventId === ride.events[eventIndex].id);
}
export function calculateRideScore(ride: Ride, ruleSet: ScoringRuleSet): RideScoreResult {
  const warnings: ValidationWarning[] = [];
  const seen = new Set<string>();
  const orderedEvents = ride.events.slice().sort((a, b) => a.order - b.order);
  const scoringRide = { ...ride, events: orderedEvents };
  const events: EventScoreBreakdown[] = orderedEvents.map((event, eventIndex) => {
    const trick = ruleSet.trickDefinitions.find((candidate) => candidate.id === event.trickId);
    const invalid = (name: string): EventScoreBreakdown => ({
      eventId: event.id, trickId: event.trickId, trickName: name, direction: event.direction,
      basePoints: 0, bonusPoints: 0, total: 0, bonuses: [], valid: false
    });
    if (!trick || !trick.enabled) {
      warnings.push({ code: "UNKNOWN_TRICK", message: "Tricket saknas eller är inaktiverat.", eventId: event.id });
      return invalid("Okänt trick");
    }
    if (!directionsFor(trick.directionType).includes(event.direction)) {
      warnings.push({ code: "INVALID_DIRECTION", message: `${trick.name} kan inte registreras i vald riktning.`, eventId: event.id });
      return invalid(trick.name);
    }
    const duplicateKey = `${event.trickId}:${event.direction}`;
    if (ruleSet.competitionDefaults.duplicatePolicy === "FIRST_PER_DIRECTION" && seen.has(duplicateKey)) {
      warnings.push({ code: "DUPLICATE_TRICK", message: `${trick.name} ${event.direction} räknas redan i åket.`, eventId: event.id });
      return invalid(trick.name);
    }
    seen.add(duplicateKey);
    const basePoints = scoreForDirection(trick, event.direction);
    const bonusIds = new Set<string>();
    const bonuses = event.bonuses.flatMap((bonus): BonusBreakdown[] => {
      if (bonusIds.has(bonus.bonusId)) {
        warnings.push({ code: "DUPLICATE_BONUS", message: "Samma bonus kan bara räknas en gång per trick.", eventId: event.id });
        return [];
      }
      bonusIds.add(bonus.bonusId);
      const definition = ruleSet.bonusDefinitions.find((candidate) => candidate.id === bonus.bonusId);
      if (!definition || !bonusIsEligible(definition, trick)) {
        warnings.push({ code: "INELIGIBLE_BONUS", message: `${definition?.name ?? "Bonusen"} är inte tillåten för ${trick.name}.`, eventId: event.id });
        return [];
      }
      if (definition.isLink && !validateLink(bonus, eventIndex, scoringRide, ruleSet)) {
        warnings.push({ code: "INVALID_LINK", message: "Link kräver två intilliggande och ömsesidigt länkade trick.", eventId: event.id });
        return [];
      }
      return [{ bonusId: definition.id, name: definition.name, points: calculateBonusPoints(definition, basePoints), linkedEventId: bonus.linkedEventId }];
    });
    const bonusPoints = bonuses.reduce((sum, bonus) => sum + bonus.points, 0);
    return {
      eventId: event.id, trickId: trick.id, trickName: trick.name, direction: event.direction,
      basePoints, bonusPoints, total: basePoints + bonusPoints, bonuses, valid: true
    };
  });
  return {
    basePoints: events.reduce((sum, event) => sum + event.basePoints, 0),
    bonusPoints: events.reduce((sum, event) => sum + event.bonusPoints, 0),
    total: events.reduce((sum, event) => sum + event.total, 0),
    events, warnings
  };
}
export function calculatePhaseScore(rides: Ride[], phase: CompetitionPhase): PhaseScoreResult {
  const completed = rides.filter((ride) => ride.phaseId === phase.id && ride.status === "COMPLETE");
  const ordered = completed.slice().sort((a, b) => b.calculatedScore - a.calculatedScore || a.rideNumber - b.rideNumber);
  const count = phase.countingMethod === "ALL" ? ordered.length : phase.countingMethod === "BEST_TWO" ? 2 : 1;
  const counting = ordered.slice(0, count);
  return { total: counting.reduce((sum, ride) => sum + ride.calculatedScore, 0), countingRideIds: counting.map((ride) => ride.id), orderedRideIds: ordered.map((ride) => ride.id) };
}

export function normalizeClassName(className: string): string {
  return (className.trim() || "Open").normalize("NFKC").replace(/\s+/g, " ").toLocaleLowerCase("sv-SE");
}

export function calculateClassRankings(competitors: Competitor[], rides: Ride[], phase: CompetitionPhase): ClassRankingGroup[] {
  const groups = new Map<string, { className: string; competitors: Competitor[] }>();
  competitors.slice().sort((a, b) => a.sortOrder - b.sortOrder).forEach((competitor) => {
    const className = competitor.category.trim() || "Open";
    const classKey = normalizeClassName(className);
    const group = groups.get(classKey);
    if (group) group.competitors.push(competitor);
    else groups.set(classKey, { className, competitors: [competitor] });
  });

  return Array.from(groups, ([classKey, group]) => ({
    classKey,
    className: group.className,
    entries: group.competitors.map((competitor) => {
      const competitorRides = rides.filter((ride) => ride.competitorId === competitor.id && ride.phaseId === phase.id && ride.status === "COMPLETE");
      return { competitor, rides: competitorRides, result: calculatePhaseScore(competitorRides, phase), rank: 0 };
    }).sort((a, b) => b.result.total - a.result.total || a.competitor.startNumber - b.competitor.startNumber)
      .map((entry, index) => ({ ...entry, rank: index + 1 }))
  })).sort((a, b) => a.className.localeCompare(b.className, "sv-SE", { sensitivity: "base", numeric: true }));
}
