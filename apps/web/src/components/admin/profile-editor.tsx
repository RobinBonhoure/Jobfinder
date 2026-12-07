"use client";

import { Dialog } from "@base-ui/react/dialog";
import { Toast } from "@base-ui/react/toast";
import {
  buildCv,
  cleanProfileData,
  composeProfileText,
  type Identity,
  type ProfileData,
  ProfileDataSchema,
} from "@jobhunt/core/domain";
import Link from "next/link";
import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";
import { saveProfileAction } from "@/actions/profile";
import { useSave, useUnsavedChanges } from "@/lib/use-save";
import { CvSheet } from "../cv-sheet";
import { SaveBar } from "../form-kit";
import { PageFitWarning } from "../page-fit-warning";
import { buttonClass } from "../ui";
import { AiTab, CvHeaderTab, EducationTab, ExperiencesTab, ProjectsTab, SkillsTab } from "./profile-sections";

// Le Profil (profile/profile.json) : un formulaire par onglet, l'aperçu du CV à côté, mis à jour à chaque
// frappe. Un seul enregistrement explicite (il relance le scoring des offres ouvertes) ; le brouillon est
// gardé dans le navigateur en attendant.

const TABS = [
  { id: "cv", label: "CV", tab: CvHeaderTab },
  { id: "experiences", label: "Expériences", tab: ExperiencesTab },
  { id: "projects", label: "Projets", tab: ProjectsTab },
  { id: "education", label: "Formation", tab: EducationTab },
  { id: "skills", label: "Compétences (IA)", tab: SkillsTab },
  { id: "ai", label: "Pour l'IA", tab: AiTab },
] as const;
type TabId = (typeof TABS)[number]["id"];

const STORAGE_KEY = "jobhunt.profile-draft.v2";
type Stored = { baseHash: string; data: ProfileData };

function readStored(): Stored | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Stored) : null;
  } catch {
    return null;
  }
}
function writeStored(value: Stored | null) {
  try {
    if (value) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
    else window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Stockage indisponible (navigation privée) : le brouillon n'est simplement pas gardé.
  }
}

const same = (a: ProfileData, b: ProfileData) => JSON.stringify(a) === JSON.stringify(b);

/** Premier problème qui empêche d'enregistrer, en français, avec l'endroit où le corriger. */
function firstIssue(data: ProfileData): string | null {
  const res = ProfileDataSchema.safeParse(cleanProfileData(data));
  if (res.success) return null;
  const issue = res.error.issues[0];
  if (!issue) return "Profil invalide";
  const [section, index] = issue.path;
  const where: Record<string, string> = {
    headline: "CV",
    summary: "CV",
    cvSkills: "CV",
    experiences: "Expériences",
    projects: "Projets",
    education: "Formation",
    skills: "Compétences",
  };
  const label = typeof section === "string" ? (where[section] ?? "Pour l'IA") : "";
  const n = typeof index === "number" ? ` n° ${index + 1}` : "";
  return `${label}${n} : ${issue.message}`;
}

/**
 * Feuille A4 mise à l'échelle pour occuper toute la largeur disponible. Le transform ne change ni la
 * largeur ni la hauteur mesurées de la feuille : on en déduit l'échelle et la hauteur réservée.
 */
function ScaledPreview({ children }: { children: ReactNode }) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ scale: 0.5, height: 0 });
  useLayoutEffect(() => {
    const frame = outer.current;
    const sheet = inner.current;
    if (!frame || !sheet) return;
    const update = () => {
      if (sheet.offsetWidth === 0) return; // aperçu masqué (écran étroit)
      const scale = frame.clientWidth / sheet.offsetWidth;
      setBox({ scale, height: sheet.scrollHeight * scale });
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(frame);
    observer.observe(sheet);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={outer} className="w-full overflow-hidden" style={{ height: box.height }}>
      <div
        ref={inner}
        className="origin-top-left"
        style={{ transform: `scale(${box.scale})`, width: "210mm" }}
      >
        {children}
      </div>
    </div>
  );
}

export function ProfileEditor({
  initial,
  hash: initialHash,
  identity,
  photo,
  rescoreCount,
}: {
  initial: ProfileData;
  hash: string;
  identity: Identity;
  photo: string | null;
  rescoreCount: number;
}) {
  const [base, setBase] = useState({ data: initial, hash: initialHash });
  const [draft, setDraft] = useState<ProfileData>(initial);
  const [tab, setTab] = useState<TabId>("cv");
  const [restored, setRestored] = useState<"same" | "stale" | null>(null);
  const [stale, setStale] = useState<ProfileData | null>(null);
  const { pending, message, save } = useSave();
  const toasts = Toast.useToastManager();
  const scope = useRef<HTMLDivElement>(null);

  const dirty = !same(draft, base.data);
  const issue = dirty ? firstIssue(draft) : null;
  const patch = (change: Partial<ProfileData>) => setDraft((d) => ({ ...d, ...change }));

  // Brouillon : repris au chargement, gardé à chaque modification, effacé à l'enregistrement.
  // biome-ignore lint/correctness/useExhaustiveDependencies: lecture initiale seulement.
  useEffect(() => {
    const stored = readStored();
    if (!stored || same(stored.data, initial)) return;
    if (!ProfileDataSchema.partial().safeParse(stored.data).success) return writeStored(null);
    if (stored.baseHash === initialHash) {
      setDraft(stored.data);
      setRestored("same");
    } else {
      setStale(stored.data);
      setRestored("stale");
    }
  }, []);
  useEffect(() => {
    if (restored === "stale") return;
    writeStored(dirty ? { baseHash: base.hash, data: draft } : null);
  }, [draft, dirty, base.hash, restored]);

  const publish = () => {
    if (!dirty || pending || issue) return;
    const data = cleanProfileData(draft);
    save(async () => {
      const res = await saveProfileAction(data, base.hash);
      if (res.ok) {
        writeStored(null);
        setBase({ data, hash: res.data.hash });
        setDraft(data);
        setRestored(null);
        toasts.add({ title: res.data.message, description: res.data.detail, timeout: 8000 });
      }
      return res;
    });
  };
  useUnsavedChanges(scope, dirty, publish);

  const { cv } = buildCv(draft, identity, "fr");
  const Current = TABS.find((t) => t.id === tab)?.tab ?? CvHeaderTab;
  const plural = (n: number, word: string) => `${n} ${word}${n > 1 ? "s" : ""}`;
  const saveLabel = [
    "Enregistrer",
    rescoreCount > 0 ? `relance le scoring de ${plural(rescoreCount, "offre")}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  const llmText = (
    <Dialog.Root>
      <Dialog.Trigger className={buttonClass.ghost}>Ce que lit l'IA</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-40 bg-black/30 transition-opacity data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Popup className="fixed inset-y-0 right-0 z-50 flex w-[min(48rem,100vw)] flex-col border-l border-line-strong bg-surface shadow-[0_0_40px_rgb(0_0_0/0.3)] transition-transform data-ending-style:translate-x-full data-starting-style:translate-x-full">
          <header className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
            <div>
              <Dialog.Title className="text-base font-semibold">Ce que lit l'IA</Dialog.Title>
              <Dialog.Description className="mt-0.5 text-xs text-ink-3">
                Le texte envoyé au scoring, aux lettres et aux messages : l'Identité puis tout le Profil, y
                compris ce qui n'est pas sur le CV{dirty ? ", brouillon compris" : ""}.
              </Dialog.Description>
            </div>
            <Dialog.Close className={buttonClass.ghost}>Fermer</Dialog.Close>
          </header>
          <pre className="flex-1 overflow-y-auto px-5 py-4 font-mono text-[0.8125rem] leading-relaxed whitespace-pre-wrap text-ink">
            {composeProfileText(identity, cleanProfileData(draft))}
          </pre>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );

  const banner = restored && (
    <div
      className={`flex flex-wrap items-center justify-between gap-3 rounded-md border px-3 py-2 text-sm ${
        restored === "same" ? "border-accent/30 bg-sel" : "border-warn/40 bg-warn-bg"
      }`}
    >
      <span>
        {restored === "same"
          ? "Modifications non enregistrées reprises."
          : "Des modifications non enregistrées existent, mais profile.json a changé depuis (VS Code ?). Les reprendre écraserait ces changements à l'enregistrement."}
      </span>
      <span className="flex gap-2">
        {restored === "stale" && stale && (
          <button
            type="button"
            className={buttonClass.secondary}
            onClick={() => {
              setDraft(stale);
              setRestored("same");
            }}
          >
            Reprendre quand même
          </button>
        )}
        <button
          type="button"
          className={buttonClass.ghost}
          onClick={() => {
            if (
              restored === "same" &&
              !window.confirm("Abandonner ces modifications et revenir au Profil enregistré ?")
            )
              return;
            writeStored(null);
            setDraft(base.data);
            setRestored(null);
          }}
        >
          Abandonner
        </button>
      </span>
    </div>
  );

  return (
    <div ref={scope} className="space-y-4">
      {banner}
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] 2xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line">
            <div role="tablist" aria-label="Parties du Profil" className="-mb-px flex flex-wrap gap-1">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === t.id}
                  className={`cursor-pointer border-b-2 px-3 py-2 text-sm font-medium transition-colors ${
                    tab === t.id ? "border-accent text-ink" : "border-transparent text-ink-3 hover:text-ink"
                  }`}
                  onClick={() => setTab(t.id)}
                >
                  {t.label}
                </button>
              ))}
            </div>
            {llmText}
          </div>
          <div role="tabpanel">
            <Current data={draft} patch={patch} />
          </div>
          <SaveBar
            sticky
            label={saveLabel}
            dirty={dirty}
            pending={pending}
            message={message}
            blocker={issue}
            onSave={publish}
          />
        </div>

        <aside aria-label="Aperçu du CV" className="hidden space-y-2 xl:sticky xl:top-4 xl:block">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-ink-2">
              Aperçu du CV{dirty ? " (non enregistré)" : ""}
            </span>
            <span className="flex items-center gap-2">
              <PageFitWarning />
              <Link href="/profile/cv/fr" className={buttonClass.ghost}>
                Ouvrir pour imprimer
              </Link>
            </span>
          </div>
          <div className="max-h-[calc(100vh-6rem)] overflow-y-auto rounded-md border border-line bg-canvas p-2">
            <ScaledPreview>
              <CvSheet cv={cv} identity={identity} photo={photo} editable={false} />
            </ScaledPreview>
          </div>
        </aside>
      </div>
    </div>
  );
}
