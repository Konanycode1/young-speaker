import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ChallengeCover } from "@/components/challenge-cover";
import { CHALLENGE_FORMATS } from "@/lib/challenge-format";
import type { WeeklyChallenge } from "@/lib/weekly-challenge";

export function WeeklyChallengeBanner({ challenge }: { challenge: WeeklyChallenge }) {
  return <div className="challenge-banner weekly">
    <ChallengeCover imageUrl={challenge.imageUrl} odd={challenge.odds[0]?.odd} />
    <div><span className="eyebrow">Défi de la semaine · {CHALLENGE_FORMATS[challenge.format].label}</span><h2>{challenge.title}</h2><p>{challenge.description}</p></div>
    <div className="challenge-side"><b>{challenge.daysLeft}</b><small>jour{challenge.daysLeft !== 1 ? "s" : ""} restant{challenge.daysLeft !== 1 ? "s" : ""}</small><Link className="button violet" href="/defi-de-la-semaine">Voir le défi <ArrowRight size={16} /></Link></div>
  </div>;
}
