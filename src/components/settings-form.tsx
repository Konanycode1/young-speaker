"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function SettingsForm({ email, emailVerified }: { email: string; emailVerified: boolean }) {
  const router = useRouter();
  const [currentEmail, setCurrentEmail] = useState(email);
  const [verified, setVerified] = useState(emailVerified);
  const [emailMessage, setEmailMessage] = useState("");
  const [emailError, setEmailError] = useState("");
  const [emailLoading, setEmailLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [resendMessage, setResendMessage] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submitPassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError("");
    const response = await fetch("/api/settings/password", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(Object.fromEntries(new FormData(event.currentTarget).entries())) });
    const result = await response.json();
    if (!response.ok) setError(result.error);
    else { setMessage("Mot de passe modifié. Reconnecte-toi avec ton nouveau mot de passe."); setTimeout(() => { router.replace("/login"); router.refresh(); }, 1200); }
  }

  async function submitEmail(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setEmailError(""); setEmailMessage(""); setEmailLoading(true);
    const form = event.currentTarget;
    const response = await fetch("/api/settings/email", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(Object.fromEntries(new FormData(form).entries())) });
    const result = await response.json();
    setEmailLoading(false);
    if (!response.ok) { setEmailError(result.error); return; }
    setCurrentEmail(result.data.email); setVerified(false); form.reset();
    setEmailMessage("Adresse mise à jour. Un email de confirmation vient d’être envoyé à la nouvelle adresse.");
  }

  async function resendVerification() {
    setResendLoading(true); setResendMessage("");
    const response = await fetch("/api/auth/resend-verification", { method: "POST" });
    setResendLoading(false);
    setResendMessage(response.ok ? "Email de confirmation renvoyé." : "Impossible d’envoyer l’email pour le moment.");
  }

  return <>
    <section className="panel">
      <h2>Compte</h2>
      <div className="field"><label>Adresse email actuelle</label><input value={currentEmail} disabled /></div>
      {verified ? <p className="form-success">Adresse confirmée.</p> : <div className="profile-nudge"><span>Cette adresse n’est pas encore confirmée.</span><button type="button" className="text-link" onClick={resendVerification} disabled={resendLoading}>{resendLoading ? "Envoi…" : "Renvoyer l’email de confirmation"}</button></div>}
      {resendMessage && <p className="helper-text">{resendMessage}</p>}
    </section>
    <form className="panel" onSubmit={submitEmail}>
      <h2>Changer mon adresse email</h2>
      <div className="field"><label>Nouvelle adresse email</label><input name="newEmail" type="email" required placeholder="toi@exemple.com" /></div>
      <div className="field"><label>Mot de passe actuel</label><input name="currentPassword" type="password" required minLength={8} autoComplete="current-password" /></div>
      {emailError && <p className="form-error">{emailError}</p>}
      {emailMessage && <p className="form-success">{emailMessage}</p>}
      <button className="button" disabled={emailLoading}>{emailLoading ? "Un instant…" : "Changer mon email"}</button>
    </form>
    <form className="panel" onSubmit={submitPassword}>
      <h2>Changer mon mot de passe</h2>
      <div className="field"><label>Mot de passe actuel</label><input name="currentPassword" type="password" required minLength={8} /></div>
      <div className="field"><label>Nouveau mot de passe</label><input name="newPassword" type="password" required minLength={8} maxLength={72} /></div>
      {error && <p className="form-error">{error}</p>}
      {message && <p className="form-success">{message}</p>}
      <button className="button">Mettre à jour</button>
    </form>
  </>;
}
