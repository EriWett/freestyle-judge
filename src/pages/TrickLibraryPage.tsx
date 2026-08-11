import { useMemo, useState } from "react";
import { icf2026RuleSet } from "../data/rules/icf-2026";
import { directionText, localize, useI18n } from "../i18n";
import {
  ICF_2026_APPENDIX_URL,
  ICF_TRICKS_VIDEO_URL,
  icf2026TrickGuides,
  type TrickGuide
} from "../data/trick-guides";

function GuideLink({ guide }: { guide: TrickGuide }) {
  const { t } = useI18n();
  if (guide.linkKind === "RULE_ONLY") {
    return <span className="guide-rule-only">{t("briefingDefinition")}</span>;
  }

  const direct = guide.linkKind === "DIRECT_VIDEO";
  return (
    <a className={direct ? "guide-video direct" : "guide-video"} href={guide.videoUrl} target="_blank" rel="noreferrer">
      <span aria-hidden="true">{direct ? "▶" : "⌕"}</span>
      <span>
        <strong>{direct ? t("watchClip") : t("searchClips")}</strong>
        <small>{guide.videoSource ?? t("youtubeSearch")}</small>
      </span>
      <b aria-hidden="true">↗</b>
    </a>
  );
}

export function TrickLibraryPage() {
  const { language, t } = useI18n();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const guideMap = useMemo(() => new Map(icf2026TrickGuides.map((item) => [item.trickId, item])), []);
  const categories = useMemo(
    () => ["All", ...Array.from(new Set(icf2026RuleSet.trickDefinitions.map((trick) => trick.category)))],
    []
  );
  const visible = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase(language);
    return icf2026RuleSet.trickDefinitions.filter((trick) => {
      const focus = localize(guideMap.get(trick.id)?.judgingFocus, language);
      const haystack = `${trick.name} ${trick.shortName} ${trick.category} ${localize(trick.description, language)} ${focus}`.toLocaleLowerCase(language);
      return (category === "All" || trick.category === category) && (!normalized || haystack.includes(normalized));
    });
  }, [category, guideMap, language, query]);

  return (
    <section className="page trick-library-page">
      <header className="page-header guide-header">
        <div>
          <p className="eyebrow">ICF 2026 · Surface boat</p>
          <h1>{t("trickGuide")}</h1>
          <p className="lead">{t("guideLead", { count: icf2026RuleSet.trickDefinitions.length })}</p>
        </div>
        <div className="guide-header-actions">
          <a className="button secondary" href={ICF_TRICKS_VIDEO_URL} target="_blank" rel="noreferrer">{t("collectionVideo")}</a>
          <a className="button primary" href={ICF_2026_APPENDIX_URL} target="_blank" rel="noreferrer">{t("officialRules")}</a>
        </div>
      </header>

      <aside className="guide-caveat">
        <strong>{t("videoCaveatTitle")}</strong>
        <p>{t("videoCaveat")}</p>
      </aside>

      <div className="guide-tools">
        <label className="guide-search">
          <span>{t("searchTricks")}</span>
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("searchPlaceholder")} />
        </label>
        <div className="guide-count"><strong>{visible.length}</strong><span>{t("shown", { total: icf2026RuleSet.trickDefinitions.length })}</span></div>
      </div>

      <div className="guide-filters" aria-label={t("filterCategory")}>
        {categories.map((item) => (
          <button key={item} className={category === item ? "active" : ""} onClick={() => setCategory(item)}>{item === "All" ? t("all") : item}</button>
        ))}
      </div>

      {visible.length ? (
        <div className="guide-grid">
          {visible.map((trick) => {
            const guide = guideMap.get(trick.id);
            if (!guide) return null;
            const scores = trick.directionScores
              ? Object.values(trick.directionScores).filter((value): value is number => typeof value === "number")
              : [trick.baseScore];
            return (
              <article className="guide-card" key={trick.id}>
                <header>
                  <div><span>{trick.category}</span><h2>{trick.name}</h2></div>
                  <strong>{scores.join(" / ")}<small> {t("points")}</small></strong>
                </header>
                <div className="guide-direction">{directionText(trick.directionType, language)}</div>
                <p className="guide-summary">{localize(trick.description, language)}</p>
                <div className="guide-focus"><span>{t("judgingFocus")}</span><p>{localize(guide.judgingFocus, language)}</p></div>
                <footer>
                  <GuideLink guide={guide} />
                  <a className="guide-rule-link" href={ICF_2026_APPENDIX_URL} target="_blank" rel="noreferrer">{t("ruleDefinition")}</a>
                </footer>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="guide-empty">
          <strong>{t("noMatches")}</strong>
          <button className="button ghost" onClick={() => { setQuery(""); setCategory("All"); }}>{t("clearFilter")}</button>
        </div>
      )}
    </section>
  );
}
