import { useRef, useState } from "react";
import type { Competition, Ride } from "../domain/models";
import { createId } from "../domain/models";
import type { View } from "../components/Shell";
import { exportCompetitionJson, exportResultsCsv, readCompetitionFile } from "../utils/export";
import { featureText, phaseText, useI18n } from "../i18n";

interface Props {
  competition: Competition;
  onUpdate: (competition: Competition | ((current: Competition) => Competition)) => void;
  onNavigate: (view: View) => void;
  onStartRide: (ride: Ride) => void;
  onImport: (competition: Competition) => void;
  onDelete: () => void;
}

export function DashboardPage({ competition, onNavigate, onStartRide, onImport, onDelete }: Props) {
  const { language, t } = useI18n();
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
    catch (error) { setImportError(error instanceof Error ? t("invalidImport") : t("importFailed")); }
  };

  return (
    <div className="page dashboard-page">
      <header className="page-header dashboard-header">
        <div>
          <p className="eyebrow">{t("competitionHub")}</p>
          <h1>{competition.name}</h1>
          <div className="meta-row">
            <span className="feature-badge">{featureText(competition.featureType, language)}</span>
            <span>{competition.rulesetId === "custom-local" ? (language === "sv" ? "Custom / Lokal" : "Custom / Local") : competition.ruleSet.name}</span><span>{competition.location}</span><span>{competition.date}</span>
          </div>
        </div>
        <div className="header-actions">
          <button className="button secondary" onClick={() => exportCompetitionJson(competition)}>{t("exportJson")}</button>
          <button className="button secondary" onClick={() => exportResultsCsv(competition)}>{t("resultsCsv")}</button>
          <button className="button ghost" onClick={() => inputRef.current?.click()}>{t("import")}</button>
          <input ref={inputRef} hidden type="file" accept="application/json,.json" onChange={(event) => void handleImport(event.target.files?.[0])} />
        </div>
      </header>
      {importError && <div className="notice error">{importError}</div>}

      <section className="score-launch">
        <div className="launch-phase"><span>{t("currentPhase")}</span><strong>{phaseText(phase.name, language).toUpperCase()}</strong></div>
        <div className="next-athlete">
          <span>{activeRide ? t("rideInProgress") : nextCompetitor ? t("nextStart") : t("phaseComplete")}</span>
          {nextCompetitor ? (
            <div><strong className="start-number">#{nextCompetitor.startNumber}</strong><div><h2>{nextCompetitor.name}</h2><p>{nextCompetitor.club} · {t("ride")} {activeRide?.rideNumber ?? nextSlot?.rideNumber}/{phase.ridesPerCompetitor}</p></div></div>
          ) : <h2>{t("allRidesRegistered")}</h2>}
        </div>
        <button className="start-scoring" onClick={start} disabled={!nextCompetitor}>
          <span>{activeRide ? t("continueScoring") : t("startScoring")}</span><b>→</b>
        </button>
      </section>

      <section className="dashboard-grid">
        <article className="progress-card">
          <div className="section-title"><div><p className="eyebrow">{t("progress")}</p><h2>{t("ridesComplete", { complete: completedRides, total: totalRides })}</h2></div><strong>{progress}%</strong></div>
          <div className="progress-track"><span style={{ width: `${progress}%` }} /></div>
          <div className="progress-stats"><span><b>{competitors.length}</b> {t("registeredCompetitors")}</span><span><b>{phase.ridesPerCompetitor}</b> {t("ridesPerPerson")}</span><span><b>{phase.rideDurationSeconds}s</b> {t("rideTime")}</span></div>
        </article>
        <article className="leader-card">
          <p className="eyebrow">{t("latestRecorded")}</p>
          {competition.rides.filter((ride) => ride.status === "COMPLETE").slice(-1).map((ride) => {
            const athlete = competitors.find((item) => item.id === ride.competitorId);
            return <div key={ride.id} className="last-score"><strong>{ride.calculatedScore}</strong><span>{t("points")}</span><p>#{athlete?.startNumber} {athlete?.name}, {t("ride").toLowerCase()} {ride.rideNumber}</p></div>;
          })}
          {!completedRides && <p>{t("noCompletedRides")}</p>}
        </article>
      </section>

      <section className="quick-actions">
        <button onClick={() => onNavigate("competitors")}><span>02</span><strong>{t("competitors")}</strong><small>{t("competitorsAction")}</small><b>→</b></button>
        <button onClick={() => onNavigate("results")}><span>03</span><strong>{t("results")}</strong><small>{t("resultsAction")}</small><b>→</b></button>
        <button onClick={() => onNavigate("rules")}><span>04</span><strong>{t("rules")}</strong><small>{t("rulesAction")}</small><b>→</b></button>
      </section>
      <div className="danger-zone"><button className="text-danger" onClick={onDelete}>{t("deleteCompetition")}</button></div>
    </div>
  );
}
