import type { ReactNode } from "react";
import type { AppState, Competition } from "../domain/models";
import { LanguageToggle, useI18n } from "../i18n";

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

export function Shell({ state, competition, view, onNavigate, onSelectCompetition, onNewCompetition, children }: Props) {
  const { t } = useI18n();
  const scoring = view === "scoring";
  const navItems: Array<{ view: View; label: string; mark: string }> = [
    { view: "dashboard", label: t("dashboard"), mark: "01" },
    { view: "competitors", label: t("competitors"), mark: "02" },
    { view: "results", label: t("results"), mark: "03" },
    { view: "rules", label: t("rules"), mark: "04" },
    { view: "guides", label: t("guides"), mark: "05" }
  ];
  return (
    <div className={scoring ? "app-shell scoring-active" : "app-shell"}>
      {!scoring && (
        <aside className="sidebar">
          <button className="brand" onClick={() => onNavigate("dashboard")} aria-label={t("goDashboard")}>
            <span className="brand-paddle">FJ</span>
            <span><strong>Freestyle</strong><small>Judge</small></span>
          </button>
          <div className="competition-switcher">
            <label htmlFor="competition-select">{t("activeCompetition")}</label>
            <select id="competition-select" value={competition?.id ?? ""} onChange={(event) => onSelectCompetition(event.target.value)}>
              {state.competitions.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </div>
          <nav aria-label={t("mainNavigation")} >
            {navItems.map((item) => (
              <button key={item.view} className={view === item.view ? "nav-item active" : "nav-item"} onClick={() => onNavigate(item.view)}>
                <span>{item.mark}</span>{item.label}
              </button>
            ))}
          </nav>
          <div className="sidebar-spacer" />
          <LanguageToggle />
          <div className="offline-note"><span className="status-light" /> {t("storedOnDevice")}</div>
          <button className="button secondary full" onClick={onNewCompetition}>+ {t("newCompetition")}</button>
        </aside>
      )}
      <main className={scoring ? "main scoring-main" : "main"}>{children}</main>
      {!scoring && (
        <section className="mobile-competition-bar" aria-label={t("activeCompetition")} >
          <label className="mobile-competition-field" htmlFor="mobile-competition-select">
            <span>{t("activeCompetition")}</span>
            <select id="mobile-competition-select" value={competition?.id ?? ""} onChange={(event) => onSelectCompetition(event.target.value)}>
              {state.competitions.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </label>
          <LanguageToggle compact /><button className="mobile-new-competition" onClick={onNewCompetition}>{t("newShort")}</button>
        </section>
      )}
      {!scoring && (
        <nav className="mobile-nav" aria-label={t("mobileNavigation")} >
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
