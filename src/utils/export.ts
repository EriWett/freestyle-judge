import { createId, type BonusDefinition, type Competition, type ScoringRuleSet, type TrickDefinition } from "../domain/models";
import { calculateClassRankings } from "../domain/scoring";

function download(contents: string, filename: string, type: string): void {
  const url = URL.createObjectURL(new Blob([contents], { type }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function exportCompetitionJson(competition: Competition): void {
  download(JSON.stringify({ format: "freestyle-judge", version: 1, competition }, null, 2), `${competition.name.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.json`, "application/json");
}

/** A portable, competition-independent list of editable tricks and bonuses. */
export function exportTrickListJson(ruleSet: ScoringRuleSet, competitionName: string): void {
  download(
    JSON.stringify({ format: "freestyle-judge-trick-list", version: 1, ruleSet: structuredClone(ruleSet) }, null, 2),
    `${competitionName.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-trick-list.json`,
    "application/json"
  );
}

export function createResultsCsv(competition: Competition): string {
  const phase = competition.phases[0];
  const rows = calculateClassRankings(competition.competitors, competition.rides, phase).flatMap((classGroup) => classGroup.entries.map(({ competitor, rides, result, rank }) => {
    const orderedRides = rides.slice().sort((a, b) => a.rideNumber - b.rideNumber);
    return [classGroup.className, rank, competitor.startNumber, competitor.name, competitor.club, ...Array.from({ length: phase.ridesPerCompetitor }, (_, index) => orderedRides.find((ride) => ride.rideNumber === index + 1)?.calculatedScore ?? ""), result.total];
  }));
  const header = ["Category", "Rank", "Start number", "Name", "Club", ...Array.from({ length: phase.ridesPerCompetitor }, (_, index) => `Ride ${index + 1}`), "Counting score"];
  return [header, ...rows].map((row) => row.map((cell) => `"${String(cell ?? "").replaceAll('"', '""')}"`).join(",")).join("\n");
}

export function exportResultsCsv(competition: Competition): void {
  download(createResultsCsv(competition), `${competition.name.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-results.csv`, "text/csv;charset=utf-8");
}

export async function readCompetitionFile(file: File): Promise<Competition> {
  const parsed = JSON.parse(await file.text()) as unknown;
  const wrapped = parsed && typeof parsed === "object" && "competition" in parsed
    ? (parsed as { competition?: unknown }).competition
    : parsed;
  const competition = wrapped as Partial<Competition> | null;
  if (!competition?.id || !Array.isArray(competition.competitors) || !Array.isArray(competition.rides) ||
      !Array.isArray(competition.phases) || !competition.phases.length) {
    throw new Error("Invalid Freestyle Judge competition file.");
  }
  return { ...(competition as Competition), id: `${competition.id}-import-${Date.now().toString(36)}`, updatedAt: new Date().toISOString() };
}


function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

/** Reads a portable list and gives every definition new ids to avoid collisions. */
export async function readTrickListFile(file: File, targetRuleSetId: string): Promise<Pick<ScoringRuleSet, "trickDefinitions" | "bonusDefinitions">> {
  const parsed: unknown = JSON.parse(await file.text());
  if (!isRecord(parsed) || parsed.format !== "freestyle-judge-trick-list" || !isRecord(parsed.ruleSet)) throw new Error("Invalid trick list.");
  const sourceTricks = parsed.ruleSet.trickDefinitions;
  const sourceBonuses = parsed.ruleSet.bonusDefinitions;
  if (!Array.isArray(sourceTricks) || !Array.isArray(sourceBonuses)) throw new Error("Invalid trick list.");
  const bonusIds = new Map<string, string>();
  const bonusDefinitions: BonusDefinition[] = sourceBonuses.map((raw) => {
    if (!isRecord(raw) || typeof raw.id !== "string" || typeof raw.name !== "string" || !isRecord(raw.calculation) || typeof raw.calculation.type !== "string") throw new Error("Invalid bonus definition.");
    const id = createId("bonus");
    bonusIds.set(raw.id, id);
    return { ...(raw as unknown as BonusDefinition), id, name: raw.name.trim(), enabled: raw.enabled !== false };
  });
  const validDirections = new Set(["LEFT_RIGHT", "FRONT_BACK", "ONE_DIRECTION", "NONE"]);
  const validFeatures = new Set(["WAVE", "HOLE", "CUSTOM", "BOTH"]);
  const trickDefinitions: TrickDefinition[] = sourceTricks.map((raw, index) => {
    if (!isRecord(raw) || typeof raw.name !== "string" || !raw.name.trim() || typeof raw.baseScore !== "number" || !validDirections.has(raw.directionType as string) || !Array.isArray(raw.applicableFeatures) || !(raw.applicableFeatures as unknown[]).every((feature) => typeof feature === "string" && validFeatures.has(feature))) throw new Error("Invalid trick definition.");
    const eligibleBonusIds = Array.isArray(raw.eligibleBonusIds) ? raw.eligibleBonusIds.filter((id): id is string => typeof id === "string" && bonusIds.has(id)).map((id) => bonusIds.get(id)!) : [];
    return { ...(raw as unknown as TrickDefinition), id: createId("trick"), name: raw.name.trim(), shortName: typeof raw.shortName === "string" && raw.shortName.trim() ? raw.shortName.trim() : raw.name.trim(), eligibleBonusIds, sortOrder: index, ruleset: targetRuleSetId, enabled: raw.enabled !== false };
  });
  if (!trickDefinitions.length) throw new Error("A trick list must contain at least one trick.");
  return { trickDefinitions, bonusDefinitions };
}
