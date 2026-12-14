"use client";

import { ExternalLink, Play } from "lucide-react";
import { useState } from "react";
import { parseVideoUrl } from "@/lib/video";

// Rien n'est chargé depuis YouTube ou Facebook avant le clic : la page reste
// rapide et ces services ne suivent pas les simples visiteurs.
export function VideoPlayer({ url, title }: { url: string; title: string }) {
  const [playing, setPlaying] = useState(false);
  const video = parseVideoUrl(url);
  if (!video) return null;

  return <div className="video-player">
    <div className={`video-frame ${video.vertical ? "vertical" : ""}`}>
      {playing
        ? <iframe src={video.embedUrl} title={title} allow="autoplay; encrypted-media; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />
        : <button type="button" onClick={() => setPlaying(true)}><span><Play size={30} fill="currentColor" /></span><b>Afficher la vidéo</b><small>Elle se charge depuis {video.provider}, qui peut utiliser des cookies.</small></button>}
    </div>
    <a className="text-link" href={video.url} target="_blank" rel="noopener noreferrer">La vidéo ne s’affiche pas ? Voir sur {video.provider} <ExternalLink size={13} /></a>
  </div>;
}
