// Public dessiné au premier plan. Les silhouettes hors du cadre 4:3
// n’apparaissent que sur les formats larges (bannière, mobile).
const CROWD = [-860, -600, -340, -80, 180, 440, 1180, 1430, 1690, 1950, 2210, 2470];
const CROWD_COLORS = ["#1e705c", "#7654d6", "#122f2c"];

function DefaultIllustration() {
  return <svg viewBox="0 0 1600 1200">
    <circle cx="800" cy="560" r="430" fill="#fff" opacity=".22" />
    <circle cx="800" cy="560" r="310" fill="#fff" opacity=".3" />
    <g className="challenge-cover-waves" fill="none" strokeWidth="26" strokeLinecap="round">
      <path d="M470 420q-70 140 0 280M1130 420q70 140 0 280" />
      <path d="M360 340q-120 220 0 440M1240 340q120 220 0 440" opacity=".55" />
    </g>
    <rect x="690" y="270" width="220" height="400" rx="110" fill="#122f2c" />
    <path d="M745 380h110M745 440h110M745 500h110" stroke="#d8f5e6" strokeWidth="14" strokeLinecap="round" />
    <path d="M610 560v20a190 190 0 0 0 380 0v-20M800 770v130M680 905h240" fill="none" stroke="#122f2c" strokeWidth="34" strokeLinecap="round" />
    {CROWD.map((x, index) => <g key={x} fill={CROWD_COLORS[index % CROWD_COLORS.length]} stroke="#fff" strokeOpacity=".55" strokeWidth="8">
      <rect x={x - 115} y="1150" width="230" height="200" rx="105" />
      <circle cx={x} cy="1085" r="86" />
    </g>)}
  </svg>;
}

// Visuel d'un challenge : l'image choisie par l'équipe ou, à défaut, une
// illustration sur un fond à la couleur de son ODD. Décoratif : le titre est
// toujours écrit à côté.
export function ChallengeCover({ imageUrl, odd, className = "" }: { imageUrl: string | null; odd?: { color: string } | null; className?: string }) {
  return <div className={`challenge-cover ${odd ? "has-odd" : ""} ${className}`} style={odd ? { "--cover-color": odd.color } as React.CSSProperties : undefined} aria-hidden="true">
    {imageUrl
      // Image déjà redimensionnée à l'envoi : l'optimiseur de Next n'apporterait rien.
      // eslint-disable-next-line @next/next/no-img-element
      ? <img src={imageUrl} alt="" loading="lazy" />
      : <DefaultIllustration />}
  </div>;
}
