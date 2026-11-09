"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type OddOption = { id: string; number: number; nameSimple: string };
type QuestionDraft = { text: string; type: "SINGLE_CHOICE" | "MULTIPLE_CHOICE" | "SCALE"; optionsText: string };

const emptyQuestion = (): QuestionDraft => ({ text: "", type: "SINGLE_CHOICE", optionsText: "" });

export function SurveyAdminForm({ odds }: { odds: OddOption[] }) {
  const router = useRouter();
  const [oddId, setOddId] = useState(odds[0]?.id ?? "");
  const [title, setTitle] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [questions, setQuestions] = useState<QuestionDraft[]>([emptyQuestion()]);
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
      oddId, title, startsAt, endsAt,
      questions: questions.map((question) => ({ text: question.text, type: question.type, options: question.type === "SCALE" ? [] : question.optionsText.split(",").map((item) => item.trim()).filter(Boolean) })),
    };
    const response = await fetch("/api/admin/odd/surveys", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) });
    const result = await response.json().catch(() => null);
    setLoading(false);
    if (!response.ok) { setError(result?.error ?? "Impossible de créer le sondage."); return; }
    setSuccess("Sondage créé.");
    setTitle(""); setStartsAt(""); setEndsAt(""); setQuestions([emptyQuestion()]);
    router.refresh();
  }

  return <form className="panel admin-form" onSubmit={submit}>
    <div><span className="eyebrow">Baromètre jeunesse</span><h2>Créer un sondage</h2></div>
    <div className="field"><label>ODD lié</label><select value={oddId} onChange={(event) => setOddId(event.target.value)} required>{odds.map((odd) => <option key={odd.id} value={odd.id}>ODD {odd.number} — {odd.nameSimple}</option>)}</select></div>
    <div className="field"><label>Titre</label><input value={title} onChange={(event) => setTitle(event.target.value)} required minLength={5} maxLength={200} placeholder="Ton avis sur..." /></div>
    <div className="form-columns">
      <div className="field"><label>Date de début</label><input type="datetime-local" value={startsAt} onChange={(event) => setStartsAt(event.target.value)} required /></div>
      <div className="field"><label>Date de fin</label><input type="datetime-local" value={endsAt} onChange={(event) => setEndsAt(event.target.value)} required /></div>
    </div>

    {questions.map((question, index) => <div className="survey-question-draft" key={index}>
      <div className="field"><label>Question {index + 1}</label><input value={question.text} onChange={(event) => updateQuestion(index, { text: event.target.value })} required minLength={5} maxLength={300} /></div>
      <div className="form-columns">
        <div className="field"><label>Type</label><select value={question.type} onChange={(event) => updateQuestion(index, { type: event.target.value as QuestionDraft["type"] })}><option value="SINGLE_CHOICE">Choix unique</option><option value="MULTIPLE_CHOICE">Choix multiple</option><option value="SCALE">Échelle de 1 à 5</option></select></div>
        {question.type !== "SCALE" && <div className="field"><label>Options, séparées par des virgules</label><input value={question.optionsText} onChange={(event) => updateQuestion(index, { optionsText: event.target.value })} placeholder="Oui, Non, Je ne sais pas" /></div>}
      </div>
      {questions.length > 1 && <button type="button" className="text-link" onClick={() => setQuestions((current) => current.filter((_, i) => i !== index))}>Retirer cette question</button>}
    </div>)}
    {questions.length < 3 && <button type="button" className="button small outline" onClick={() => setQuestions((current) => [...current, emptyQuestion()])}>+ Ajouter une question</button>}

    {error && <p className="form-error">{error}</p>}
    {success && <p className="form-success">{success}</p>}
    <button className="button violet" disabled={loading}>{loading ? "Création…" : "Créer le sondage"}</button>
  </form>;
}
