"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

const MAX_QUESTIONS = 5;

type OddOption = { id: string; number: number; nameSimple: string };
type QuestionType = "SINGLE_CHOICE" | "MULTIPLE_CHOICE" | "SCALE";
type QuestionDraft = { id?: string; text: string; type: QuestionType; optionsText: string; locked?: boolean };

export type EditableSurvey = {
  id: string;
  oddId: string;
  title: string;
  startsAt: string;
  endsAt: string;
  status: "DRAFT" | "ACTIVE" | "CLOSED";
  questions: { id: string; text: string; type: QuestionType; options: string[]; answers: number }[];
};

const emptyQuestion = (): QuestionDraft => ({ text: "", type: "SINGLE_CHOICE", optionsText: "" });

// Valeur attendue par <input type="datetime-local"> (heure locale du navigateur).
function toLocalInput(iso: string) {
  const date = new Date(iso);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function SurveyAdminForm({ odds, survey }: { odds: OddOption[]; survey?: EditableSurvey }) {
  const router = useRouter();
  const editing = Boolean(survey);
  const [oddId, setOddId] = useState(survey?.oddId ?? odds[0]?.id ?? "");
  const [title, setTitle] = useState(survey?.title ?? "");
  const [startsAt, setStartsAt] = useState(survey ? toLocalInput(survey.startsAt) : "");
  const [endsAt, setEndsAt] = useState(survey ? toLocalInput(survey.endsAt) : "");
  const [status, setStatus] = useState<"ACTIVE" | "CLOSED">(survey?.status === "CLOSED" ? "CLOSED" : "ACTIVE");
  const [questions, setQuestions] = useState<QuestionDraft[]>(survey
    ? survey.questions.map((question) => ({ id: question.id, text: question.text, type: question.type, optionsText: question.options.join(", "), locked: question.answers > 0 }))
    : [emptyQuestion()]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  function updateQuestion(index: number, patch: Partial<QuestionDraft>) {
    setQuestions((current) => current.map((question, i) => i === index ? { ...question, ...patch } : question));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true); setError(""); setSuccess("");
    const payload = {
      oddId, title,
      startsAt: new Date(startsAt).toISOString(),
      endsAt: new Date(endsAt).toISOString(),
      ...(editing ? { status } : {}),
      questions: questions.map((question) => ({ id: question.id, text: question.text, type: question.type, options: question.type === "SCALE" ? [] : question.optionsText.split(",").map((item) => item.trim()).filter(Boolean) })),
    };
    const response = await fetch(editing ? `/api/admin/odd/surveys/${survey!.id}` : "/api/admin/odd/surveys", { method: editing ? "PATCH" : "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) });
    const result = await response.json().catch(() => null);
    setLoading(false);
    if (!response.ok) { setError(result?.error ?? (editing ? "Impossible de modifier le sondage." : "Impossible de créer le sondage.")); return; }
    if (editing) {
      setSuccess("Sondage mis à jour.");
      router.push("/admin/odd");
    } else {
      setSuccess("Sondage créé.");
      setTitle(""); setStartsAt(""); setEndsAt(""); setQuestions([emptyQuestion()]);
    }
    router.refresh();
  }

  return <form className="panel admin-form" onSubmit={submit} id="survey-form">
    <div><span className="eyebrow">Baromètre jeunesse</span><h2>{editing ? "Modifier le sondage" : "Créer un sondage"}</h2></div>
    <div className="field"><label>ODD lié</label><select value={oddId} onChange={(event) => setOddId(event.target.value)} required>{odds.map((odd) => <option key={odd.id} value={odd.id}>ODD {odd.number} — {odd.nameSimple}</option>)}</select></div>
    <div className="field"><label>Titre</label><input value={title} onChange={(event) => setTitle(event.target.value)} required minLength={5} maxLength={200} placeholder="Ton avis sur..." /></div>
    <div className="form-columns">
      <div className="field"><label>Date de début</label><input type="datetime-local" value={startsAt} onChange={(event) => setStartsAt(event.target.value)} required /></div>
      <div className="field"><label>Date de fin</label><input type="datetime-local" value={endsAt} onChange={(event) => setEndsAt(event.target.value)} required /></div>
    </div>
    {editing && <div className="field"><label>Statut</label><select value={status} onChange={(event) => setStatus(event.target.value as "ACTIVE" | "CLOSED")}><option value="ACTIVE">Actif (ouvert aux réponses pendant la période)</option><option value="CLOSED">Clôturé</option></select></div>}

    {questions.map((question, index) => <div className="survey-question-draft" key={question.id ?? `new-${index}`}>
      <div className="field"><label>Question {index + 1}</label><input value={question.text} onChange={(event) => updateQuestion(index, { text: event.target.value })} required minLength={5} maxLength={300} /></div>
      <div className="form-columns">
        <div className="field"><label>Type</label><select value={question.type} disabled={question.locked} onChange={(event) => updateQuestion(index, { type: event.target.value as QuestionType })}><option value="SINGLE_CHOICE">Choix unique</option><option value="MULTIPLE_CHOICE">Choix multiple</option><option value="SCALE">Échelle de 1 à 5</option></select></div>
        {question.type !== "SCALE" && <div className="field"><label>Options, séparées par des virgules</label><input value={question.optionsText} disabled={question.locked} onChange={(event) => updateQuestion(index, { optionsText: event.target.value })} placeholder="Oui, Non, Je ne sais pas" /></div>}
      </div>
      {question.locked && <p className="helper-text">Cette question a déjà des réponses : seul son libellé peut être modifié.</p>}
      {questions.length > 1 && !question.locked && <button type="button" className="text-link" onClick={() => setQuestions((current) => current.filter((_, i) => i !== index))}>Retirer cette question</button>}
    </div>)}
    {questions.length < MAX_QUESTIONS
      ? <button type="button" className="button small outline" onClick={() => setQuestions((current) => [...current, emptyQuestion()])}>+ Ajouter une question ({questions.length}/{MAX_QUESTIONS})</button>
      : <p className="helper-text">Maximum {MAX_QUESTIONS} questions par sondage.</p>}

    {error && <p className="form-error">{error}</p>}
    {success && <p className="form-success">{success}</p>}
    <div className="article-row-actions">
      <button className="button violet" disabled={loading}>{loading ? (editing ? "Enregistrement…" : "Création…") : (editing ? "Enregistrer les modifications" : "Créer le sondage")}</button>
      {editing && <Link className="button outline" href="/admin/odd">Annuler</Link>}
    </div>
  </form>;
}
