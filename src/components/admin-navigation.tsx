"use client";

import Link from "next/link";
import { FileCheck2, Globe2, Handshake, HeartPulse, LayoutDashboard, Megaphone, Menu, MessageSquareQuote, Ribbon, Settings, ShieldCheck, Sparkles, Trophy, Users, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { canManageModerators, canManageSettings, roleLabels } from "@/lib/permissions";

type StaffRole = "MODERATOR" | "ADMIN" | "SUPER_ADMIN";
type Pending = { articles: number; participations: number; ratings: number; moods: number };

export function AdminNavigation({ role, displayName, pending }: { role: StaffRole; displayName: string; pending: Pending }) {
  const pathname = usePathname();
  // Tiroir (petits écrans) ouvert « pour une page » : il se referme tout seul quand la page change.
  const [openedAt, setOpenedAt] = useState<string | null>(null);
  const open = openedAt === pathname;
  const toggleRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLElement>(null);

  const settings = canManageSettings(role);
  const groups = [
    { title: "Pilotage", links: [{ Icon: LayoutDashboard, href: "/admin", label: "Vue d’ensemble", visible: true }] },
    { title: "Modération", links: [
      { Icon: FileCheck2, href: "/admin/moderation", label: "Articles", visible: true, count: pending.articles, countLabel: "à relire" },
      { Icon: MessageSquareQuote, href: "/admin/challenges", label: "Challenges", visible: true, count: pending.participations, countLabel: "participations à examiner" },
      { Icon: Trophy, href: "/admin/notation", label: "Notation", visible: true, count: pending.ratings, countLabel: "prestations à noter ce mois-ci" },
    ] },
    { title: "Communauté", links: [
      { Icon: Users, href: "/admin/users", label: "Utilisateurs", visible: true },
      { Icon: HeartPulse, href: "/admin/mood-checkins", label: "Bien-être", visible: true, count: pending.moods, countLabel: "points difficiles cette semaine" },
      { Icon: Megaphone, href: "/admin/ambassadeurs", label: "Ambassadeurs", visible: settings },
      { Icon: Handshake, href: "/admin/partners", label: "Partenaires", visible: settings },
      { Icon: ShieldCheck, href: "/admin/moderators", label: "Modérateurs", visible: canManageModerators(role) },
    ] },
    { title: "Contenus", links: [
      { Icon: Sparkles, href: "/admin/themes", label: "Thèmes", visible: true },
      { Icon: Ribbon, href: "/admin/campaigns", label: "Campagnes", visible: settings },
      { Icon: Globe2, href: "/admin/odd", label: "ODD et sondages", visible: settings },
    ] },
    { title: "Réglages", links: [{ Icon: Settings, href: "/admin/settings", label: "Paramètres", visible: settings }] },
  ].map((group) => ({ ...group, links: group.links.filter((link) => link.visible) })).filter((group) => group.links.length > 0);

  const isCurrent = (href: string) => pathname === href || (href !== "/admin" && pathname.startsWith(`${href}/`));
  const currentLabel = groups.flatMap((group) => group.links).find((link) => isCurrent(link.href))?.label ?? "Administration";
  const total = pending.articles + pending.participations;

  useEffect(() => {
    if (!open) return;
    const toggle = toggleRef.current;
    const desktop = window.matchMedia("(min-width:1024px)");
    const close = () => setOpenedAt(null);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") { close(); return; }
      if (event.key !== "Tab") return;
      // Le focus reste dans le tiroir tant qu'il est ouvert.
      const items = drawerRef.current!.querySelectorAll<HTMLElement>("a, button");
      const edge = event.shiftKey ? items[0] : items[items.length - 1];
      if (document.activeElement === edge) { event.preventDefault(); items[event.shiftKey ? items.length - 1 : 0].focus(); }
    };
    drawerRef.current?.querySelector<HTMLElement>("button")?.focus();
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKeyDown);
    desktop.addEventListener("change", close);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKeyDown);
      desktop.removeEventListener("change", close);
      toggle?.focus({ preventScroll: true });
    };
  }, [open]);

  return <>
    <div className="admin-topbar">
      <button type="button" ref={toggleRef} aria-expanded={open} aria-controls="admin-sidebar" onClick={() => setOpenedAt(pathname)}><Menu size={19} /> Menu{total > 0 && <span className="admin-count">{total}<span className="sr-only"> éléments à modérer</span></span>}</button>
      <b>{currentLabel}</b>
    </div>
    {open && <div className="admin-overlay" onClick={() => setOpenedAt(null)} />}
    <aside className={`admin-sidebar ${open ? "open" : ""}`} id="admin-sidebar" ref={drawerRef}>
      <div className="admin-sidebar-head"><div><small>{roleLabels[role]}</small><b>{displayName}</b></div><button type="button" onClick={() => setOpenedAt(null)} aria-label="Fermer le menu"><X size={20} /></button></div>
      <nav aria-label="Navigation administration">{groups.map((group) => <div className="admin-sidebar-group" key={group.title}>
        <h2>{group.title}</h2>
        {group.links.map(({ Icon, href, label, ...link }) => <Link key={href} href={href} className={isCurrent(href) ? "active" : ""} aria-current={isCurrent(href) ? "page" : undefined} onClick={() => setOpenedAt(null)}>
          <Icon size={17} /><span>{label}</span>{"count" in link && link.count ? <span className="admin-count">{link.count}<span className="sr-only"> {link.countLabel}</span></span> : null}
        </Link>)}
      </div>)}</nav>
    </aside>
  </>;
}
