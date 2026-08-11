import { useEffect, useMemo, useState } from "react";
import type { Competition, Ride, RideDirection, RideEvent, TrickDefinition } from "../domain/models";
import { createId, directionLabel, directionsFor } from "../domain/models";
import { calculateBonusPoints, calculateRideScore, scoreForDirection } from "../domain/scoring";
import { phaseText, useI18n, warningText } from "../i18n";

interface Props {
  competition: Competition;
  ride: Ride;
  onChange: (ride: Ride) => void;
  onFinish: (ride: Ride) => void;
  onExit: () => void;
}

export function ScoringPage({ competition, ride, onChange, onFinish, onExit }: Props) {
  const { language, t } = useI18n();
  const [selectedEventId, setSelectedEventId] = useState<string | null>(ride.events.at(-1)?.id ?? null);
  const [history, setHistory] = useState<Ride[]>([]);
  const [filter, setFilter] = useState("All");
  const [replaceMode, setReplaceMode] = useState(false);
  const [now, setNow] = useState(Date.now());
  const ruleSet = competition.ruleSet;
  const competitor = competition.competitors.find((item) => item.id === ride.competitorId)!;
  const phase = competition.phases.find((item) => item.id === ride.phaseId)!;
  const score = useMemo(() => calculateRideScore(ride, ruleSet), [ride, ruleSet]);
  const selectedEvent = ride.events.find((event) => event.id === selectedEventId) ?? null;
  const selectedTrick = selectedEvent ? ruleSet.trickDefinitions.find((trick) => trick.id === selectedEvent.trickId) ?? null : null;

  useEffect(() => {
    const handle = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(handle);
  }, []);

  const undo = () => {
    const previous = history.at(-1);
    if (!previous) return;
    setHistory((items) => items.slice(0, -1));
    setSelectedEventId(previous.events.at(-1)?.id ?? null);
    setReplaceMode(false);
    onChange(previous);
  };

  useEffect(() => {
    const handle = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") {
        event.preventDefault(); undo();
      }
    };
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  });

  const recalculate = (next: Ride): Ride => {
    const result = calculateRideScore(next, ruleSet);
    return {
      ...next,
      calculatedScore: result.total,
      events: next.events.map((event) => ({ ...event, calculatedPoints: result.events.find((item) => item.eventId === event.id)?.total ?? 0 }))
    };
  };
  const commit = (next: Ride) => {
    setHistory((items) => [...items, structuredClone(ride)].slice(-50));
    onChange(recalculate(next));
  };

  const relevantTricks = ruleSet.trickDefinitions
    .filter((trick) => trick.enabled)
    .filter((trick) => trick.applicableFeatures.includes("BOTH") || trick.applicableFeatures.includes(competition.featureType))
    .filter((trick) => filter === "All" || trick.category === filter)
    .sort((a, b) => a.sortOrder - b.sortOrder);
  const categories = ["All", ...Array.from(new Set(ruleSet.trickDefinitions.filter((trick) => trick.enabled).map((trick) => trick.category)))];

  const registerTrick = (trick: TrickDefinition, direction: RideDirection) => {
    if (replaceMode && selectedEvent) {
      const events = ride.events.map((event) => event.id === selectedEvent.id ? { ...event, trickId: trick.id, direction, bonuses: [] } : event);
      commit({ ...ride, events });
      setReplaceMode(false);
      return;
    }
    const existing = ride.events.find((event) => event.trickId === trick.id && event.direction === direction);
    if (existing && ruleSet.competitionDefaults.duplicatePolicy === "FIRST_PER_DIRECTION") {
      setSelectedEventId(existing.id);
      return;
    }
    const event: RideEvent = {
      id: createId("event"), trickId: trick.id, direction, bonuses: [],
      timestamp: ride.startedAt ? Date.now() - new Date(ride.startedAt).getTime() : 0,
      order: ride.events.length, calculatedPoints: scoreForDirection(trick, direction)
    };
    setSelectedEventId(event.id);
    commit({ ...ride, events: [...ride.events, event] });
  };

  const toggleBonus = (bonusId: string) => {
    if (!selectedEvent || !selectedTrick) return;
    const bonusDefinition = ruleSet.bonusDefinitions.find((bonus) => bonus.id === bonusId);
    if (!bonusDefinition) return;
    const selectedIndex = ride.events.findIndex((event) => event.id === selectedEvent.id);
    if (bonusDefinition.isLink) {
      if (selectedIndex < 1) return;
      const previous = ride.events[selectedIndex - 1];
      const active = selectedEvent.bonuses.some((bonus) => bonus.bonusId === bonusId && bonus.linkedEventId === previous.id);
      const events = ride.events.map((event) => {
        const withoutPair = event.bonuses.filter((bonus) => !(bonus.bonusId === bonusId && (bonus.linkedEventId === selectedEvent.id || bonus.linkedEventId === previous.id)));
        if (active) return { ...event, bonuses: withoutPair };
        if (event.id === previous.id) return { ...event, bonuses: [...withoutPair, { bonusId, linkedEventId: selectedEvent.id }] };
        if (event.id === selectedEvent.id) return { ...event, bonuses: [...withoutPair, { bonusId, linkedEventId: previous.id }] };
        return { ...event, bonuses: withoutPair };
      });
      commit({ ...ride, events });
      return;
    }
    const active = selectedEvent.bonuses.some((bonus) => bonus.bonusId === bonusId);
    commit({
      ...ride,
      events: ride.events.map((event) => event.id === selectedEvent.id ? {
        ...event,
        bonuses: active ? event.bonuses.filter((bonus) => bonus.bonusId !== bonusId) : [...event.bonuses, { bonusId }]
      } : event)
    });
  };

  const changeDirection = (direction: RideDirection) => {
    if (!selectedEvent) return;
    commit({ ...ride, events: ride.events.map((event) => event.id === selectedEvent.id ? { ...event, direction } : event) });
  };
  const deleteSelected = () => {
    if (!selectedEvent) return;
    const events = ride.events
      .filter((event) => event.id !== selectedEvent.id)
      .map((event, order) => ({ ...event, order, bonuses: event.bonuses.filter((bonus) => bonus.linkedEventId !== selectedEvent.id) }));
    setSelectedEventId(events.at(-1)?.id ?? null);
    setReplaceMode(false);
    commit({ ...ride, events });
  };

  const finish = () => {
    const completed = recalculate({ ...ride, status: "COMPLETE", completedAt: new Date().toISOString() });
    onFinish(completed);
  };

  const elapsed = ride.startedAt ? Math.floor((now - new Date(ride.startedAt).getTime()) / 1000) : 0;
  const remaining = Math.max(0, phase.rideDurationSeconds - elapsed);
  const selectedBreakdown = selectedEvent ? score.events.find((event) => event.eventId === selectedEvent.id) : null;
  const bonusAppliesToTrick = (bonusId: string, trick: TrickDefinition) => {
    const definition = ruleSet.bonusDefinitions.find((bonus) => bonus.id === bonusId);
    return Boolean(definition?.enabled && (definition.applicableTrickIds.includes("*") || definition.applicableTrickIds.includes(trick.id)) && trick.eligibleBonusIds.includes(bonusId));
  };
  const selectedIndex = selectedEvent ? ride.events.findIndex((event) => event.id === selectedEvent.id) : -1;
  const previousEvent = selectedIndex > 0 ? ride.events[selectedIndex - 1] : null;
  const previousTrick = previousEvent ? ruleSet.trickDefinitions.find((trick) => trick.id === previousEvent.trickId) : null;
  const eligibleBonuses = selectedTrick ? ruleSet.bonusDefinitions.filter((bonus) =>
    bonusAppliesToTrick(bonus.id, selectedTrick) && (!bonus.isLink || Boolean(previousTrick && bonusAppliesToTrick(bonus.id, previousTrick)))
  ) : [];
  const selectedBonusPanel = selectedEvent && selectedTrick && selectedBreakdown ? (
    <div className="inline-bonus-dock">
      <div className="selected-summary"><span>{t("selected")}</span><strong>{selectedTrick.name} {directionLabel(selectedEvent.direction)}</strong><p>{selectedBreakdown.basePoints}{selectedBreakdown.bonuses.map((bonus) => ` + ${bonus.name} ${bonus.points}`).join("")} = <b>{selectedBreakdown.total}</b></p></div>
      <div className="bonus-buttons">
        {eligibleBonuses.map((bonus) => {
          const active = selectedEvent.bonuses.some((item) => item.bonusId === bonus.id);
          return <button key={bonus.id} className={active ? "active" : ""} onClick={() => toggleBonus(bonus.id)}>{active ? "✓ " : "+ "}{bonus.name}<small>{calculateBonusPoints(bonus, selectedBreakdown.basePoints)} p</small></button>;
        })}
      </div>
      <div className="edit-tools">
        <span>{t("direction")}</span>{directionsFor(selectedTrick.directionType).map((direction) => <button key={direction} className={selectedEvent.direction === direction ? "active" : ""} onClick={() => changeDirection(direction)}>{directionLabel(direction) || "–"}</button>)}
        <button onClick={() => setReplaceMode(true)}>{t("replaceTrick")}</button><button className="danger" onClick={deleteSelected}>{t("delete")}</button>
      </div>
    </div>
  ) : null;

  return (
    <div className="scoring-page">
      <header className="scoring-header">
        <button className="score-exit" onClick={onExit}>← <span>{t("overview")}</span></button>
        <div className="athlete-strip"><strong>#{competitor.startNumber}</strong><div><h1>{competitor.name}</h1><p>{competitor.club} · {phaseText(phase.name, language)} · {t("ride")} {ride.rideNumber}/{phase.ridesPerCompetitor}</p></div></div>
        <div className={remaining <= 10 ? "ride-timer urgent" : "ride-timer"}><span>{t("time")}</span><strong>0:{String(remaining).padStart(2, "0")}</strong></div>
        <div className="live-total"><span>{t("currentScore")}</span><strong>{score.total}</strong><small>pts</small></div>
        <button className="undo-button" disabled={!history.length} onClick={undo}>↶ <span>UNDO</span></button>
        <button className="finish-button" onClick={finish}>{t("finishRide")}</button>
      </header>

      <div className="scoring-workspace">
        <section className="trick-zone">
          <div className="filter-bar">
            <div className="filter-scroll">{categories.map((category) => <button key={category} className={filter === category ? "active" : ""} onClick={() => setFilter(category)}>{category === "All" ? t("all") : category}</button>)}</div>
            {replaceMode && <div className="replace-notice">{t("chooseReplacement")} <button onClick={() => setReplaceMode(false)}>{t("cancel")}</button></div>}
          </div>


          <div className="trick-matrix">
            {relevantTricks.map((trick) => (
              <article className="trick-card" key={trick.id}>
                <div className="trick-label"><strong>{trick.shortName}</strong><small>{trick.category}</small></div>
                <div className={`direction-grid directions-${directionsFor(trick.directionType).length}`}>
                  {directionsFor(trick.directionType).map((direction) => {
                    const registered = ride.events.find((event) => event.trickId === trick.id && event.direction === direction);
                    const breakdown = registered ? score.events.find((event) => event.eventId === registered.id) : null;
                    const isSelected = registered?.id === selectedEventId;
                    return <button key={direction} className={registered ? (isSelected ? "trick-button registered selected" : "trick-button registered") : "trick-button"} onClick={() => registerTrick(trick, direction)}>
                      <span>{directionLabel(direction) || t("trick")}</span><strong>{registered ? breakdown?.total ?? registered.calculatedPoints : scoreForDirection(trick, direction)}</strong><small>{registered ? `✓ ${breakdown?.bonuses.map((bonus) => bonus.name).join(" · ") || t("recorded")}` : t("score")}</small>
                    </button>;
                  })}
                </div>
                {ride.events.some((event) => event.id === selectedEventId && event.trickId === trick.id) && selectedBonusPanel}
              </article>
            ))}
          </div>
        </section>

        <aside className="event-log">
          <div className="event-log-head"><div><p className="eyebrow">{t("liveLog")}</p><h2>{t("recordedTricks")}</h2></div><strong>{ride.events.length}</strong></div>
          <div className="event-list">
            {score.events.map((event, index) => {
              const source = ride.events.find((item) => item.id === event.eventId)!;
              const hasLink = source.bonuses.some((bonus) => bonus.bonusId === "link" || bonus.bonusId === "local-link");
              return <button key={event.eventId} className={selectedEventId === event.eventId ? "event-row selected" : "event-row"} onClick={() => { setSelectedEventId(event.eventId); setReplaceMode(false); }}>
                <span className="event-index">{index + 1}</span><div><strong>{event.trickName} {directionLabel(event.direction)}</strong><small>{event.bonuses.length ? `+ ${event.bonuses.map((bonus) => bonus.name).join(" + ")}` : t("basePoints")}{hasLink ? " · LINK ↔" : ""}</small></div><b>{event.total}</b>
              </button>;
            })}
            {!ride.events.length && <div className="empty-log"><span>+</span><strong>{t("pressFirstTrick")}</strong><p>{t("firstTrickHelp")}</p></div>}
          </div>
          {score.warnings.length > 0 && <div className="score-warnings">{score.warnings.map((warning, index) => <p key={`${warning.code}-${index}`}>! {warningText(warning.code, language, warning.message)}</p>)}</div>}
          <div className="event-total"><span><small>{t("base")}</small><b>{score.basePoints}</b></span><span><small>{t("bonus")}</small><b>+{score.bonusPoints}</b></span><strong><small>{t("total")}</small>{score.total}</strong></div>
        </aside>
      </div>
    </div>
  );
}
