import { useRef, useState } from "react";
import type { Competition, Ride } from "../domain/models";
import { createId } from "../domain/models";
import type { View } from "../components/Shell";
import { exportCompetitionJson, exportResultsCsv, readCompetitionFile } from "../utils/export";

interface Props {
  competition: Competition;
  onUpdate: (competition: Competition | ((current: Competition) => Competition)) => void;
  onNavigate: (view: View) => void;
  onStartRide: (ride: Ride) => void;
  onImport: (competition: Competition) => void;
  onDelete: () => void;
}

export function DashboardPage({ competition, onNavigate, onStartRide, onImport, onDelete }: Props) {
  const [importError, setImportError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const phase = competition.phases[0];
  const competitors = competition.competitors.slice().sort((a, b) => a.sortOrder - b.sortOrder);
  const activeRide = competition.rides.find((ride) => ride.status === "IN_PROGRESS");
  let nextSlot: { competitorId: string; rideNumber: number } | null = null;
  for (let rideNumber = 1; rideNumber <= phase.ridesPerCompetitor && !nextSlot; rideNumber += 1) {
    const competitor = competitors.find((candidate) => !competition.rides.some((ride) => ride.phaseId === phase.id && ride.competitorId === candidate.id && ride.rideNumber === rideNumber));
    if (competitor) nextSlot = { competitorId: competitor.id, rideNumber };
  }
  const nextCompetitor = competitors.find((competitor) => competitor.id === (activeRide?.competitorId ?? nextSlot?.competitorId));
  const totalRides = competitors.length * phase.ridesPerCompetitor;
  const completedRides = competition.rides.filter((ride) => ride.phaseId === phase.id && ride.status === "COMPLETE").length;
  const progress = totalRides ? Math.round((completedRides / totalRides) * 100) : 0;

  const start = () => {
    if (activeRide) return onStartRide(activeRide);
    if (!nextSlot) return;
    onStartRide({
      id: createId("ride"), competitionId: competition.id, competitorId: nextSlot.competitorId,
      phaseId: phase.id, rideNumber: nextSlot.rideNumber, events: [], calculatedScore: 0,
      status: "IN_PROGRESS", startedAt: new Date().toISOString()
    });
  };

  const handleImport = async (file?: File) => {
    if (!file) return;
    try { onImport(await readCompetitionFile(file)); }
    catch (error) { setImportError(error instanceof Error ? error.message : "Importen misslyckades."); }
  };

  return (
    <div className="page dashboard-page">
      <header className="page-header dashboard-header">
        <div>
          <p className="eyebrow">Tävlingscentral</p>
          <h1>{competition.name}</h1>
          <div className="meta-row">
            <span className="feature-badge">{competition.featureType === "HOLE" ? "Hole / vals" : competition.featureType === "WAVE" ? "Wave" : "Custom feature"}</span>
            <span>{competition.ruleSet.name}</span><span>{competition.location}</span><span>{competition.date}</span>
          </div>
        </div>
        <div className="header-actions">
          <button className="button secondary" onClick={() => exportCompetitionJson(competition)}>Exportera JSON</button>
          <button className="button secondary" onClick={() => exportResultsCsv(competition)}>Resultat CSV</button>
          <button className="button ghost" onClick={() => inputRef.current?.click()}>Importera</button>
          <input ref={inputRef} hidden type="file" accept="application/json,.json" onChange={(event) => void handleImport(event.target.files?.[0])} />
        </div>
      </header>
      {importError && <div className="notice error">{importError}</div>}

      <section className="score-launch">
        <div className="launch-phase"><span>Aktuell fas</span><strong>{phase.name.toUpperCase()}</strong></div>
        <div className="next-athlete">
          <span>{activeRide ? "Pågående åk" : nextCompetitor ? "Nästa start" : "Fasen är klar"}</span>
          {nextCompetitor ? (
            <div><strong className="start-number">#{nextCompetitor.startNumber}</strong><div><h2>{nextCompetitor.name}</h2><p>{nextCompetitor.club} · Åk {activeRide?.rideNumber ?? nextSlot?.rideNumber}/{phase.ridesPerCompetitor}</p></div></div>
          ) : <h2>Alla åk är registrerade</h2>}
        </div>
        <button className="start-scoring" onClick={start} disabled={!nextCompetitor}>
          <span>{activeRide ? "Fortsätt domarläge" : "Starta domarläge"}</span><b>→</b>
        </button>
      </section>

      <section className="dashboard-grid">
        <article className="progress-card">
          <div className="section-title"><div><p className="eyebrow">Genomförande</p><h2>{completedRides} av {totalRides} åk klara</h2></div><strong>{progress}%</strong></div>
          <div className="progress-track"><span style={{ width: `${progress}%` }} /></div>
          <div className="progress-stats"><span><b>{competitors.length}</b> tävlande</span><span><b>{phase.ridesPerCompetitor}</b> åk per person</span><span><b>{phase.rideDurationSeconds}s</b> åktid</span></div>
        </article>
        <article className="leader-card">
          <p className="eyebrow">Senast registrerat</p>
          {competition.rides.filter((ride) => ride.status === "COMPLETE").slice(-1).map((ride) => {
            const athlete = competitors.find((item) => item.id === ride.competitorId);
            return <div key={ride.id} className="last-score"><strong>{ride.calculatedScore}</strong><span>poäng</span><p>#{athlete?.startNumber} {athlete?.name}, åk {ride.rideNumber}</p></div>;
          })}
          {!completedRides && <p>Inga avslutade åk ännu.</p>}
        </article>
      </section>

      <section className="quick-actions">
        <button onClick={() => onNavigate("competitors")}><span>02</span><strong>Tävlande</strong><small>Lägg till och ändra startordning</small><b>→</b></button>
        <button onClick={() => onNavigate("results")}><span>03</span><strong>Resultat</strong><small>Ranking och räknade åk</small><b>→</b></button>
        <button onClick={() => onNavigate("rules")}><span>04</span><strong>Trick & bonus</strong><small>Redigera tävlingens ruleset</small><b>→</b></button>
      </section>
      <div className="danger-zone"><button className="text-danger" onClick={onDelete}>Ta bort tävlingen</button></div>
    </div>
  );
}
