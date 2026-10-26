"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { generateTailoredCvAction } from "@/actions/applications";
import { buttonClass, inputClass } from "./ui";

/**
 * CV ciblé d'une offre : génération LLM à partir du Profil, puis page A4 imprimable.
 * Il est rangé sur la candidature (créée « à postuler » si besoin) ; régénérer l'écrase.
 */
export function TailoredCvPanel({ clusterId, hasCv: initialHasCv }: { clusterId: string; hasCv: boolean }) {
  const [hasCv, setHasCv] = useState(initialHasCv);
  const [extra, setExtra] = useState("");
  const [gaps, setGaps] = useState<string[]>([]);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  const generate = () =>
    start(async () => {
      if (hasCv && !window.confirm("Remplacer le CV ciblé actuel ?")) return;
      setMessage(null);
      const res = await generateTailoredCvAction(clusterId, extra);
      if (!res.ok) {
        setMessage({ ok: false, text: res.message });
        return;
      }
      setHasCv(true);
      setGaps(res.data.gaps);
      setMessage({ ok: true, text: res.data.message });
    });

  return (
    <div className="space-y-2">
      <p className="text-sm text-ink-3">
        {hasCv
          ? "Un CV ciblé existe pour cette offre. Ouvre-le pour le relire, le retoucher à la main puis l'imprimer en PDF."
          : "Aucun CV ciblé. La génération choisit et réordonne le contenu de profile/cv.md pour cette offre, sans rien inventer."}
      </p>

      <input
        className={inputClass}
        value={extra}
        placeholder="Consignes pour la génération (optionnel) : mets Super Sitters en premier, pas de Three.js…"
        onChange={(e) => setExtra(e.target.value)}
      />

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          className={buttonClass.primary}
          disabled={pending}
          onClick={generate}
          title="Appel au modèle outreach (quelques centimes)"
        >
          {pending ? "Composition…" : hasCv ? "Régénérer le CV ciblé" : "Générer le CV ciblé"}
        </button>
        {hasCv && (
          <Link href={`/jobs/${clusterId}/cv`} className={buttonClass.secondary}>
            Ouvrir pour impression
          </Link>
        )}
      </div>

      {gaps.length > 0 && (
        <p className="text-xs text-warn">
          Absent du Profil, à préparer pour l'entretien : {gaps.join(" · ")}
        </p>
      )}
      {message && <p className={`text-xs ${message.ok ? "text-ink-3" : "text-bad"}`}>{message.text}</p>}
    </div>
  );
}
