import { VerifyEmailAction } from "@/components/verify-email-action";

export default async function VerifyEmailPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return <section className="container section" style={{ maxWidth: 560, margin: "0 auto", textAlign: "center" }}>
    <span className="eyebrow">Compte</span>
    <h1>Confirmation de ton email</h1>
    <VerifyEmailAction token={token} />
  </section>;
}
