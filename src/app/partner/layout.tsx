import { redirect } from "next/navigation";
import { PartnerSidebar } from "@/components/partner-sidebar";
import { getCurrentUser } from "@/lib/auth";

export default async function PartnerLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/partner");
  if (user.role !== "PARTNER") redirect("/");
  return <div className="dashboard-shell"><PartnerSidebar displayName={user.profile?.displayName ?? "Partenaire"} isEcoutant={user.partnerType === "ECOUTANT"} /><div className="dash-main">{children}</div></div>;
}
