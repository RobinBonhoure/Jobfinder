import { type CvContent, cvHeadings, type Identity } from "@jobhunt/core/domain";
import type { ReactNode } from "react";

/*
 * Gabarit A4 du CV (page d'impression et aperçu de l'admin), sur deux pages au plus. Couleurs fixes (papier blanc,
 * même en thème sombre). Le texte reste du vrai texte dans l'ordre de lecture (lisible par les ATS) :
 * en-tête, synthèse, compétences (lues en premier), expérience, projets, formation.
 * Sur la page d'impression, le texte est modifiable ; les retouches ne sont pas enregistrées (une correction
 * durable va dans le Profil).
 */

const linkLabel = (url: string) => url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");

const ICONS = {
  pin: (
    <>
      <path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z" />
      <circle cx="12" cy="9" r="2.5" />
    </>
  ),
  mail: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3.5 7 8.5 6 8.5-6" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
    </>
  ),
  code: <path d="m8 7-5 5 5 5M16 7l5 5-5 5M14 4l-4 16" />,
  linkedin: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="3" />
      <path d="M8 10.5V17M8 7.2v.1M12 17v-6.5M12 13.5a2.5 2.5 0 0 1 5 0V17" />
    </>
  ),
  link: (
    <>
      <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" />
      <path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
    </>
  ),
} satisfies Record<string, ReactNode>;

function Icon({ name, className }: { name: keyof typeof ICONS; className: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {ICONS[name]}
    </svg>
  );
}

export function CvSheet({
  cv,
  identity,
  photo,
  editable = true,
}: {
  cv: CvContent;
  identity: Identity;
  /** Data URI de profile/photo.* (voir loadCvPhoto), null sans photo. */
  photo: string | null;
  /** Retouche à la main avant impression (pas dans l'aperçu de l'admin). */
  editable?: boolean;
}) {
  const h = cvHeadings[cv.language];
  const contacts: Array<{ icon: keyof typeof ICONS; label: string; href?: string }> = [
    { icon: "pin", label: identity.city },
    { icon: "mail", label: identity.email, href: `mailto:${identity.email}` },
    { icon: "globe", label: linkLabel(identity.website), href: identity.website },
    { icon: "code", label: linkLabel(identity.github), href: identity.github },
    { icon: "linkedin", label: linkLabel(identity.linkedin), href: identity.linkedin },
  ];
  return (
    <article
      lang={cv.language}
      contentEditable={editable}
      suppressContentEditableWarning
      className="cv-sheet mx-auto flex min-h-[297mm] w-[210mm] flex-col bg-white font-sans text-[9.3pt] leading-[1.45] text-[#1d2433] shadow-lg outline-none print:min-h-0 print:shadow-none"
    >
      <header className="relative overflow-hidden bg-[#13234f] px-[15mm] pt-[10mm] pb-[8.5mm] text-white">
        <div
          aria-hidden
          className="absolute -top-[30mm] -right-[22mm] size-[85mm] rounded-full bg-[radial-gradient(circle,#2f5bd6_0%,transparent_70%)] opacity-70"
        />
        <div className="relative flex items-center gap-[7mm]">
          {photo && (
            // Portrait cadré large : zoom centré sur le visage pour qu'il remplisse le cercle.
            <div className="size-[30mm] shrink-0 overflow-hidden rounded-full border-[0.9mm] border-white bg-white">
              {/* biome-ignore lint/performance/noImgElement: data URI imprimé tel quel, next/image n'apporte rien ici */}
              <img
                src={photo}
                alt={identity.name}
                className="size-full origin-[50%_42%] translate-x-[3%] scale-[1.2] object-cover"
              />
            </div>
          )}
          <div className="min-w-0">
            <h1 className="text-[25pt] leading-none font-bold tracking-[-0.02em]">{identity.name}</h1>
            <p className="mt-[2.2mm] text-[12.5pt] leading-tight font-semibold text-[#a9c1ff]">
              {cv.headline}
            </p>
            <ul className="mt-[4mm] flex flex-wrap gap-x-[5mm] gap-y-[1.4mm] text-[8.5pt] text-[#e6ecfb]">
              {contacts.map((c) => (
                <li key={c.label} className="flex items-center gap-[1.4mm]">
                  <Icon name={c.icon} className="size-[3.4mm] shrink-0 text-[#a9c1ff]" />
                  {c.href ? (
                    <a
                      href={c.href}
                      className="text-inherit underline decoration-[#a9c1ff]/60 decoration-[0.25mm] underline-offset-[0.7mm]"
                    >
                      {c.label}
                    </a>
                  ) : (
                    c.label
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </header>

      <div className="flex flex-col gap-[5.5mm] px-[15mm] pt-[7mm] pb-[10mm]">
        <p className="border-l-[0.8mm] border-[#2451c7] pl-[4mm] text-[10pt] leading-[1.55] text-[#273043]">
          {cv.summary}
        </p>

        <CvSection title={h.skills}>
          <div className="grid grid-cols-2 gap-x-[7mm] gap-y-[3mm]">
            {cv.skills.map((s) => (
              <div key={s.category} className="break-inside-avoid">
                <h3 className="mb-[1.2mm] text-[8.2pt] font-bold tracking-[0.04em] text-[#2451c7]">
                  {s.category}
                </h3>
                <ul className="flex flex-wrap gap-[1.3mm]">
                  {s.items.map((item) => (
                    <li
                      key={item}
                      className="rounded-full bg-[#eef2fc] px-[2.3mm] py-[0.45mm] text-[8.3pt] text-[#1f3470]"
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </CvSection>

        <CvSection title={h.experience}>
          <div className="space-y-[4.5mm] border-l-[0.4mm] border-[#d8e0f2] pl-[5mm]">
            {cv.experiences.map((e) => (
              <div key={`${e.company}-${e.period}`} className="relative">
                <span
                  aria-hidden
                  className="absolute top-[1.3mm] -left-[6.6mm] size-[2.8mm] rounded-full border-[0.6mm] border-white bg-[#2451c7]"
                />
                <div className="break-after-avoid">
                  <Row
                    main={
                      <h3 className="text-[11pt] leading-snug font-bold text-[#111827]">
                        {e.title}
                        <span className="font-semibold text-[#2451c7]"> · {e.company}</span>
                      </h3>
                    }
                    side={e.period}
                  />
                  {e.context && <p className="mt-[0.4mm] text-[8.6pt] text-[#5b6576]">{e.context}</p>}
                </div>
                <ul className="mt-[1.6mm] space-y-[0.9mm]">
                  {e.bullets.map((b) => (
                    <li
                      key={b}
                      className="relative break-inside-avoid pl-[4mm] before:absolute before:top-[2.1mm] before:left-[0.6mm] before:size-[1.2mm] before:rounded-full before:bg-[#9db0de]"
                    >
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
            <div className="grid grid-cols-2 gap-[3.5mm]">
              {cv.projects.map((p) => (
                <div
                  key={p.name}
                  className="flex break-inside-avoid flex-col rounded-[2mm] border border-[#e1e6f0] bg-[#fafbfe] px-[3.8mm] py-[3.2mm]"
                >
                  <Row
                    main={<h3 className="text-[10pt] font-bold text-[#111827]">{p.name}</h3>}
                    side={p.period}
                  />
                  {p.url && (
                    <a
                      href={p.url}
                      className="mt-[0.3mm] flex items-center gap-[1.2mm] text-[8.2pt] text-[#2451c7] underline decoration-[#2451c7]/40 underline-offset-[0.6mm]"
                    >
                      <Icon name="link" className="size-[3mm] shrink-0" />
                      {linkLabel(p.url)}
                    </a>
                  )}
                  <p className="mt-[1.2mm] flex-1">{p.description}</p>
                  <Stack items={p.stack} />
                </div>
              ))}
            </div>
          </CvSection>
        )}

        <div className="grid break-inside-avoid grid-cols-[1.7fr_1fr] gap-x-[8mm]">
          <CvSection title={h.education}>
            <ul className="space-y-[1.4mm]">
              {cv.education.map((e) => (
                <li key={`${e.period}-${e.title}`}>
                  <Row main={<p className="font-semibold text-[#111827]">{e.title}</p>} side={e.period} />
                  <p className="text-[8.6pt] text-[#5b6576]">{e.school}</p>
                </li>
              ))}
            </ul>
          </CvSection>
          {(cv.languages.length > 0 || cv.interests.length > 0) && (
            <div className="space-y-[4mm]">
              {cv.languages.length > 0 && (
                <CvSection title={h.languages}>
                  <ul className="space-y-[0.6mm]">
                    {cv.languages.map((l) => (
                      <li key={l}>{l}</li>
                    ))}
                  </ul>
                </CvSection>
              )}
              {cv.interests.length > 0 && (
                <CvSection title={h.interests}>
                  <ul className="space-y-[0.6mm]">
                    {cv.interests.map((l) => (
                      <li key={l}>{l}</li>
                    ))}
                  </ul>
                </CvSection>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

function CvSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-[2.4mm]">
      <h2 className="flex break-after-avoid items-center gap-[2.5mm] text-[9pt] font-bold tracking-[0.16em] text-[#13234f] uppercase">
        <span aria-hidden className="h-[1mm] w-[5mm] rounded-full bg-[#2451c7]" />
        {title}
        <span aria-hidden className="h-[0.35mm] flex-1 bg-[#e3e8f2]" />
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
      {side && (
        <p className="shrink-0 text-[8.4pt] font-medium whitespace-nowrap text-[#2451c7] tabular-nums">
          {side}
        </p>
      )}
    </div>
  );
}

function Stack({ items }: { items: string[] }) {
  if (items.length === 0) return null;
  return (
    <ul className="mt-[1.6mm] flex flex-wrap gap-[1.2mm]">
      {items.map((s) => (
        <li
          key={s}
          className="rounded-[1mm] border border-[#d5ddf0] bg-white px-[1.6mm] py-[0.2mm] text-[7.6pt] text-[#3a4a73]"
        >
          {s}
        </li>
      ))}
    </ul>
  );
}
