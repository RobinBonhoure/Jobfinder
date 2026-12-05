"use client";

import {
  type CvSkillGroup,
  type Education,
  type Experience,
  PROOF_LEVELS,
  type ProfileData,
  type Project,
  proofLevelLabel,
  type Skill,
} from "@jobhunt/core/domain";
import type { ReactNode } from "react";
import {
  addButtonClass,
  ChipsInput,
  CvLinesEditor,
  Field,
  LinesEditor,
  move,
  OnCvSwitch,
  RowActions,
  removeAt,
  replaceAt,
  smallInput,
  textareaClass,
} from "./profile-fields";

// Contenu des onglets de l'éditeur du Profil. Chacun reçoit le Profil en cours et renvoie la partie modifiée.

type Patch = (change: Partial<ProfileData>) => void;

/** Introduction d'un onglet : à quoi il sert, en une ou deux phrases. */
export function TabIntro({ children }: { children: ReactNode }) {
  return <p className="max-w-[72ch] text-sm text-ink-3">{children}</p>;
}

/** Fiche (expérience, projet, formation) : bordure, grisée si elle n'est pas sur le CV. */
function Card({ dimmed, children }: { dimmed: boolean; children: ReactNode }) {
  return (
    <article
      className={`space-y-3 rounded-lg border p-4 transition-colors ${
        dimmed ? "border-dashed border-line-strong bg-canvas/40" : "border-line bg-surface"
      }`}
    >
      {children}
    </article>
  );
}

const confirmRemove = (what: string) => window.confirm(`Supprimer ${what} ?`);

// ---------------------------------------------------------------------------------------------
// En-tête du CV

export function CvHeaderTab({ data, patch }: { data: ProfileData; patch: Patch }) {
  const groups = data.cvSkills;
  const setGroups = (cvSkills: CvSkillGroup[]) => patch({ cvSkills });
  return (
    <div className="space-y-5">
      <TabIntro>
        Ce qui ouvre le CV, sous ton nom : le titre, l'accroche, puis les compétences (lues en premier).
      </TabIntro>
      <Field label="Titre" cv help={`${data.headline.length} / 80 caractères`}>
        <input
          className={smallInput}
          value={data.headline}
          onChange={(e) => patch({ headline: e.target.value })}
        />
      </Field>
      <Field
        label="Accroche"
        cv
        help={`${data.summary.length} / 600 caractères · 2 ou 3 phrases, à la première personne`}
      >
        <textarea
          className={`${textareaClass} min-h-20`}
          value={data.summary}
          onChange={(e) => patch({ summary: e.target.value })}
        />
      </Field>

      <div className="space-y-2">
        <h3 className="flex items-center gap-1.5 text-sm font-semibold">Compétences affichées sur le CV</h3>
        <p className="text-xs text-ink-3">
          Des groupes de pastilles, dans l'ordre du CV. Le tableau complet, avec les niveaux de preuve, est
          dans l'onglet « Compétences (IA) ».
        </p>
        {groups.map((g, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: groupes sans identifiant stable dans le fichier.
          <div key={i} className="flex items-start gap-2">
            <input
              aria-label="Nom du groupe"
              placeholder="Groupe"
              className={`${smallInput} w-44! shrink-0 font-medium`}
              value={g.category}
              onChange={(e) => setGroups(replaceAt(groups, i, { ...g, category: e.target.value }))}
            />
            <div className="min-w-0 flex-1">
              <ChipsInput
                items={g.items}
                make={(name) => name}
                placeholder="Ajouter une compétence…"
                onChange={(items) => setGroups(replaceAt(groups, i, { ...g, items }))}
              />
            </div>
            <RowActions
              index={i}
              count={groups.length}
              label={`le groupe ${g.category || i + 1}`}
              onMove={(d) => setGroups(move(groups, i, d))}
              onRemove={() => {
                if (g.items.length === 0 || confirmRemove(`le groupe « ${g.category} »`))
                  setGroups(removeAt(groups, i));
              }}
            />
          </div>
        ))}
        <button
          type="button"
          className={addButtonClass}
          onClick={() => setGroups([...groups, { category: "", items: [] }])}
        >
          + Ajouter un groupe
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
// Expériences

const emptyExperience = (): Experience => ({
  company: "",
  title: "",
  start: "",
  end: "",
  onCv: true,
  context: "",
  notes: "",
  achievements: [],
  stack: [],
});

const DATE_HELP = "AAAA-MM (ou AAAA)";

function ExperienceCard({
  e,
  index,
  count,
  onChange,
  onMove,
  onRemove,
}: {
  e: Experience;
  index: number;
  count: number;
  onChange: (e: Experience) => void;
  onMove: (d: -1 | 1) => void;
  onRemove: () => void;
}) {
  const set = (change: Partial<Experience>) => onChange({ ...e, ...change });
  return (
    <Card dimmed={!e.onCv}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">
          {e.company || "Nouvelle expérience"}
          {!e.onCv && (
            <span className="ml-2 text-xs font-normal text-ink-3">pas sur le CV, lue par l'IA</span>
          )}
        </h3>
        <span className="flex items-center gap-3">
          <OnCvSwitch checked={e.onCv} onChange={(onCv) => set({ onCv })} />
          <RowActions
            index={index}
            count={count}
            label={e.company || "l'expérience"}
            onMove={onMove}
            onRemove={onRemove}
          />
        </span>
      </div>
      <div className="grid gap-3 md:grid-cols-[1fr_1.6fr] 2xl:grid-cols-[1fr_1.6fr_7.5rem_10rem]">
        <Field label="Entreprise" cv>
          <input
            className={smallInput}
            value={e.company}
            onChange={(ev) => set({ company: ev.target.value })}
          />
        </Field>
        <Field label="Intitulé du poste" cv>
          <input
            className={`${smallInput} font-medium`}
            value={e.title}
            onChange={(ev) => set({ title: ev.target.value })}
          />
        </Field>
        <Field label="Début" cv>
          <input
            className={smallInput}
            placeholder={DATE_HELP}
            value={e.start}
            onChange={(ev) => set({ start: ev.target.value.trim() })}
          />
        </Field>
        <Field label="Fin" cv>
          {e.end === "" ? (
            <span className="flex h-[1.875rem] items-center justify-between gap-2 rounded-md border border-line-strong px-2.5 text-sm">
              En cours
              <button
                type="button"
                className="cursor-pointer text-xs text-accent hover:underline"
                onClick={() => set({ end: e.start })}
              >
                Terminer
              </button>
            </span>
          ) : (
            <span className="flex items-center gap-1">
              <input
                className={smallInput}
                placeholder={DATE_HELP}
                value={e.end}
                onChange={(ev) => set({ end: ev.target.value.trim() })}
              />
              <button
                type="button"
                title="Poste en cours"
                className="cursor-pointer rounded px-1 text-xs text-ink-3 hover:text-ink"
                onClick={() => set({ end: "" })}
              >
                En cours
              </button>
            </span>
          )}
        </Field>
      </div>
      <Field
        label="Ligne sous l'intitulé"
        cv
        help="L'entreprise en une phrase : taille, secteur, produits, chiffres. Jamais le type de contrat."
      >
        <textarea
          rows={1}
          className={`${textareaClass} py-1`}
          value={e.context}
          onChange={(ev) => set({ context: ev.target.value })}
        />
      </Field>
      <div className="space-y-1.5">
        <span className="flex items-center gap-1.5 text-xs font-medium text-ink-2">
          Réalisations
          <span className="font-normal text-ink-3">
            · cochées : imprimées sur le CV, dans cet ordre ; décochées : lues par l'IA seulement
          </span>
        </span>
        <CvLinesEditor
          lines={e.achievements}
          onChange={(achievements) => set({ achievements })}
          addLabel="Ajouter une réalisation"
          placeholder="Une réalisation concrète, une phrase"
        />
      </div>
      <Field
        label="Stack"
        help="Pastille pleine : sur le CV ; en pointillés : lue par l'IA seulement. Clique pour basculer."
      >
        <ChipsInput
          items={e.stack}
          make={(name) => ({ name, onCv: true })}
          placeholder="Ajouter une techno…"
          onChange={(stack) => set({ stack })}
        />
      </Field>
      <Field
        label="Notes"
        cv={false}
        help="Contrat, équipe, détails : tout ce que l'IA doit savoir sans que ce soit imprimé."
      >
        <textarea
          className={`${textareaClass} min-h-16`}
          value={e.notes}
          onChange={(ev) => set({ notes: ev.target.value })}
        />
      </Field>
    </Card>
  );
}

export function ExperiencesTab({ data, patch }: { data: ProfileData; patch: Patch }) {
  const list = data.experiences;
  const set = (experiences: Experience[]) => patch({ experiences });
  return (
    <div className="space-y-4">
      <TabIntro>
        Une fiche par poste, de la plus récente à la plus ancienne. L'intitulé, les dates, la ligne de
        contexte et les réalisations cochées sont imprimés tels quels.
      </TabIntro>
      {list.map((e, i) => (
        <ExperienceCard
          // biome-ignore lint/suspicious/noArrayIndexKey: fiches sans identifiant stable dans le fichier.
          key={i}
          e={e}
          index={i}
          count={list.length}
          onChange={(next) => set(replaceAt(list, i, next))}
          onMove={(d) => set(move(list, i, d))}
          onRemove={() => {
            if (confirmRemove(`l'expérience « ${e.company || "sans nom"} »`)) set(removeAt(list, i));
          }}
        />
      ))}
      <button type="button" className={addButtonClass} onClick={() => set([emptyExperience(), ...list])}>
        + Ajouter une expérience (en haut)
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
// Projets

const emptyProject = (): Project => ({
  name: "",
  year: "",
  url: "",
  onCv: true,
  description: "",
  notes: "",
  stack: [],
});

export function ProjectsTab({ data, patch }: { data: ProfileData; patch: Patch }) {
  const list = data.projects;
  const set = (projects: Project[]) => patch({ projects });
  return (
    <div className="space-y-4">
      <TabIntro>Les projets personnels, dans l'ordre où le CV les affiche (deux par ligne).</TabIntro>
      {list.map((p, i) => {
        const update = (change: Partial<Project>) => set(replaceAt(list, i, { ...p, ...change }));
        return (
          // biome-ignore lint/suspicious/noArrayIndexKey: fiches sans identifiant stable dans le fichier.
          <Card key={i} dimmed={!p.onCv}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-semibold">
                {p.name || "Nouveau projet"}
                {!p.onCv && (
                  <span className="ml-2 text-xs font-normal text-ink-3">pas sur le CV, lu par l'IA</span>
                )}
              </h3>
              <span className="flex items-center gap-3">
                <OnCvSwitch checked={p.onCv} onChange={(onCv) => update({ onCv })} />
                <RowActions
                  index={i}
                  count={list.length}
                  label={p.name || "le projet"}
                  onMove={(d) => set(move(list, i, d))}
                  onRemove={() => {
                    if (confirmRemove(`le projet « ${p.name || "sans nom"} »`)) set(removeAt(list, i));
                  }}
                />
              </span>
            </div>
            <div className="grid gap-3 md:grid-cols-[1fr_7rem_1.4fr]">
              <Field label="Nom" cv>
                <input
                  className={`${smallInput} font-medium`}
                  value={p.name}
                  onChange={(e) => update({ name: e.target.value })}
                />
              </Field>
              <Field label="Année" cv>
                <input
                  className={smallInput}
                  placeholder="2026"
                  value={p.year}
                  onChange={(e) => update({ year: e.target.value })}
                />
              </Field>
              <Field label="Lien" cv>
                <input
                  className={smallInput}
                  placeholder="https://…"
                  value={p.url}
                  onChange={(e) => update({ url: e.target.value.trim() })}
                />
              </Field>
            </div>
            <Field label="Description" cv help={`${p.description.length} caractères · environ 200 au plus`}>
              <textarea
                className={`${textareaClass} py-1`}
                rows={2}
                value={p.description}
                onChange={(e) => update({ description: e.target.value })}
              />
            </Field>
            <Field label="Stack" help="Pastille pleine : sur le CV ; en pointillés : IA seulement.">
              <ChipsInput
                items={p.stack}
                make={(name) => ({ name, onCv: true })}
                placeholder="Ajouter une techno…"
                onChange={(stack) => update({ stack })}
              />
            </Field>
            <Field label="Détails" cv={false} help="Architecture, fonctionnalités, choix techniques.">
              <textarea
                className={`${textareaClass} min-h-16`}
                value={p.notes}
                onChange={(e) => update({ notes: e.target.value })}
              />
            </Field>
          </Card>
        );
      })}
      <button type="button" className={addButtonClass} onClick={() => set([...list, emptyProject()])}>
        + Ajouter un projet
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
// Formation et centres d'intérêt

export function EducationTab({ data, patch }: { data: ProfileData; patch: Patch }) {
  const list = data.education;
  const set = (education: Education[]) => patch({ education });
  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <TabIntro>
          Diplômes et formations, du plus récent au plus ancien. Les langues viennent de l'onglet Identité.
        </TabIntro>
        {list.map((e, i) => {
          const update = (change: Partial<Education>) => set(replaceAt(list, i, { ...e, ...change }));
          return (
            <div
              // biome-ignore lint/suspicious/noArrayIndexKey: lignes sans identifiant stable dans le fichier.
              key={i}
              className={`grid items-start gap-2 rounded-lg border p-3 md:grid-cols-[5.5rem_1.6fr_1fr_auto] ${
                e.onCv ? "border-line bg-surface" : "border-dashed border-line-strong bg-canvas/40"
              }`}
            >
              <Field label="Année" cv>
                <input
                  className={smallInput}
                  value={e.year}
                  onChange={(ev) => update({ year: ev.target.value })}
                />
              </Field>
              <Field label="Intitulé" cv>
                <input
                  className={`${smallInput} font-medium`}
                  value={e.title}
                  onChange={(ev) => update({ title: ev.target.value })}
                />
              </Field>
              <Field label="École" cv>
                <input
                  className={smallInput}
                  value={e.school}
                  onChange={(ev) => update({ school: ev.target.value })}
                />
              </Field>
              <span className="flex items-center gap-2 pt-6">
                <OnCvSwitch checked={e.onCv} onChange={(onCv) => update({ onCv })} label="CV" />
                <RowActions
                  index={i}
                  count={list.length}
                  label={e.title || "la formation"}
                  onMove={(d) => set(move(list, i, d))}
                  onRemove={() => {
                    if (confirmRemove(`« ${e.title || "cette formation"} »`)) set(removeAt(list, i));
                  }}
                />
              </span>
              <Field label="Précisions" cv={false} className="md:col-span-4">
                <input
                  className={smallInput}
                  value={e.notes}
                  onChange={(ev) => update({ notes: ev.target.value })}
                />
              </Field>
            </div>
          );
        })}
        <button
          type="button"
          className={addButtonClass}
          onClick={() => set([{ year: "", title: "", school: "", notes: "", onCv: true }, ...list])}
        >
          + Ajouter une formation (en haut)
        </button>
      </div>

      <div className="space-y-2">
        <h3 className="text-sm font-semibold">Centres d'intérêt</h3>
        <p className="text-xs text-ink-3">Cochés : imprimés sur le CV. Courts, et qui rendent mémorable.</p>
        <CvLinesEditor
          lines={data.interests}
          onChange={(interests) => patch({ interests })}
          addLabel="Ajouter un centre d'intérêt"
          placeholder="Échecs (Elo ~1400)"
        />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
// Compétences (tableau lu par l'IA)

export function SkillsTab({ data, patch }: { data: ProfileData; patch: Patch }) {
  const rows = data.skills;
  const set = (skills: Skill[]) => patch({ skills });
  const update = (i: number, change: Partial<Skill>) => {
    const row = rows[i];
    if (row) set(replaceAt(rows, i, { ...row, ...change }));
  };
  const categories = [...new Set(rows.map((r) => r.category.trim()).filter(Boolean))];
  return (
    <div className="space-y-3">
      <TabIntro>
        Tout ce que tu sais faire, avec le niveau de preuve : il borne ce que le scoring et les lettres
        peuvent revendiquer. Ce tableau n'est pas imprimé (les pastilles du CV sont dans l'onglet « CV »).
      </TabIntro>
      <datalist id="skill-categories">
        {categories.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[52rem] border-separate border-spacing-y-1 text-sm">
          <thead>
            <tr className="text-left text-[0.6875rem] tracking-wide text-ink-3 uppercase">
              <th className="w-36 pb-1 font-medium">Domaine</th>
              <th className="pb-1 font-medium">Compétence</th>
              <th className="w-[17rem] pb-1 font-medium">Niveau de preuve</th>
              <th className="w-44 pb-1 font-medium">Précision</th>
              <th className="w-20" />
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => {
              const sameDomain = i > 0 && rows[i - 1]?.category === row.category;
              return (
                // biome-ignore lint/suspicious/noArrayIndexKey: lignes sans identifiant stable dans le fichier.
                <tr key={i} className={sameDomain ? "" : "[&>td]:border-t [&>td]:border-line [&>td]:pt-2"}>
                  <td
                    className={`pr-2 align-top ${sameDomain ? "opacity-50 focus-within:opacity-100 hover:opacity-100" : ""}`}
                  >
                    <input
                      aria-label="Domaine"
                      list="skill-categories"
                      className={smallInput}
                      value={row.category}
                      onChange={(e) => update(i, { category: e.target.value })}
                    />
                  </td>
                  <td className="pr-2 align-top">
                    <input
                      aria-label="Compétence"
                      className={smallInput}
                      value={row.name}
                      onChange={(e) => update(i, { name: e.target.value })}
                    />
                  </td>
                  <td className="pr-2 align-top">
                    <fieldset className="m-0 flex gap-1 border-0 p-0" aria-label="Niveau de preuve">
                      {PROOF_LEVELS.map((level) => {
                        const on = row.levels.includes(level);
                        return (
                          <label
                            key={level}
                            className={`cursor-pointer rounded-full border px-2 py-0.5 text-xs font-medium transition-colors ${
                              on
                                ? level === "production"
                                  ? "border-good/50 bg-good-bg text-good"
                                  : "border-accent/50 bg-sel text-accent"
                                : "border-line-strong text-ink-3 hover:text-ink"
                            }`}
                          >
                            <input
                              type="checkbox"
                              className="sr-only"
                              checked={on}
                              onChange={(e) =>
                                update(i, {
                                  levels: e.target.checked
                                    ? PROOF_LEVELS.filter((l) => l === level || row.levels.includes(l))
                                    : row.levels.filter((l) => l !== level),
                                })
                              }
                            />
                            {proofLevelLabel[level]}
                          </label>
                        );
                      })}
                    </fieldset>
                    {row.levels.length === 0 && (
                      <p className="mt-0.5 text-xs text-bad">Choisis au moins un niveau</p>
                    )}
                  </td>
                  <td className="pr-2 align-top">
                    <input
                      aria-label="Précision"
                      className={smallInput}
                      placeholder="—"
                      value={row.precision}
                      onChange={(e) => update(i, { precision: e.target.value })}
                    />
                  </td>
                  <td className="align-top">
                    <RowActions
                      index={i}
                      count={rows.length}
                      label={row.name || "la compétence"}
                      onMove={(d) => set(move(rows, i, d))}
                      onRemove={() => set(removeAt(rows, i))}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <button
        type="button"
        className={addButtonClass}
        onClick={() =>
          set([
            ...rows,
            { category: rows.at(-1)?.category ?? "", name: "", levels: ["perso"], precision: "" },
          ])
        }
      >
        + Ajouter une compétence
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
// Pour l'IA

function Block({ title, help, children }: { title: string; help: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <div>
        <h3 className="text-sm font-semibold">{title}</h3>
        <p className="text-xs text-ink-3">{help}</p>
      </div>
      {children}
    </section>
  );
}

export function AiTab({ data, patch }: { data: ProfileData; patch: Patch }) {
  return (
    <div className="space-y-6">
      <TabIntro>
        Rien de cet onglet n'est imprimé. Le scoring, les lettres de motivation et les messages s'en servent,
        avec tout le reste du Profil.
      </TabIntro>
      <Block title="Ce que je cherche" help="Contrat, remote, poste, disponibilité, salaire.">
        <LinesEditor
          lines={data.search}
          onChange={(search) => patch({ search })}
          addLabel="Ajouter une condition"
        />
      </Block>
      <Block title="Synthèse" help="Tes arguments les plus forts, un par ligne. **gras** accepté.">
        <LinesEditor
          lines={data.highlights}
          onChange={(highlights) => patch({ highlights })}
          addLabel="Ajouter un argument"
        />
      </Block>
      <Block title="Parcours et reconversion" help="L'histoire derrière le CV, pour les lettres.">
        <textarea
          className={`${textareaClass} min-h-24`}
          value={data.story}
          onChange={(e) => patch({ story: e.target.value })}
        />
      </Block>
      <Block title="Qualités" help="Une phrase.">
        <textarea
          className={`${textareaClass} py-1`}
          rows={1}
          value={data.qualities}
          onChange={(e) => patch({ qualities: e.target.value })}
        />
      </Block>
      <Block
        title="Consignes pour les générateurs"
        help="Règles que l'IA applique avant tout le reste : ce qu'il ne faut jamais écrire, comment présenter un poste…"
      >
        <LinesEditor
          lines={data.rules}
          onChange={(rules) => patch({ rules })}
          addLabel="Ajouter une consigne"
        />
      </Block>
    </div>
  );
}
