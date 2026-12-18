// Árvore inicial de atendimento: criada na primeira vez que a aba Organização é aberta.
// Os textos de Locação vêm do antigo prompt do assistente (prompts/assistente-locacao.md),
// as mensagens vêm da antiga aba Mensagens e as tabelas da antiga aba Organização.
// Depois disso, tudo é editado pelo portal.

import { ESTRUTURA, INICIAL, limparConteudo, type Conteudo, type SecaoId } from "./organizacao-antiga";
import type { ListaPasta, Responde, TabelaPasta } from "./tipos";
import { MUDANCAS_EXISTENTES, SUGESTOES } from "./semente-regras";

export type PastaSemente = {
  slug: string;
  pai: string | null;
  nome: string;
  icone: string;
  resumo?: string;
  palavrasChave?: string[];
  responde?: Responde;
  assunto?: string;
  noMenu?: boolean;
  visivelIa?: boolean;
  conteudo?: string;
  notas?: string;
  tabela?: TabelaPasta | null;
  lista?: ListaPasta | null;
  mensagem1?: string;
  mensagem2?: string;
};

/** Mensagens padrão de quem entra numa pasta com subpastas / numa pasta final. */
export const MSG_SUBMENU = { mensagem1: "Certo! Sobre *{pasta}*, escolha uma opção ou escreva sua dúvida:", mensagem2: "{menu}" };
export const MSG_FINAL = { mensagem1: "Pode mandar sua dúvida sobre *{pasta}*. 😊", mensagem2: "" };

// Textos antigos (antes da árvore): se a equipe não tinha mudado, trocamos pela versão com {menu}.
const ANTIGAS: Record<string, { mensagem1: string; mensagem2: string }> = {
  atendimento: {
    mensagem1: "{saudacao}, {nome}! 👋 Aqui é a assistente virtual da *Essense Imóveis*. Que bom ter você por aqui!",
    mensagem2:
      "Para eu te direcionar ao time certo, me conta: sobre o que você quer falar?\n\n*1* - Locação (alugar, boleto, manutenção, contrato)\n*2* - Vendas (comprar ou vender um imóvel)\n*3* - Financiamento (crédito, FGTS, simulação)\n*4* - Atendimento geral (outros assuntos)\n\nÉ só responder com o número ou escrever o assunto. 😊",
  },
  locacao: {
    mensagem1: "Perfeito! Você está no atendimento de *Locação* da Essense. 🔑",
    mensagem2: "Posso te ajudar com dúvidas sobre aluguel, garantias, documentos, vistoria, boleto, manutenção e rescisão. Me conta o que você precisa!",
  },
};

const ENCAMINHAR = `Quando encaminhar para o setor administrativo (use a ferramenta Registrar atendimento):
- 2ª via de boleto ou pagamento em atraso (assunto: boleto);
- manutenção, conserto, vazamento, infiltração ou algo quebrado (assunto: manutencao);
- rescisão, sair do imóvel ou entregar as chaves (assunto: rescisao);
- quer alugar um imóvel, agendar visita ou iniciar a análise de cadastro (assunto: interesse);
- pediu para falar com uma pessoa ou trouxe assunto que você não resolve (assunto: outro).

Passos: 1) peça o nome completo ou o CPF do titular (basta um) e, se não estiver claro, uma descrição curta; em manutenção, peça uma foto se possível. 2) Registre uma única vez por pedido, com assunto e resumo objetivo. 3) Confirme que o pedido foi registrado e que o setor continua por aqui, sem prometer prazo.

Manutenção com risco (cheiro de gás, fio faiscando, curto, vazamento forte): oriente primeiro a segurança (fechar o registro de água ou gás, desligar o disjuntor, em perigo ligar para os Bombeiros 193) e registre informando que é URGENTE.

Você não consulta imóveis disponíveis, não agenda visitas, não emite boletos e não acessa contratos: para isso, encaminhe. As regras são gerais; condições do contrato de cada cliente (valores, índice, multa, garantia) o setor confirma. Nunca prometa aprovação, isenção de multa, desconto ou abatimento.`;

export const SEMENTE: PastaSemente[] = [
  {
    slug: "inicio",
    pai: null,
    nome: "Início",
    icone: "🏠",
    resumo: "Primeiro contato e menu principal do WhatsApp",
    responde: "assistente",
    noMenu: false,
    conteudo:
      "Essense Imóveis (CRECI-SP J-31282): Rua Ipiranga, 202 – Vila Paiva – Suzano/SP. Central (11) 4748-8349 e (11) 4748-8347; o (11) 4748-8349 também é o WhatsApp oficial.",
    mensagem1: ANTIGAS.atendimento.mensagem1,
    mensagem2: "Para eu te direcionar ao time certo, me conta: sobre o que você quer falar?\n\n{menu}\n\nÉ só responder com o número ou escrever o assunto. 😊",
  },

  // ---------------- Locação ----------------
  {
    slug: "locacao",
    pai: "inicio",
    nome: "Locação",
    icone: "🔑",
    resumo: "alugar, boleto, manutenção, contrato",
    palavrasChave: ["locacao", "aluguel", "alugar", "inquilin", "locatari"],
    responde: "assistente",
    assunto: "outro",
    conteudo: ENCAMINHAR,
    mensagem1: ANTIGAS.locacao.mensagem1,
    mensagem2: "Me conta o que você precisa ou escolha uma opção:\n\n{menu}",
  },
  {
    slug: "quero-alugar",
    pai: "locacao",
    nome: "Quero alugar",
    icone: "🏡",
    resumo: "garantias, documentos e análise de cadastro",
    palavrasChave: ["quero alugar", "procuro imovel", "procurando imovel", "visita", "alugar um", "alugar uma"],
    assunto: "interesse",
    conteudo:
      "Para quem quer alugar: peça região, tipo de imóvel, faixa de valor e a garantia pretendida, e registre o atendimento (assunto: interesse). Quem envia opções de imóveis e agenda visitas é o setor de Locação – novos contratos.",
    ...MSG_SUBMENU,
  },
  {
    slug: "garantias",
    pai: "quero-alugar",
    nome: "Garantias",
    icone: "🛡",
    resumo: "seguro fiança, fiador, caução, capitalização",
    palavrasChave: ["garantia", "fiador", "seguro fianca", "caucao", "capitalizacao", "deposito"],
    conteudo: `- Seguro fiança: a opção mais ágil. Substitui o fiador mediante taxa mensal ou anual paga à seguradora, calculada sobre aluguel + encargos e após análise do CPF. Não exige imóvel de terceiros e a aprovação é rápida.
- Outras opções (se o imóvel aceitar): fiador com imóvel quitado e registrado na região; título de capitalização ou caução em dinheiro (no máximo 3 aluguéis, limite da lei, devolvido no final com rendimento da poupança se não houver pendências).
- A lei permite uma única garantia por contrato.
- A garantia aceita depende sempre da autorização do proprietário de cada imóvel.`,
    ...MSG_FINAL,
  },
  {
    slug: "documentos",
    pai: "quero-alugar",
    nome: "Documentos e análise",
    icone: "📄",
    resumo: "renda exigida e documentos para o cadastro",
    palavrasChave: ["document", "renda", "cadastro", "holerite", "analise de credito", "comprovante"],
    conteudo: `- Requisito: renda líquida comprovada de pelo menos 3 vezes o valor total da locação (aluguel + condomínio + IPTU). Pode somar a renda de quem vai morar junto.
- Pessoa física: RG ou CNH, CPF, comprovante de estado civil, comprovante de residência atual e de renda: 3 últimos holerites (CLT) ou extrato dos últimos 3 meses + declaração de IR completa com recibo (autônomos e empresários).
- Pessoa jurídica: contrato social e alterações, cartão CNPJ, balancete ou faturamento recente e documentos pessoais dos sócios.`,
    ...MSG_FINAL,
  },
  {
    slug: "sou-inquilino",
    pai: "locacao",
    nome: "Já sou inquilino",
    icone: "🧾",
    resumo: "boleto, manutenção, vistoria, reajuste e saída",
    palavrasChave: ["sou inquilino", "meu contrato", "moro no imovel", "meu aluguel"],
    ...MSG_SUBMENU,
  },
  {
    slug: "boleto",
    pai: "sou-inquilino",
    nome: "Boleto e pagamentos",
    icone: "💳",
    resumo: "2ª via, atraso, multa",
    palavrasChave: ["boleto", "2a via", "segunda via", "pagamento", "pagar", "atrasad", "vencimento"],
    assunto: "boleto",
    conteudo: `- O boleto mensal inclui aluguel e encargos (IPTU, condomínio e seguro incêndio, quando administrados pela imobiliária).
- A 2ª via é enviada pelo setor administrativo: peça nome completo ou CPF e registre o atendimento (assunto: boleto).
- Pagamento após o vencimento tem multa contratual (geralmente 10%) mais juros e correção.`,
    ...MSG_FINAL,
  },
  {
    slug: "manutencao",
    pai: "sou-inquilino",
    nome: "Manutenção e reparos",
    icone: "🔧",
    resumo: "conserto, vazamento, quem paga o reparo",
    palavrasChave: ["manuten", "conserto", "consertar", "vazament", "infiltra", "quebr", "reparo", "goteira", "entupi", "chuveiro"],
    assunto: "manutencao",
    conteudo: `- Proprietário (estrutural): problemas anteriores à locação ou estruturais, como vazamento na tubulação dentro da parede, infiltração de telhado ou fachada, rede elétrica estrutural e troca de caixa d'água.
- Inquilino (uso e conservação): lâmpadas, resistência de chuveiro, torneiras e sifões, desentupimento interno, fechaduras e pintura.
- Regra de ouro: reparo estrutural deve ser comunicado à imobiliária antes de ser feito, para aprovação do orçamento e autorização de abatimento.`,
    ...MSG_FINAL,
  },
  {
    slug: "vistoria",
    pai: "sou-inquilino",
    nome: "Vistoria",
    icone: "📋",
    resumo: "vistoria de entrada e de saída",
    palavrasChave: ["vistoria", "laudo"],
    conteudo: `- Entrada: feita antes da entrega das chaves, com fotos e descrição de cada cômodo, pintura, elétrica e hidráulica. Depois de receber as chaves, o inquilino tem um prazo (geralmente de 5 a 7 dias úteis) para apontar algo que não esteja no laudo.
- Saída: o imóvel deve ser devolvido como consta na vistoria de entrada (pintura, limpeza e funcionamento dos itens), descontado apenas o desgaste natural do uso.`,
    ...MSG_FINAL,
  },
  {
    slug: "reajuste-renovacao",
    pai: "sou-inquilino",
    nome: "Reajuste e renovação",
    icone: "📈",
    resumo: "reajuste anual e renovação do contrato",
    palavrasChave: ["reajust", "renova", "igp", "ipca", "aumento do aluguel"],
    conteudo: `- Reajuste: a cada 12 meses, no mês de aniversário do contrato, pelo índice previsto (normalmente IPCA ou IGP-M), aplicando apenas variações positivas.
- Renovação residencial (30 meses): ao final, se ninguém manifestar desinteresse, o contrato continua por prazo indeterminado com as mesmas cláusulas e reajustes anuais. Para novo prazo determinado, faz-se aditivo ou novo contrato (pode exigir atualizar a garantia, como renovar o seguro fiança).
- Renovação comercial: negociar com antecedência (no mínimo 6 meses antes do vencimento nos contratos com direito à ação renovatória).`,
    ...MSG_FINAL,
  },
  {
    slug: "rescisao",
    pai: "sou-inquilino",
    nome: "Rescisão e saída",
    icone: "🚪",
    resumo: "prazos, multa e entrega das chaves",
    palavrasChave: ["rescis", "rescindir", "sair do imovel", "entregar as chaves", "devolver as chaves", "mudar de casa", "cancelar o contrato"],
    assunto: "rescisao",
    conteudo: `- Residencial: prazo padrão de 30 meses. Quem sai antes paga a multa do contrato, proporcional ao tempo que falta. Muitos contratos isentam a multa após o 12º mês com aviso prévio de 30 dias, mas depende do contrato. Também fica isento quem for transferido pelo empregador para outra cidade, avisando com 30 dias.
- Comercial: prazo negociável (normalmente 12, 24 ou 36 meses), sem isenção automática de multa antes do fim, salvo negociação no contrato.
- Para sair: peça a data pretendida de saída e o nome ou CPF e registre (assunto: rescisao).`,
    ...MSG_FINAL,
  },
  {
    slug: "sou-proprietario",
    pai: "locacao",
    nome: "Sou proprietário",
    icone: "🏢",
    resumo: "repasse, extrato, colocar imóvel para alugar",
    palavrasChave: ["proprietari", "repasse", "extrato", "informe de rendimento", "meu imovel para alugar"],
    conteudo:
      "- Repasse, extrato ou informe de IR: setor Financeiro – repasse. Peça nome ou CPF do proprietário e registre (assunto: outro).\n- Colocar imóvel para alugar: peça endereço, tipo e valor pretendido e registre (assunto: outro).\n- As taxas de administração e de intermediação são pagas pelo proprietário (Lei 8.245, art. 22).",
    ...MSG_FINAL,
  },

  // ---------------- Setores atendidos pela equipe ----------------
  {
    slug: "vendas",
    pai: "inicio",
    nome: "Vendas",
    icone: "🏡",
    resumo: "comprar ou vender um imóvel",
    palavrasChave: ["vender", "venda", "comprar", "compra", "avaliar", "avaliacao", "anunciar"],
    responde: "equipe",
    assunto: "vendas",
    conteudo: "Um corretor continua a conversa pelo WhatsApp. Pedir antes: região, tipo, faixa de valor, se usa financiamento ou FGTS (compra); endereço, tipo, se está quitado e com escritura (venda).",
  },
  {
    slug: "financiamento",
    pai: "inicio",
    nome: "Financiamento",
    icone: "💰",
    resumo: "crédito, FGTS, simulação",
    palavrasChave: ["financ", "fgts", "simula", "minha casa minha vida", "mcmv", "credito imobiliario", "subsidio"],
    responde: "equipe",
    assunto: "financiamento",
    conteudo: "A equipe de crédito continua a conversa. Pedir antes: renda bruta familiar, idade, se já tem imóvel na região, valor do imóvel e da entrada.",
  },
  {
    slug: "geral",
    pai: "inicio",
    nome: "Atendimento geral",
    icone: "🙋",
    resumo: "outros assuntos ou falar com uma pessoa",
    palavrasChave: ["atendente", "humano", "falar com alguem", "falar com uma pessoa", "falar com o responsavel", "reclama", "curriculo", "parceri", "outro assunto"],
    responde: "equipe",
    assunto: "atendimento",
  },

  // ---------------- Informações gerais (a IA consulta, não aparecem no menu) ----------------
  { slug: "informacoes", pai: "inicio", nome: "Informações gerais", icone: "ℹ️", resumo: "taxas, condições e horários", noMenu: false },
  { slug: "taxas", pai: "informacoes", nome: "Taxas e condições", icone: "%", resumo: "taxas da Essense e garantias aceitas", palavrasChave: ["taxa", "comissao", "quanto custa"], noMenu: false },
  { slug: "horarios", pai: "informacoes", nome: "Horários e plantões", icone: "◷", resumo: "horário de atendimento, sábados, feriados", palavrasChave: ["horario", "abre", "fecha", "plantao", "sabado", "feriado"], noMenu: false },

  // ---------------- Organização interna (só a equipe vê) ----------------
  { slug: "interno", pai: "inicio", nome: "Organização interna", icone: "🗂", resumo: "contatos, encaminhamentos, responsabilidades, cobrança", noMenu: false, visivelIa: false },
  { slug: "contatos", pai: "interno", nome: "Contatos e ramais", icone: "☎", noMenu: false, visivelIa: false },
  { slug: "direcionamento", pai: "interno", nome: "Para onde direcionar o cliente", icone: "➜", noMenu: false, visivelIa: false },
  { slug: "responsabilidades", pai: "interno", nome: "Divisão de responsabilidades", icone: "◧", noMenu: false, visivelIa: false },
  { slug: "cobranca", pai: "interno", nome: "Régua de cobrança de aluguel", icone: "₢", noMenu: false, visivelIa: false },
  { slug: "pendencias", pai: "interno", nome: "Decisões pendentes", icone: "✓", noMenu: false, visivelIa: false },
];

/** Seções antigas da aba Organização -> pasta da árvore. */
const SECAO_PARA_PASTA: Record<SecaoId, string> = {
  contatos: "contatos",
  direcionamento: "direcionamento",
  responsabilidades: "responsabilidades",
  cobranca: "cobranca",
  taxas: "taxas",
  horarios: "horarios",
  pendencias: "pendencias",
};

/** Monta a semente juntando o que a equipe já tinha salvo nas abas antigas. */
export function montarSemente(
  organizacao: { secao: string; conteudo: string }[],
  mensagens: { setor: string; mensagem1: string; mensagem2: string }[],
): PastaSemente[] {
  const porSlug = new Map(SEMENTE.map((p) => [p.slug, { ...p }]));

  // Organização antiga: descrição -> conteúdo, linhas -> tabela, itens -> lista.
  for (const id of Object.keys(SECAO_PARA_PASTA) as SecaoId[]) {
    const salvo = organizacao.find((o) => o.secao === id);
    let c: Conteudo = INICIAL[id];
    if (salvo) {
      try {
        c = limparConteudo(JSON.parse(salvo.conteudo), id) ?? c;
      } catch {
        /* mantém o inicial */
      }
    }
    const e = ESTRUTURA[id];
    const p = porSlug.get(SECAO_PARA_PASTA[id])!;
    p.conteudo = c.descricao;
    p.tabela = e.colunas.length ? { colunas: e.colunas.map((x) => ({ id: x.id, nome: x.nome })), linhas: c.linhas } : null;
    p.lista = e.listaTitulo ? { titulo: e.listaTitulo, tipo: e.listaTipo ?? "marcadores", itens: c.itens.map((i) => ({ texto: i.texto, feito: !!i.feito })) } : null;
  }

  // Mensagens antigas: o que a equipe mudou é mantido; o texto padrão antigo vira a versão com {menu}.
  const SETOR_PARA_PASTA: Record<string, string> = { atendimento: "inicio", locacao: "locacao", vendas: "vendas", financiamento: "financiamento", geral: "geral" };
  const PADRAO_EQUIPE: Record<string, { mensagem1: string; mensagem2: string }> = {
    vendas: {
      mensagem1: "Ótimo! Você está no atendimento de *Vendas* da Essense. 🏡",
      mensagem2:
        "Um dos nossos corretores vai continuar a conversa por aqui assim que possível. Para adiantar, me conta: você quer *comprar* ou *vender*? Qual região e faixa de valor você procura?",
    },
    financiamento: {
      mensagem1: "Certo! Você está no atendimento de *Financiamento* da Essense. 💰",
      mensagem2:
        "Nossa equipe de crédito vai continuar a conversa por aqui assim que possível. Para adiantar, me conta: o imóvel já está escolhido? Qual o valor aproximado do imóvel e quanto você tem de entrada (ou FGTS)?",
    },
    geral: {
      mensagem1: "Combinado! Vou te passar para alguém da nossa equipe. 🙋",
      mensagem2: "Enquanto isso, me conta em poucas palavras o que você precisa, assim a gente já chega com a resposta.",
    },
  };
  for (const [setor, slug] of Object.entries(SETOR_PARA_PASTA)) {
    const p = porSlug.get(slug)!;
    const salva = mensagens.find((m) => m.setor === setor);
    const padrao = PADRAO_EQUIPE[setor];
    if (padrao) Object.assign(p, padrao);
    if (!salva) continue;
    const antiga = ANTIGAS[setor];
    if (antiga && salva.mensagem1 === antiga.mensagem1 && salva.mensagem2 === antiga.mensagem2) continue; // nunca editada
    p.mensagem1 = salva.mensagem1;
    p.mensagem2 = salva.mensagem2;
  }
  // Árvore nova já nasce completa com as pastas da aba Regras.
  for (const [slug, m] of Object.entries(MUDANCAS_EXISTENTES)) {
    const p = porSlug.get(slug);
    if (!p) continue;
    // Mensagem que a equipe personalizou na aba antiga continua; a padrão vira o menu novo.
    const padrao = PADRAO_EQUIPE[slug];
    const personalizada = padrao && (p.mensagem1 !== padrao.mensagem1 || p.mensagem2 !== padrao.mensagem2);
    const msgs = personalizada ? {} : { mensagem1: m.mensagem1, mensagem2: m.mensagem2 };
    Object.assign(p, { responde: m.responde, resumo: m.resumo, conteudo: m.conteudo }, msgs);
  }
  return [...porSlug.values(), ...SUGESTOES];
}
