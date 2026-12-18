import { BadRequestException, Body, Controller, Get, NotFoundException, Param, Patch, Post, Query } from "@nestjs/common";
import { ApiBody, ApiOperation, ApiSecurity, ApiTags } from "@nestjs/swagger";
import type { Pedido } from "../generated/prisma/client";
import { PrismaService } from "../comum/prisma.service";
import { texto } from "../comum/util";

const STATUS = ["aberto", "em andamento", "concluido"];
const paraJson = (p: Pedido) => ({ ...p, id: Number(p.id), createdAt: p.createdAt.toISOString(), updatedAt: p.updatedAt.toISOString() });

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
