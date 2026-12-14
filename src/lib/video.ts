export type Video = { provider: "YouTube" | "Facebook"; url: string; embedUrl: string; vertical: boolean };

const YOUTUBE_HOSTS = new Set(["youtube.com", "youtube-nocookie.com", "youtu.be"]);
const YOUTUBE_ID = /^[\w-]{11}$/;

// Reconnaît un lien de vidéo YouTube ou Facebook et le réduit à l'essentiel
// (sans paramètres de suivi). Tout autre lien est refusé : l'adresse du lecteur
// est toujours construite ici, jamais reprise telle quelle.
export function parseVideoUrl(input: string): Video | null {
  let url: URL;
  try {
    const value = input.trim();
    url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
  } catch {
    return null;
  }
  const host = url.hostname.toLowerCase().replace(/^(www|m|web|music)\./, "");
  const parts = url.pathname.split("/").filter(Boolean);

  if (YOUTUBE_HOSTS.has(host)) {
    const vertical = parts[0] === "shorts";
    const id = host === "youtu.be" ? parts[0] : ["shorts", "embed", "live"].includes(parts[0]) ? parts[1] : parts[0] === "watch" ? url.searchParams.get("v") : null;
    if (!id || !YOUTUBE_ID.test(id)) return null;
    return { provider: "YouTube", url: vertical ? `https://www.youtube.com/shorts/${id}` : `https://www.youtube.com/watch?v=${id}`, embedUrl: `https://www.youtube-nocookie.com/embed/${id}?rel=0`, vertical };
  }

  const canonical = facebookVideoUrl(host, parts, url);
  if (!canonical) return null;
  const vertical = canonical.includes("/reel/") || canonical.includes("/share/r/");
  return { provider: "Facebook", url: canonical, embedUrl: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(canonical)}&show_text=false`, vertical };
}

function facebookVideoUrl(host: string, parts: string[], url: URL) {
  const base = "https://www.facebook.com";
  const safe = (value?: string | null): value is string => Boolean(value && /^[\w.-]+$/.test(value));
  if (host === "fb.watch") return safe(parts[0]) ? `https://fb.watch/${parts[0]}/` : null;
  if (host !== "facebook.com") return null;
  if (parts[0] === "watch" || parts[0] === "video.php") {
    const id = url.searchParams.get("v");
    return id && /^\d+$/.test(id) ? `${base}/watch/?v=${id}` : null;
  }
  if (parts[0] === "reel" && /^\d+$/.test(parts[1] ?? "")) return `${base}/reel/${parts[1]}`;
  if (parts[0] === "share" && (parts[1] === "v" || parts[1] === "r") && safe(parts[2])) return `${base}/share/${parts[1]}/${parts[2]}/`;
  // /page/videos/123 ou /page/videos/titre-de-la-video/123
  const id = parts.at(-1);
  if (parts[1] === "videos" && safe(parts[0]) && parts.length >= 3 && /^\d+$/.test(id ?? "")) return `${base}/${parts[0]}/videos/${id}/`;
  return null;
}
