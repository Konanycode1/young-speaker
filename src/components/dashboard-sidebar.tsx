"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { Award, BarChart3, FilePlus2, FileText, LayoutDashboard, MessageCircle, Settings, Target, UserRound } from "lucide-react";
import { LogoutButton } from "./logout-button";

const GROUPS = [
  { title: "Tableau de bord", links: [[LayoutDashboard, "/dashboard", "Vue d’ensemble"]] },
  { title: "Mon contenu", links: [[FileText, "/dashboard/articles", "Mes articles"], [FilePlus2, "/dashboard/new-article", "Nouvel article"], [MessageCircle, "/dashboard/comments", "Mes commentaires"]] },
  { title: "Ma progression", links: [[BarChart3, "/dashboard/stats", "Mes statistiques"], [Target, "/dashboard/challenges", "Mes challenges"], [Award, "/dashboard/badges", "Mes badges"]] },
  { title: "Compte", links: [[UserRound, "/dashboard/profile", "Mon profil"], [Settings, "/dashboard/settings", "Paramètres"]] },
] as const;

export function DashboardSidebar({ displayName }: { displayName: string }) {
  const pathname = usePathname();
  // Sur mobile la barre est défilante : garde l'onglet actif visible.
  useEffect(() => { document.querySelector(".sidebar a.active")?.scrollIntoView({ inline: "center", block: "nearest" }); }, [pathname]);
  return <aside className="sidebar">
    <div className="sidebar-user"><small>Connecté·e comme</small><b>{displayName}</b></div>
    {GROUPS.map((group) => <div className="sidebar-group" key={group.title}>
      <h4>{group.title}</h4>
      {group.links.map(([Icon, url, label]) => <Link className={pathname === url ? "active" : ""} key={url} href={url}><Icon size={17} />{label}</Link>)}
    </div>)}
    <div className="sidebar-group"><LogoutButton /></div>
  </aside>;
}
