import { createHash, randomUUID } from "node:crypto";
import { Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";

const VISITOR_COOKIE = "ys_visitor";
const hash = (value: string) => createHash("sha256").update(value).digest("hex");

const schema = z.object({
  answers: z.array(z.object({ questionId: z.string(), value: z.string().trim().min(1).max(200) })).min(1),
  region: z.string().trim().max(80).optional(),
  ageRange: z.string().trim().max(30).optional(),
  gender: z.string().trim().max(30).optional(),
  respondentName: z.string().trim().max(120).optional(),
  respondentEmail: z.email().max(254).optional().or(z.literal("")),
});

// Une seule réponse par sondage, avec ou sans compte (empreinte visiteur
// partagée avec le vote anonyme sur les articles). Nom/email ne sont
// acceptés que pour les réponses sans compte, et ne sont jamais renvoyés
// dans les résultats ni l'export (voir /api/admin/odd/surveys/[id]/export).
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const survey = await db.survey.findFirst({ where: { id, status: "ACTIVE" }, include: { questions: true } });
  if (!survey) return NextResponse.json({ error: "Sondage introuvable ou terminé." }, { status: 404 });
  const now = new Date();
  if (survey.startsAt > now || survey.endsAt < now) return NextResponse.json({ error: "Ce sondage n’est pas actif." }, { status: 400 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Vérifie tes réponses." }, { status: 400 });

  const questionIds = new Set(survey.questions.map((question) => question.id));
  if (parsed.data.answers.some((answer) => !questionIds.has(answer.questionId))) return NextResponse.json({ error: "Question inconnue." }, { status: 400 });

  const user = await getCurrentUser();
  const visitorToken = request.cookies.get(VISITOR_COOKIE)?.value ?? randomUUID();
  const sessionHash = user ? null : hash(visitorToken);
  const { respondentName, respondentEmail, region, ageRange, gender } = parsed.data;

  try {
    await db.$transaction(parsed.data.answers.map((answer) => db.surveyAnswer.create({
      data: {
        questionId: answer.questionId,
        value: answer.value,
        userId: user?.id,
        sessionHash,
        region: region || null,
        ageRange: ageRange || null,
        gender: gender || null,
        respondentName: user ? null : (respondentName || null),
        respondentEmail: user ? null : (respondentEmail || null),
      },
    })));
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return NextResponse.json({ error: "Tu as déjà répondu à ce sondage." }, { status: 409 });
    throw error;
  }

  const response = NextResponse.json({ data: { ok: true } }, { status: 201 });
  if (!user && !request.cookies.has(VISITOR_COOKIE)) response.cookies.set(VISITOR_COOKIE, visitorToken, { httpOnly: true, sameSite: "lax", maxAge: 60 * 60 * 24 * 365, path: "/" });
  return response;
}
