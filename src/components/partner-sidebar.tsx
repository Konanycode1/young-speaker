"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { HeartPulse, LayoutDashboard, Sparkles, Target, Users } from "lucide-react";
import { LogoutButton } from "./logout-button";

export function PartnerSidebar({ displayName, isEcoutant }: { displayName: string; isEcoutant: boolean }) {
  const pathname = usePathname();
  useEffect(() => { document.querySelector(".sidebar a.active")?.scrollIntoView({ inline: "center", block: "nearest" }); }, [pathname]);
  const links = [
    [LayoutDashboard, "/partner", "Vue d’ensemble"],
    [Sparkles, "/partner/themes", "Thèmes"],
    [Target, "/partner/challenges", "Challenges"],
    [Users, "/partner/users", "Utilisateurs"],
    ...(isEcoutant ? [[HeartPulse, "/partner/bien-etre", "Bien-être"] as const] : []),
  ] as const;
  return <aside className="sidebar"><div className="sidebar-user"><small>Connecté·e comme</small><b>{displayName}</b></div><h4>Espace partenaire</h4>{links.map(([Icon, url, label]) => <Link className={pathname === url ? "active" : ""} key={url} href={url}><Icon size={17} />{label}</Link>)}<h4 style={{ marginTop: "2rem" }}>Compte</h4><LogoutButton /></aside>;
}
