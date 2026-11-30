import { calculateRideScore } from "../domain/scoring";
import type { Competition, Competitor, EventBonus, Ride, RideDirection, RideEvent } from "../domain/models";
import { cloneRuleSet } from "../domain/models";
import { icf2026RuleSet } from "./rules/icf-2026";

const competitors: Competitor[] = [
  { id: "demo-anna", startNumber: 11, name: "Anna Andersson", club: "Uppsala PK", category: "K1 Women", sortOrder: 0 },
  { id: "demo-johan", startNumber: 17, name: "Johan Berg", club: "Norrköping KK", category: "K1 Men", sortOrder: 1 },
  { id: "demo-lisa", startNumber: 24, name: "Lisa Nilsson", club: "Stockholms PK", category: "K1 Women", sortOrder: 2 },
  { id: "demo-erik", startNumber: 31, name: "Erik Karlsson", club: "Västerås KF", category: "K1 Men", sortOrder: 3 }
];

type EventSeed = [trickId: string, direction: RideDirection, bonusIds?: string[]];

function rideEvent(rideId: string, seed: EventSeed, order: number): RideEvent {
  return {
    id: `${rideId}-event-${order + 1}`,
    trickId: seed[0],
    direction: seed[1],
    bonuses: (seed[2] ?? []).map((bonusId): EventBonus => ({ bonusId })),
    timestamp: order * 2300,
    order,
    calculatedPoints: 0
  };
}

function completeRide(competitionId: string, competitorId: string, number: number, seeds: EventSeed[]): Ride {
  const id = `${competitorId}-ride-${number}`;
  const ride: Ride = {
    id,
    competitionId,
    competitorId,
    phaseId: "heat",
    rideNumber: number,
    events: seeds.map((seed, index) => rideEvent(id, seed, index)),
    calculatedScore: 0,
    status: "COMPLETE",
    startedAt: new Date(Date.now() - 3600000 + number * 60000).toISOString(),
    completedAt: new Date(Date.now() - 3500000 + number * 60000).toISOString()
  };
  ride.calculatedScore = calculateRideScore(ride, icf2026RuleSet).total;
  return ride;
}

export function createDemoCompetition(): Competition {
  const id = "demo-freestyle-competition";
  const ruleSet = cloneRuleSet(icf2026RuleSet, `${id}-rules`);
  const phases = [{ ...ruleSet.competitionDefaults.phases[0], advancingCompetitors: 0, startOrder: competitors.map((competitor) => competitor.id) }];
  ruleSet.competitionDefaults.phases = structuredClone(phases);
  const rides = [
    completeRide(id, "demo-anna", 1, [["spin", "LEFT"], ["blunt", "RIGHT", ["clean", "air"]], ["loop", "FRONT", ["clean"]]]),
    completeRide(id, "demo-anna", 2, [["spin", "RIGHT", ["clean"]], ["pan-am", "LEFT", ["huge", "style"]], ["loop", "BACK", ["air"]]]),
    completeRide(id, "demo-johan", 1, [["roundhouse", "LEFT", ["air"]], ["cartwheel", "RIGHT", ["clean"]], ["space-godzilla", "LEFT", ["huge"]]]),
    completeRide(id, "demo-johan", 2, [["blunt", "LEFT", ["air"]], ["air-screw", "RIGHT", ["huge", "style"]]]),
    completeRide(id, "demo-lisa", 1, [["spin", "LEFT", ["super-clean"]], ["split-wheel", "RIGHT", ["air"]], ["loop", "FRONT", ["huge"]]]),
    completeRide(id, "demo-lisa", 2, [["blunt", "RIGHT", ["clean"]], ["mc-nasty", "LEFT", ["air", "style"]]]),
    completeRide(id, "demo-erik", 1, [["spin", "RIGHT"], ["back-blunt", "LEFT", ["air"]], ["loop", "BACK", ["clean"]]])
  ];
  return {
    id,
    name: "Demo Freestyle Competition",
    date: new Date().toISOString().slice(0, 10),
    location: "Testforsen",
    rulesetId: "icf-2026",
    ruleSet,
    featureType: "HOLE",
    phases,
    categories: ["K1 Women", "K1 Men", "Junior"],
    settings: { featureAccess: "NON_ATTAINABLE", duplicatePolicy: "FIRST_PER_DIRECTION", autosave: true },
    competitors: structuredClone(competitors),
    rides,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
}
