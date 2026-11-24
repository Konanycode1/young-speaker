"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";

export function AmbassadorPanel({ code, referralCount, shareUrl }: { code: string; referralCount: number; shareUrl: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard API indisponible (contexte non sécurisé, permission refusée…) : pas grave, le lien reste sélectionnable à la main.
    }
  }

  return <section className="panel ambassador-panel">
    <div className="section-head compact"><h2>Mon statut ambassadeur</h2></div>
    <div className="ambassador-code-row">
      <div><small>Ton code de parrainage</small><b className="ambassador-code">{code}</b></div>
      <div className="ambassador-stat"><b>{referralCount}</b><small>filleul{referralCount !== 1 ? "s" : ""}</small></div>
    </div>
    <div className="ambassador-share">
      <input readOnly value={shareUrl} onFocus={(event) => event.currentTarget.select()} aria-label="Lien de parrainage" />
      <button type="button" className="button small" onClick={copy}>{copied ? <><Check size={15} /> Copié</> : <><Copy size={15} /> Copier le lien</>}</button>
    </div>
  </section>;
}
