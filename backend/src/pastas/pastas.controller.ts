import { Body, Controller, Delete, Get, Param, Patch, Post } from "@nestjs/common";
import { ApiBody, ApiOperation, ApiSecurity, ApiTags } from "@nestjs/swagger";
import { type EdicaoPasta, PastasService } from "./pastas.service";
import type { NoArvore } from "./tipos";

const EXEMPLO_EDICAO = {
  editadoPor: "Ana",
  versao: "2026-12-18T12:00:00.000Z",
  nome: "Boleto e pagamentos",
  resumo: "2ª via, atraso, multa",
  palavrasChave: ["boleto", "2a via"],
  responde: "herdar",
  conteudo: "Texto que a IA usa quando o cliente está nesta pasta.",
  mensagem1: "Pode mandar sua dúvida sobre *{pasta}*. 😊",
  mensagem2: "",
};

/** Árvore sem referências circulares (para JSON). */
const semCiclos = (n: NoArvore): NoArvore => ({ ...n, filhas: n.filhas.map(semCiclos) });

@ApiTags("Organização (árvore de pastas)")
@ApiSecurity("portal")
@Controller("pastas")
export class PastasController {
  constructor(private readonly pastas: PastasService) {}

  @Get()
  @ApiOperation({ summary: "Árvore completa (abas Organização e Mensagens). Na 1ª vez, cria a árvore a partir das abas antigas." })
  async arvore() {
    const a = await this.pastas.arvore();
    return { raizes: a.raizes().map(semCiclos), totalPastas: a.porId.size };
  }

  @Get("sugeridas")
  @ApiOperation({ summary: "Pastas sugeridas a partir da aba Regras que ainda faltam na árvore." })
  sugeridas() {
    return this.pastas.sugeridas();
  }

  @Post("sugeridas")
  @ApiOperation({ summary: "Cria as pastas sugeridas que faltam (não apaga nem reescreve texto editado pela equipe)." })
  @ApiBody({ schema: { example: { editadoPor: "Ana" } } })
  completar(@Body() corpo: { editadoPor?: string }) {
    return this.pastas.completar(corpo?.editadoPor);
  }

  @Get(":id")
  @ApiOperation({ summary: "Uma pasta (id ou slug), com as mensagens prontas e o contexto que a IA recebe nela." })
  async obter(@Param("id") id: string) {
    const { arvore, pasta } = await this.pastas.obter(id);
    return {
      pasta: { ...pasta, filhas: pasta.filhas.map((f) => ({ id: f.id, nome: f.nome, slug: f.slug })) },
      previa: { mensagens: arvore.mensagens(pasta, "Maria"), menu: arvore.textoMenu(pasta) },
      ia: { contexto: pasta.iaVe ? arvore.contextoIa(pasta) : "", tokens: pasta.tokensIa },
    };
  }

  @Post()
  @ApiOperation({ summary: "Cria uma pasta (sem paiId = dentro do Início)." })
  @ApiBody({ schema: { example: { paiId: "uuid-da-pasta-mae", nome: "Seguro incêndio", editadoPor: "Ana" } } })
  criar(@Body() corpo: EdicaoPasta & { paiId?: string }) {
    return this.pastas.criar(corpo ?? {});
  }

  @Patch(":id")
  @ApiOperation({ summary: "Edita uma pasta. Envie 'versao' (recebida ao abrir) para não apagar a edição de um colega." })
  @ApiBody({ schema: { example: EXEMPLO_EDICAO } })
  atualizar(@Param("id") id: string, @Body() corpo: EdicaoPasta) {
    return this.pastas.atualizar(id, corpo ?? {});
  }

  @Post(":id/mover")
  @ApiOperation({ summary: "Move a pasta para outra mãe e/ou posição (0 = primeira)." })
  @ApiBody({ schema: { example: { paiId: "uuid-da-nova-mae", posicao: 0, editadoPor: "Ana" } } })
  mover(@Param("id") id: string, @Body() corpo: { paiId?: string | null; posicao?: number; editadoPor?: string }) {
    return this.pastas.mover(id, corpo ?? {});
  }

  @Delete(":id")
  @ApiOperation({ summary: "Exclui a pasta e todas as subpastas." })
  excluir(@Param("id") id: string) {
    return this.pastas.excluir(id);
  }
}
