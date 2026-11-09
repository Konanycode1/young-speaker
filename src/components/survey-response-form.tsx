"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type Question = { id: string; text: string; type: "SINGLE_CHOICE" | "MULTIPLE_CHOICE" | "SCALE"; options: string[] };

export function SurveyResponseForm({ surveyId, questions, loggedIn }: { surveyId: string; questions: Question[]; loggedIn: boolean }) {
  const router = useRouter();
  const [values, setValues] = useState<Record<string, string[]>>({});
  const [region, setRegion] = useState("");
  const [ageRange, setAgeRange] = useState("");
  const [gender, setGender] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function setSingle(questionId: string, option: string) {
    setValues((current) => ({ ...current, [questionId]: [option] }));
  }
  function toggleMultiple(questionId: string, option: string) {
    setValues((current) => {
      const existing = current[questionId] ?? [];
      const next = existing.includes(option) ? existing.filter((item) => item !== option) : [...existing, option];
      return { ...current, [questionId]: next };
    });
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const answers = questions.map((question) => ({ questionId: question.id, value: (values[question.id] ?? []).join(", ") }));
    if (answers.some((answer) => !answer.value)) { setError("Réponds à chaque question avant d’envoyer."); return; }
    setLoading(true); setError("");
    const response = await fetch(`/api/surveys/${surveyId}/answer`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ answers, region, ageRange, gender, respondentName: name, respondentEmail: email }),
    });
    const result = await response.json().catch(() => null);
    setLoading(false);
    if (!response.ok) { setError(result?.error ?? "Échec de l’envoi."); return; }
    router.refresh();
  }

  return <form className="panel" onSubmit={submit}>
    {questions.map((question) => <div className="field survey-question" key={question.id}>
      <label>{question.text}</label>
      {question.type === "SCALE"
        ? <div className="survey-scale">{["1", "2", "3", "4", "5"].map((value) => <button type="button" key={value} className={`survey-scale-option ${values[question.id]?.[0] === value ? "selected" : ""}`} onClick={() => setSingle(question.id, value)}>{value}</button>)}</div>
        : <div className="survey-options">{question.options.map((option) => {
          const selected = (values[question.id] ?? []).includes(option);
          return <button type="button" key={option} className={`survey-option ${selected ? "selected" : ""}`} onClick={() => question.type === "SINGLE_CHOICE" ? setSingle(question.id, option) : toggleMultiple(question.id, option)}>{option}</button>;
        })}</div>}
    </div>)}

    <div className="field"><label>Région <small>(facultatif)</small></label><input value={region} onChange={(event) => setRegion(event.target.value)} maxLength={80} /></div>
    <div className="form-columns">
      <div className="field"><label>Tranche d’âge <small>(facultatif)</small></label><input value={ageRange} onChange={(event) => setAgeRange(event.target.value)} maxLength={30} placeholder="16–18 ans" /></div>
      <div className="field"><label>Genre <small>(facultatif)</small></label><input value={gender} onChange={(event) => setGender(event.target.value)} maxLength={30} /></div>
    </div>

    {!loggedIn && <div className="form-columns">
      <div className="field"><label>Nom et prénom <small>(facultatif)</small></label><input value={name} onChange={(event) => setName(event.target.value)} maxLength={120} /></div>
      <div className="field"><label>Email <small>(facultatif)</small></label><input type="email" value={email} onChange={(event) => setEmail(event.target.value)} maxLength={254} /></div>
    </div>}

    {error && <p className="form-error">{error}</p>}
    <button className="button violet" disabled={loading}>{loading ? "Envoi…" : "Envoyer mes réponses"}</button>
  </form>;
}
