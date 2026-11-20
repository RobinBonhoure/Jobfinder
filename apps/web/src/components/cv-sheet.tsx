import { type CvContent, cvHeadings, type Identity } from "@jobhunt/core/domain";
import type { ReactNode } from "react";

/*
 * Gabarit A4 commun au CV ciblé et au CV général. Couleurs fixes (papier blanc, même en thème sombre).
 * Une seule colonne de vrai texte : lisible par les ATS. Le texte est modifiable avant impression ;
 * les retouches ne sont pas enregistrées (une correction durable va dans le Profil).
 */

const linkLabel = (url: string) => url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");

export function CvSheet({ cv, identity }: { cv: CvContent; identity: Identity }) {
  const h = cvHeadings[cv.language];
  const contacts: Array<{ label: string; href?: string }> = [
    { label: identity.city },
    { label: identity.email, href: `mailto:${identity.email}` },
    { label: linkLabel(identity.website), href: identity.website },
    { label: linkLabel(identity.github), href: identity.github },
    { label: linkLabel(identity.linkedin), href: identity.linkedin },
  ];
  return (
    <article
      lang={cv.language}
      contentEditable
      suppressContentEditableWarning
      className="cv-sheet mx-auto flex min-h-[297mm] w-[210mm] flex-col gap-[3.4mm] bg-white px-[15mm] pt-[11mm] pb-[9mm] font-sans text-[9.1pt] leading-[1.36] text-[#1a2130] shadow-lg outline-none print:min-h-0 print:shadow-none"
    >
      <header className="border-b-[1.5pt] border-[#2451c7] pb-[3mm]">
        <h1 className="text-[24pt] leading-none font-bold tracking-[-0.02em] text-[#111827]">
          {identity.name}
        </h1>
        <p className="mt-[1.8mm] text-[12.5pt] leading-tight font-semibold text-[#2451c7]">{cv.headline}</p>
        <ul className="mt-[2mm] flex flex-wrap gap-x-[2.2mm] gap-y-0.5 text-[8.4pt] text-[#4b5567]">
          {contacts.map((c, i) => (
            <li key={c.label} className="flex items-center gap-[2.2mm]">
              {i > 0 && (
                <span aria-hidden className="text-[#a9b3c7]">
                  ◆
                </span>
              )}
              {c.href ? (
                <a href={c.href} className="text-inherit no-underline">
                  {c.label}
                </a>
              ) : (
                c.label
              )}
            </li>
          ))}
        </ul>
      </header>

      <p className="text-[9.4pt] leading-[1.45] text-[#273043]">{cv.summary}</p>

      <CvSection title={h.experience}>
        <div className="space-y-[2.6mm]">
          {cv.experiences.map((e) => (
            <div key={`${e.company}-${e.period}`} className="break-inside-avoid">
              <Row
                main={
                  <h3 className="text-[10.3pt] font-semibold text-[#111827]">
                    {e.title} <span className="font-medium text-[#2451c7]">· {e.company}</span>
                  </h3>
                }
                side={e.period}
              />
              {e.context && <p className="text-[8.4pt] text-[#5b6576] italic">{e.context}</p>}
              <ul className="mt-[0.6mm] list-disc space-y-[0.3mm] pl-[4.2mm] marker:text-[#2451c7]">
                {e.bullets.map((b) => (
                  <li key={b} className="pl-[0.6mm]">
                    {b}
                  </li>
                ))}
              </ul>
              <Stack items={e.stack} />
            </div>
          ))}
        </div>
      </CvSection>

      {cv.projects.length > 0 && (
        <CvSection title={h.projects}>
          <div className="space-y-[1.8mm]">
            {cv.projects.map((p) => (
              <div key={p.name} className="break-inside-avoid">
                <Row
                  main={
                    <h3 className="font-semibold text-[#111827]">
                      {p.name}
                      {p.url && (
                        <a
                          href={p.url}
                          className="ml-[1.5mm] text-[8.4pt] font-normal text-[#5b6576] no-underline"
                        >
                          {linkLabel(p.url)}
                        </a>
                      )}
                    </h3>
                  }
                  side={p.period}
                />
                <p>
                  {p.description}
                  {p.stack.length > 0 && (
                    <span className="text-[8.2pt] text-[#5b6576]"> — {p.stack.join(" · ")}</span>
                  )}
                </p>
              </div>
            ))}
          </div>
        </CvSection>
      )}

      <CvSection title={h.skills}>
        <dl className="grid grid-cols-[max-content_1fr] gap-x-[4mm] gap-y-[1mm]">
          {cv.skills.map((s) => (
            <div key={s.category} className="contents">
              <dt className="font-semibold text-[#111827]">{s.category}</dt>
              <dd>{s.items.join(" · ")}</dd>
            </div>
          ))}
        </dl>
      </CvSection>

      <div className="grid grid-cols-[1fr_auto] gap-x-[8mm]">
        <CvSection title={h.education}>
          <div className="space-y-[0.8mm]">
            {cv.education.map((e) => (
              <Row
                key={`${e.period}-${e.title}`}
                main={
                  <p>
                    <span className="font-semibold text-[#111827]">{e.title}</span>
                    <span className="text-[#5b6576]"> · {e.school}</span>
                  </p>
                }
                side={e.period}
              />
            ))}
          </div>
        </CvSection>
        {(cv.languages.length > 0 || cv.interests.length > 0) && (
          <div className="max-w-[58mm] space-y-[3mm]">
            {cv.languages.length > 0 && (
              <CvSection title={h.languages}>
                <ul className="space-y-[0.4mm]">
                  {cv.languages.map((l) => (
                    <li key={l}>{l}</li>
                  ))}
                </ul>
              </CvSection>
            )}
            {cv.interests.length > 0 && (
              <CvSection title={h.interests}>
                <ul className="space-y-[0.4mm]">
                  {cv.interests.map((l) => (
                    <li key={l}>{l}</li>
                  ))}
                </ul>
              </CvSection>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

function CvSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-[1.4mm]">
      <h2 className="flex items-center gap-[2.5mm] text-[8.6pt] font-bold tracking-[0.14em] text-[#2451c7] uppercase">
        {title}
        <span aria-hidden className="h-[0.6pt] flex-1 bg-[#c9d3ea]" />
      </h2>
      {children}
    </section>
  );
}

/** Ligne titre + date alignée à droite. */
function Row({ main, side }: { main: ReactNode; side?: string | null }) {
  return (
    <div className="flex items-baseline justify-between gap-[4mm]">
      {main}
      {side && <p className="shrink-0 text-[8.4pt] text-[#5b6576] tabular-nums">{side}</p>}
    </div>
  );
}

function Stack({ items }: { items: string[] }) {
  if (items.length === 0) return null;
  return (
    <ul className="mt-[0.9mm] flex flex-wrap gap-[1.2mm]">
      {items.map((s) => (
        <li key={s} className="rounded-[1mm] bg-[#edf1fb] px-[1.6mm] py-[0.3mm] text-[7.6pt] text-[#2a3b66]">
          {s}
        </li>
      ))}
    </ul>
  );
}
