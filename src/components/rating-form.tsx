"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { MAX_RATING, RATING_CRITERIA, type Rating } from "@/lib/rating-criteria";

const SCALE = Array.from({ length: MAX_RATING }, (_, index) => index + 1);

export function RatingForm({ id, initial }: { id: string; initial: Rating | null }) {
  const router = useRouter();
  const [rating, setRating] = useState<Partial<Rating>>(initial ?? {});
  const [state, setState] = useState<"idle" | "loading" | "saved">("idle");
  const [error, setError] = useState("");
  const complete = RATING_CRITERIA.every(({ key }) => rating[key]);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setState("loading");
    setError("");
    const response = await fetch(`/api/admin/challenges/participations/${id}/rate`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(rating),
    }).catch(() => null);
    const result = await response?.json().catch(() => null);
    if (!response?.ok) { setState("idle"); setError(result?.error ?? "La note n’a pas été enregistrée."); return; }
    setState("saved");
    router.refresh();
  }

  return <form onSubmit={save}>
    <div className="rating-criteria">{RATING_CRITERIA.map(({ key, label, hint }) => <div className="rating-row" key={key} role="radiogroup" aria-label={label}>
      <span><b>{label}</b><small>{hint}</small></span>
      <span className="rating-scale">{SCALE.map((value) => <label key={value}><input type="radio" name={`${id}-${key}`} aria-label={`${value} sur ${MAX_RATING}`} checked={rating[key] === value} onChange={() => { setRating({ ...rating, [key]: value }); setState("idle"); }} />{value}</label>)}</span>
    </div>)}</div>
    {error && <p className="form-error" role="alert">{error}</p>}
    <div className="rating-foot"><button className="button small violet" disabled={!complete || state === "loading"}>{state === "loading" ? "Enregistrement…" : initial ? "Modifier ma note" : "Enregistrer ma note"}</button><span role="status" className="helper-text">{state === "saved" ? "Note enregistrée." : complete ? "" : "Donne une note à chaque critère."}</span></div>
  </form>;
}
