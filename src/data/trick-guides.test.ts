import { describe, expect, it } from "vitest";
import { icf2026RuleSet } from "./rules/icf-2026";
import { ICF_2026_APPENDIX_URL, icf2026TrickGuides } from "./trick-guides";

describe("ICF 2026 trick guide", () => {
  it("has exactly one guide for every ICF trick", () => {
    const ruleIds = icf2026RuleSet.trickDefinitions.map((trick) => trick.id).sort();
    const guideIds = icf2026TrickGuides.map((guide) => guide.trickId).sort();
    expect(guideIds).toEqual(ruleIds);
    expect(new Set(guideIds).size).toBe(guideIds.length);
  });

  it("uses secure external links", () => {
    expect(ICF_2026_APPENDIX_URL).toMatch(/^https:\/\//);
    for (const guide of icf2026TrickGuides) {
      if (guide.videoUrl) expect(guide.videoUrl).toMatch(/^https:\/\//);
    }
  });

  it("marks Entry and Trophy levels as competition-specific definitions", () => {
    const generic = icf2026TrickGuides.filter((guide) => guide.trickId.startsWith("entry-") || guide.trickId.startsWith("trophy-"));
    expect(generic).toHaveLength(6);
    expect(generic.every((guide) => guide.linkKind === "RULE_ONLY")).toBe(true);
  });
});
