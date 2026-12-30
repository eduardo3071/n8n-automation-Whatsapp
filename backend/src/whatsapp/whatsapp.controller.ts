import { BadRequestException, Body, Controller, Get, HttpCode, Param, Post } from "@nestjs/common";
import { PrismaService } from "../comum/prisma.service";
import { texto } from "../comum/util";
import { ApiBody, ApiOperation, ApiSecurity, ApiTags } from "@nestjs/swagger";
import { conteudoParaIa } from "../pastas/arvore";
import { PastasService } from "../pastas/pastas.service";
import { type EntradaEtapa, EtapaService } from "./etapa.service";

@ApiTags("WhatsApp (usado pelo n8n)")
@ApiSecurity("portal")
@Controller()
export class WhatsappController {
  constructor(
    private readonly etapa: EtapaService,
    private readonly pastas: PastasService,
    private readonly db: PrismaService,
  ) {}

  @Post("whatsapp/mensagens")
  @HttpCode(201)
  @ApiOperation({ summary: "Guarda uma resposta enviada ao cliente (ex.: a resposta da IA), para o resumo do pedido" })
  @ApiBody({ schema: { example: { telefone: "5511999990000", texto: "Pronto, registrei seu pedido!", autor: "assistente" } } })
  async guardarMensagem(@Body() b: Record<string, unknown>) {
    const telefone = texto(b?.telefone, 30).replace(/\D/g, "");
    const t = texto(b?.texto, 4000).trim();
    const autor = ["cliente", "assistente", "equipe"].includes(String(b?.autor)) ? String(b?.autor) : "assistente";
    if (!telefone || !t) throw new BadRequestException("Informe telefone e texto.");
    const c = await this.db.conversa.findUnique({ where: { telefone }, select: { pastaId: true } });
    const pasta = c?.pastaId ? ((await this.db.pasta.findUnique({ where: { id: c.pastaId }, select: { slug: true } }))?.slug ?? "") : "";
    await this.db.mensagem.create({ data: { telefone, autor, texto: t, pasta } });
    return { ok: true };
  }

  @Post("whatsapp/etapa")
  @HttpCode(200)
  @ApiOperation({
    summary: "Decide a próxima etapa da conversa",
    description:
      "Recebe a mensagem do cliente, navega na árvore (menu numerado e palavras-chave, sem IA), salva em que pasta o cliente está e devolve: mensagens prontas para enviar, se deve chamar a IA e o contexto enxuto da pasta para o prompt. Pastas atendidas pela equipe já criam o pedido.",
  })
  @ApiBody({ schema: { example: { telefone: "5511999990000", nome: "Maria Souza", tipo: "text", texto: "quero a segunda via do boleto" } } })
  decidir(@Body() corpo: EntradaEtapa) {
    return this.etapa.decidir(corpo ?? { telefone: "" });
  }

  @Get("ia/pastas/:id")
  @ApiOperation({
    summary: "Conteúdo de uma pasta para a IA (ferramenta Consultar pasta)",
    description: "Use o id curto (slug) que aparece no índice do contexto. Pastas internas não são devolvidas.",
  })
  async consultar(@Param("id") id: string) {
    const { arvore, pasta } = await this.pastas.obter(id);
    if (!pasta.iaVe) return { pasta: id, conteudo: "Pasta não disponível." };
    const sub = pasta.filhas.filter((f) => f.iaVe).map((f) => `- ${f.nome} (id: ${f.slug})${f.resumo ? `: ${f.resumo}` : ""}`);
    return {
      pasta: pasta.slug,
      caminho: pasta.caminho.join(" › "),
      responde: pasta.respondeEfetivo,
      assunto: arvore.assunto(pasta),
      conteudo: [conteudoParaIa(pasta), sub.length ? `Subpastas:\n${sub.join("\n")}` : ""].filter(Boolean).join("\n\n") || "(sem conteúdo)",
    };
  }
}
