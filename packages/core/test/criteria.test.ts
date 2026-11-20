import { describe, expect, it } from "vitest";
import { compileEntry, elementError, entryError, entryLabel, keywordSource } from "../src/domain/criteria";
import { fold } from "../src/domain/text";

/** L'élément trouve-t-il quelque chose dans ce texte brut (plié comme le fait le filtre) ? */
const finds = (entry: Parameters<typeof compileEntry>[0], text: string) => compileEntry(entry)(fold(text));

describe("Mots-clés (ADR-010)", () => {
  it("correspond au mot entier, sans accents ni casse", () => {
    expect(finds("react", "Développeur REACT senior")).toBe(true);
    expect(finds("react", "Reactive programming")).toBe(false);
    expect(finds("ingénieur*", "Ingénieure logiciel")).toBe(true);
    expect(finds("embarqué", "Logiciel embarque")).toBe(true);
  });

  it("rend optionnels le point et l'espace internes", () => {
    for (const t of ["Next.js", "NextJS", "next js"]) expect(finds("next.js", t)).toBe(true);
    for (const t of ["Full Stack", "fullstack", "Full-Stack"]) expect(finds("full stack", t)).toBe(true);
    expect(finds("next.js", "next")).toBe(false);
  });

  it("garde le point de tête et les symboles", () => {
    expect(finds(".net", "Développeur ASP.NET")).toBe(true);
    expect(finds(".net", "Internet")).toBe(false);
    expect(finds("c#", "Développeur C# / .NET")).toBe(true);
    expect(finds("c#", "ABC#")).toBe(false);
  });

  it("traite « * » final comme un préfixe", () => {
    expect(finds("développeu*", "Développeuse front")).toBe(true);
    expect(finds("développeu*", "Le développement")).toBe(false);
  });

  it("trouve l'un des Mots-clés équivalents", () => {
    expect(finds("vue, vue.js, nuxt*", "Nuxt 3")).toBe(true);
    expect(finds("vue, vue.js, nuxt*", "VueJS")).toBe(true);
    expect(finds("vue, vue.js, nuxt*", "Angular")).toBe(false);
  });

  it("refuse un Mot-clé sans lettre ni chiffre", () => {
    expect(keywordSource("…")).toBeNull();
    expect(elementError("react, …")).toMatch(/ne contient ni lettre ni chiffre/);
    expect(elementError(" , ")).toBe("Aucun mot-clé");
  });
});

describe("Motif avancé", () => {
  it("compile la regex entre barres obliques", () => {
    expect(finds("/^31\\b/", "31 Toulouse")).toBe(true);
    expect(finds("/^31\\b/", "Paris 31")).toBe(false);
  });

  it("signale une regex invalide", () => {
    expect(elementError("/(sans fin/")).toBe("Motif avancé invalide : Unterminated group");
  });
});

describe("exclusion avec Exception", () => {
  const entry = { match: "php, symfony", unless: "react, front*" };

  it("exclut sauf si l'Exception est trouvée", () => {
    expect(finds(entry, "Développeur PHP Symfony")).toBe(true);
    expect(finds(entry, "Développeur PHP / React")).toBe(false);
    expect(finds(entry, "Développeur Frontend")).toBe(false);
  });

  it("préfixe l'erreur d'Exception et donne un libellé lisible", () => {
    expect(entryError({ match: "php", unless: "/(/" })).toMatch(/^Exception : Motif avancé invalide/);
    expect(entryLabel(entry)).toBe("php, symfony sauf react, front*");
  });
});
