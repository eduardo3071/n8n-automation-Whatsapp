// Regras da árvore de atendimento (sem banco): montar a árvore, montar o menu do WhatsApp,
// achar a pasta pelas palavras do cliente e montar o contexto enxuto que a IA recebe.

import { normalizar, pendente } from "../comum/util";
import type { ListaPasta, NoArvore, PastaDto, TabelaPasta } from "./tipos";

export class Arvore {
  readonly porId = new Map<string, NoArvore>();
  readonly raiz: NoArvore | null;

  constructor(pastas: PastaDto[]) {
    for (const p of pastas) this.porId.set(p.id, { ...p, filhas: [], respondeEfetivo: "assistente", iaVe: true, caminho: [], tokensIa: 0 });
    const raizes: NoArvore[] = [];
    for (const n of this.porId.values()) {
      const pai = n.paiId ? this.porId.get(n.paiId) : undefined;
      if (pai) pai.filhas.push(n);
      else raizes.push(n);
    }
    const ordenar = (l: NoArvore[]) => l.sort((a, b) => a.ordem - b.ordem || a.nome.localeCompare(b.nome, "pt-BR"));
    ordenar(raizes);
    for (const n of this.porId.values()) ordenar(n.filhas);
    this.raiz = raizes.find((r) => r.slug === "inicio") ?? raizes[0] ?? null;

    // Calcula herança (quem responde, visibilidade, caminho) de cima para baixo.
    const descer = (n: NoArvore, pai: NoArvore | null) => {
      n.respondeEfetivo = n.responde === "herdar" ? (pai?.respondeEfetivo ?? "assistente") : n.responde;
      n.iaVe = n.visivelIa && (pai ? pai.iaVe : true);
      n.caminho = [...(pai?.caminho ?? []), n.nome];
      n.filhas.forEach((f) => descer(f, n));
    };
    raizes.forEach((r) => descer(r, null));
    for (const n of this.porId.values()) n.tokensIa = n.iaVe ? Math.ceil(this.contextoIa(n).length / 4) : 0;
  }

  /** Lista em árvore (para o portal). */
  raizes(): NoArvore[] {
    return [...this.porId.values()].filter((n) => !n.paiId || !this.porId.has(n.paiId));
  }

  pai(n: NoArvore) {
    return n.paiId ? (this.porId.get(n.paiId) ?? null) : null;
  }

  porSlug(slug: string) {
    for (const n of this.porId.values()) if (n.slug === slug) return n;
    return null;
  }

  /** Opções numeradas do menu da pasta (subpastas marcadas "no menu"). */
  opcoesMenu(n: NoArvore) {
    return n.filhas.filter((f) => f.noMenu);
  }

  /** Texto do menu: "*1* - Locação (alugar, boleto…)". Fora do início, ensina a voltar. */
  textoMenu(n: NoArvore) {
    const linhas = this.opcoesMenu(n).map((f, i) => `*${i + 1}* - ${f.nome}${f.resumo ? ` (${f.resumo})` : ""}`);
    if (!linhas.length) return "";
    if (n !== this.raiz) linhas.push("", "*0* - Voltar · *menu* - Início");
    return linhas.join("\n");
  }

  /** Mensagens que o cliente recebe ao entrar na pasta, com as variáveis trocadas. */
  mensagens(n: NoArvore, nomeCliente: string, agora = new Date()) {
    const primeiro = nomeCliente.trim().split(/\s+/)[0] ?? "";
    const aplicar = (t: string) => {
      let x = t.replace(/\{saudacao\}/gi, saudacao(agora)).replace(/\{pasta\}/gi, n.nome).replace(/\{menu\}/gi, this.textoMenu(n));
      x = primeiro ? x.replace(/\{nome\}/gi, primeiro) : x.replace(/[ ,]*\{nome\}/gi, "");
      return x.replace(/[ \t]{2,}/g, " ").trim();
    };
    return [n.mensagem1, n.mensagem2].map((t) => (t ?? "").trim()).filter(Boolean).map(aplicar);
  }

  /**
   * Acha a pasta pelo que o cliente escreveu:
   * 1) número de uma opção do menu da pasta atual (0 = voltar);
   * 2) palavras-chave, primeiro dentro da pasta atual, depois na árvore toda.
   * Ganha a palavra mais longa; empate, a pasta mais específica (mais funda).
   */
  escolher(atual: NoArvore, textoCliente: string): NoArvore | "voltar" | null {
    const t = normalizar(textoCliente);
    const num = t.match(/^(?:opcao\s*)?(\d{1,2})[\s.)!-]*$/);
    if (num) {
      const i = Number(num[1]);
      if (i === 0) return "voltar";
      return this.opcoesMenu(atual)[i - 1] ?? null;
    }
    return this.porPalavras(t, this.descendentes(atual)) ?? this.porPalavras(t, [...this.porId.values()]);
  }

  private descendentes(n: NoArvore): NoArvore[] {
    return n.filhas.flatMap((f) => [f, ...this.descendentes(f)]);
  }

  private porPalavras(t: string, candidatas: NoArvore[]): NoArvore | null {
    let melhor: { n: NoArvore; tam: number; fundo: number } | null = null;
    for (const n of candidatas) {
      if (!n.iaVe) continue; // pastas internas não atendem cliente
      for (const p of n.palavrasChave) {
        const k = normalizar(p);
        if (k.length < 3 || !t.includes(k)) continue;
        const fundo = n.caminho.length;
        if (!melhor || k.length > melhor.tam || (k.length === melhor.tam && fundo > melhor.fundo)) melhor = { n, tam: k.length, fundo };
      }
    }
    return melhor?.n ?? null;
  }

  /** Assunto do pedido: o da própria pasta ou o da mais próxima acima. */
  assunto(n: NoArvore): string {
    for (let x: NoArvore | null = n; x; x = this.pai(x)) if (x.assunto) return x.assunto;
    return "outro";
  }

  /** Pasta de primeiro nível (Locação, Vendas…): usada como "setor" da conversa e no CRM. */
  setor(n: NoArvore | null): string {
    if (!n || n === this.raiz) return "escolhendo";
    let x = n;
    while (x.paiId && this.porId.get(x.paiId) !== this.raiz && this.porId.get(x.paiId)) x = this.porId.get(x.paiId)!;
    return x.slug;
  }

  /**
   * Contexto que a IA recebe: só o caminho até a pasta do cliente (conteúdo de cada nível),
   * as subpastas e um índice curto das outras pastas, que ela abre com a ferramenta se precisar.
   * Pastas internas (não visíveis à IA) nunca entram.
   */
  contextoIa(n: NoArvore): string {
    const partes: string[] = [`Pasta atual do cliente: ${n.caminho.join(" › ")} (id: ${n.slug})`];
    const cadeia: NoArvore[] = [];
    for (let x: NoArvore | null = n; x; x = this.pai(x)) cadeia.unshift(x);
    for (const x of cadeia) {
      if (!x.iaVe) continue;
      const corpo = conteudoParaIa(x);
      if (corpo) partes.push(`## ${x.nome}\n${corpo}`);
    }
    const ids = new Set(cadeia.map((c) => c.slug));
    partes.push(`Índice das pastas (* = caminho atual; use a ferramenta Consultar pasta com o id só se precisar de outro assunto):\n${this.indice(ids).join("\n")}`);
    if (n.respondeEfetivo === "equipe") partes.push("Esta pasta é atendida pela equipe: não responda o assunto; diga que um atendente continua por aqui.");
    return partes.join("\n\n");
  }

  /** Índice compacto de todas as pastas que a IA pode abrir (nome, id e resumo). */
  indice(atuais: Set<string> = new Set()): string[] {
    const linhas: string[] = [];
    const andar = (n: NoArvore, nivel: number) => {
      if (!n.iaVe) return;
      if (n !== this.raiz) linhas.push(`${"  ".repeat(nivel - 1)}${atuais.has(n.slug) ? "*" : "-"} ${n.nome} (id: ${n.slug})${n.resumo ? `: ${n.resumo}` : ""}`);
      n.filhas.forEach((f) => andar(f, nivel + 1));
    };
    if (this.raiz) andar(this.raiz, 0);
    return linhas;
  }
}

/** Conteúdo de uma pasta em texto corrido para a IA (sem campos a preencher). */
export function conteudoParaIa(p: Pick<PastaDto, "conteudo" | "tabela" | "lista">): string {
  const partes: string[] = [];
  const c = limparPendentes(p.conteudo);
  if (c) partes.push(c);
  const t = tabelaParaTexto(p.tabela);
  if (t) partes.push(t);
  const l = listaParaTexto(p.lista);
  if (l) partes.push(l);
  return partes.join("\n");
}

function limparPendentes(s: string) {
  return s
    .split("\n")
    .filter((l) => !l.includes("[preencher]"))
    .join("\n")
    .trim();
}

function tabelaParaTexto(t: TabelaPasta | null) {
  if (!t?.linhas?.length) return "";
  return t.linhas
    .map((l) =>
      t.colunas
        .filter((c) => !pendente(l[c.id] ?? ""))
        .map((c) => `${c.nome}: ${l[c.id]}`)
        .join(" · "),
    )
    .filter(Boolean)
    .map((l) => `- ${l}`)
    .join("\n");
}

function listaParaTexto(l: ListaPasta | null) {
  if (!l?.itens?.length || l.tipo === "tarefas") return "";
  const itens = l.itens.filter((i) => !pendente(i.texto)).map((i) => `- ${i.texto}`);
  return itens.length ? `${l.titulo}:\n${itens.join("\n")}` : "";
}

export function saudacao(d = new Date()): string {
  const h = Number(new Intl.DateTimeFormat("pt-BR", { hour: "numeric", hour12: false, timeZone: "America/Sao_Paulo" }).format(d));
  if (h >= 5 && h < 12) return "Bom dia";
  if (h >= 12 && h < 18) return "Boa tarde";
  return "Boa noite";
}
