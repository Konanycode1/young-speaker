"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { ChallengeFormat } from "@prisma/client";
import { CHALLENGE_FORMATS } from "@/lib/challenge-format";

const MAX_IMAGE_WIDTH = 1600;

export type EditableChallenge = {
  id: string;
  title: string;
  description: string;
  objective: string;
  instructions: string;
  difficulty: string;
  reward: string | null;
  points: number;
  sensitive: boolean;
  startsAt: string;
  endsAt: string;
  status: "DRAFT" | "ACTIVE" | "ARCHIVED";
  imageUrl: string | null;
  format: ChallengeFormat;
  isWeekly: boolean;
  // Un participant a déjà terminé : points et format ne changent plus.
  locked: boolean;
};

// Valeur attendue par <input type="datetime-local"> (heure locale du navigateur).
function toLocalInput(iso: string) {
  const date = new Date(iso);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

// Réduit la photo avant l'envoi : une image de téléphone pèse souvent plus de 5 Mo.
async function resizeImage(file: File) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_IMAGE_WIDTH / bitmap.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("Conversion impossible")), "image/jpeg", 0.82));
}

export function ChallengeAdminForm({ challenge }: { challenge?: EditableChallenge }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [image, setImage] = useState<Blob | null>(null);
  const [preview, setPreview] = useState<string | null>(challenge?.imageUrl ?? null);

  // Dates remplies côté navigateur : le serveur ne connaît pas le fuseau de l'équipe.
  useEffect(() => {
    if (!challenge || !formRef.current) return;
    for (const name of ["startsAt", "endsAt"] as const) (formRef.current.elements.namedItem(name) as HTMLInputElement).value = toLocalInput(challenge[name]);
  }, [challenge]);
  useEffect(() => () => { if (preview?.startsWith("blob:")) URL.revokeObjectURL(preview); }, [preview]);

  async function chooseImage(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setError("");
    try {
      const resized = await resizeImage(file);
      setImage(resized);
      setPreview(URL.createObjectURL(resized));
    } catch {
      setError("Cette image ne peut pas être lue. Essaie avec un fichier JPEG, PNG ou WebP.");
    }
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true); setError(""); setSuccess("");
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form)) as Record<string, string>;
    const payload = { ...values, startsAt: new Date(values.startsAt).toISOString(), endsAt: new Date(values.endsAt).toISOString() };
    try {
      const response = await fetch(challenge ? `/api/admin/challenges/${challenge.id}` : "/api/admin/challenges", { method: challenge ? "PATCH" : "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) });
      const result = await response.json().catch(() => null);
      if (!response.ok) { setError(result?.error ?? "Impossible d’enregistrer le challenge."); return; }

      const id: string = result.data.id;
      const imageResponse = image
        ? await fetch(`/api/admin/challenges/${id}/image`, { method: "PUT", headers: { "content-type": image.type }, body: image }).catch(() => null)
        : challenge?.imageUrl && !preview ? await fetch(`/api/admin/challenges/${id}/image`, { method: "DELETE" }).catch(() => null) : undefined;
      if (imageResponse === null || imageResponse?.ok === false) {
        const imageResult = await imageResponse?.json().catch(() => null);
        setError(`Le challenge est enregistré, mais pas le changement d’image. ${imageResult?.error ?? "Réessaie depuis « Modifier »."}`);
        // À la création, le formulaire est vidé pour éviter d'enregistrer un doublon.
        if (!challenge) { form.reset(); setImage(null); setPreview(null); }
        router.refresh();
        return;
      }

      if (challenge) router.push("/admin/challenges");
      else { form.reset(); setImage(null); setPreview(null); setSuccess("Le challenge a été enregistré."); }
      router.refresh();
    } catch {
      setError("Connexion interrompue. Vérifie ta connexion puis réessaie.");
    } finally {
      setLoading(false);
    }
  }

  return <form className="panel admin-form" id="challenge-form" onSubmit={submit} ref={formRef}>
    <div><span className="eyebrow">{challenge ? "Modification" : "Nouveau challenge"}</span><h2>{challenge ? "Modifier le challenge" : "Créer un défi"}</h2></div>
    <div className="field">
      <label htmlFor="challenge-image">Visuel</label>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {preview && <img className="challenge-image-preview" src={preview} alt="Aperçu du visuel" />}
      <input id="challenge-image" type="file" accept="image/jpeg,image/png,image/webp" onChange={chooseImage} />
      {preview
        ? <button type="button" className="challenge-image-remove" onClick={() => { setImage(null); setPreview(null); }}>Retirer l’image</button>
        : <small className="helper-text">Format paysage conseillé. Sans image, une illustration aux couleurs de l’ODD est affichée.</small>}
    </div>
    <label className="challenge-privacy"><input type="checkbox" name="isWeekly" defaultChecked={challenge?.isWeekly} /> Publier comme « Défi de la semaine » (un seul à la fois)</label>
    <div className="field"><label htmlFor="challenge-format">Ce que les participants envoient</label>
      <select id="challenge-format" name={challenge?.locked ? undefined : "format"} disabled={challenge?.locked} defaultValue={challenge?.format ?? "FREE"}>{Object.entries(CHALLENGE_FORMATS).map(([value, format]) => <option key={value} value={value}>{value === "FREE" ? "Libre (témoignage facultatif)" : format.label}</option>)}</select>
      {challenge?.locked && <><input type="hidden" name="format" value={challenge.format} /><small className="helper-text">Non modifiable : des participants ont déjà terminé ce challenge.</small></>}
    </div>
    <div className="field"><label htmlFor="challenge-title">Titre accrocheur</label><input id="challenge-title" name="title" required minLength={5} maxLength={140} defaultValue={challenge?.title} placeholder="3 jours pour mieux écouter" /></div>
    <div className="field"><label htmlFor="challenge-description">Courte explication</label><textarea id="challenge-description" name="description" required minLength={20} maxLength={1000} rows={3} defaultValue={challenge?.description} placeholder="Présente le défi en quelques mots." /></div>
    <div className="field"><label htmlFor="challenge-objective">Objectif</label><input id="challenge-objective" name="objective" required minLength={10} maxLength={240} defaultValue={challenge?.objective} placeholder="Ce que le participant va apprendre ou accomplir" /></div>
    <div className="field"><label htmlFor="challenge-instructions">Consignes de participation</label><textarea id="challenge-instructions" name="instructions" required minLength={10} maxLength={3000} rows={4} defaultValue={challenge?.instructions} placeholder="Une étape par ligne" /></div>
    <div className="form-columns">
      <div className="field"><label htmlFor="challenge-difficulty">Difficulté</label><select id="challenge-difficulty" name="difficulty" defaultValue={challenge?.difficulty ?? "Facile"}><option>Facile</option><option>Intermédiaire</option><option>Avancé</option></select></div>
      <div className="field"><label htmlFor="challenge-points">Points</label><input id="challenge-points" name="points" type="number" min={0} max={1000} defaultValue={challenge?.points ?? 50} readOnly={challenge?.locked} required />{challenge?.locked && <small className="helper-text">Non modifiable : des participants ont déjà terminé ce challenge.</small>}</div>
    </div>
    <div className="field"><label htmlFor="challenge-reward">Récompense</label><input id="challenge-reward" name="reward" maxLength={120} defaultValue={challenge?.reward ?? ""} placeholder="Ex. Badge Challenge Master" /></div>
    <label className="challenge-privacy"><input type="checkbox" name="sensitive" defaultChecked={challenge?.sensitive} /> Sujet sensible (bien-être, violences, santé sexuelle…) : exclure des classements publics</label>
    <div className="form-columns">
      <div className="field"><label htmlFor="challenge-starts">Date de début</label><input id="challenge-starts" name="startsAt" type="datetime-local" required /></div>
      <div className="field"><label htmlFor="challenge-ends">Date de fin</label><input id="challenge-ends" name="endsAt" type="datetime-local" required /></div>
    </div>
    <div className="field"><label htmlFor="challenge-status">Publication</label><select id="challenge-status" name="status" defaultValue={challenge?.status ?? "ACTIVE"}><option value="ACTIVE">Publier selon les dates</option><option value="DRAFT">Enregistrer en brouillon</option>{challenge && <option value="ARCHIVED">Archiver (retirer du site)</option>}</select></div>
    {error && <p className="form-error" role="alert">{error}</p>}
    {success && <p className="form-success" role="status">{success}</p>}
    <div className="article-row-actions">
      <button className="button violet" disabled={loading}>{loading ? "Enregistrement…" : challenge ? "Enregistrer les modifications" : "Créer le challenge"}</button>
      {challenge && <Link className="button outline" href="/admin/challenges">Annuler</Link>}
    </div>
  </form>;
}
