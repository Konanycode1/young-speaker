"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function ToggleMonthlyOddButton({ challengeId, enabled }: { challengeId: string; enabled: boolean }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function toggle() {
    setLoading(true); setError("");
    const response = await fetch(`/api/admin/odd/monthly/${challengeId}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ enabled: !enabled }) });
    const result = await response.json().catch(() => null);
    setLoading(false);
    if (!response.ok) { setError(result?.error ?? "Échec."); return; }
    router.refresh();
  }

  return <div>
    <button type="button" className={`button small ${enabled ? "outline" : "violet"}`} onClick={toggle} disabled={loading}>{loading ? "…" : enabled ? "Retirer du Défi ODD du mois" : "Marquer Défi ODD du mois"}</button>
    {error && <p className="form-error" style={{ marginTop: ".4rem" }}>{error}</p>}
  </div>;
}
