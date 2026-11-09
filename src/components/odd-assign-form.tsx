"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type OddOption = { id: string; number: number; nameSimple: string; color: string };

export function OddAssignForm({ target, targetId, odds, current }: { target: "themes" | "challenges"; targetId: string; odds: OddOption[]; current: { oddId: string; principal: boolean }[] }) {
  const router = useRouter();
  const [selected, setSelected] = useState<string[]>(current.map((item) => item.oddId));
  const [principal, setPrincipal] = useState<string>(current.find((item) => item.principal)?.oddId ?? "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  function toggle(oddId: string) {
    setSaved(false);
    setSelected((current) => {
      if (current.includes(oddId)) {
        const next = current.filter((id) => id !== oddId);
        if (principal === oddId) setPrincipal(next[0] ?? "");
        return next;
      }
      if (current.length >= 3) return current;
      if (!principal) setPrincipal(oddId);
      return [...current, oddId];
    });
  }

  async function submit() {
    if (!selected.length) { setError("Choisis au moins un ODD."); return; }
    setLoading(true); setError("");
    const response = await fetch(`/api/admin/odd/${target}/${targetId}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ oddIds: selected, principalId: principal || selected[0] }) });
    const result = await response.json().catch(() => null);
    setLoading(false);
    if (!response.ok) { setError(result?.error ?? "Échec de l’enregistrement."); return; }
    setSaved(true);
    router.refresh();
  }

  return <div className="odd-assign">
    <div className="odd-assign-pills">
      {odds.map((odd) => <button type="button" key={odd.id} className={`odd-pill ${selected.includes(odd.id) ? "selected" : ""}`} style={{ "--odd-color": odd.color } as React.CSSProperties} onClick={() => toggle(odd.id)}>ODD {odd.number}</button>)}
    </div>
    {selected.length > 0 && <div className="field odd-principal">
      <label>ODD principal</label>
      <select value={principal} onChange={(event) => { setPrincipal(event.target.value); setSaved(false); }}>
        {selected.map((id) => { const odd = odds.find((o) => o.id === id)!; return <option key={id} value={id}>ODD {odd.number} — {odd.nameSimple}</option>; })}
      </select>
    </div>}
    {error && <p className="form-error">{error}</p>}
    <div className="odd-assign-actions">
      {saved && <small className="helper-text">Enregistré.</small>}
      <button type="button" className="button small outline" onClick={submit} disabled={loading}>{loading ? "…" : "Enregistrer les ODD"}</button>
    </div>
  </div>;
}
