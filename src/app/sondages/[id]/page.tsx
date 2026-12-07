import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { ShareButton } from "@/components/share-button";
import { SurveyResponseForm } from "@/components/survey-response-form";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/dashboard";

const VISITOR_COOKIE = "ys_visitor";
const hash = (value: string) => createHash("sha256").update(value).digest("hex");

export default async function SurveyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const survey = await db.survey.findUnique({ where: { id }, include: { odd: true, questions: { orderBy: { order: "asc" } } } });
  if (!survey) notFound();

  const now = new Date();
  const isOpen = survey.status === "ACTIVE" && survey.startsAt <= now && survey.endsAt >= now;

  const user = await getCurrentUser();
  const visitorToken = (await cookies()).get(VISITOR_COOKIE)?.value;
  const sessionHash = visitorToken ? hash(visitorToken) : null;
  const firstQuestionId = survey.questions[0]?.id;
  const alreadyAnswered = firstQuestionId ? Boolean(await db.surveyAnswer.findFirst({ where: { questionId: firstQuestionId, OR: [...(user ? [{ userId: user.id }] : []), ...(sessionHash ? [{ sessionHash }] : [])] } })) : false;

  const showResults = !isOpen || alreadyAnswered;
  let resultsByQuestion: { question: typeof survey.questions[number]; total: number; breakdown: { label: string; count: number; percent: number }[] }[] = [];
  if (showResults) {
    resultsByQuestion = await Promise.all(survey.questions.map(async (question) => {
      const answers = await db.surveyAnswer.findMany({ where: { questionId: question.id }, select: { value: true } });
      const total = answers.length;
      const counts = new Map<string, number>();
      for (const answer of answers) for (const part of answer.value.split(", ")) counts.set(part, (counts.get(part) ?? 0) + 1);
      const labels = question.type === "SCALE" ? ["1", "2", "3", "4", "5"] : question.options;
      const breakdown = labels.map((label) => ({ label, count: counts.get(label) ?? 0, percent: total ? Math.round(((counts.get(label) ?? 0) / total) * 100) : 0 }));
      return { question, total, breakdown };
    }));
  }

  return <>
    <section className="page-hero container odd-hero" style={{ "--odd-color": survey.odd.color } as React.CSSProperties}>
      <span className="eyebrow">Baromètre jeunesse · ODD {survey.odd.number}</span>
      <h1>{survey.title}</h1>
      <div style={{ marginTop: "1rem" }}><ShareButton path={`/sondages/${survey.id}`} title={survey.title} label="Partager le sondage" /></div>
      {!isOpen && <p>Ce sondage est terminé ou n’est pas encore ouvert. {survey.status === "ACTIVE" && `Ouvert jusqu’au ${formatDate(survey.endsAt)}.`}</p>}
    </section>
    <section className="container section" style={{ paddingTop: 0, maxWidth: 700, margin: "0 auto" }}>
      {showResults
        ? <div className="panel">
            {alreadyAnswered && isOpen && <p className="form-success" style={{ marginBottom: "1.2rem" }}>Merci, ta réponse est enregistrée.</p>}
            {resultsByQuestion.map(({ question, total, breakdown }) => <div className="survey-results-block" key={question.id}>
              <h3>{question.text}</h3>
              <p className="helper-text">{total} réponse{total !== 1 ? "s" : ""}</p>
              {breakdown.map((item) => <div className="survey-result-row" key={item.label}><span>{item.label}</span><div className="survey-result-bar"><span style={{ width: `${item.percent}%`, background: survey.odd.color }} /></div><b>{item.percent}%</b></div>)}
            </div>)}
          </div>
        : <SurveyResponseForm surveyId={survey.id} questions={survey.questions.map((question) => ({ id: question.id, text: question.text, type: question.type, options: question.options }))} loggedIn={Boolean(user)} />}
    </section>
  </>;
}
