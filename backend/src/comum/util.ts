/** Texto limpo e limitado (o que vem do portal ou do WhatsApp). */
export const texto = (v: unknown, max = 2000) =>
  typeof v === "string" ? v.replace(/\r\n?/g, "\n").slice(0, max) : typeof v === "number" ? String(v) : "";

/** Minúsculas, sem acentos e sem espaços duplicados (para comparar palavras). */
export const normalizar = (v: string) =>
  v
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

/** Nome legível -> identificador (slug). */
export const criarSlug = (v: string) =>
  normalizar(v)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "pasta";

export const MARCADOR_PREENCHER = "[preencher]";
/** Campo ainda sem informação (vazio ou com [preencher]). */
export const pendente = (s: string) => !s.trim() || s.includes(MARCADOR_PREENCHER);
