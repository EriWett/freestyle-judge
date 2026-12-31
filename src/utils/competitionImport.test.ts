import { describe, expect, it } from "vitest";
import { createDemoCompetition } from "../data/demo";
import { readCompetitionFile } from "./export";

function file(value: unknown) {
  return new Blob([JSON.stringify(value)]) as File;
}

describe("competition import", () => {
  it("preserves legacy descriptions, results and phases while assigning rides to the new copy", async () => {
    const source = createDemoCompetition();
    source.ruleSet.trickDefinitions[0].description = "Legacy description";
    const copy = await readCompetitionFile(file({ format: "freestyle-judge", version: 1, competition: source }));
    expect(copy.id).not.toBe(source.id);
    expect(copy.phases).toEqual(source.phases);
    expect(copy.ruleSet).toEqual(source.ruleSet);
    expect(copy.rides).toEqual(source.rides.map(ride => ({ ...ride, competitionId: copy.id })));
    expect((await readCompetitionFile(file(source))).id).not.toBe(copy.id);
  });

  it("rejects incomplete phases, scoring rules and events before autosave", async () => {
    const source = createDemoCompetition();
    for (const patch of [{ phases: [null] }, { ruleSet: {} }, { settings: null },
      { rides: [{ ...source.rides[0], events: [null] }] }]) {
      await expect(readCompetitionFile(file({ ...source, ...patch }))).rejects.toThrow("Invalid");
    }
  });
});
