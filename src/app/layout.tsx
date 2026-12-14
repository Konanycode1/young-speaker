import type { Metadata, Viewport } from "next";
import { CampaignBanner } from "@/components/campaign-banner";
import { CampaignProvider } from "@/components/campaign-context";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { InstallPrompt } from "@/components/install-prompt";
import { getActiveCampaign } from "@/lib/campaign";
import { getCurrentUser } from "@/lib/auth";
import "./globals.css";

// Un @import externe dans globals.css est supprimé à la compilation : les polices passent par un <link>.
const FONTS_URL = "https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Fraunces:ital,opsz,wght@1,9..144,500;1,9..144,600&family=Manrope:wght@500;600;700;800&display=swap";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"),
  title: { default: "Young Speaker — Ta voix compte", template: "%s — Young Speaker" },
  description: "L'espace sûr où les jeunes partagent leurs idées, expériences et réalités.",
  openGraph: { title: "Young Speaker", description: "Ta voix compte. Fais-la entendre.", type: "website", locale: "fr_FR" },
  appleWebApp: { capable: true, statusBarStyle: "default", title: "Young Speaker" },
};

export const viewport: Viewport = {
  themeColor: "#1e705c",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const [account, campaign] = await Promise.all([getCurrentUser(), getActiveCampaign()]);
  const initialUser = account ? {
    role: account.role,
    profile: account.profile ? { displayName: account.profile.displayName, username: account.profile.username } : null,
  } : null;
  return <html lang="fr" suppressHydrationWarning data-scroll-behavior="smooth"><head><link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" /><link rel="stylesheet" href={FONTS_URL} /><script dangerouslySetInnerHTML={{__html: `try{document.documentElement.dataset.theme=localStorage.getItem('theme')||'light'}catch(e){}`} } /></head><body>
    <CampaignBanner campaign={campaign} />
    <Header initialUser={initialUser}/>
    <CampaignProvider campaign={campaign ? { name: campaign.name, color: campaign.color } : null}><main>{children}</main></CampaignProvider>
    <Footer/>
    <InstallPrompt/>
  </body></html>;
}
