"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import type { ReactionType } from "@prisma/client";
import { REACTIONS, type ReactionCounts } from "@/lib/challenge-format";

export function ReactionBar({ participationId, initialCounts, initialMine, readOnly = false }: { participationId: string; initialCounts: ReactionCounts; initialMine: ReactionType | null; readOnly?: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const [counts, setCounts] = useState(initialCounts);
  const [mine, setMine] = useState(initialMine);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function react(type: ReactionType) {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/challenge-participations/${participationId}/react`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ type }) });
      if (response.status === 401) { router.push(`/login?next=${encodeURIComponent(pathname)}`); return; }
      const result = await response.json();
      if (!response.ok) { setError(result.error); return; }
      setCounts(result.data.counts);
      setMine(result.data.mine);
    } catch {
      setError("Ta réaction n’a pas été enregistrée. Réessaie.");
    } finally {
      setLoading(false);
    }
  }

  return <div>
    <div className="reaction-bar" role="group" aria-label="Réactions">
      {REACTIONS.map(({ type, emoji, label }) => <button key={type} type="button" className={`reaction-button ${mine === type ? "active" : ""}`} aria-pressed={mine === type} disabled={loading || readOnly} onClick={() => react(type)}>
        <span aria-hidden="true">{emoji}</span> {label}{counts[type] ? <b>{counts[type]}</b> : null}
      </button>)}
    </div>
    {error && <p className="form-error" role="alert">{error}</p>}
  </div>;
}
