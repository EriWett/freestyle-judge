import { useEffect, useMemo, useRef, useState } from "react";
import { Shell, type View } from "./components/Shell";
import type { AppState, Competition, Ride } from "./domain/models";
import { createDemoCompetition } from "./data/demo";
import { loadAppState, recoverAppState, saveAppState, SaveConflict, type SaveResult } from "./storage/competitionStore";
import { DashboardPage } from "./pages/DashboardPage";
import { CompetitionWizard } from "./pages/CompetitionWizard";
import { CompetitorsPage } from "./pages/CompetitorsPage";
import { ScoringPage } from "./pages/ScoringPage";
import { ResultsPage } from "./pages/ResultsPage";
import { RulesPage } from "./pages/RulesPage";
import { TrickLibraryPage } from "./pages/TrickLibraryPage";
import { phaseText, useI18n, type MessageKey } from "./i18n";
import { icf2026RuleSet } from "./data/rules/icf-2026";
import { customLocalRuleSet } from "./data/rules/custom-local";

const withCurrentLocalizedDescriptions = (appState: AppState): AppState => ({
  ...appState,
  competitions: appState.competitions.map((competition) => {
    const source = competition.rulesetId === "icf-2026" ? icf2026RuleSet : competition.rulesetId === "custom-local" ? customLocalRuleSet : null;
    if (!source) return competition;
    const trickDescriptions = new Map(source.trickDefinitions.map((item) => [item.id, item.description]));
    const bonusDescriptions = new Map(source.bonusDefinitions.map((item) => [item.id, item.description]));
    return {
      ...competition,
      ruleSet: {
        ...competition.ruleSet,
        trickDefinitions: competition.ruleSet.trickDefinitions.map((item) => ({ ...item, description: trickDescriptions.get(item.id) ?? item.description })),
        bonusDefinitions: competition.ruleSet.bonusDefinitions.map((item) => ({ ...item, description: bonusDescriptions.get(item.id) ?? item.description }))
      }
    };
  })
});

const initialState = (): AppState => {
  const demo = createDemoCompetition();
  return { competitions: [demo], activeCompetitionId: demo.id };
};

type SaveStatus = SaveResult | "saving" | "error" | "conflict" | "recoveryError";

const saveMessages: Record<SaveStatus, MessageKey> = {
  saved: "saveComplete", indexeddb: "savePrimaryOnly", local: "saveFallbackOnly",
  saving: "savePending", error: "saveFailed", conflict: "saveConflict", recoveryError: "recoveryFailed"
};

export default function App() {
  const { language, t } = useI18n();
  const [state, setState] = useState<AppState | null>(null);
  const [view, setView] = useState<View>("dashboard");
  const [scoringRideId, setScoringRideId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");
  const [saveAttempt, setSaveAttempt] = useState(0);
  const [recovering, setRecovering] = useState(false);
  const savedState = useRef<AppState | null>(null);

  useEffect(() => {
    let active = true;
    loadAppState().then((stored) => {
      if (!active) return;
      const loaded = withCurrentLocalizedDescriptions(stored ?? initialState());
      if (stored) savedState.current = loaded;
      setState(loaded);
    }).catch(() => {
      if (active) setLoadError(true);
    });
    return () => { active = false; };
  }, [loadAttempt]);

  useEffect(() => {
    if (!state || state === savedState.current) return;
    let active = true;
    setSaveStatus("saving");
    saveAppState(state).then((result) => {
      if (!active) return;
      savedState.current = state;
      setSaveStatus(result);
    }).catch((error: unknown) => {
      if (active) setSaveStatus(error instanceof SaveConflict ? "conflict" : "error");
    });
    return () => { active = false; };
  }, [state, saveAttempt]);

  useEffect(() => {
    if (!state || state === savedState.current) return;
    const warnUnsaved = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warnUnsaved);
    return () => window.removeEventListener("beforeunload", warnUnsaved);
  }, [state, saveStatus]);

  async function keepConflictCopy() {
    if (!state || recovering) return;
    setRecovering(true);
    try {
      const result = await recoverAppState(state, savedState.current, t("conflictCopySuffix"));
      savedState.current = result.state;
      setState(result.state);
      setSaveStatus(result.status);
      setView("dashboard");
    } catch {
      setSaveStatus("recoveryError");
    } finally {
      setRecovering(false);
    }
  }

  const competition = useMemo(() => {
    if (!state) return null;
    return state.competitions.find((item) => item.id === state.activeCompetitionId) ?? state.competitions[0] ?? null;
  }, [state]);

  const updateCompetition = (next: Competition | ((current: Competition) => Competition)) => {
    if (!competition) return;
    setState((currentState) => {
      if (!currentState) return currentState;
      return {
        ...currentState,
        competitions: currentState.competitions.map((item) => {
          if (item.id !== competition.id) return item;
          const updated = typeof next === "function" ? next(item) : next;
          return { ...updated, updatedAt: new Date().toISOString() };
        })
      };
    });
  };

  const addCompetition = (created: Competition) => {
    setState((current) => current ? { competitions: [...current.competitions, created], activeCompetitionId: created.id } : { competitions: [created], activeCompetitionId: created.id });
    setView("dashboard");
  };

  const importCompetition = (imported: Competition) => {
    setState((current) => current ? { competitions: [...current.competitions, imported], activeCompetitionId: imported.id } : { competitions: [imported], activeCompetitionId: imported.id });
    setView("dashboard");
  };

  const deleteCompetition = () => {
    if (!state || !competition || !window.confirm(t("deleteCompetitionConfirm", { name: competition.name }))) return;
    const remaining = state.competitions.filter((item) => item.id !== competition.id);
    setState({ competitions: remaining.length ? remaining : [createDemoCompetition()], activeCompetitionId: remaining[0]?.id ?? "demo-freestyle-competition" });
    setView("dashboard");
  };

  const startScoring = (ride: Ride) => {
    updateCompetition((current) => ({ ...current, rides: [...current.rides.filter((item) => item.id !== ride.id), ride] }));
    setScoringRideId(ride.id);
    setView("scoring");
  };

  const selectCompetition = (id: string) => {
    setState((current) => current ? { ...current, activeCompetitionId: id } : current);
    setView("dashboard");
  };

  if (recovering) return <div className="splash" role="status">{t("savePending")}</div>;
  if (!state) return <div className="splash">
    <div className="splash-mark">FJ</div><strong>Freestyle Judge</strong>
    {loadError ? <>
      <span role="alert">{t("loadFailed")}</span>
      <button className="button secondary" onClick={() => { setLoadError(false); setLoadAttempt((attempt) => attempt + 1); }}>{t("retryLoad")}</button>
    </> : <span>{t("loading")}</span>}
  </div>;

  const conflict = saveStatus === "conflict" || saveStatus === "recoveryError";
  const saveFailed = saveStatus === "error" || conflict;
  const scoringRide = competition?.rides.find((ride) => ride.id === scoringRideId && ride.phaseId === competition.phases[0]?.id) ?? null;
  return (
    <Shell
      state={state}
      competition={competition}
      view={view}
      onNavigate={setView}
      onSelectCompetition={selectCompetition}
      onNewCompetition={() => setView("wizard")}
    >
      <div className={saveFailed ? "save-status error" : "save-status"}>
        <span role={saveFailed ? "alert" : "status"}>{t(saveMessages[saveStatus])}</span>
        {saveStatus === "error" && <button className="mini-button" onClick={() => setSaveAttempt((attempt) => attempt + 1)}>{t("retrySave")}</button>}
        {conflict && <button className="mini-button" onClick={() => void keepConflictCopy()}>{t("keepConflictCopy")}</button>}
      </div>
      {competition && competition.phases.length > 1 && view !== "wizard" &&
        <p className="phase-scope">{t("singlePhaseNotice", { phase: phaseText(competition.phases[0].name, language) })}</p>}
      {view === "wizard" && <CompetitionWizard onCancel={() => setView("dashboard")} onSave={addCompetition} />}
      {competition && view === "dashboard" && (
        <DashboardPage competition={competition} onUpdate={updateCompetition} onNavigate={setView} onStartRide={startScoring} onImport={importCompetition} onDelete={deleteCompetition} />
      )}
      {competition && view === "competitors" && <CompetitorsPage competition={competition} onUpdate={updateCompetition} />}
      {competition && view === "results" && <ResultsPage competition={competition} />}
      {competition && view === "rules" && <RulesPage competition={competition} onUpdate={updateCompetition} />}
      {view === "guides" && <TrickLibraryPage />}
      {competition && view === "scoring" && scoringRide && (
        <ScoringPage
          competition={competition}
          ride={scoringRide}
          onChange={(ride) => updateCompetition((current) => ({ ...current, rides: current.rides.map((item) => item.id === ride.id ? ride : item) }))}
          onFinish={(ride) => {
            updateCompetition((current) => ({ ...current, rides: current.rides.map((item) => item.id === ride.id ? ride : item) }));
            setView("dashboard");
          }}
          onExit={() => setView("dashboard")}
        />
      )}
    </Shell>
  );
}
