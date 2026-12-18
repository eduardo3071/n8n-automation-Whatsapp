import { Controller, Get } from "@nestjs/common";
import { ApiOperation, ApiSecurity, ApiTags } from "@nestjs/swagger";
import { Publica } from "../comum/acesso";
import { PrismaService } from "../comum/prisma.service";

@ApiTags("Geral")
@Controller()
export class GeralController {
  constructor(private readonly db: PrismaService) {}

  @Get("saude")
  @Publica()
  @ApiOperation({ summary: "API no ar, versão publicada e configuração (sem mostrar valores)" })
  async saude() {
    let banco = "não configurado";
    if (this.db.configurado()) {
      try {
        await this.db.$queryRaw`select 1`;
        banco = "ok";
      } catch (e) {
        banco = `erro: ${(e as Error).message.split("\n")[0].slice(0, 160)}`;
      }
    }
    return {
      ok: true,
      api: "Portal da Equipe Essense",
      versao: (process.env.VERCEL_GIT_COMMIT_SHA ?? "local").slice(0, 7),
      banco,
      token_configurado: Boolean(process.env.PORTAL_API_TOKEN),
    };
  }

  @Get("financiamento")
  @ApiSecurity("portal")
  @ApiOperation({ summary: "Indicadores semanais de financiamento (gravados pelo n8n)" })
  async financiamento() {
    this.db.exigirConfig();
    const linhas = await this.db.indicadorFinanciamento.findMany({ orderBy: { referencia: "desc" }, take: 60 });
    return linhas.map((l) => ({ referencia: l.referencia, dados: l.dados, resumo: l.resumo }));
  }
}
