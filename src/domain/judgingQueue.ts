import type { Competition, CompetitionPhase } from "./models";

export function judgingQueue(competition: Competition, phase: CompetitionPhase) {
  const competitors = competition.competitors.slice().sort((a, b) => a.sortOrder - b.sortOrder);
  const competitorIds = new Set(competitors.map((competitor) => competitor.id));
  const rides = competition.rides.filter((ride) =>
    ride.phaseId === phase.id && competitorIds.has(ride.competitorId) &&
    ride.rideNumber >= 1 && ride.rideNumber <= phase.ridesPerCompetitor
  );
  const activeRide = rides.find((ride) => ride.status !== "COMPLETE");
  let nextSlot: { competitorId: string; rideNumber: number } | null = null;
  for (let rideNumber = 1; rideNumber <= phase.ridesPerCompetitor && !nextSlot; rideNumber += 1) {
    const competitor = competitors.find((candidate) =>
      !rides.some((ride) => ride.competitorId === candidate.id && ride.rideNumber === rideNumber)
    );
    if (competitor) nextSlot = { competitorId: competitor.id, rideNumber };
  }
  return { competitors, rides, activeRide, nextSlot };
}
