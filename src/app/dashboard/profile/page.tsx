import Link from "next/link";
import { Award, BarChart3, Settings } from "lucide-react";
import { ProfileForm } from "@/components/profile-form";
import { LogoutButton } from "@/components/logout-button";
import { requireSpeaker } from "@/lib/dashboard";

export default async function ProfilePage() {
  const user = await requireSpeaker(); if (!user.profile) return null;
  return <>
    <div className="dash-head"><div><span className="eyebrow">Mon identité publique</span><h1>Mon profil</h1></div><a className="button outline" href={`/speakers/${user.profile.username}`}>Voir mon profil public</a></div>
    <div className="profile-quick-links">
      <Link href="/dashboard/stats"><BarChart3 size={17} />Mes statistiques</Link>
      <Link href="/dashboard/badges"><Award size={17} />Mes badges</Link>
      <Link href="/dashboard/settings"><Settings size={17} />Paramètres</Link>
      <LogoutButton />
    </div>
    <ProfileForm profile={user.profile} />
  </>;
}
