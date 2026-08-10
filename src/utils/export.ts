import type { Competition } from "../domain/models";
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

export function exportResultsCsv(competition: Competition): void {
  const phase = competition.phases[0];
  const rows = calculateClassRankings(competition.competitors, competition.rides, phase).flatMap((classGroup) => classGroup.entries.map(({ competitor, rides, result, rank }) => {
    const orderedRides = rides.slice().sort((a, b) => a.rideNumber - b.rideNumber);
    return [classGroup.className, rank, competitor.startNumber, competitor.name, competitor.club, ...Array.from({ length: phase.ridesPerCompetitor }, (_, index) => orderedRides.find((ride) => ride.rideNumber === index + 1)?.calculatedScore ?? ""), result.total];
  }));
  const header = ["Category", "Rank", "Start number", "Name", "Club", ...Array.from({ length: phase.ridesPerCompetitor }, (_, index) => `Ride ${index + 1}`), "Counting score"];
  const csv = [header, ...rows].map((row) => row.map((cell) => `"${String(cell ?? "").replaceAll('"', '""')}"`).join(",")).join("\n");
  download(csv, `${competition.name.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-results.csv`, "text/csv;charset=utf-8");
}

export async function readCompetitionFile(file: File): Promise<Competition> {
  const parsed = JSON.parse(await file.text()) as unknown;
  const wrapped = parsed && typeof parsed === "object" && "competition" in parsed
    ? (parsed as { competition?: unknown }).competition
    : parsed;
  const competition = wrapped as Partial<Competition> | null;
  if (!competition?.id || !Array.isArray(competition.competitors) || !Array.isArray(competition.rides)) {
    throw new Error("Filen innehåller inte en giltig Freestyle Judge-tävling.");
  }
  return { ...(competition as Competition), id: `${competition.id}-import-${Date.now().toString(36)}`, updatedAt: new Date().toISOString() };
}
