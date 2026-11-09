"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { PhoneField } from "./phone-field";

export function PartnerAdminForm() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(""); setSuccess("");
    const form = event.currentTarget;
    const payload = Object.fromEntries(new FormData(form));
    if (!payload.partnerType) { setError("Choisis un type de partenaire dans la liste."); return; }
    setLoading(true);
    const response = await fetch("/api/admin/partners", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) });
    const result = await response.json().catch(() => null);
    if (!response.ok) { setError(result?.error ?? "Impossible de créer le partenaire."); setLoading(false); return; }
    form.reset(); setSuccess("Le compte partenaire est prêt."); setLoading(false); router.refresh();
  }

  return <form className="panel admin-form" onSubmit={submit}>
    <div><span className="eyebrow">Nouveau partenaire</span><h2>Ajouter un partenaire</h2></div>
    <div className="form-columns">
      <div className="field"><label>Nom affiché</label><input name="displayName" required minLength={2} maxLength={80} placeholder="Croix-Rouge — Écoute" /></div>
      <div className="field"><label>Pseudonyme</label><input name="username" required minLength={3} maxLength={30} pattern="[A-Za-zÀ-ÿ0-9._-]+" placeholder="croix-rouge" /></div>
    </div>
    <div className="form-columns">
      <div className="field"><label>Type de partenaire</label><select name="partnerType" required defaultValue=""><option value="" disabled>Choisir un type</option><option value="ECOUTANT">Écoutant</option><option value="AFFAIRE">Partenaire affaire</option><option value="ONG">ONG</option></select></div>
      <PhoneField name="phone" />
    </div>
    <div className="field"><label>Email professionnel</label><input name="email" type="email" required autoComplete="off" placeholder="contact@partenaire.org" /></div>
    <div className="field"><label>Mot de passe temporaire</label><input name="password" type="password" required minLength={8} maxLength={72} autoComplete="new-password" /></div>
    {error && <p className="form-error">{error}</p>}
    {success && <p className="form-success">{success}</p>}
    <button className="button violet" disabled={loading}>{loading ? "Création…" : "Créer le partenaire"}</button>
  </form>;
}
