import { useEffect, useMemo, useRef, useState } from "react";
import { Shell, type View } from "./components/Shell";
import type { AppState, Competition, Ride } from "./domain/models";
import { createDemoCompetition } from "./data/demo";
import { loadAppState, saveAppState } from "./storage/competitionStore";
import { DashboardPage } from "./pages/DashboardPage";
import { CompetitionWizard } from "./pages/CompetitionWizard";
import { CompetitorsPage } from "./pages/CompetitorsPage";
import { ScoringPage } from "./pages/ScoringPage";
import { ResultsPage } from "./pages/ResultsPage";
import { RulesPage } from "./pages/RulesPage";
import { TrickLibraryPage } from "./pages/TrickLibraryPage";
import { useI18n } from "./i18n";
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

export default function App() {
  const { t } = useI18n();
  const [state, setState] = useState<AppState | null>(null);
  const [view, setView] = useState<View>("dashboard");
  const [scoringRideId, setScoringRideId] = useState<string | null>(null);
  const hydrated = useRef(false);

  useEffect(() => {
    loadAppState().then((stored) => {
      setState(withCurrentLocalizedDescriptions(stored?.competitions?.length ? stored : initialState()));
      hydrated.current = true;
    });
  }, []);

  useEffect(() => {
    if (!state || !hydrated.current) return;
    const handle = window.setTimeout(() => void saveAppState(state), 120);
    return () => window.clearTimeout(handle);
  }, [state]);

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

  if (!state) return <div className="splash"><div className="splash-mark">FJ</div><strong>Freestyle Judge</strong><span>{t("loading")}</span></div>;

  const scoringRide = competition?.rides.find((ride) => ride.id === scoringRideId) ?? null;
  return (
    <Shell
      state={state}
      competition={competition}
      view={view}
      onNavigate={setView}
      onSelectCompetition={selectCompetition}
      onNewCompetition={() => setView("wizard")}
    >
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
