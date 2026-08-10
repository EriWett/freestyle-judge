import { useMemo, useState } from "react";
import { icf2026RuleSet } from "../data/rules/icf-2026";
import {
  ICF_2026_APPENDIX_URL,
  ICF_TRICKS_VIDEO_URL,
  icf2026TrickGuides,
  type TrickGuide
} from "../data/trick-guides";

const directionLabel: Record<string, string> = {
  LEFT_RIGHT: "Vänster / höger",
  FRONT_BACK: "Framåt / bakåt",
  ONE_DIRECTION: "En riktning",
  NONE: "Ingen riktning"
};

function GuideLink({ guide }: { guide: TrickGuide }) {
  if (guide.linkKind === "RULE_ONLY") {
    return <span className="guide-rule-only">Definitionen beror på tävlingens briefing</span>;
  }

  const direct = guide.linkKind === "DIRECT_VIDEO";
  return (
    <a className={direct ? "guide-video direct" : "guide-video"} href={guide.videoUrl} target="_blank" rel="noreferrer">
      <span aria-hidden="true">{direct ? "▶" : "⌕"}</span>
      <span>
        <strong>{direct ? "Se kort instruktionsklipp" : "Sök aktuella klipp"}</strong>
        <small>{guide.videoSource ?? "YouTube · exakt tricksökning"}</small>
      </span>
      <b aria-hidden="true">↗</b>
    </a>
  );
}

export function TrickLibraryPage() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Alla");
  const guideMap = useMemo(() => new Map(icf2026TrickGuides.map((item) => [item.trickId, item])), []);
  const categories = useMemo(
    () => ["Alla", ...Array.from(new Set(icf2026RuleSet.trickDefinitions.map((trick) => trick.category)))],
    []
  );
  const visible = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase("sv");
    return icf2026RuleSet.trickDefinitions.filter((trick) => {
      const focus = guideMap.get(trick.id)?.judgingFocus ?? "";
      const haystack = `${trick.name} ${trick.shortName} ${trick.category} ${trick.description} ${focus}`.toLocaleLowerCase("sv");
      return (category === "Alla" || trick.category === category) && (!normalized || haystack.includes(normalized));
    });
  }, [category, guideMap, query]);

  return (
    <section className="page trick-library-page">
      <header className="page-header guide-header">
        <div>
          <p className="eyebrow">ICF 2026 · Surface boat</p>
          <h1>Trickguide</h1>
          <p className="lead">Korta svenska förklaringar, domarfokus och filmreferenser för samtliga {icf2026RuleSet.trickDefinitions.length} trick i appens ICF-lista.</p>
        </div>
        <div className="guide-header-actions">
          <a className="button secondary" href={ICF_TRICKS_VIDEO_URL} target="_blank" rel="noreferrer">ICF:s samlingsfilm ↗</a>
          <a className="button primary" href={ICF_2026_APPENDIX_URL} target="_blank" rel="noreferrer">Officiell regeltext ↗</a>
        </div>
      </header>

      <aside className="guide-caveat">
        <strong>Film hjälper ögat – regeltexten avgör.</strong>
        <p>Klipp och sökträffar är pedagogiska referenser. Vinklar, avslut och godkännandekrav bedöms alltid mot ICF 2026 Appendix och tävlingens briefing. Film kräver internet; beskrivningarna finns kvar offline.</p>
      </aside>

      <div className="guide-tools">
        <label className="guide-search">
          <span>Sök trick</span>
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Exempel: loop, aerial eller combo" />
        </label>
        <div className="guide-count"><strong>{visible.length}</strong><span>av {icf2026RuleSet.trickDefinitions.length}<br />visas</span></div>
      </div>

      <div className="guide-filters" aria-label="Filtrera trickkategori">
        {categories.map((item) => (
          <button key={item} className={category === item ? "active" : ""} onClick={() => setCategory(item)}>{item}</button>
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
                  <strong>{scores.join(" / ")}<small> poäng</small></strong>
                </header>
                <div className="guide-direction">{directionLabel[trick.directionType]}</div>
                <p className="guide-summary">{trick.description}</p>
                <div className="guide-focus"><span>Domarfokus</span><p>{guide.judgingFocus}</p></div>
                <footer>
                  <GuideLink guide={guide} />
                  <a className="guide-rule-link" href={ICF_2026_APPENDIX_URL} target="_blank" rel="noreferrer">ICF-definition ↗</a>
                </footer>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="guide-empty">
          <strong>Inga trick matchar.</strong>
          <button className="button ghost" onClick={() => { setQuery(""); setCategory("Alla"); }}>Rensa filter</button>
        </div>
      )}
    </section>
  );
}
