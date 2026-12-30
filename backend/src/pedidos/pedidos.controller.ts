import { BadRequestException, Body, Controller, Get, NotFoundException, Param, Patch, Post, Query } from "@nestjs/common";
import { ApiBody, ApiOperation, ApiSecurity, ApiTags } from "@nestjs/swagger";
import type { Pedido } from "../generated/prisma/client";
import { PrismaService } from "../comum/prisma.service";
import { texto } from "../comum/util";

const STATUS = ["aberto", "em andamento", "concluido"];
const paraJson = (p: Pedido) => ({ ...p, id: Number(p.id), createdAt: p.createdAt.toISOString(), updatedAt: p.updatedAt.toISOString(), resumoIaEm: p.resumoIaEm?.toISOString() ?? null });

@ApiTags("Pedidos")
@ApiSecurity("portal")
@Controller("pedidos")
export class PedidosController {
  constructor(private readonly db: PrismaService) {}

  @Get()
  @ApiOperation({ summary: "Pedidos mais recentes (aba Pedidos)" })
  async listar(@Query("limite") limite?: string) {
    this.db.exigirConfig();
    const take = Math.min(2000, Math.max(1, Number(limite) || 1000));
    return (await this.db.pedido.findMany({ orderBy: { createdAt: "desc" }, take })).map(paraJson);
  }

  @Post()
  @ApiOperation({ summary: "Registra um pedido (ex.: ferramenta Registrar atendimento da IA)" })
  @ApiBody({ schema: { example: { telefone: "5511999990000", nome: "Maria Souza", cpf: "", assunto: "boleto", resumo: "Pede 2ª via do boleto de dezembro" } } })
  async criar(@Body() b: Record<string, unknown>) {
    const telefone = texto(b?.telefone, 30).replace(/\D/g, "");
    const resumo = texto(b?.resumo, 2000).trim();
    if (!resumo) throw new BadRequestException("Informe o resumo do pedido.");
    const p = await this.db.pedido.create({
      data: { telefone, nome: texto(b?.nome, 120).trim(), cpf: texto(b?.cpf, 20).trim(), assunto: texto(b?.assunto, 40).trim().toLowerCase() || "outro", resumo, status: "aberto" },
    });
    return { id: Number(p.id), status: p.status };
  }

  @Get("resumo-pendente")
  @ApiOperation({
    summary: "Pedido recente do telefone que ainda não tem resumo (usado pelo n8n)",
    description:
      "Devolve o pedido criado nas últimas 2 horas sem resumo, a conversa das últimas 24 horas e o histórico do cliente. Reserva o pedido por 5 minutos para não ser resumido duas vezes. Sem pedido pendente, devolve { pedido: null }.",
  })
  async resumoPendente(@Query("telefone") tel?: string) {
    const telefone = texto(tel, 30).replace(/\D/g, "");
    if (!telefone) return { pedido: null };
    const agora = Date.now();
    const livre = {
      telefone,
      resumoIa: "",
      createdAt: { gte: new Date(agora - 2 * 3600_000) },
      OR: [{ resumoIaEm: null }, { resumoIaEm: { lt: new Date(agora - 5 * 60_000) } }],
    };
    const p = await this.db.pedido.findFirst({ where: livre, orderBy: { createdAt: "desc" } });
    if (!p) return { pedido: null };
    const reservado = await this.db.pedido.updateMany({ where: { ...livre, id: p.id }, data: { resumoIaEm: new Date() } });
    if (!reservado.count) return { pedido: null };

    const msgs = (
      await this.db.mensagem.findMany({
        where: { telefone, createdAt: { gte: new Date(agora - 24 * 3600_000) } },
        orderBy: { createdAt: "desc" },
        take: 60,
      })
    ).reverse();
    const anteriores = await this.db.pedido.findMany({ where: { telefone, id: { not: p.id } }, orderBy: { createdAt: "desc" }, take: 5 });
    const data = (d: Date) => d.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
    return {
      pedido: { id: Number(p.id), assunto: p.assunto, nome: p.nome, responsavel: p.responsavel, resumo: p.resumo },
      vezes: anteriores.length + 1,
      conversa: msgs.map((m) => `${m.autor === "cliente" ? "Cliente" : m.autor === "equipe" ? "Equipe" : "Assistente"}: ${m.texto.slice(0, 800)}`).join("\n") || "(conversa não registrada)",
      historico:
        anteriores
          .map((x) => `- ${data(x.createdAt)} · ${x.assunto} · ${x.status}${x.responsavel ? ` · com ${x.responsavel}` : ""}: ${(x.resumoIa || x.resumo).replace(/\s+/g, " ").slice(0, 300)}`)
          .join("\n") || "Nenhum pedido anterior.",
    };
  }

  @Patch(":id/resumo")
  @ApiOperation({ summary: "Grava o resumo da conversa escrito pela IA (usado pelo n8n)" })
  @ApiBody({ schema: { example: { resumo: "Quer: 2ª via do boleto de dezembro…" } } })
  async gravarResumo(@Param("id") id: string, @Body() b: Record<string, unknown>) {
    const n = Number(id);
    if (!Number.isInteger(n)) throw new BadRequestException("Pedido inválido.");
    const resumo = texto(b?.resumo, 3000).trim();
    if (!resumo) throw new BadRequestException("Informe o resumo.");
    const r = await this.db.pedido.updateMany({ where: { id: BigInt(n) }, data: { resumoIa: resumo, resumoIaEm: new Date() } });
    if (!r.count) throw new NotFoundException("Pedido não encontrado.");
    return { ok: true };
  }

  @Patch(":id")
  @ApiOperation({ summary: "Atualiza status, responsável e observação" })
  @ApiBody({ schema: { example: { status: "em andamento", responsavel: "Ana", observacao: "Liguei para o cliente" } } })
  async atualizar(@Param("id") id: string, @Body() b: Record<string, unknown>) {
    const n = Number(id);
    if (!Number.isInteger(n)) throw new BadRequestException("Pedido inválido.");
    const status = texto(b?.status, 30).trim().toLowerCase();
    if (status && !STATUS.includes(status)) throw new BadRequestException(`Status deve ser: ${STATUS.join(", ")}.`);
    const existe = await this.db.pedido.findUnique({ where: { id: BigInt(n) } });
    if (!existe) throw new NotFoundException("Pedido não encontrado.");
    const p = await this.db.pedido.update({
      where: { id: BigInt(n) },
      data: {
        ...(status ? { status } : {}),
        ...(b?.responsavel !== undefined ? { responsavel: texto(b.responsavel, 80).trim() } : {}),
        ...(b?.observacao !== undefined ? { observacao: texto(b.observacao, 2000).trim() } : {}),
      },
    });
    return paraJson(p);
  }
}
