import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { canManageSettings } from "@/lib/permissions";

const questionSchema = z.object({
  id: z.string().optional(),
  text: z.string().trim().min(5).max(300),
  type: z.enum(["SINGLE_CHOICE", "MULTIPLE_CHOICE", "SCALE"]),
  options: z.array(z.string().trim().min(1).max(80)).max(6).default([]),
}).refine((question) => question.type === "SCALE" || question.options.length >= 2, { message: "Au moins 2 options sont requises pour ce type de question." });

const schema = z.object({
  oddId: z.string(),
  title: z.string().trim().min(5).max(200),
  startsAt: z.coerce.date(),
  endsAt: z.coerce.date(),
  status: z.enum(["ACTIVE", "CLOSED"]),
  questions: z.array(questionSchema).min(1).max(5),
}).refine((data) => data.endsAt > data.startsAt, { message: "La date de fin doit être après la date de début." });

const sameOptions = (a: string[], b: string[]) => a.length === b.length && a.every((value, index) => value === b[index]);

// Modification d'un sondage. Une question qui a déjà reçu des réponses ne
// peut être ni supprimée, ni changer de type ou d'options (les résultats
// deviendraient incohérents) : seul son libellé reste modifiable.
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user || !canManageSettings(user.role)) return NextResponse.json({ error: "Permission insuffisante." }, { status: 403 });

  const { id } = await params;
  const survey = await db.survey.findUnique({ where: { id }, include: { questions: { include: { _count: { select: { answers: true } } } } } });
  if (!survey) return NextResponse.json({ error: "Sondage introuvable." }, { status: 404 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Vérifie le sondage." }, { status: 400 });
  const { oddId, title, startsAt, endsAt, status, questions } = parsed.data;

  const odd = await db.odd.findUnique({ where: { id: oddId } });
  if (!odd) return NextResponse.json({ error: "ODD introuvable." }, { status: 404 });

  const existing = new Map(survey.questions.map((question) => [question.id, question]));
  const keptIds = new Set(questions.map((question) => question.id).filter(Boolean));
  if (questions.some((question) => question.id && !existing.has(question.id))) return NextResponse.json({ error: "Question inconnue." }, { status: 400 });

  for (const question of survey.questions) {
    if (question._count.answers === 0) continue;
    if (!keptIds.has(question.id)) return NextResponse.json({ error: `La question « ${question.text} » a déjà des réponses : elle ne peut pas être supprimée.` }, { status: 400 });
    const next = questions.find((item) => item.id === question.id)!;
    const nextOptions = next.type === "SCALE" ? [] : next.options;
    if (next.type !== question.type || !sameOptions(nextOptions, question.options)) return NextResponse.json({ error: `La question « ${question.text} » a déjà des réponses : son type et ses options ne peuvent plus changer.` }, { status: 400 });
  }

  await db.$transaction([
    db.surveyQuestion.deleteMany({ where: { surveyId: id, id: { notIn: [...keptIds] as string[] } } }),
    db.survey.update({ where: { id }, data: { oddId, title, startsAt, endsAt, status } }),
    ...questions.map((question, index) => {
      const data = { text: question.text, type: question.type, options: question.type === "SCALE" ? [] : question.options, order: index };
      return question.id
        ? db.surveyQuestion.update({ where: { id: question.id }, data })
        : db.surveyQuestion.create({ data: { ...data, surveyId: id } });
    }),
  ]);

  return NextResponse.json({ data: { id } });
}
