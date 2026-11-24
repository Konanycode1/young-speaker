"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function GrantAmbassadorButton({ userId }: { userId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function grant() {
    setLoading(true); setError("");
    const response = await fetch("/api/admin/ambassadors", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ userId }) });
    const result = await response.json().catch(() => null);
    setLoading(false);
    if (!response.ok) { setError(result?.error ?? "Échec."); return; }
    router.refresh();
  }

  return <div>
    <button type="button" className="button small violet" onClick={grant} disabled={loading}>{loading ? "…" : "Nommer ambassadeur"}</button>
    {error && <p className="form-error" style={{ marginTop: ".4rem" }}>{error}</p>}
  </div>;
}
