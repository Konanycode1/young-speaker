import Link from "next/link";
import { Globe2 } from "lucide-react";
import { ODD_ICONS } from "@/lib/odd-icons";

export type OddBadgeData = { number: number; nameSimple: string; color: string; icon: string };

export function OddBadge({ odd }: { odd: OddBadgeData }) {
  const Icon = ODD_ICONS[odd.icon] ?? Globe2;
  return <Link href={`/odd/${odd.number}`} className="odd-badge" style={{ "--odd-color": odd.color } as React.CSSProperties}>
    <span className="odd-badge-icon"><Icon size={14} /></span>
    <span>ODD {odd.number} · {odd.nameSimple}</span>
  </Link>;
}

export function OddBadgeList({ odds }: { odds: OddBadgeData[] }) {
  if (!odds.length) return null;
  return <div className="odd-badge-list">{odds.map((odd) => <OddBadge odd={odd} key={odd.number} />)}</div>;
}
