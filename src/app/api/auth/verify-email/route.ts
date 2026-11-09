import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { consumeVerificationToken } from "@/lib/email-verification";

const schema = z.object({ token: z.string().min(10) });

export async function POST(request: NextRequest) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ data: { result: "invalid" } });
  const result = await consumeVerificationToken(parsed.data.token);
  return NextResponse.json({ data: { result } });
}
