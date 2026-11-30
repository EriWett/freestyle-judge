import { useRef, useState } from "react";
import type { Competition, Competitor } from "../domain/models";
import { createId } from "../domain/models";
import { useI18n } from "../i18n";

interface Props {
  competition: Competition;
  onUpdate: (competition: Competition | ((current: Competition) => Competition)) => void;
}

const emptyForm = { startNumber: "", name: "", club: "", category: "Open" };

export function CompetitorsPage({ competition, onUpdate }: Props) {
  const { t } = useI18n();
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [edit, setEdit] = useState<Competitor | null>(null);
  const numberRef = useRef<HTMLInputElement>(null);
  const competitors = competition.competitors.slice().sort((a, b) => a.sortOrder - b.sortOrder);

  const add = (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.startNumber || !form.name.trim() || !form.club.trim()) return;
    const competitor: Competitor = {
      id: createId("competitor"), startNumber: Number(form.startNumber), name: form.name.trim(),
      club: form.club.trim(), category: form.category.trim() || "Open", sortOrder: competitors.length
    };
    onUpdate((current) => ({ ...current, competitors: [...current.competitors, competitor] }));
    setForm(emptyForm);
    requestAnimationFrame(() => numberRef.current?.focus());
  };

  const startEdit = (competitor: Competitor) => { setEditingId(competitor.id); setEdit({ ...competitor }); };
  const saveEdit = () => {
    if (!edit) return;
    onUpdate((current) => ({ ...current, competitors: current.competitors.map((competitor) => competitor.id === edit.id ? edit : competitor) }));
    setEditingId(null); setEdit(null);
  };
  const remove = (competitor: Competitor) => {
    if (!window.confirm(t("deleteCompetitorConfirm", { number: competitor.startNumber, name: competitor.name }))) return;
    onUpdate((current) => ({
      ...current,
      competitors: current.competitors.filter((item) => item.id !== competitor.id).map((item, index) => ({ ...item, sortOrder: index })),
      rides: current.rides.filter((ride) => ride.competitorId !== competitor.id)
    }));
  };
  const move = (id: string, offset: number) => {
    const index = competitors.findIndex((competitor) => competitor.id === id);
    const target = index + offset;
    if (target < 0 || target >= competitors.length) return;
    const reordered = [...competitors];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    onUpdate((current) => ({ ...current, competitors: reordered.map((competitor, sortOrder) => ({ ...competitor, sortOrder })) }));
  };

  return (
    <div className="page competitors-page">
      <header className="page-header"><div><p className="eyebrow">{t("startList")}</p><h1>{t("competitors")}</h1><p className="lead">{t("competitorsLead")}</p></div><div className="count-badge"><strong>{competitors.length}</strong><span>{t("registered")}</span></div></header>

      <form className="quick-add" onSubmit={add}>
        <label className="field number-field">{t("startNumber")}<input ref={numberRef} autoFocus type="number" min="1" value={form.startNumber} onChange={(event) => setForm({ ...form, startNumber: event.target.value })} placeholder="24" /></label>
        <label className="field">{t("name")}<input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Anna Andersson" /></label>
        <label className="field">{t("club")}<input value={form.club} onChange={(event) => setForm({ ...form, club: event.target.value })} placeholder="Uppsala PK" /></label>
        <label className="field">{t("class")}<input value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} placeholder="Open" /></label>
        <button className="button primary add-athlete" type="submit">{t("add")}</button>
      </form>

      <section className="competitor-list">
        <div className="list-header"><span>{t("order")}</span><span>{t("start")}</span><span>{t("competitors")}</span><span>{t("class")}</span><span>{t("rides")}</span><span>{t("actions")}</span></div>
        {competitors.map((competitor, index) => {
          const rideCount = competition.rides.filter((ride) => ride.phaseId === competition.phases[0].id && ride.competitorId === competitor.id && ride.status === "COMPLETE").length;
          if (editingId === competitor.id && edit) {
            return <div className="competitor-row editing" key={competitor.id}>
              <span className="order-number">{index + 1}</span>
              <input aria-label={t("startNumber")} type="number" value={edit.startNumber} onChange={(event) => setEdit({ ...edit, startNumber: Number(event.target.value) })} />
              <div className="edit-name"><input aria-label={t("name")} value={edit.name} onChange={(event) => setEdit({ ...edit, name: event.target.value })} /><input aria-label={t("club")} value={edit.club} onChange={(event) => setEdit({ ...edit, club: event.target.value })} /></div>
              <input aria-label={t("class")} value={edit.category} onChange={(event) => setEdit({ ...edit, category: event.target.value })} />
              <span>{rideCount}</span>
              <div className="row-actions"><button className="mini-button primary" onClick={saveEdit}>{t("save")}</button><button className="mini-button" onClick={() => { setEditingId(null); setEdit(null); }}>{t("cancel")}</button></div>
            </div>;
          }
          return <div className="competitor-row" key={competitor.id}>
            <div className="reorder"><button aria-label={t("moveUp")} disabled={index === 0} onClick={() => move(competitor.id, -1)}>↑</button><button aria-label={t("moveDown")} disabled={index === competitors.length - 1} onClick={() => move(competitor.id, 1)}>↓</button></div>
            <strong className="competitor-number">#{competitor.startNumber}</strong>
            <div><strong>{competitor.name}</strong><small>{competitor.club}</small></div>
            <span className="category-chip">{competitor.category}</span>
            <span>{rideCount} / {competition.phases[0].ridesPerCompetitor}</span>
            <div className="row-actions"><button className="mini-button" onClick={() => startEdit(competitor)}>{t("edit")}</button><button className="icon-button danger" aria-label={t("deleteCompetitor", { name: competitor.name })} onClick={() => remove(competitor)}>×</button></div>
          </div>;
        })}
        {!competitors.length && <div className="empty-state"><strong>{t("emptyStartList")}</strong><p>{t("emptyStartListHelp")}</p></div>}
      </section>
    </div>
  );
}
