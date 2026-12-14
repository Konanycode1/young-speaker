"use client";

import type { ChallengeFormat, DebateStance, ExperienceStatus } from "@prisma/client";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { CHALLENGE_FORMATS, MAX_PERFORMANCE_LENGTH, STANCES } from "@/lib/challenge-format";

type Props = { id: string; format: ChallengeFormat; phase: "upcoming" | "open" | "ended"; status?: "JOINED" | "COMPLETED"; experienceStatus?: ExperienceStatus };

export function ChallengeAction({ id, format, phase, status, experienceStatus }: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [experience, setExperience] = useState("");
  const [experiencePublic, setExperiencePublic] = useState(false);
  const [videoUrl, setVideoUrl] = useState("");
  const [stance, setStance] = useState<DebateStance | null>(null);
  const [error, setError] = useState("");
  const isPerformance = format !== "FREE";
  const { hint, textLabel, placeholder, minLength } = CHALLENGE_FORMATS[format];

  async function act(payload: Record<string, unknown>) {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/challenges/${id}/participate`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) });
      if (response.status === 401) { router.push(`/login?next=${encodeURIComponent(pathname)}`); return; }
      const result = await response.json().catch(() => null);
      if (!response.ok) { setError(result?.error ?? "Impossible d’enregistrer ta progression."); return; }
      router.refresh();
    } catch {
      setError("Connexion interrompue. Réessaie : ton texte est toujours là.");
    } finally {
      setLoading(false);
    }
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    void act({ action: "complete", experience, experiencePublic, ...(format === "VIDEO" ? { videoUrl } : {}), ...(stance ? { stance } : {}) });
  }

  const errorMessage = error && <p className="form-error" role="alert">{error}</p>;
  const published = experienceStatus === "APPROVED" || experienceStatus === "PENDING_REVIEW";
  const canSubmit = phase === "open" && (status === "JOINED" || (status === "COMPLETED" && isPerformance && !published));

  const completed = status === "COMPLETED" && <div className="challenge-completed">
    <span className="status">✓ Terminé</span><small>Les points et le badge ont été ajoutés à ton profil.</small>
    {published && <button type="button" className="challenge-image-remove" disabled={loading} onClick={() => { if (window.confirm("Retirer ta participation du site ? Elle ne sera plus visible par la communauté.")) void act({ action: "withdraw" }); }}>Retirer ma participation du site</button>}
  </div>;

  if (!canSubmit) {
    if (completed) return <>{completed}{errorMessage}</>;
    if (phase !== "open") return <p className="challenge-action helper-text">{phase === "ended" ? "Ce challenge est terminé." : "Ce challenge n’a pas encore commencé."}</p>;
    return <div className="challenge-action"><button className="button small violet" disabled={loading} onClick={() => act({ action: "join" })}>{loading ? "Un instant…" : "Je participe"}</button>{errorMessage}</div>;
  }

  return <>{completed}<form className="challenge-action challenge-finish" onSubmit={submit}>
    {status === "JOINED" && <><div className="challenge-progress-label"><b>Challenge en cours</b><span>50%</span></div><div className="progress"><span style={{ width: "50%" }} /></div></>}
    {isPerformance && <p className="helper-text" style={{ marginTop: "1rem" }}><b>{status === "COMPLETED" ? "Renvoie ta prestation." : CHALLENGE_FORMATS[format].label}</b> {hint}</p>}
    {format === "VIDEO" && <div className="field"><label htmlFor={`video-${id}`}>Lien de ta vidéo</label><input id={`video-${id}`} type="text" inputMode="url" required value={videoUrl} onChange={(event) => setVideoUrl(event.target.value)} maxLength={500} placeholder="https://youtu.be/…" /><small className="helper-text">Sur YouTube, choisis « Non répertoriée » pour que seules les personnes ayant le lien la trouvent. Sur Facebook, la vidéo doit être publique.</small></div>}
    {format === "DEBATE" && <fieldset className="stance-choice"><legend>Ton camp</legend>{(["FOR", "AGAINST"] as const).map((value) => <label key={value} className={stance === value ? "active" : ""}><input type="radio" name={`stance-${id}`} required checked={stance === value} onChange={() => setStance(value)} /> {STANCES[value]}</label>)}</fieldset>}
    <div className="field"><label htmlFor={`experience-${id}`}>{textLabel} {!isPerformance && <small>(facultatif)</small>}</label><textarea id={`experience-${id}`} value={experience} onChange={(event) => setExperience(event.target.value)} required={isPerformance} minLength={minLength || undefined} maxLength={MAX_PERFORMANCE_LENGTH} rows={format === "TEXT" ? 10 : 5} placeholder={placeholder} />{minLength > 0 && <small className="helper-text">{experience.trim().length} / {minLength} caractères minimum</small>}</div>
    <label className="challenge-privacy"><input type="checkbox" checked={experiencePublic} required={isPerformance} disabled={!isPerformance && !experience.trim()} onChange={(event) => setExperiencePublic(event.target.checked)} /> <span>{isPerformance ? "J’accepte que ma prestation soit publiée après modération et qu’un extrait puisse être mis en avant et partagé en image. Si je suis mineur·e, un parent ou tuteur est d’accord. Je peux la retirer à tout moment." : "Autoriser la publication de ce témoignage après modération"}</span></label>
    {errorMessage}
    <button className="button small" disabled={loading}>{loading ? "Enregistrement…" : isPerformance ? "Envoyer ma prestation" : "Marquer comme terminé"}</button>
  </form></>;
}
