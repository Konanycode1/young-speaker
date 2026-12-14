"use client";

import { Download, Share2 } from "lucide-react";
import { useEffect, useState } from "react";
import { ShareButton } from "@/components/share-button";
import { FRAME_COLORS, FRAME_FORMATS, renderFrame, type FrameContent, type FrameFormat } from "@/lib/share-frame";

export type FrameItem = { id: string; group: string; label: string; path: string; content: FrameContent };

export function FrameStudio({ items, initialId, host }: { items: FrameItem[]; initialId?: string; host: string }) {
  const [selectedId, setSelectedId] = useState(initialId);
  const [format, setFormat] = useState<FrameFormat>("story");
  const [colorIndex, setColorIndex] = useState(0);
  const [image, setImage] = useState<{ key: string; url: string; file: File } | null>(null);
  const [error, setError] = useState("");
  const item = items.find(({ id }) => id === selectedId) ?? items[0];
  const key = `${item.id}/${format}/${colorIndex}`;
  // Pendant le dessin d'un nouveau choix, l'ancien cadre ne peut plus être envoyé.
  const ready = image?.key === key ? image : null;

  useEffect(() => {
    let cancelled = false;
    let url = "";
    renderFrame(item.content, format, FRAME_COLORS[colorIndex], host).then((blob) => {
      if (cancelled) return;
      url = URL.createObjectURL(blob);
      setImage({ key, url, file: new File([blob], `voix-des-jeunes-${format === "story" ? "statut" : "publication"}.png`, { type: "image/png" }) });
      setError("");
    }).catch(() => { if (!cancelled) setError("Le cadre n’a pas pu être créé sur cet appareil."); });
    return () => { cancelled = true; if (url) URL.revokeObjectURL(url); };
  }, [item, format, colorIndex, host, key]);

  async function share() {
    if (!ready) return;
    try {
      await navigator.share({ files: [ready.file], text: `${item.label} ${window.location.origin}${item.path}` });
    } catch (cause) {
      if ((cause as Error).name !== "AbortError") setError("Le partage direct n’a pas fonctionné. Télécharge l’image, puis publie-la.");
    }
  }

  const { width, height } = FRAME_FORMATS[format];
  const canShare = Boolean(image && navigator.canShare?.({ files: [image.file] }));
  const groups = [...new Set(items.map(({ group }) => group))];

  return <div className="frame-studio">
    <div className="frame-controls">
      <div className="field"><label htmlFor="frame-item">1. Choisis une voix</label><select id="frame-item" value={item.id} onChange={(event) => setSelectedId(event.target.value)}>{groups.map((group) => <optgroup key={group} label={group}>{items.filter((candidate) => candidate.group === group).map((candidate) => <option key={candidate.id} value={candidate.id}>{candidate.label}</option>)}</optgroup>)}</select></div>
      <fieldset><legend>2. Où vas-tu le publier ?</legend><div className="frame-formats">{(Object.keys(FRAME_FORMATS) as FrameFormat[]).map((value) => <button type="button" key={value} aria-pressed={format === value} onClick={() => setFormat(value)}><b>{FRAME_FORMATS[value].label}</b><small>{FRAME_FORMATS[value].hint}</small></button>)}</div></fieldset>
      <fieldset><legend>3. Choisis la couleur</legend><div className="frame-colors">{FRAME_COLORS.map(({ name, background }, index) => <button type="button" key={name} aria-label={name} title={name} aria-pressed={colorIndex === index} style={{ background }} onClick={() => setColorIndex(index)} />)}</div></fieldset>
      <div className="frame-actions">
        {canShare && <button type="button" className="button violet" disabled={!ready} onClick={share}><Share2 size={17} /> Publier l’image</button>}
        <a className={`button ${canShare ? "outline" : "violet"}`} href={ready?.url} download={ready?.file.name} aria-disabled={!ready}><Download size={17} /> Télécharger</a>
        <ShareButton path={item.path} title={item.label} label="Partager le lien" />
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <p className="helper-text">{canShare ? "« Publier l’image » ouvre le partage de ton appareil : choisis WhatsApp ou Facebook, puis ton statut ou ta story." : "Télécharge l’image, puis ajoute-la à ton statut WhatsApp, à ta story ou à ta publication Facebook."}</p>
    </div>
    <div className="frame-preview" style={{ aspectRatio: `${width}/${height}` }} data-format={format}>
      {/* Image créée dans le navigateur : rien à optimiser. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {ready ? <img src={ready.url} width={width} height={height} alt={`Cadre : « ${item.content.text} », par ${item.content.author}`} /> : <span>{error ? "Aperçu indisponible" : "Création du cadre…"}</span>}
    </div>
  </div>;
}
