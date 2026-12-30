import { Injectable } from "@nestjs/common";
import { PrismaService } from "../comum/prisma.service";
import { normalizar, texto } from "../comum/util";
import type { Arvore } from "../pastas/arvore";
import { PastasService } from "../pastas/pastas.service";
import type { NoArvore } from "../pastas/tipos";

export type EntradaEtapa = { telefone: string; nome?: string; tipo?: string; texto?: string };

export type RespostaEtapa = {
  telefone: string;
  nome: string;
  /** Mensagens prontas para enviar, na ordem. */
  mensagens: string[];
  /** true = chamar a IA com o "contexto" abaixo. */
  chamarAgente: boolean;
  contexto: string;
  pasta: { id: string; slug: string; nome: string; caminho: string } | null;
  setor: string;
  /** Pedido criado para a equipe (quando a pasta é atendida pela equipe). */
  pedidoRegistrado: { id: string; assunto: string } | null;
};

const VINTE_QUATRO_HORAS = 24 * 3600 * 1000;

/**
 * Decide o que fazer com cada mensagem do cliente no WhatsApp, navegando pela árvore:
 * menu numerado e palavras-chave levam o cliente à pasta certa sem gastar IA; a IA só é chamada
 * em pastas "assistente", recebendo apenas o conteúdo dessa pasta (e um índice curto das outras).
 */
@Injectable()
export class EtapaService {
  constructor(
    private readonly db: PrismaService,
    private readonly pastas: PastasService,
  ) {}

  async decidir(e: EntradaEtapa): Promise<RespostaEtapa> {
    const telefone = texto(e.telefone, 30).replace(/\D/g, "");
    const nome = texto(e.nome, 80).trim();
    const entrada = texto(e.texto, 4000).trim();
    const tipo = texto(e.tipo, 20) || "text";
    const a = await this.pastas.arvore();
    if (!a.raiz) throw new Error("A árvore de atendimento está vazia.");
    const raiz = a.raiz;

    const conv = telefone ? await this.db.conversa.findUnique({ where: { telefone } }) : null;
    const novo = !conv || Date.now() - conv.ultimoContato.getTime() > VINTE_QUATRO_HORAS;
    const t = normalizar(entrada);
    const pediuMenu = /^(menu|inicio|comecar de novo|menu principal)$/.test(t);
    const pergunta = t.length > 25 || tipo !== "text"; // mais que um "oi" ou "2": já veio com a dúvida

    // Pasta em que a conversa estava (conversas antigas guardavam só o setor).
    let atual: NoArvore = raiz;
    if (conv?.pastaId && a.porId.get(conv.pastaId)) atual = a.porId.get(conv.pastaId)!;
    else if (conv?.setor && conv.setor !== "escolhendo") atual = a.porSlug(conv.setor) ?? raiz;

    const r: RespostaEtapa = { telefone, nome, mensagens: [], chamarAgente: false, contexto: "", pasta: null, setor: "", pedidoRegistrado: null };
    let destino: NoArvore = atual;
    let registrar = false;

    /** Cliente entra numa pasta: mensagens da pasta, IA ou equipe. */
    const entrar = (alvo: NoArvore, prefixo: string[] = []) => {
      destino = alvo;
      if (alvo.respondeEfetivo === "equipe") {
        r.mensagens = [...prefixo, ...a.mensagens(alvo, nome)];
        registrar = true;
      } else if (pergunta) {
        r.mensagens = prefixo; // já veio com a dúvida: a IA responde direto
        r.chamarAgente = true;
      } else {
        const msgs = a.mensagens(alvo, nome);
        r.mensagens = [...prefixo, ...(msgs.length ? msgs : [`Certo! Sobre *${alvo.nome}*, me conta o que você precisa.`])];
      }
    };

    if (novo || pediuMenu) {
      const alvo = pediuMenu ? null : a.escolher(raiz, entrada);
      if (alvo && alvo !== "voltar" && pergunta) entrar(alvo, a.mensagens(raiz, nome).slice(0, 1));
      else {
        destino = raiz;
        r.mensagens = a.mensagens(raiz, nome);
      }
    } else if (atual.respondeEfetivo === "equipe") {
      // A equipe já assumiu: o assistente fica em silêncio (o cliente pode digitar "menu" para recomeçar).
    } else {
      const alvo = a.escolher(atual, entrada);
      if (alvo === "voltar") {
        destino = a.pai(atual) ?? raiz;
        r.mensagens = a.mensagens(destino, nome);
      } else if (alvo && alvo !== atual) {
        entrar(alvo);
      } else if (!pergunta && a.opcoesMenu(atual).length) {
        r.mensagens = [a.textoMenu(atual)]; // resposta curta que não é uma opção: repete o menu
      } else {
        r.chamarAgente = true; // dúvida na pasta atual
      }
    }

    if (registrar && telefone) {
      const assunto = a.assunto(destino);
      const p = await this.db.pedido.create({
        data: {
          telefone,
          nome,
          assunto,
          status: "aberto",
          resumo: `Cliente escolheu ${destino.caminho.slice(1).join(" › ") || destino.nome} no WhatsApp. Mensagem: ${entrada.slice(0, 300)}`,
        },
      });
      r.pedidoRegistrado = { id: String(p.id), assunto };
      // O banco já preencheu o responsável pelo setor do assunto (Organização › Contatos e ramais).
      const quem = this.quemAtende(p.responsavel);
      if (quem) r.mensagens.push(quem);
    }

    r.setor = a.setor(destino);
    if (telefone) await this.guardar(telefone, entrada, r.mensagens, destino.slug);
    r.pasta = { id: destino.id, slug: destino.slug, nome: destino.nome, caminho: destino.caminho.join(" › ") };
    if (r.chamarAgente) r.contexto = this.contexto(a, destino);
    if (telefone)
      await this.db.conversa.upsert({
        where: { telefone },
        create: { telefone, nome, setor: r.setor, pastaId: destino.id, ultimoContato: new Date() },
        update: { nome: nome || undefined, setor: r.setor, pastaId: destino.id, ultimoContato: new Date() },
      });
    return r;
  }

  /** Guarda a mensagem do cliente e as respostas automáticas (para o resumo do pedido). Nunca derruba a conversa. */
  private async guardar(telefone: string, entrada: string, respostas: string[], pasta: string) {
    const linhas = [
      ...(entrada ? [{ telefone, autor: "cliente", texto: entrada.slice(0, 4000), pasta }] : []),
      ...respostas.filter(Boolean).map((t) => ({ telefone, autor: "assistente", texto: t.slice(0, 4000), pasta })),
    ];
    if (linhas.length) await this.db.mensagem.createMany({ data: linhas }).catch(() => undefined);
  }

  /** Frase para o cliente com quem continua o atendimento (só o nome; nunca ramal ou contato). */
  quemAtende(responsavel: string) {
    const nome = responsavel.replace(/\s*\(.*\)\s*$/, "").trim();
    if (!nome || nome.includes("[")) return "";
    if (/corretor/i.test(nome)) return "Um dos nossos corretores vai continuar seu atendimento por aqui. 😊";
    return `Quem vai continuar seu atendimento por aqui é *${nome}*. 😊`;
  }

  private contexto(a: Arvore, n: NoArvore) {
    return a.contextoIa(n);
  }
}
