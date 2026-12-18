import { BadRequestException, ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "../generated/prisma/client";
import type { Pasta } from "../generated/prisma/client";
import { PrismaService } from "../comum/prisma.service";
import { criarSlug, texto } from "../comum/util";
import { Arvore } from "./arvore";
import { montarSemente, type PastaSemente } from "./semente";
import { MUDANCAS_EXISTENTES, SUGESTOES } from "./semente-regras";
import { RESPONDE, type ListaPasta, type PastaDto, type Responde, type TabelaPasta } from "./tipos";

const paraDto = (p: Pasta): PastaDto => ({
  id: p.id,
  paiId: p.paiId,
  slug: p.slug,
  nome: p.nome,
  icone: p.icone,
  ordem: p.ordem,
  resumo: p.resumo,
  palavrasChave: p.palavrasChave,
  responde: (RESPONDE.includes(p.responde as Responde) ? p.responde : "herdar") as Responde,
  assunto: p.assunto,
  noMenu: p.noMenu,
  visivelIa: p.visivelIa,
  conteudo: p.conteudo,
  notas: p.notas,
  tabela: (p.tabela as TabelaPasta | null) ?? null,
  lista: (p.lista as ListaPasta | null) ?? null,
  mensagem1: p.mensagem1,
  mensagem2: p.mensagem2,
  editadoPor: p.editadoPor,
  versao: p.updatedAt.toISOString(),
});

/** Campos editáveis de uma pasta (o que chega do portal). */
export type EdicaoPasta = Partial<{
  nome: string;
  icone: string;
  resumo: string;
  palavrasChave: string[] | string;
  responde: string;
  assunto: string;
  noMenu: boolean;
  visivelIa: boolean;
  conteudo: string;
  notas: string;
  tabela: unknown;
  lista: unknown;
  mensagem1: string;
  mensagem2: string;
}> & { editadoPor?: string; versao?: string };

@Injectable()
export class PastasService {
  constructor(private readonly db: PrismaService) {}

  /** Todas as pastas (cria a árvore inicial na primeira vez). */
  async listar(): Promise<PastaDto[]> {
    this.db.exigirConfig();
    let pastas = await this.db.pasta.findMany({ orderBy: [{ ordem: "asc" }] });
    if (!pastas.length) {
      await this.semear();
      pastas = await this.db.pasta.findMany({ orderBy: [{ ordem: "asc" }] });
    }
    return pastas.map(paraDto);
  }

  async arvore() {
    return new Arvore(await this.listar());
  }

  async obter(idOuSlug: string) {
    const a = await this.arvore();
    const n = a.porId.get(idOuSlug) ?? a.porSlug(idOuSlug);
    if (!n) throw new NotFoundException("Pasta não encontrada.");
    return { arvore: a, pasta: n };
  }

  /** Cria a árvore inicial importando o conteúdo das abas antigas (Organização e Mensagens). */
  private async semear() {
    const [org, msgs] = await Promise.all([
      this.db.organizacaoAntiga.findMany().catch(() => []),
      this.db.mensagemAntiga.findMany().catch(() => []),
    ]);
    const semente = montarSemente(org, msgs);
    const ids = new Map<string, string>();
    const ordem = new Map<string | null, number>();
    await this.db.$transaction(async (tx) => {
      if (await tx.pasta.count()) return; // outra requisição já semeou
      for (const s of semente) {
        const pos = ordem.get(s.pai) ?? 0;
        ordem.set(s.pai, pos + 1);
        const criada = await tx.pasta.create({
          data: {
            slug: s.slug,
            paiId: s.pai ? ids.get(s.pai)! : null,
            nome: s.nome,
            icone: s.icone,
            ordem: pos,
            resumo: s.resumo ?? "",
            palavrasChave: s.palavrasChave ?? [],
            responde: s.responde ?? "herdar",
            assunto: s.assunto ?? "",
            noMenu: s.noMenu ?? true,
            visivelIa: s.visivelIa ?? true,
            conteudo: s.conteudo ?? "",
            notas: s.notas ?? "",
            tabela: s.tabela ?? Prisma.DbNull,
            lista: s.lista ?? Prisma.DbNull,
            mensagem1: s.mensagem1 ?? "",
            mensagem2: s.mensagem2 ?? "",
            editadoPor: "Importação inicial",
          },
        });
        ids.set(s.slug, criada.id);
      }
    });
  }

  /**
   * Pastas sugeridas a partir da aba Regras que ainda não existem na árvore (pelo identificador),
   * e as pastas atuais que passam a ter subpastas (Vendas, Financiamento, Atendimento geral).
   */
  async sugeridas() {
    const a = await this.arvore();
    const faltando = SUGESTOES.filter((s) => !a.porSlug(s.slug) && (a.porSlug(s.pai ?? "") || SUGESTOES.some((x) => x.slug === s.pai)));
    const criar = faltando.filter((s) => a.porSlug(s.pai ?? "") || faltando.some((x) => x.slug === s.pai));
    const mudar = Object.keys(MUDANCAS_EXISTENTES).filter((slug) => {
      const n = a.porSlug(slug);
      return n && n.responde === "equipe" && criar.some((s) => s.pai === slug);
    });
    const nomePai = (s: PastaSemente) => a.porSlug(s.pai ?? "")?.nome ?? SUGESTOES.find((x) => x.slug === s.pai)?.nome ?? "";
    return {
      total: criar.length,
      pastas: criar.map((s) => ({ slug: s.slug, nome: s.nome, icone: s.icone, dentroDe: nomePai(s), equipe: s.responde === "equipe", interna: s.visivelIa === false })),
      passamAoAssistente: mudar.map((slug) => a.porSlug(slug)!.nome),
    };
  }

  /** Cria as pastas sugeridas que faltam. Só mexe em pasta existente para ligar as novas subpastas, sem apagar texto editado. */
  async completar(editadoPorBruto: unknown) {
    const editadoPor = this.autor(editadoPorBruto);
    const a = await this.arvore();
    const ids = new Map<string, string>([...a.porId.values()].map((n) => [n.slug, n.id]));
    const ordem = new Map<string, number>([...a.porId.values()].map((n) => [n.id, n.filhas.reduce((m, f) => Math.max(m, f.ordem + 1), 0)]));
    const criadas: string[] = [];
    const alteradas: string[] = [];
    await this.db.$transaction(async (tx) => {
      for (const s of SUGESTOES) {
        if (ids.has(s.slug)) continue;
        const paiId = ids.get(s.pai ?? "");
        if (!paiId) continue; // a pasta mãe foi apagada pela equipe: não recria
        const pos = ordem.get(paiId) ?? 0;
        ordem.set(paiId, pos + 1);
        const nova = await tx.pasta.create({
          data: {
            slug: s.slug,
            paiId,
            nome: s.nome,
            icone: s.icone,
            ordem: pos,
            resumo: s.resumo ?? "",
            palavrasChave: s.palavrasChave ?? [],
            responde: s.responde ?? "herdar",
            assunto: s.assunto ?? "",
            noMenu: s.noMenu ?? true,
            visivelIa: s.visivelIa ?? true,
            conteudo: s.conteudo ?? "",
            notas: s.notas ?? "",
            tabela: s.tabela ?? Prisma.DbNull,
            lista: s.lista ?? Prisma.DbNull,
            mensagem1: s.mensagem1 ?? "",
            mensagem2: s.mensagem2 ?? "",
            editadoPor,
          },
        });
        ids.set(s.slug, nova.id);
        ordem.set(nova.id, 0);
        criadas.push(s.nome);
      }
      // Pastas que ganharam subpastas: o assistente passa a mostrar o menu delas e tirar dúvidas;
      // só as subpastas "equipe" criam pedido. Textos que a equipe já editou ficam como estão.
      for (const [slug, m] of Object.entries(MUDANCAS_EXISTENTES)) {
        const n = a.porSlug(slug);
        if (!n || n.responde !== "equipe") continue;
        if (!SUGESTOES.some((s) => s.pai === slug && criadas.includes(s.nome))) continue;
        const original = n.editadoPor === "Importação inicial";
        await tx.pasta.update({
          where: { id: n.id },
          data: {
            responde: m.responde,
            ...(original ? { resumo: m.resumo, conteudo: m.conteudo, mensagem1: m.mensagem1, mensagem2: m.mensagem2 } : {}),
            ...(!n.conteudo.trim() && m.conteudo ? { conteudo: m.conteudo } : {}),
            editadoPor,
          },
        });
        alteradas.push(n.nome);
      }
    });
    return { criadas, alteradas };
  }

  async criar(dados: EdicaoPasta & { paiId?: string }) {
    const nome = texto(dados.nome, 80).trim();
    if (!nome) throw new BadRequestException("Dê um nome para a pasta.");
    const editadoPor = this.autor(dados.editadoPor);
    const a = await this.arvore();
    const pai = dados.paiId ? (a.porId.get(dados.paiId) ?? null) : a.raiz;
    if (!pai) throw new BadRequestException("Pasta mãe não encontrada.");
    let slug = criarSlug(nome);
    for (let i = 2; a.porSlug(slug); i++) slug = `${criarSlug(nome).slice(0, 55)}-${i}`;
    const criada = await this.db.pasta.create({
      data: {
        ...this.campos(dados),
        nome,
        slug,
        paiId: pai.id,
        ordem: pai.filhas.length,
        // Herda a visibilidade da mãe: subpasta de algo interno também é interna.
        visivelIa: dados.visivelIa ?? pai.iaVe,
        mensagem1: dados.mensagem1 ?? "Pode mandar sua dúvida sobre *{pasta}*. 😊",
        editadoPor,
      },
    });
    return paraDto(criada);
  }

  async atualizar(id: string, dados: EdicaoPasta) {
    const atual = await this.db.pasta.findUnique({ where: { id } });
    if (!atual) throw new NotFoundException("Pasta não encontrada.");
    if (dados.versao && dados.versao !== atual.updatedAt.toISOString())
      throw new ConflictException({
        message: `${atual.editadoPor || "Outra pessoa"} alterou esta pasta enquanto você editava. Veja a versão atual e refaça sua mudança.`,
        atual: paraDto(atual),
      });
    const nome = dados.nome !== undefined ? texto(dados.nome, 80).trim() : undefined;
    if (nome === "") throw new BadRequestException("A pasta precisa de um nome.");
    const salva = await this.db.pasta.update({ where: { id }, data: { ...this.campos(dados), ...(nome ? { nome } : {}), editadoPor: this.autor(dados.editadoPor) } });
    return paraDto(salva);
  }

  /** Move a pasta para outra mãe e/ou posição. */
  async mover(id: string, destino: { paiId?: string | null; posicao?: number; editadoPor?: string }) {
    const a = await this.arvore();
    const n = a.porId.get(id);
    if (!n) throw new NotFoundException("Pasta não encontrada.");
    if (n === a.raiz) throw new BadRequestException("O Início não pode ser movido.");
    const pai = destino.paiId ? a.porId.get(destino.paiId) : a.pai(n);
    if (!pai) throw new BadRequestException("Pasta de destino não encontrada.");
    for (let x: typeof pai | null = pai; x; x = a.pai(x)) if (x.id === n.id) throw new BadRequestException("Não dá para mover uma pasta para dentro dela mesma.");
    const irmas = pai.filhas.filter((f) => f.id !== n.id);
    const pos = Math.max(0, Math.min(irmas.length, Number.isFinite(destino.posicao) ? Number(destino.posicao) : irmas.length));
    irmas.splice(pos, 0, n);
    const autor = this.autor(destino.editadoPor);
    await this.db.$transaction(
      irmas.map((f, i) => this.db.pasta.update({ where: { id: f.id }, data: f.id === n.id ? { paiId: pai.id, ordem: i, editadoPor: autor } : { ordem: i } })),
    );
    return { ok: true };
  }

  async excluir(id: string) {
    const a = await this.arvore();
    const n = a.porId.get(id);
    if (!n) throw new NotFoundException("Pasta não encontrada.");
    if (n === a.raiz) throw new BadRequestException("O Início não pode ser excluído.");
    await this.db.pasta.delete({ where: { id } }); // subpastas vão junto (on delete cascade)
    await this.db.conversa.updateMany({ where: { pastaId: id }, data: { pastaId: null } });
    return { ok: true, excluidas: 1 + contar(n.filhas) };
  }

  private autor(v: unknown) {
    const nome = texto(v, 60).trim();
    if (!nome) throw new BadRequestException("Informe seu nome para salvar.");
    return nome;
  }

  /** Só os campos conhecidos, limpos e limitados. */
  private campos(d: EdicaoPasta): CamposPasta {
    const o: CamposPasta = {};
    if (d.icone !== undefined) o.icone = texto(d.icone, 8).trim() || "📁";
    if (d.resumo !== undefined) o.resumo = texto(d.resumo, 160).trim();
    if (d.palavrasChave !== undefined) {
      const lista = Array.isArray(d.palavrasChave) ? d.palavrasChave : String(d.palavrasChave).split(/[,;\n]/);
      o.palavrasChave = [...new Set(lista.map((p) => texto(p, 60).trim()).filter(Boolean))].slice(0, 40);
    }
    if (d.responde !== undefined) {
      if (!RESPONDE.includes(d.responde as Responde)) throw new BadRequestException("Quem responde: assistente, equipe ou herdar.");
      o.responde = d.responde;
    }
    if (d.assunto !== undefined) o.assunto = texto(d.assunto, 40).trim().toLowerCase();
    if (d.noMenu !== undefined) o.noMenu = d.noMenu === true;
    if (d.visivelIa !== undefined) o.visivelIa = d.visivelIa === true;
    if (d.conteudo !== undefined) o.conteudo = texto(d.conteudo, 8000).trim();
    if (d.notas !== undefined) o.notas = texto(d.notas, 8000).trim();
    if (d.tabela !== undefined) o.tabela = limparTabela(d.tabela) ?? Prisma.DbNull;
    if (d.lista !== undefined) o.lista = limparLista(d.lista) ?? Prisma.DbNull;
    if (d.mensagem1 !== undefined) o.mensagem1 = limparMensagem(d.mensagem1);
    if (d.mensagem2 !== undefined) o.mensagem2 = limparMensagem(d.mensagem2);
    return o;
  }
}

type Json = Prisma.InputJsonValue | typeof Prisma.DbNull;
/** Valores simples aceitos tanto ao criar quanto ao editar. */
type CamposPasta = Partial<{
  icone: string;
  resumo: string;
  palavrasChave: string[];
  responde: string;
  assunto: string;
  noMenu: boolean;
  visivelIa: boolean;
  conteudo: string;
  notas: string;
  tabela: Json;
  lista: Json;
  mensagem1: string;
  mensagem2: string;
}>;

const contar = (l: { filhas: unknown[] }[]): number => l.reduce((s, f) => s + 1 + contar(f.filhas as { filhas: unknown[] }[]), 0);

export const LIMITE_MENSAGEM = 1000;
const limparMensagem = (v: unknown) =>
  texto(v, 5000)
    .replace(/\n{4,}/g, "\n\n\n")
    .trim()
    .slice(0, LIMITE_MENSAGEM);

function limparTabela(v: unknown): TabelaPasta | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  const colunas = (Array.isArray(o.colunas) ? o.colunas : [])
    .filter((c): c is Record<string, unknown> => !!c && typeof c === "object")
    .slice(0, 12)
    .map((c, i) => ({ id: texto(c.id, 40).trim() || `c${i + 1}`, nome: texto(c.nome, 60).trim() || `Coluna ${i + 1}` }));
  if (!colunas.length) return null;
  const linhas = (Array.isArray(o.linhas) ? o.linhas : [])
    .filter((l): l is Record<string, unknown> => !!l && typeof l === "object")
    .slice(0, 200)
    .map((l) => Object.fromEntries(colunas.map((c) => [c.id, texto(l[c.id], 600)])));
  return { colunas, linhas };
}

function limparLista(v: unknown): ListaPasta | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  const tipo = ["numerada", "marcadores", "tarefas"].includes(String(o.tipo)) ? (String(o.tipo) as ListaPasta["tipo"]) : "marcadores";
  const itens = (Array.isArray(o.itens) ? o.itens : [])
    .filter((i): i is Record<string, unknown> => !!i && typeof i === "object")
    .slice(0, 100)
    .map((i) => ({ texto: texto(i.texto, 1000), feito: i.feito === true }));
  return { titulo: texto(o.titulo, 120).trim() || "Lista", tipo, itens };
}
