import { describe, expect, it } from "vitest";
import { createDemoCompetition } from "../data/demo";
import { calculateClassRankings } from "./scoring";
import type { Ride } from "./models";
import { createResultsCsv, readCompetitionFile } from "../utils/export";
import { judgingQueue } from "./judgingQueue";

describe("single-phase workflow with a multi-phase competition", () => {
  it("uses the first phase consistently and keeps unjudged phases in imported data", async () => {
    const competition = createDemoCompetition();
    const heat = { ...competition.phases[0], ridesPerCompetitor: 1 };
    const final = { ...heat, id: "final", name: "Final", ridesPerCompetitor: 2 };
    competition.phases = [heat, final];
    const athlete = competition.competitors[1];
    const heatRide: Ride = { id: "heat-ride", competitionId: competition.id, competitorId: athlete.id,
      phaseId: heat.id, status: "COMPLETE", rideNumber: 1, calculatedScore: 17, events: [] };
    const finalRide: Ride = { ...heatRide, id: "final-ride", phaseId: final.id, status: "IN_PROGRESS", calculatedScore: 9999 };
    competition.rides = [heatRide, finalRide];
    const imported = await readCompetitionFile(new File([JSON.stringify({ competition })], "event.json"));

    expect(imported.phases).toEqual([heat, final]);
    expect(imported.rides).toEqual([heatRide, finalRide]);
    const queue = judgingQueue(imported, imported.phases[0]);
    expect(queue.activeRide).toBeUndefined();
    expect(queue.rides).toEqual([heatRide]);
    expect(queue.nextSlot).toEqual({ competitorId: competition.competitors[0].id, rideNumber: 1 });

    const rankings = calculateClassRankings(imported.competitors, imported.rides, imported.phases[0]);
    expect(rankings.flatMap((group) => group.entries).find((entry) => entry.competitor.id === athlete.id)?.result.total).toBe(17);
    const csv = createResultsCsv(imported);
    expect(csv).toContain('"17","17"');
    expect(csv).not.toContain("9999");
    expect(csv).not.toContain("Ride 2");
  });
});
