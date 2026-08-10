import type { ReactNode } from "react";
import type { AppState, Competition } from "../domain/models";

export type View = "dashboard" | "competitors" | "results" | "rules" | "guides" | "wizard" | "scoring";

interface Props {
  state: AppState;
  competition: Competition | null;
  view: View;
  onNavigate: (view: View) => void;
  onSelectCompetition: (id: string) => void;
  onNewCompetition: () => void;
  children: ReactNode;
}

const navItems: Array<{ view: View; label: string; mark: string }> = [
  { view: "dashboard", label: "Översikt", mark: "01" },
  { view: "competitors", label: "Tävlande", mark: "02" },
  { view: "results", label: "Resultat", mark: "03" },
  { view: "rules", label: "Trick & bonus", mark: "04" },
  { view: "guides", label: "Trickguide", mark: "05" }
];

export function Shell({ state, competition, view, onNavigate, onSelectCompetition, onNewCompetition, children }: Props) {
  const scoring = view === "scoring";
  return (
    <div className={scoring ? "app-shell scoring-active" : "app-shell"}>
      {!scoring && (
        <aside className="sidebar">
          <button className="brand" onClick={() => onNavigate("dashboard")} aria-label="Gå till översikten">
            <span className="brand-paddle">FJ</span>
            <span><strong>Freestyle</strong><small>Judge</small></span>
          </button>
          <div className="competition-switcher">
            <label htmlFor="competition-select">Aktiv tävling</label>
            <select id="competition-select" value={competition?.id ?? ""} onChange={(event) => onSelectCompetition(event.target.value)}>
              {state.competitions.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </div>
          <nav aria-label="Huvudnavigering">
            {navItems.map((item) => (
              <button key={item.view} className={view === item.view ? "nav-item active" : "nav-item"} onClick={() => onNavigate(item.view)}>
                <span>{item.mark}</span>{item.label}
              </button>
            ))}
          </nav>
          <div className="sidebar-spacer" />
          <div className="offline-note"><span className="status-light" /> Sparas på enheten</div>
          <button className="button secondary full" onClick={onNewCompetition}>+ Ny tävling</button>
        </aside>
      )}
      <main className={scoring ? "main scoring-main" : "main"}>{children}</main>
      {!scoring && (
        <section className="mobile-competition-bar" aria-label="Aktiv tävling">
          <label className="mobile-competition-field" htmlFor="mobile-competition-select">
            <span>Aktiv tävling</span>
            <select id="mobile-competition-select" value={competition?.id ?? ""} onChange={(event) => onSelectCompetition(event.target.value)}>
              {state.competitions.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </label>
          <button className="mobile-new-competition" onClick={onNewCompetition}>+ Ny</button>
        </section>
      )}
      {!scoring && (
        <nav className="mobile-nav" aria-label="Mobil navigering">
          {navItems.map((item) => (
            <button key={item.view} className={view === item.view ? "active" : ""} onClick={() => onNavigate(item.view)}>
              <span>{item.mark}</span>{item.label}
            </button>
          ))}
        </nav>
      )}
    </div>
  );
}
