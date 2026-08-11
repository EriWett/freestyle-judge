import { useMemo, useState } from "react";
import type { Competition, CompetitionPhase, CountingMethod, FeatureType } from "../domain/models";
import { cloneRuleSet, createId } from "../domain/models";
import { icf2026RuleSet } from "../data/rules/icf-2026";
import { customLocalRuleSet } from "../data/rules/custom-local";
import { countingText, useI18n } from "../i18n";

interface Props { onCancel: () => void; onSave: (competition: Competition) => void }

export function CompetitionWizard({ onCancel, onSave }: Props) {
  const { language, t } = useI18n();
  const steps = [t("wizardDetails"), t("wizardFeature"), t("wizardRules"), t("wizardFormat")];
  const [step, setStep] = useState(0);
  const [name, setName] = useState(() => t("newCompetitionName"));
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [location, setLocation] = useState("");
  const [feature, setFeature] = useState<FeatureType>("HOLE");
  const [ruleId, setRuleId] = useState<"icf-2026" | "custom-local">("icf-2026");
  const chosenRule = ruleId === "icf-2026" ? icf2026RuleSet : customLocalRuleSet;
  const [phases, setPhases] = useState<CompetitionPhase[]>(structuredClone(icf2026RuleSet.competitionDefaults.phases));

  const canContinue = useMemo(() => step !== 0 || Boolean(name.trim() && date && location.trim()), [step, name, date, location]);
  const chooseRule = (id: "icf-2026" | "custom-local") => {
    const rule = id === "icf-2026" ? icf2026RuleSet : customLocalRuleSet;
    setRuleId(id);
    setPhases(structuredClone(rule.competitionDefaults.phases));
  };
  const updatePhase = (index: number, patch: Partial<CompetitionPhase>) => setPhases((current) => current.map((phase, phaseIndex) => phaseIndex === index ? { ...phase, ...patch } : phase));
  const addPhase = () => {
    const number = phases.length + 1;
    setPhases((current) => [...current, { id: createId("phase"), name: `${language === "sv" ? "Fas" : "Phase"} ${number}`, ridesPerCompetitor: 3, rideDurationSeconds: 45, countingMethod: "BEST_TWO", advancingCompetitors: 5, startOrder: [] }]);
  };
  const finish = () => {
    const id = createId("competition");
    const now = new Date().toISOString();
    const ruleSet = cloneRuleSet(chosenRule, `${id}-rules`);
    ruleSet.competitionDefaults.phases = structuredClone(phases);
    onSave({
      id, name: name.trim(), date, location: location.trim(), rulesetId: ruleId, ruleSet,
      featureType: feature, phases: structuredClone(phases), categories: ["Open"],
      settings: { featureAccess: "NON_ATTAINABLE", duplicatePolicy: ruleSet.competitionDefaults.duplicatePolicy, autosave: true },
      competitors: [], rides: [], createdAt: now, updatedAt: now
    });
  };

  return (
    <div className="page wizard-page">
      <header className="wizard-top"><button className="button ghost" onClick={onCancel}>← {t("cancel")}</button><div><p className="eyebrow">{t("newCompetition")}</p><h1>{steps[step]}</h1></div><span>{t("step", { current: step + 1 })}</span></header>
      <div className="stepper">{steps.map((label, index) => <div key={label} className={index <= step ? "done" : ""}><span>{index + 1}</span><small>{label}</small></div>)}</div>

      <section className="wizard-card">
        {step === 0 && <div className="form-grid">
          <label className="field span-2">{t("competitionName")}<input autoFocus value={name} onChange={(event) => setName(event.target.value)} /></label>
          <label className="field">{t("date")}<input type="date" value={date} onChange={(event) => setDate(event.target.value)} /></label>
          <label className="field">{t("location")}<input value={location} placeholder={t("locationPlaceholder")} onChange={(event) => setLocation(event.target.value)} /></label>
        </div>}

        {step === 1 && <div className="choice-grid feature-choices">
          {([[
            "WAVE", "Wave", t("waveHelp"), "↝"
          ], ["HOLE", language === "sv" ? "Hole / vals" : "Hole", t("holeHelp"), "◉"], ["CUSTOM", "Custom", t("customHelp"), "◇"]] as const).map(([id, title, text, icon]) => (
            <button key={id} className={feature === id ? "choice-card selected" : "choice-card"} onClick={() => setFeature(id)}><span className="choice-icon">{icon}</span><strong>{title}</strong><small>{text}</small><b>{feature === id ? t("chosen") : t("choose")}</b></button>
          ))}
        </div>}

        {step === 2 && <div className="choice-grid ruleset-choices">
          <button className={ruleId === "icf-2026" ? "choice-card selected" : "choice-card"} onClick={() => chooseRule("icf-2026")}><span className="choice-kicker">{t("official")}</span><strong>ICF 2026</strong><small>{t("icfRulesHelp")}</small><b>{ruleId === "icf-2026" ? t("chosen") : t("choose")}</b></button>
          <button className={ruleId === "custom-local" ? "choice-card selected" : "choice-card"} onClick={() => chooseRule("custom-local")}><span className="choice-kicker">{t("flexible")}</span><strong>{language === "sv" ? "Custom / Lokal" : "Custom / Local"}</strong><small>{t("customRulesHelp")}</small><b>{ruleId === "custom-local" ? t("chosen") : t("choose")}</b></button>
        </div>}

        {step === 3 && <div className="format-editor">
          <div className="format-intro"><div><h2>{t("competitionPhases")}</h2><p>{t("phasesHelp")}</p></div><button className="button secondary" onClick={addPhase}>{t("addPhase")}</button></div>
          {phases.map((phase, index) => (
            <div className="phase-row" key={phase.id}>
              <label className="field">{t("phaseName")}<input value={phase.name} onChange={(event) => updatePhase(index, { name: event.target.value })} /></label>
              <label className="field">{t("rideCount")}<input type="number" min="1" max="10" value={phase.ridesPerCompetitor} onChange={(event) => updatePhase(index, { ridesPerCompetitor: Number(event.target.value) })} /></label>
              <label className="field">{t("rideTimeSeconds")}<input type="number" min="10" max="180" value={phase.rideDurationSeconds} onChange={(event) => updatePhase(index, { rideDurationSeconds: Number(event.target.value) })} /></label>
              <label className="field">{t("scoringMethod")}<select value={phase.countingMethod} onChange={(event) => updatePhase(index, { countingMethod: event.target.value as CountingMethod })}><option value="BEST">{countingText("BEST", language)}</option><option value="BEST_TWO">{countingText("BEST_TWO", language)}</option><option value="ALL">{countingText("ALL", language)}</option></select></label>
              <label className="field">{t("advancing")}<input type="number" min="0" value={phase.advancingCompetitors} onChange={(event) => updatePhase(index, { advancingCompetitors: Number(event.target.value) })} /></label>
              {phases.length > 1 && <button className="icon-button danger" aria-label={t("removePhase", { name: phase.name })} onClick={() => setPhases((current) => current.filter((_, phaseIndex) => phaseIndex !== index))}>×</button>}
            </div>
          ))}
        </div>}
      </section>

      <footer className="wizard-footer"><button className="button secondary" disabled={step === 0} onClick={() => setStep((current) => Math.max(0, current - 1))}>{t("back")}</button>{step < 3 ? <button className="button primary" disabled={!canContinue} onClick={() => setStep((current) => current + 1)}>{t("continue")}</button> : <button className="button primary" disabled={!phases.length} onClick={finish}>{t("createCompetition")}</button>}</footer>
    </div>
  );
}
