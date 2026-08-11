import { useRef, useState } from "react";
import type { ApplicableFeature, BonusDefinition, Competition, DirectionType, TrickDefinition } from "../domain/models";
import { createId } from "../domain/models";
import { icf2026RuleSet } from "../data/rules/icf-2026";
import { localize, useI18n } from "../i18n";
import { exportTrickListJson, readTrickListFile } from "../utils/export";

interface Props {
  competition: Competition;
  onUpdate: (competition: Competition | ((current: Competition) => Competition)) => void;
}

const featureValue = (trick: TrickDefinition): ApplicableFeature => trick.applicableFeatures.includes("BOTH") ? "BOTH" : trick.applicableFeatures[0] ?? "BOTH";

export function RulesPage({ competition, onUpdate }: Props) {
  const { language, t } = useI18n();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [newTrick, setNewTrick] = useState({ name: "", score: "10", direction: "LEFT_RIGHT" as DirectionType, feature: "BOTH" as ApplicableFeature, category: "Custom" });
  const [newBonus, setNewBonus] = useState({ name: "", value: "10" });
  const trickListInput = useRef<HTMLInputElement>(null);
  const tricks = competition.ruleSet.trickDefinitions.slice().sort((a, b) => a.sortOrder - b.sortOrder);
  const bonuses = competition.ruleSet.bonusDefinitions;

  const updateRule = (ruleSet: Competition["ruleSet"]) => onUpdate((current) => ({ ...current, ruleSet }));
  const updateTrick = (id: string, patch: Partial<TrickDefinition>) => updateRule({ ...competition.ruleSet, trickDefinitions: competition.ruleSet.trickDefinitions.map((trick) => trick.id === id ? { ...trick, ...patch } : trick) });
  const moveTrick = (id: string, offset: number) => {
    const index = tricks.findIndex((trick) => trick.id === id);
    const target = index + offset;
    if (target < 0 || target >= tricks.length) return;
    const reordered = [...tricks];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    updateRule({ ...competition.ruleSet, trickDefinitions: reordered.map((trick, sortOrder) => ({ ...trick, sortOrder })) });
  };
  const duplicate = (source: TrickDefinition) => {
    const copy = { ...structuredClone(source), id: createId("trick"), name: `${source.name} ${t("copySuffix")}`, shortName: `${source.shortName} ${t("copySuffix")}`, sortOrder: tricks.length, ruleset: competition.ruleSet.id };
    updateRule({ ...competition.ruleSet, trickDefinitions: [...competition.ruleSet.trickDefinitions, copy] });
  };
  const removeTrick = (trick: TrickDefinition) => {
    if (!window.confirm(t("deleteTrickConfirm", { name: trick.name }))) return;
    updateRule({ ...competition.ruleSet, trickDefinitions: competition.ruleSet.trickDefinitions.filter((item) => item.id !== trick.id) });
  };
  const addTrick = (event: React.FormEvent) => {
    event.preventDefault();
    if (!newTrick.name.trim()) return;
    const trick: TrickDefinition = {
      id: createId("trick"), name: newTrick.name.trim(), shortName: newTrick.name.trim(), baseScore: Number(newTrick.score),
      description: { en: "Competition-specific trick.", sv: "Tävlingsspecifikt trick." }, directionType: newTrick.direction, applicableFeatures: [newTrick.feature],
      eligibleBonusIds: bonuses.filter((bonus) => bonus.enabled).map((bonus) => bonus.id), category: newTrick.category.trim() || "Custom",
      enabled: true, sortOrder: tricks.length, ruleset: competition.ruleSet.id
    };
    updateRule({ ...competition.ruleSet, trickDefinitions: [...competition.ruleSet.trickDefinitions, trick] });
    setNewTrick({ name: "", score: "10", direction: "LEFT_RIGHT", feature: "BOTH", category: "Custom" });
  };
  const toggleEligibility = (trick: TrickDefinition, bonusId: string) => updateTrick(trick.id, {
    eligibleBonusIds: trick.eligibleBonusIds.includes(bonusId) ? trick.eligibleBonusIds.filter((id) => id !== bonusId) : [...trick.eligibleBonusIds, bonusId]
  });
  const addBonus = (event: React.FormEvent) => {
    event.preventDefault();
    if (!newBonus.name.trim()) return;
    const bonus: BonusDefinition = {
      id: createId("bonus"), name: newBonus.name.trim(), description: { en: "Competition-specific bonus.", sv: "Tävlingsspecifik bonus." },
      calculation: { type: "FIXED", value: Number(newBonus.value) }, applicableTrickIds: ["*"], enabled: true
    };
    updateRule({
      ...competition.ruleSet,
      bonusDefinitions: [...bonuses, bonus],
      trickDefinitions: competition.ruleSet.trickDefinitions.map((trick) => ({ ...trick, eligibleBonusIds: [...trick.eligibleBonusIds, bonus.id] }))
    });
    setNewBonus({ name: "", value: "10" });
  };
  const updateBonus = (id: string, patch: Partial<BonusDefinition>) => updateRule({ ...competition.ruleSet, bonusDefinitions: bonuses.map((bonus) => bonus.id === id ? { ...bonus, ...patch } : bonus) });
  const removeBonus = (bonus: BonusDefinition) => {
    if (!window.confirm(t("deleteBonusConfirm", { name: bonus.name }))) return;
    updateRule({
      ...competition.ruleSet,
      bonusDefinitions: bonuses.filter((item) => item.id !== bonus.id),
      trickDefinitions: competition.ruleSet.trickDefinitions.map((trick) => ({ ...trick, eligibleBonusIds: trick.eligibleBonusIds.filter((id) => id !== bonus.id) }))
    });
  };
  const resetIcf = () => {
    if (!window.confirm(t("resetIcfConfirm"))) return;
    updateRule({ ...structuredClone(icf2026RuleSet), id: competition.ruleSet.id });
  };
  const importTrickList = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      const imported = await readTrickListFile(file, competition.ruleSet.id);
      if (!window.confirm(t("importTrickListConfirm", { tricks: imported.trickDefinitions.length, bonuses: imported.bonusDefinitions.length }))) return;
      updateRule({ ...competition.ruleSet, ...imported });
      setExpandedId(null);
    } catch { window.alert(t("trickListImportFailed")); }
  };

  return (
    <div className="page rules-page">
      <header className="page-header"><div><p className="eyebrow">{t("competitionCopy")}</p><h1>{t("rules")}</h1><p className="lead">{t("rulesLead", { name: competition.name })}</p></div><div className="rules-header-actions"><input ref={trickListInput} hidden type="file" accept="application/json,.json" onChange={importTrickList} /><button className="button secondary" onClick={() => exportTrickListJson(competition.ruleSet, competition.name)}>{t("exportTrickList")}</button><button className="button secondary" onClick={() => trickListInput.current?.click()}>{t("importTrickList")}</button>{competition.rulesetId === "icf-2026" && <button className="button secondary" onClick={resetIcf}>{t("resetIcf")}</button>}</div></header>
      <p className="rules-transfer-help">{t("trickListHelp")}</p>

      <section className="rule-section">
        <div className="section-title"><div><p className="eyebrow">{t("trickMatrix")}</p><h2>{tricks.length} {t("tricks")}</h2></div></div>
        <form className="rule-add-row" onSubmit={addTrick}>
          <input aria-label={t("newTrick")} value={newTrick.name} placeholder={t("newTrick")} onChange={(event) => setNewTrick({ ...newTrick, name: event.target.value })} />
          <input aria-label={t("baseScore")} type="number" min="0" value={newTrick.score} onChange={(event) => setNewTrick({ ...newTrick, score: event.target.value })} />
          <select aria-label={t("direction")} value={newTrick.direction} onChange={(event) => setNewTrick({ ...newTrick, direction: event.target.value as DirectionType })}><option value="LEFT_RIGHT">{language === "sv" ? "Vänster / höger" : "Left / right"}</option><option value="FRONT_BACK">Front / back</option><option value="ONE_DIRECTION">{language === "sv" ? "En riktning" : "One direction"}</option><option value="NONE">{language === "sv" ? "Ingen riktning" : "No direction"}</option></select>
          <select aria-label={t("feature")} value={newTrick.feature} onChange={(event) => setNewTrick({ ...newTrick, feature: event.target.value as ApplicableFeature })}><option value="BOTH">Wave + Hole</option><option value="WAVE">Wave</option><option value="HOLE">Hole</option><option value="CUSTOM">Custom</option></select>
          <input aria-label={t("group")} value={newTrick.category} placeholder={t("group")} onChange={(event) => setNewTrick({ ...newTrick, category: event.target.value })} />
          <button className="button primary" type="submit">{t("add")}</button>
        </form>
        <div className="rule-table">
          <div className="rule-table-head"><span>{t("order")}</span><span>{t("name")}</span><span>{t("points")}</span><span>{t("direction")}</span><span>{t("feature")}</span><span>{t("group")}</span><span>{t("enabled")}</span><span>{t("action")}</span></div>
          {tricks.map((trick, index) => <div className={expandedId === trick.id ? "rule-row-wrap expanded" : "rule-row-wrap"} key={trick.id}>
            <div className="rule-row">
              <div className="reorder"><button disabled={index === 0} onClick={() => moveTrick(trick.id, -1)}>↑</button><button disabled={index === tricks.length - 1} onClick={() => moveTrick(trick.id, 1)}>↓</button></div>
              <input value={trick.name} onChange={(event) => updateTrick(trick.id, { name: event.target.value, shortName: event.target.value })} />
              <input type="number" min="0" value={trick.baseScore} onChange={(event) => updateTrick(trick.id, { baseScore: Number(event.target.value), directionScores: undefined })} />
              <select value={trick.directionType} onChange={(event) => updateTrick(trick.id, { directionType: event.target.value as DirectionType })}><option value="LEFT_RIGHT">L / R</option><option value="FRONT_BACK">Front / Back</option><option value="ONE_DIRECTION">{t("one")}</option><option value="NONE">{t("none")}</option></select>
              <select value={featureValue(trick)} onChange={(event) => updateTrick(trick.id, { applicableFeatures: [event.target.value as ApplicableFeature] })}><option value="BOTH">{t("both")}</option><option value="WAVE">Wave</option><option value="HOLE">Hole</option><option value="CUSTOM">Custom</option></select>
              <input value={trick.category} onChange={(event) => updateTrick(trick.id, { category: event.target.value })} />
              <button className={trick.enabled ? "toggle on" : "toggle"} aria-label={trick.enabled ? t("disable") : t("enable")} onClick={() => updateTrick(trick.id, { enabled: !trick.enabled })}><span /></button>
              <div className="rule-actions"><button className="mini-button" onClick={() => setExpandedId(expandedId === trick.id ? null : trick.id)}>{t("bonuses")}</button><button className="mini-button" onClick={() => duplicate(trick)}>{t("duplicate")}</button><button className="icon-button danger" onClick={() => removeTrick(trick)}>×</button></div>
            </div>
            {expandedId === trick.id && <div className="eligibility-row"><strong>{t("allowedBonuses")}</strong>{bonuses.map((bonus) => <button key={bonus.id} className={trick.eligibleBonusIds.includes(bonus.id) ? "bonus-chip active" : "bonus-chip"} onClick={() => toggleEligibility(trick, bonus.id)}>{trick.eligibleBonusIds.includes(bonus.id) ? "✓ " : "+ "}{bonus.name}</button>)}</div>}
          </div>)}
        </div>
      </section>

      <section className="rule-section bonus-editor">
        <div className="section-title"><div><p className="eyebrow">{t("bonusDefinitions")}</p><h2>{bonuses.length} {t("bonuses").toLowerCase()}</h2></div></div>
        <form className="bonus-add" onSubmit={addBonus}><input value={newBonus.name} placeholder={t("newBonus")} onChange={(event) => setNewBonus({ ...newBonus, name: event.target.value })} /><label>{t("fixedPoints")}<input type="number" min="0" value={newBonus.value} onChange={(event) => setNewBonus({ ...newBonus, value: event.target.value })} /></label><button className="button primary">{t("createBonus")}</button></form>
        <div className="bonus-list">{bonuses.map((bonus) => <article key={bonus.id}>
          <div><input className="bonus-name-input" value={bonus.name} onChange={(event) => updateBonus(bonus.id, { name: event.target.value })} /><p>{localize(bonus.description, language)}</p></div>
          {bonus.calculation.type === "FIXED" ? <label>{t("fixedPoints")}<input type="number" min="0" value={bonus.calculation.value} onChange={(event) => updateBonus(bonus.id, { calculation: { type: "FIXED", value: Number(event.target.value) } })} /></label> : <div className="formula"><strong>{t("ruleBased")}</strong><small>{bonus.calculation.type === "TIERED_BASE" ? bonus.calculation.tiers.map((tier) => `${tier.maxBaseScore ?? ">90"}: ${tier.value}p`).join(" · ") : `${bonus.calculation.multiplier} × ${t("formulaBase")}`}</small><button className="mini-button" onClick={() => updateBonus(bonus.id, { calculation: { type: "FIXED", value: 10 } })}>{t("makeFixed")}</button></div>}
          <button className={bonus.enabled ? "toggle on" : "toggle"} onClick={() => updateBonus(bonus.id, { enabled: !bonus.enabled })}><span /></button>
          <button className="icon-button danger" aria-label={t("deleteBonusConfirm", { name: bonus.name })} onClick={() => removeBonus(bonus)}>×</button>
        </article>)}</div>
      </section>
    </div>
  );
}
