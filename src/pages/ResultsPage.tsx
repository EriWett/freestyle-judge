import { useState } from "react";
import type { Competition } from "../domain/models";
import { directionLabel } from "../domain/models";
import { calculateClassRankings, calculateRideScore } from "../domain/scoring";

interface Props { competition: Competition }

export function ResultsPage({ competition }: Props) {
  const [openId, setOpenId] = useState<string | null>(null);
  const phase = competition.phases[0];
  const classRankings = calculateClassRankings(competition.competitors, competition.rides, phase);

  return (
    <div className="page results-page">
      <header className="page-header"><div><p className="eyebrow">{phase.name}</p><h1>Resultat per klass</h1><p className="lead">{phase.countingMethod === "BEST" ? "Bästa åket räknas" : phase.countingMethod === "BEST_TWO" ? "De två bästa åken räknas" : "Alla åk räknas"}. Varje klass har en egen ranking. Tryck på en tävlande för full poängfördelning.</p></div><div className="live-pill"><span className="status-light" /> LIVE LOKALT</div></header>
      <div className="class-results-list">
        {classRankings.map((classGroup) => <section className="class-results" key={classGroup.classKey}>
          <header className="class-results-header"><div><span>Klass</span><h2>{classGroup.className}</h2></div><strong>{classGroup.entries.length} tävlande</strong></header>
          <div className="ranking-list">
            <div className="ranking-header"><span>Plac.</span><span>Tävlande</span><span>Åk</span><span>Räknat</span></div>
            {classGroup.entries.map(({ competitor, rides, result, rank }) => {
              const open = openId === competitor.id;
              return <article className={open ? "ranking-item open" : "ranking-item"} key={competitor.id}>
                <button className="ranking-row" onClick={() => setOpenId(open ? null : competitor.id)}>
                  <strong className={`rank rank-${rank}`}>{rank}</strong>
                  <div className="rank-athlete"><b>#{competitor.startNumber}</b><span><strong>{competitor.name}</strong><small>{competitor.club}</small></span></div>
                  <div className="ride-dots">{Array.from({ length: phase.ridesPerCompetitor }, (_, rideIndex) => {
                    const ride = rides.find((item) => item.rideNumber === rideIndex + 1);
                    return <span key={rideIndex} className={ride && result.countingRideIds.includes(ride.id) ? "counting" : ""}><small>R{rideIndex + 1}</small><b>{ride?.calculatedScore ?? "–"}</b></span>;
                  })}</div>
                  <strong className="counting-score">{result.total}<small> pts</small></strong>
                </button>
                {open && <div className="result-breakdown">
                  {rides.slice().sort((a, b) => a.rideNumber - b.rideNumber).map((ride) => {
                    const detail = calculateRideScore(ride, competition.ruleSet);
                    const counts = result.countingRideIds.includes(ride.id);
                    return <section key={ride.id} className={counts ? "ride-detail counts" : "ride-detail"}>
                      <header><div><span>ÅK {ride.rideNumber}</span>{counts && <b>RÄKNAS</b>}</div><strong>{detail.total} pts</strong></header>
                      {detail.events.map((event, eventIndex) => <div className="breakdown-row" key={event.eventId}><span>{eventIndex + 1}. {event.trickName} {directionLabel(event.direction)}</span><small>{event.basePoints}{event.bonuses.map((bonus) => ` + ${bonus.name} ${bonus.points}`).join("")}</small><b>{event.total}</b></div>)}
                      {!detail.events.length && <p>Inga trick registrerade.</p>}
                    </section>;
                  })}
                </div>}
              </article>;
            })}
          </div>
        </section>)}
        {!classRankings.length && <div className="ranking-list"><div className="empty-state"><strong>Inga tävlande ännu</strong><p>Lägg till startlistan först.</p></div></div>}
      </div>
    </div>
  );
}
