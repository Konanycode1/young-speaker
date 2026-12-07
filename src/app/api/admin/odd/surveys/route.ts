import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { canManageSettings } from "@/lib/permissions";

const questionSchema = z.object({
  text: z.string().trim().min(5).max(300),
  type: z.enum(["SINGLE_CHOICE", "MULTIPLE_CHOICE", "SCALE"]),
  options: z.array(z.string().trim().min(1).max(80)).max(6).default([]),
}).refine((question) => question.type === "SCALE" || question.options.length >= 2, { message: "Au moins 2 options sont requises pour ce type de question." });

const schema = z.object({
  oddId: z.string(),
  title: z.string().trim().min(5).max(200),
  startsAt: z.coerce.date(),
  endsAt: z.coerce.date(),
  questions: z.array(questionSchema).min(1).max(5),
}).refine((data) => data.endsAt > data.startsAt, { message: "La date de fin doit être après la date de début." });

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user || !canManageSettings(user.role)) return NextResponse.json({ error: "Permission insuffisante." }, { status: 403 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Vérifie le sondage." }, { status: 400 });

  const { oddId, title, startsAt, endsAt, questions } = parsed.data;
  const odd = await db.odd.findUnique({ where: { id: oddId } });
  if (!odd) return NextResponse.json({ error: "ODD introuvable." }, { status: 404 });

  const survey = await db.survey.create({
    data: {
      oddId,
      title,
      startsAt,
      endsAt,
      status: "ACTIVE",
      questions: { create: questions.map((question, index) => ({ text: question.text, type: question.type, options: question.type === "SCALE" ? [] : question.options, order: index })) },
    },
  });
  return NextResponse.json({ data: { id: survey.id } }, { status: 201 });
}
