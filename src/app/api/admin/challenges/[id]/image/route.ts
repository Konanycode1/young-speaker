import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { isStaff } from "@/lib/permissions";

const MAX_BYTES = 2 * 1024 * 1024;

// Type déduit du contenu réel, jamais de l'en-tête envoyé par le navigateur.
function detectMimeType(bytes: Uint8Array) {
  const startsWith = (signature: number[], offset = 0) => signature.every((value, index) => bytes[offset + index] === value);
  if (startsWith([0xff, 0xd8, 0xff])) return "image/jpeg";
  if (startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (startsWith([0x52, 0x49, 0x46, 0x46]) && startsWith([0x57, 0x45, 0x42, 0x50], 8)) return "image/webp";
  return null;
}

async function denied() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Connexion requise." }, { status: 401 });
  if (!isStaff(user.role)) return NextResponse.json({ error: "Permission insuffisante." }, { status: 403 });
  return null;
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const refusal = await denied();
  if (refusal) return refusal;
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BYTES) return NextResponse.json({ error: "Image trop lourde (2 Mo maximum)." }, { status: 413 });
  const bytes = new Uint8Array(await request.arrayBuffer());
  if (bytes.length > MAX_BYTES) return NextResponse.json({ error: "Image trop lourde (2 Mo maximum)." }, { status: 413 });
  const mimeType = detectMimeType(bytes);
  if (!mimeType) return NextResponse.json({ error: "Format non pris en charge : utilise une image JPEG, PNG ou WebP." }, { status: 400 });

  const { id } = await params;
  if (!await db.challenge.findUnique({ where: { id }, select: { id: true } })) return NextResponse.json({ error: "Challenge introuvable." }, { status: 404 });
  // Le paramètre v change à chaque envoi : l'image peut être mise en cache longtemps.
  const imageUrl = `/api/challenges/${id}/image?v=${Date.now()}`;
  await db.$transaction([
    db.challengeImage.upsert({ where: { challengeId: id }, update: { data: bytes, mimeType }, create: { challengeId: id, data: bytes, mimeType } }),
    db.challenge.update({ where: { id }, data: { imageUrl } }),
  ]);
  return NextResponse.json({ data: { imageUrl } });
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const refusal = await denied();
  if (refusal) return refusal;
  const { id } = await params;
  await db.$transaction([
    db.challengeImage.deleteMany({ where: { challengeId: id } }),
    db.challenge.updateMany({ where: { id }, data: { imageUrl: null } }),
  ]);
  return NextResponse.json({ data: { ok: true } });
}
