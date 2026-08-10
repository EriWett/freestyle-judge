import { describe, expect, it } from "vitest";
import type { Competitor, EventBonus, Ride, RideDirection, RideEvent, ScoringRuleSet } from "./models";
import { calculateClassRankings, calculatePhaseScore, calculateRideScore, normalizeClassName } from "./scoring";
import { icf2026RuleSet } from "../data/rules/icf-2026";
import { customLocalRuleSet } from "../data/rules/custom-local";

function event(id: string, trickId: string, direction: RideDirection, bonuses: EventBonus[] = [], order = 0): RideEvent {
  return { id, trickId, direction, bonuses, timestamp: order * 1000, order, calculatedPoints: 0 };
}
function ride(id: string, events: RideEvent[], score = 0): Ride {
  return { id, competitionId: "test", competitorId: "athlete", phaseId: "heat", rideNumber: 1, events, calculatedScore: score, status: "COMPLETE" };
}

describe("calculateRideScore", () => {
  it("scores a trick without bonus", () => {
    expect(calculateRideScore(ride("r1", [event("e1", "spin", "LEFT")]), icf2026RuleSet).total).toBe(10);
  });
  it("scores left and right variants independently", () => {
    const result = calculateRideScore(ride("r1", [event("e1", "spin", "LEFT", [], 0), event("e2", "spin", "RIGHT", [], 1)]), icf2026RuleSet);
    expect(result.total).toBe(20);
    expect(result.warnings).toHaveLength(0);
  });
  it("uses front and back direction-specific values", () => {
    const result = calculateRideScore(ride("r1", [event("e1", "loop", "FRONT", [], 0), event("e2", "loop", "BACK", [], 1)]), icf2026RuleSet);
    expect(result.basePoints).toBe(150);
  });
  it("sums several tricks", () => {
    const result = calculateRideScore(ride("r1", [event("e1", "spin", "LEFT", [], 0), event("e2", "blunt", "RIGHT", [], 1), event("e3", "loop", "FRONT", [], 2)]), icf2026RuleSet);
    expect(result.total).toBe(120);
  });
  it("applies a tiered ICF bonus", () => {
    const result = calculateRideScore(ride("r1", [event("e1", "blunt", "LEFT", [{ bonusId: "air" }])]), icf2026RuleSet);
    expect(result).toMatchObject({ basePoints: 50, bonusPoints: 30, total: 80 });
  });
  it("accumulates multiple eligible bonuses", () => {
    const result = calculateRideScore(ride("r1", [event("e1", "blunt", "LEFT", [{ bonusId: "clean" }, { bonusId: "air" }, { bonusId: "style" }])]), icf2026RuleSet);
    expect(result.total).toBe(130);
  });
  it("rejects an ineligible bonus with a transparent warning", () => {
    const result = calculateRideScore(ride("r1", [event("e1", "felix", "LEFT", [{ bonusId: "air" }])]), icf2026RuleSet);
    expect(result.total).toBe(40);
    expect(result.warnings[0].code).toBe("INELIGIBLE_BONUS");
  });
  it("awards Link to both consecutive tricks", () => {
    const first = event("e1", "blunt", "LEFT", [{ bonusId: "link", linkedEventId: "e2" }], 0);
    const second = event("e2", "pan-am", "RIGHT", [{ bonusId: "link", linkedEventId: "e1" }], 1);
    const result = calculateRideScore(ride("r1", [first, second]), icf2026RuleSet);
    expect(result.basePoints).toBe(160);
    expect(result.bonusPoints).toBe(50);
    expect(result.total).toBe(210);
  });
  it("uses a changed custom rule profile without engine changes", () => {
    const changed: ScoringRuleSet = structuredClone(customLocalRuleSet);
    changed.trickDefinitions.find((trick) => trick.id === "local-spin")!.baseScore = 77;
    changed.bonusDefinitions.find((bonus) => bonus.id === "local-clean")!.calculation = { type: "FIXED", value: 23 };
    const result = calculateRideScore(ride("r1", [event("e1", "local-spin", "LEFT", [{ bonusId: "local-clean" }])]), changed);
    expect(result.total).toBe(100);
  });
});

describe("calculatePhaseScore", () => {
  const complete = (id: string, value: number, rideNumber: number): Ride => ({ ...ride(id, [], value), calculatedScore: value, rideNumber });
  it("sums all rides", () => {
    const phase = { ...customLocalRuleSet.competitionDefaults.phases[0], countingMethod: "ALL" as const };
    expect(calculatePhaseScore([complete("r1", 100, 1), complete("r2", 80, 2), complete("r3", 60, 3)], phase).total).toBe(240);
  });
  it("selects the best ride", () => {
    const phase = { ...customLocalRuleSet.competitionDefaults.phases[0], countingMethod: "BEST" as const };
    expect(calculatePhaseScore([complete("r1", 100, 1), complete("r2", 180, 2), complete("r3", 60, 3)], phase).countingRideIds).toEqual(["r2"]);
  });
  it("selects the best two rides", () => {
    const phase = { ...icf2026RuleSet.competitionDefaults.phases[0], countingMethod: "BEST_TWO" as const };
    const result = calculatePhaseScore([complete("r1", 100, 1), complete("r2", 180, 2), complete("r3", 60, 3)], phase);
    expect(result.total).toBe(280);
    expect(result.countingRideIds).toEqual(["r2", "r1"]);
  });
});

describe("calculateClassRankings", () => {
  const competitor = (id: string, startNumber: number, category: string, sortOrder: number): Competitor => ({
    id, startNumber, category, sortOrder, name: id, club: "Testklubb"
  });
  const scoredRide = (id: string, competitorId: string, value: number): Ride => ({
    ...ride(id, [], value), competitorId, calculatedScore: value
  });
  const phase = { ...customLocalRuleSet.competitionDefaults.phases[0], countingMethod: "BEST" as const };

  it("normalizes class names without case sensitivity or extra whitespace", () => {
    expect(normalizeClassName("  Herr ")).toBe(normalizeClassName("herr"));
    expect(normalizeClassName("H 50")).toBe(normalizeClassName("h  50"));
  });

  it("creates a separate ranking per normalized class", () => {
    const competitors = [
      competitor("herr-low", 11, "Herr", 0),
      competitor("dam-high", 17, "Dam", 1),
      competitor("herr-high", 24, "herr", 2),
      competitor("junior", 31, "Junior", 3)
    ];
    const rides = [
      scoredRide("r1", "herr-low", 100),
      scoredRide("r2", "dam-high", 900),
      scoredRide("r3", "herr-high", 200),
      scoredRide("r4", "junior", 300)
    ];
    const groups = calculateClassRankings(competitors, rides, phase);
    const herr = groups.find((group) => group.classKey === "herr")!;
    expect(groups).toHaveLength(3);
    expect(herr.className).toBe("Herr");
    expect(herr.entries.map((entry) => [entry.competitor.id, entry.rank])).toEqual([["herr-high", 1], ["herr-low", 2]]);
    expect(groups.find((group) => group.classKey === "dam")!.entries[0].rank).toBe(1);
  });
});
