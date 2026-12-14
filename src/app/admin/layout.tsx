import { redirect } from "next/navigation";
import { AdminNavigation } from "@/components/admin-navigation";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/admin");
  if (user.role !== "SUPER_ADMIN" && user.role !== "ADMIN" && user.role !== "MODERATOR") redirect("/dashboard");

  const moodSince = new Date();
  moodSince.setDate(moodSince.getDate() - 7);
  const [articles, participations, moods] = await Promise.all([
    db.article.count({ where: { status: "PENDING_REVIEW", deletedAt: null } }),
    db.challengeParticipation.count({ where: { experienceStatus: "PENDING_REVIEW" } }),
    db.moodCheckIn.count({ where: { createdAt: { gte: moodSince }, mood: { in: ["BAD", "VERY_BAD"] } } }),
  ]);

  return <div className="admin-area">
    <AdminNavigation role={user.role} displayName={user.profile?.displayName ?? "Équipe"} pending={{ articles, participations, moods }} />
    <div className="admin-main">{children}</div>
  </div>;
}
