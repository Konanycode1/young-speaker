"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FilePlus2, FileText, LayoutDashboard, Target, UserRound } from "lucide-react";

const TABS = [
  [LayoutDashboard, "/dashboard", "Accueil"],
  [FileText, "/dashboard/articles", "Articles"],
  [Target, "/dashboard/challenges", "Challenges"],
  [UserRound, "/dashboard/profile", "Profil"],
] as const;

export function MobileTabBar() {
  const pathname = usePathname();
  return <nav className="mobile-tab-bar" aria-label="Navigation du tableau de bord">
    {TABS.slice(0, 2).map(([Icon, url, label]) => <Link key={url} href={url} className={pathname === url ? "active" : ""}><Icon size={21} /><small>{label}</small></Link>)}
    <Link href="/dashboard/new-article" className="mobile-tab-bar-cta" aria-label="Nouvel article"><FilePlus2 size={22} /></Link>
    {TABS.slice(2).map(([Icon, url, label]) => <Link key={url} href={url} className={pathname === url ? "active" : ""}><Icon size={21} /><small>{label}</small></Link>)}
  </nav>;
}
