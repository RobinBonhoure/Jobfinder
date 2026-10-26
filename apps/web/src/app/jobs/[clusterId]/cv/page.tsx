import { getClusterDetail } from "@jobhunt/core/db";
import { parseStoredTailoredCv, type TailoredCv, tailoredCvHeadings } from "@jobhunt/core/domain";
import { CANDIDATE } from "@jobhunt/core/profile";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { PrintButton } from "@/components/print-button";
import { EmptyState } from "@/components/ui";

/**
 * CV ciblé d'une offre, mis en page sur une feuille A4. Le texte est modifiable directement
 * avant impression ; les retouches ne sont pas enregistrées (une correction durable va dans profile/cv.md).
 */
export default async function TailoredCvPage({ params }: PageProps<"/jobs/[clusterId]/cv">) {
  const { clusterId } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(clusterId)) notFound();
  const detail = await getClusterDetail(clusterId);
  if (!detail?.canonical) notFound();
  const cv = parseStoredTailoredCv(detail.application?.tailoredCv);
  const job = detail.canonical.job;

  return (
    <div className="space-y-4 px-8 py-5 print:p-0">
      <div className="mx-auto flex max-w-[210mm] items-center justify-between gap-4 print:hidden">
        <Link href={`/jobs/${clusterId}`} className="text-xs text-ink-3 hover:text-ink hover:underline">
          ← {job.title}
        </Link>
        {cv && (
          <div className="flex items-center gap-3">
            <span className="text-xs text-ink-3">
              Clique sur le texte pour le retoucher (non enregistré).
            </span>
            <PrintButton />
          </div>
        )}
      </div>
      {cv ? (
        <CvSheet cv={cv} />
      ) : (
        <EmptyState title="Aucun CV ciblé pour cette offre">
          Génère-le depuis la fiche de l'offre (section « CV ciblé »).
        </EmptyState>
      )}
    </div>
  );
}

const linkLabel = (url: string) => url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");

function CvSheet({ cv }: { cv: TailoredCv }) {
  const h = tailoredCvHeadings[cv.language];
  const contacts = [CANDIDATE.city, CANDIDATE.email, CANDIDATE.website, CANDIDATE.github, CANDIDATE.linkedin];
  return (
    <article
      lang={cv.language}
      contentEditable
      suppressContentEditableWarning
      className="cv-sheet mx-auto min-h-[297mm] w-[210mm] space-y-3.5 bg-white px-[14mm] py-[12mm] text-[9.5pt] leading-snug text-[#1c1c1c] shadow-lg outline-none print:min-h-0 print:shadow-none"
    >
      <header className="space-y-1">
        <h1 className="text-[20pt] leading-tight font-bold">{CANDIDATE.name}</h1>
        <p className="text-[12pt] font-semibold text-[#1d4ed8]">{cv.headline}</p>
        <p className="text-[8.5pt] text-[#555]">
          {contacts.map((c, i) => (
            <span key={c}>
              {i > 0 && " · "}
              {c.startsWith("http") ? linkLabel(c) : c}
            </span>
          ))}
        </p>
        <p className="pt-1">{cv.summary}</p>
      </header>

      <CvSection title={h.experience}>
        {cv.experiences.map((e) => (
          <div key={`${e.company}-${e.period}`} className="break-inside-avoid space-y-0.5">
            <div className="flex items-baseline justify-between gap-3">
              <p>
                <span className="font-semibold">{e.title}</span> · {e.company}
              </p>
              <p className="shrink-0 text-[8.5pt] text-[#555]">{e.period}</p>
            </div>
            {e.context && <p className="text-[8.5pt] text-[#555] italic">{e.context}</p>}
            <ul className="list-disc space-y-0.5 pl-4">
              {e.bullets.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
            {e.stack.length > 0 && <p className="text-[8.5pt] text-[#555]">{e.stack.join(" · ")}</p>}
          </div>
        ))}
      </CvSection>

      {cv.projects.length > 0 && (
        <CvSection title={h.projects}>
          {cv.projects.map((p) => (
            <div key={p.name} className="break-inside-avoid">
              <div className="flex items-baseline justify-between gap-3">
                <p>
                  <span className="font-semibold">{p.name}</span>
                  {p.url && <span className="text-[8.5pt] text-[#555]"> · {linkLabel(p.url)}</span>}
                </p>
                {p.period && <p className="shrink-0 text-[8.5pt] text-[#555]">{p.period}</p>}
              </div>
              <p>{p.description}</p>
              {p.stack.length > 0 && <p className="text-[8.5pt] text-[#555]">{p.stack.join(" · ")}</p>}
            </div>
          ))}
        </CvSection>
      )}

      <CvSection title={h.skills}>
        <dl className="grid grid-cols-[max-content_1fr] gap-x-3 gap-y-0.5">
          {cv.skills.map((s) => (
            <div key={s.category} className="contents">
              <dt className="font-semibold">{s.category}</dt>
              <dd>{s.items.join(", ")}</dd>
            </div>
          ))}
        </dl>
      </CvSection>

      <CvSection title={h.education}>
        {cv.education.map((e) => (
          <div key={`${e.period}-${e.title}`} className="flex items-baseline justify-between gap-3">
            <p>
              <span className="font-semibold">{e.title}</span> · {e.school}
            </p>
            <p className="shrink-0 text-[8.5pt] text-[#555]">{e.period}</p>
          </div>
        ))}
      </CvSection>

      <div className="flex gap-8">
        {cv.languages.length > 0 && (
          <CvSection title={h.languages}>
            <p>{cv.languages.join(" · ")}</p>
          </CvSection>
        )}
        {cv.interests.length > 0 && (
          <CvSection title={h.interests}>
            <p>{cv.interests.join(" · ")}</p>
          </CvSection>
        )}
      </div>
    </article>
  );
}

function CvSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-1.5">
      <h2 className="border-b border-[#1d4ed8]/40 pb-0.5 text-[8.5pt] font-bold tracking-wider text-[#1d4ed8] uppercase">
        {title}
      </h2>
      {children}
    </section>
  );
}
