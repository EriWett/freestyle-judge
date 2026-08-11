import { describe, expect, it } from "vitest";
import { icf2026RuleSet } from "../data/rules/icf-2026";
import { ICF_2026_APPENDIX_URL, icf2026TrickGuides } from "../data/trick-guides";
import { localize } from ".";

describe("bilingual rule content", () => {
  it("provides English and Swedish descriptions for every ICF trick and bonus", () => {
    for (const item of [...icf2026RuleSet.trickDefinitions, ...icf2026RuleSet.bonusDefinitions]) {
      expect(localize(item.description, "en").trim()).not.toBe("");
      expect(localize(item.description, "sv").trim()).not.toBe("");
    }
  });

  it("provides English and Swedish judging focus for every guide", () => {
    for (const guide of icf2026TrickGuides) {
      expect(localize(guide.judgingFocus, "en").trim()).not.toBe("");
      expect(localize(guide.judgingFocus, "sv").trim()).not.toBe("");
    }
  });

  it("links to the official ICF 2026 appendix", () => {
    expect(ICF_2026_APPENDIX_URL).toBe("https://www.canoeicf.com/sites/default/files/2026_cfr_appendices_track_change.pdf");
    expect(icf2026RuleSet.sourceUrl).toBe(ICF_2026_APPENDIX_URL);
  });

  it("keeps legacy string descriptions readable", () => {
    expect(localize("Legacy custom description", "en")).toBe("Legacy custom description");
    expect(localize("Äldre egen beskrivning", "sv")).toBe("Äldre egen beskrivning");
  });
});
