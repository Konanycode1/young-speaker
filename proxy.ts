import { NextRequest, NextResponse } from "next/server";
import { REFERRAL_COOKIE } from "@/lib/referral-cookie";

// Capture d'un lien de parrainage (ex. young-speaker.com/?ref=VoiceUpN01) : le
// code est gardé en cookie le temps que la personne navigue jusqu'à
// l'inscription, où il pré-remplit (modifiable) le champ "code ambassadeur".
// Validation réelle (le code existe vraiment) faite côté serveur à l'inscription.
export function proxy(request: NextRequest) {
  const ref = request.nextUrl.searchParams.get("ref")?.trim().slice(0, 30);
  if (!ref) return NextResponse.next();
  const response = NextResponse.next();
  response.cookies.set(REFERRAL_COOKIE, ref, { httpOnly: true, sameSite: "lax", maxAge: 60 * 60 * 24 * 30, path: "/" });
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api/).*)"],
};
