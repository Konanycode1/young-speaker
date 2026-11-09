"use client";

import { useState } from "react";
import { Mail } from "lucide-react";

export function ContactUserButton({ userId, userName }: { userId: string; userName: string }) {
  const [open, setOpen] = useState(false);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    const response = await fetch(`/api/partner/contact/${userId}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ subject, message }) });
    const result = await response.json().catch(() => null);
    setLoading(false);
    if (!response.ok) { setError(result?.error ?? "L’envoi a échoué."); return; }
    setSent(true);
    setSubject("");
    setMessage("");
  }

  if (!open) return <button type="button" className="button outline small" onClick={() => { setOpen(true); setSent(false); }}><Mail size={14} /> Contacter</button>;

  return <form className="contact-form" onSubmit={submit}>
    <p className="helper-text">Message à {userName} — un vrai email lui sera envoyé.</p>
    <div className="field"><label>Objet</label><input value={subject} onChange={(event) => setSubject(event.target.value)} required minLength={2} maxLength={120} placeholder="Au sujet de..." /></div>
    <div className="field"><label>Message</label><textarea value={message} onChange={(event) => setMessage(event.target.value)} required minLength={5} maxLength={2000} rows={4} placeholder="Écris ton message…" /></div>
    {error && <p className="form-error">{error}</p>}
    {sent && <p className="form-success">Message envoyé.</p>}
    <div className="contact-form-actions">
      <button type="button" className="text-link" onClick={() => setOpen(false)}>Annuler</button>
      <button className="button small violet" disabled={loading}>{loading ? "Envoi…" : "Envoyer"}</button>
    </div>
  </form>;
}
