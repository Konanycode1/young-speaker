import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { isStaff } from "@/lib/permissions";

function csvCell(value: string) {
  return `"${value.replace(/"/g, '""')}"`;
}

// Export CSV du staff : volontairement limité aux réponses et aux variables
// d'analyse (région, âge, genre). Ni nom, ni email, ni identifiant de compte
// n'y figurent jamais, conformément au cahier des charges.
export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user || !isStaff(user.role)) return NextResponse.json({ error: "Permission insuffisante." }, { status: 403 });

  const { id } = await params;
  const survey = await db.survey.findUnique({ where: { id }, include: { questions: { include: { answers: true }, orderBy: { order: "asc" } } } });
  if (!survey) return NextResponse.json({ error: "Sondage introuvable." }, { status: 404 });

  const rows = ["Question,Réponse,Région,Tranche d'âge,Genre,Date"];
  for (const question of survey.questions) {
    for (const answer of question.answers) {
      rows.push([csvCell(question.text), csvCell(answer.value), csvCell(answer.region ?? ""), csvCell(answer.ageRange ?? ""), csvCell(answer.gender ?? ""), csvCell(answer.createdAt.toISOString())].join(","));
    }
  }

  return new NextResponse(rows.join("\n"), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="baromètre-${survey.id}.csv"`,
    },
  });
}
