"use client";

import { Star } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function FeaturePerformanceButton({ id, featured }: { id: string; featured: boolean }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function toggle() {
    setLoading(true);
    setError("");
    const response = await fetch(`/api/admin/challenges/participations/${id}/feature`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ featured: !featured }),
    }).catch(() => null);
    const result = await response?.json().catch(() => null);
    setLoading(false);
    if (!response?.ok) { setError(result?.error ?? "La mise à l’honneur a échoué."); return; }
    router.refresh();
  }

  return <div>
    <button type="button" className={`button small ${featured ? "outline" : "violet"}`} onClick={toggle} disabled={loading}><Star size={14} fill={featured ? "currentColor" : "none"} /> {featured ? "Retirer de « La voix des jeunes »" : "Mettre à l’honneur"}</button>
    {error && <p className="form-error" style={{ marginTop: ".5rem" }}>{error}</p>}
  </div>;
}
