"use client";

import { useState } from "react";

export function HideCommentButton({ id, onHidden }: { id: string; onHidden: () => void }) {
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");

  async function hide() {
    if (!window.confirm("Masquer ce commentaire ? Il ne sera plus visible sur le site.")) return;
    setState("loading");
    const response = await fetch(`/api/admin/comments/${id}/hide`, { method: "POST" }).catch(() => null);
    if (response?.ok) onHidden();
    else setState("error");
  }

  return <button type="button" className="comment-hide" disabled={state === "loading"} onClick={hide}>{state === "error" ? "Échec, réessayer" : "Masquer"}</button>;
}
