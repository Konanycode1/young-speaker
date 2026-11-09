"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Status = "loading" | "ok" | "expired" | "invalid";

export function VerifyEmailAction({ token }: { token?: string }) {
  const [status, setStatus] = useState<Status>(token ? "loading" : "invalid");

  useEffect(() => {
    if (!token) return;
    let active = true;
    fetch("/api/auth/verify-email", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token }) })
      .then((response) => response.json())
      .then((result) => { if (active) setStatus(result.data?.result ?? "invalid"); })
      .catch(() => { if (active) setStatus("invalid"); });
    return () => { active = false; };
  }, [token]);

  const content: Record<Status, { title: string; text: string }> = {
    loading: { title: "Un instant…", text: "Confirmation de ton adresse en cours." },
    ok: { title: "Email confirmé", text: "Ton adresse email est maintenant vérifiée. Merci !" },
    expired: { title: "Lien expiré", text: "Ce lien de confirmation a expiré. Connecte-toi et demande-en un nouveau depuis tes paramètres." },
    invalid: { title: "Lien invalide", text: "Ce lien de confirmation n’est pas valide. Il a peut-être déjà été utilisé." },
  };
  const { title, text } = content[status];

  return <>
    <p className="helper-text" style={{ fontSize: "1rem", margin: "1rem 0 2rem" }}><b>{title}</b><br />{text}</p>
    {status !== "loading" && <Link className="button violet" href="/login">Me connecter</Link>}
  </>;
}
