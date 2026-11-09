"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Pencil } from "lucide-react";

export function EditEmailButton({ userId, currentEmail }: { userId: string; currentEmail: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(currentEmail);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    const response = await fetch(`/api/admin/users/${userId}/email`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: value }) });
    const result = await response.json().catch(() => null);
    setLoading(false);
    if (!response.ok) { setError(result?.error ?? "Échec de la modification."); return; }
    setOpen(false);
    router.refresh();
  }

  if (!open) return <button type="button" className="button outline small" onClick={() => setOpen(true)}><Pencil size={14} /> Corriger l’email</button>;

  return <form className="contact-form" onSubmit={submit}>
    <div className="field"><label>Nouvelle adresse email</label><input type="email" value={value} onChange={(event) => setValue(event.target.value)} required /></div>
    {error && <p className="form-error">{error}</p>}
    <div className="contact-form-actions">
      <button type="button" className="text-link" onClick={() => setOpen(false)}>Annuler</button>
      <button className="button small violet" disabled={loading}>{loading ? "…" : "Enregistrer"}</button>
    </div>
  </form>;
}
