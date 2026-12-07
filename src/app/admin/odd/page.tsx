import Link from "next/link";
import { redirect } from "next/navigation";
import { OddAssignForm } from "@/components/odd-assign-form";
import { ShareButton } from "@/components/share-button";
import { SurveyAdminForm, type EditableSurvey } from "@/components/survey-admin-form";
import { ToggleMonthlyOddButton } from "@/components/toggle-monthly-odd-button";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/dashboard";
import { canManageSettings } from "@/lib/permissions";

export default async function AdminOddPage({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  const user = await getCurrentUser();
  if (!user || !canManageSettings(user.role)) redirect("/admin");

  const [odds, themes, challenges, surveys] = await Promise.all([
    db.odd.findMany({ where: { isActive: true }, orderBy: { number: "asc" } }),
    db.weeklyTheme.findMany({ include: { odds: true, _count: { select: { articles: true } } }, orderBy: { startsAt: "desc" }, take: 10 }),
    db.challenge.findMany({ include: { odds: true, _count: { select: { participations: true } } }, orderBy: { startsAt: "desc" }, take: 10 }),
    db.survey.findMany({ include: { odd: true, _count: { select: { questions: true } }, questions: { include: { _count: { select: { answers: true } } }, orderBy: { order: "asc" } } }, orderBy: { startsAt: "desc" } }),
  ]);
  const oddOptions = odds.map((odd) => ({ id: odd.id, number: odd.number, nameSimple: odd.nameSimple, color: odd.color }));
  const { edit } = await searchParams;
  const surveyToEdit = edit ? surveys.find((survey) => survey.id === edit) : undefined;
  const editableSurvey: EditableSurvey | undefined = surveyToEdit && {
    id: surveyToEdit.id,
    oddId: surveyToEdit.oddId,
    title: surveyToEdit.title,
    startsAt: surveyToEdit.startsAt.toISOString(),
    endsAt: surveyToEdit.endsAt.toISOString(),
    status: surveyToEdit.status,
    questions: surveyToEdit.questions.map((question) => ({ id: question.id, text: question.text, type: question.type, options: question.options, answers: question._count.answers })),
  };
  const now = new Date();

  return <div className="container section">
    <div className="dash-head"><div><span className="eyebrow">Administration</span><h1>ODD</h1></div><span className="status">{odds.length} ODD utilisés</span></div>

    <section className="panel">
      <h2>Référentiel</h2>
      <div className="odd-reference-grid">{odds.map((odd) => <div className="odd-reference-item" key={odd.id} style={{ "--odd-color": odd.color } as React.CSSProperties}><b>ODD {odd.number}</b><span>{odd.nameSimple}</span></div>)}</div>
    </section>

    <section className="panel">
      <h2>Thèmes de la semaine</h2>
      <div className="admin-list">{themes.map((theme) => <article key={theme.id} style={{ flexDirection: "column", alignItems: "stretch" }}>
        <div><h3>{theme.title}</h3><p className="helper-text">{formatDate(theme.startsAt)} → {formatDate(theme.endsAt)} · {theme._count.articles} contribution{theme._count.articles !== 1 ? "s" : ""}</p></div>
        <OddAssignForm target="themes" targetId={theme.id} odds={oddOptions} current={theme.odds.map((o) => ({ oddId: o.oddId, principal: o.principal }))} />
      </article>)}{!themes.length && <div className="empty-note">Aucun thème.</div>}</div>
    </section>

    <section className="panel">
      <h2>Challenges</h2>
      <div className="admin-list">{challenges.map((challenge) => <article key={challenge.id} style={{ flexDirection: "column", alignItems: "stretch" }}>
        <div><span className={`status ${challenge.isOddMonthlyChallenge ? "" : "pending"}`}>{challenge.isOddMonthlyChallenge ? "Défi ODD du mois" : challenge.status}</span><h3>{challenge.title}</h3><p className="helper-text">{formatDate(challenge.startsAt)} → {formatDate(challenge.endsAt)} · {challenge._count.participations} participant{challenge._count.participations !== 1 ? "s" : ""}</p></div>
        <OddAssignForm target="challenges" targetId={challenge.id} odds={oddOptions} current={challenge.odds.map((o) => ({ oddId: o.oddId, principal: o.principal }))} />
        <ToggleMonthlyOddButton challengeId={challenge.id} enabled={challenge.isOddMonthlyChallenge} />
      </article>)}{!challenges.length && <div className="empty-note">Aucun challenge.</div>}</div>
    </section>

    <div className="admin-split">
      <SurveyAdminForm key={editableSurvey?.id ?? "new"} odds={oddOptions} survey={editableSurvey} />
      <section className="panel">
        <h2>Sondages</h2>
        <div className="admin-list">{surveys.map((survey) => {
          const responses = survey.questions.reduce((total, question) => total + question._count.answers, 0);
          return <article key={survey.id}>
            <div><span className="eyebrow" style={{ color: survey.odd.color }}>ODD {survey.odd.number}</span><h3>{survey.title}</h3><p className="helper-text">{surveyState(survey, now)} · {formatDate(survey.startsAt)} → {formatDate(survey.endsAt)} · {survey._count.questions} question{survey._count.questions !== 1 ? "s" : ""} · {responses} réponse{responses !== 1 ? "s" : ""}</p></div>
            <div className="article-row-actions"><Link className="button small outline" href={`/sondages/${survey.id}`}>Voir</Link><Link className="button small outline" href={`/admin/odd?edit=${survey.id}#survey-form`}>Modifier</Link><ShareButton path={`/sondages/${survey.id}`} title={survey.title} /><a className="button small outline" href={`/api/admin/odd/surveys/${survey.id}/export`}>Export CSV</a></div>
          </article>;
        })}{!surveys.length && <div className="empty-note">Aucun sondage créé.</div>}</div>
      </section>
    </div>
  </div>;
}

function surveyState(survey: { status: string; startsAt: Date; endsAt: Date }, now: Date) {
  if (survey.status === "CLOSED") return "Clôturé";
  if (survey.status === "DRAFT") return "Brouillon";
  if (survey.startsAt > now) return "À venir";
  if (survey.endsAt < now) return "Terminé";
  return "En cours";
}
