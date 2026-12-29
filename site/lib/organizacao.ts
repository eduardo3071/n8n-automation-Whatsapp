// Organização interna da Essense: contatos, encaminhamentos, responsabilidades,
// régua de cobrança, taxas, horários e pendências. A coordenação edita pela aba
// "Organização" do portal; cada seção é salva no n8n (tabela "Organizacao Portal").
// Os valores abaixo são o ponto de partida até a primeira edição de cada seção.

export const PREENCHER = '[preencher]';

export type Coluna = { id: string; nome: string; largo?: boolean };
export type Linha = Record<string, string>;
export type Item = { texto: string; feito?: boolean };
export type TipoLista = 'numerada' | 'marcadores' | 'tarefas';

export type SecaoBase = {
  id: SecaoId;
  titulo: string;
  icone: string;
  colunas: Coluna[];
  listaTitulo?: string;
  listaTipo?: TipoLista;
};

// O que é salvo no n8n (a estrutura das colunas fica no código).
export type Conteudo = { descricao: string; linhas: Linha[]; itens: Item[] };

export type Secao = SecaoBase & Conteudo & {
  versao: string; // updatedAt da linha no n8n ('' = nunca salva)
  editadoPor: string;
};

export const SECOES_IDS = ['contatos', 'direcionamento', 'responsabilidades', 'cobranca', 'taxas', 'horarios', 'pendencias'] as const;
export type SecaoId = (typeof SECOES_IDS)[number];

export const ehSecaoId = (v: unknown): v is SecaoId => typeof v === 'string' && (SECOES_IDS as readonly string[]).includes(v);

const P = PREENCHER;
const linhas = (cols: string[], dados: string[][]): Linha[] => dados.map((d) => Object.fromEntries(cols.map((c, i) => [c, d[i] ?? ''])));

const ESTRUTURA: Record<SecaoId, SecaoBase> = {
  contatos: {
    id: 'contatos',
    titulo: 'Contatos e ramais',
    icone: '☎',
    colunas: [
      { id: 'setor', nome: 'Setor', largo: true },
      { id: 'responsavel', nome: 'Responsável' },
      { id: 'substituto', nome: 'Substituto' },
      { id: 'ramal', nome: 'Ramal' },
      { id: 'whatsapp', nome: 'WhatsApp / celular' },
      { id: 'email', nome: 'E-mail' },
      { id: 'horario', nome: 'Horário' },
      { id: 'assuntos', nome: 'Assuntos do WhatsApp (o pedido vai para o responsável)' }
    ]
  },
  direcionamento: {
    id: 'direcionamento',
    titulo: 'Para onde direcionar o cliente',
    icone: '➜',
    colunas: [
      { id: 'pedido', nome: 'O cliente quer…', largo: true },
      { id: 'setor', nome: 'Setor' },
      { id: 'quem', nome: 'Quem atende (nome / ramal)' },
      { id: 'prazo', nome: 'Prazo de retorno' },
      { id: 'pedirAntes', nome: 'O que pedir antes de encaminhar', largo: true }
    ]
  },
  responsabilidades: {
    id: 'responsabilidades',
    titulo: 'Divisão de responsabilidades',
    icone: '◧',
    colunas: [
      { id: 'atividade', nome: 'Atividade', largo: true },
      { id: 'responsavel', nome: 'Responsável principal' },
      { id: 'decide', nome: 'Aprova / decide' },
      { id: 'sabe', nome: 'Fica sabendo' }
    ],
    listaTitulo: 'Pedidos do WhatsApp sem dono (escalonamento)',
    listaTipo: 'numerada'
  },
  cobranca: {
    id: 'cobranca',
    titulo: 'Régua de cobrança de aluguel',
    icone: '₢',
    colunas: [
      { id: 'quando', nome: 'Quando' },
      { id: 'acao', nome: 'Ação', largo: true },
      { id: 'canal', nome: 'Canal' },
      { id: 'responsavel', nome: 'Responsável' }
    ],
    listaTitulo: 'Multa, juros e acordos',
    listaTipo: 'marcadores'
  },
  taxas: {
    id: 'taxas',
    titulo: 'Taxas e condições da Essense',
    icone: '%',
    colunas: [
      { id: 'item', nome: 'Item' },
      { id: 'valor', nome: 'Valor da Essense' },
      { id: 'referencia', nome: 'Referência de mercado', largo: true },
      { id: 'observacao', nome: 'Observação', largo: true }
    ],
    listaTitulo: 'Observações',
    listaTipo: 'marcadores'
  },
  horarios: {
    id: 'horarios',
    titulo: 'Horários e plantões',
    icone: '◷',
    colunas: [
      { id: 'periodo', nome: 'Período' },
      { id: 'horario', nome: 'Horário' },
      { id: 'quem', nome: 'Quem atende' }
    ],
    listaTitulo: 'Feriados e mensagens',
    listaTipo: 'marcadores'
  },
  pendencias: {
    id: 'pendencias',
    titulo: 'Decisões pendentes',
    icone: '✓',
    colunas: [],
    listaTitulo: 'Marque quando a decisão estiver registrada nesta página',
    listaTipo: 'tarefas'
  }
};

const INICIAL: Record<SecaoId, Conteudo> = {
  contatos: {
    descricao:
      'Central: (11) 4748-8349 e (11) 4748-8347 · Rua Ipiranga, 202 – Vila Paiva – Suzano/SP · CRECI-SP J-31282. O (11) 4748-8349 também é o WhatsApp oficial, atendido pelo assistente.',
    linhas: linhas(
      ['setor', 'responsavel', 'substituto', 'ramal', 'whatsapp', 'email', 'horario', 'assuntos'],
      [
        ['Recepção / Atendimento', P, P, P, '(11) 4748-8349', P, P, 'atendimento, outro'],
        ['Locação – novos contratos (quero alugar)', P, P, P, P, 'locacao@essenseimoveis.com.br', P, 'interesse'],
        ['Locação – contratos ativos (manutenção, rescisão, renovação)', P, P, P, P, P, P, 'manutencao, rescisao'],
        ['Vistoria', P, P, P, P, P, P, ''],
        ['Financeiro – boletos, 2ª via, cobrança', P, P, P, P, P, P, 'boleto'],
        ['Financeiro – repasse a proprietários', P, P, P, P, P, P, ''],
        ['Vendas – compra', P, P, P, P, P, P, 'vendas'],
        ['Vendas – captação e avaliação (quero vender)', P, P, P, P, P, P, ''],
        ['Financiamento / correspondente bancário', P, P, P, P, P, P, 'financiamento'],
        ['Jurídico / documentação', P, P, P, P, P, P, ''],
        ['Coordenação / Diretoria', P, P, P, P, P, P, '']
      ]
    ),
    itens: []
  },
  direcionamento: {
    descricao:
      'Cada pedido do cliente tem um setor dono e um prazo de retorno. A recepção, a equipe e o assistente do WhatsApp usam esta tabela para encaminhar sem errar.',
    linhas: linhas(
      ['pedido', 'setor', 'quem', 'prazo', 'pedirAntes'],
      [
        ['Alugar um imóvel', 'Locação – novos', P, P, 'Região, tipo, faixa de valor, garantia pretendida'],
        ['2ª via de boleto', 'Financeiro', P, P, 'Nome completo ou CPF do titular'],
        ['Pagamento atrasado / acordo', 'Financeiro – cobrança', P, P, 'Nome ou CPF, endereço do imóvel'],
        ['Manutenção ou reparo', 'Locação – ativos', P, P, 'Endereço, descrição, fotos; urgência (gás, água, elétrica)'],
        ['Rescisão / devolver as chaves', 'Locação – ativos', P, P, 'Data pretendida de saída'],
        ['Renovação ou reajuste', 'Locação – ativos', P, P, 'Nome ou CPF, endereço'],
        ['Vistoria de entrada ou saída', 'Vistoria', P, P, 'Endereço, datas possíveis'],
        ['Proprietário: repasse, extrato, informe de IR', 'Financeiro – repasse', P, P, 'Nome ou CPF do proprietário'],
        ['Colocar imóvel para alugar', 'Locação – captação', P, P, 'Endereço, tipo, valor pretendido'],
        ['Comprar um imóvel', 'Vendas – compra', P, P, 'Região, tipo, faixa de valor, se usa financiamento ou FGTS'],
        ['Vender ou avaliar imóvel', 'Vendas – captação', P, P, 'Endereço, tipo, se está quitado e com escritura'],
        ['Simular financiamento / usar FGTS / Minha Casa Minha Vida', 'Financiamento', P, P, 'Renda bruta familiar, idade, se tem imóvel na região'],
        ['Andamento de contrato ou cartório', 'Jurídico / documentação', P, P, 'Nome e imóvel'],
        ['Reclamação', 'Coordenação', P, P, 'Resumo do ocorrido'],
        ['Outro assunto / não sabe', 'Recepção', P, P, 'Nome e assunto']
      ]
    ),
    itens: []
  },
  responsabilidades: {
    descricao: `Todo pedido que o assistente registra no portal precisa ter um dono em até ${P} minutos; sem isso, ele fica parado como "sem responsável".`,
    linhas: linhas(
      ['atividade', 'responsavel', 'decide', 'sabe'],
      [
        ['Responder o primeiro contato (telefone, WhatsApp, balcão)', P, '—', P],
        ['Assumir pedidos novos na aba Pedidos do portal', P, '—', P],
        ['Análise de cadastro e garantia do inquilino', P, P, 'Proprietário'],
        ['Elaborar e assinar contrato de locação', P, P, P],
        ['Vistoria de entrada e saída', P, P, 'Inquilino e proprietário'],
        ['Orçamento e autorização de reparos', P, `Proprietário (acima de R$ ${P})`, 'Inquilino'],
        ['Emissão de boletos e cobrança', P, P, P],
        ['Repasse ao proprietário', P, P, 'Proprietário'],
        ['Reajuste e renovação de contratos', P, P, 'Inquilino e proprietário'],
        ['Captação e autorização de venda', P, P, P],
        ['Visitas e propostas de compra', P, 'Proprietário', P],
        ['Simulação e processo de financiamento', P, 'Banco', P],
        ['Comunicação ao COAF e declaração anual', P, 'Diretoria', '—'],
        ['Atualizar regras e contatos no portal', P, 'Coordenação', 'Toda a equipe']
      ]
    ),
    itens: [
      { texto: `Pedido novo chega no portal → o responsável do setor assume em até ${P} minutos, no horário comercial.` },
      { texto: `Ninguém assumiu em ${P} → a recepção liga ou chama o responsável do setor.` },
      { texto: `Ainda sem dono em ${P} horas → a coordenação assume e redistribui.` },
      { texto: 'Pedido fora do horário → assumido na primeira hora do dia útil seguinte.' },
      { texto: `Urgências (vazamento forte, gás, falta de energia por problema estrutural) → contato imediato com ${P}, inclusive fora do horário.` }
    ]
  },
  cobranca: {
    descricao:
      'Proposta de régua com prazos usuais de mercado: a coordenação confirma ou ajusta cada dia e o responsável de cada etapa. Contato sempre educado e registrado; nunca expor a dívida a terceiros, vizinhos ou em grupos.',
    linhas: linhas(
      ['quando', 'acao', 'canal', 'responsavel'],
      [
        ['3 dias antes do vencimento', 'Lembrete com o boleto', 'WhatsApp / e-mail', P],
        ['1º dia de atraso', 'Aviso amigável e 2ª via atualizada', 'WhatsApp', P],
        ['5º dia de atraso', 'Ligação para entender o motivo e combinar data', 'Telefone', P],
        ['10º dia de atraso', 'Proposta de acordo por escrito; avisar o proprietário', 'WhatsApp / e-mail', P],
        ['15º dia de atraso', 'Notificação formal; comunicar o fiador ou abrir aviso na seguradora (seguro fiança, no prazo da apólice)', 'Carta / e-mail com confirmação', P],
        ['30º dia de atraso', 'Encaminhar ao jurídico para notificação extrajudicial ou ação de despejo por falta de pagamento', 'Jurídico', P]
      ]
    ),
    itens: [
      { texto: `Multa por atraso: ${P}% (contratos costumam usar 10%) + juros de ${P}% ao mês + correção pelo ${P}.` },
      { texto: `Desconto ou parcelamento: quem pode autorizar e até quanto: ${P}.` },
      { texto: `O proprietário é avisado da inadimplência a partir do ${P}º dia e decide sobre acordo acima de ${P}.` }
    ]
  },
  taxas: {
    descricao: 'Valores que a equipe e o assistente informam ao cliente. A coluna de referência mostra o costume de mercado e serve só de comparação.',
    linhas: linhas(
      ['item', 'valor', 'referencia', 'observacao'],
      [
        ['Taxa de administração de aluguel', `${P}% do aluguel`, 'Em geral de 6% a 10%', 'Descontada no repasse ao proprietário'],
        ['Taxa de intermediação (1º aluguel)', P, 'Costuma ser 1 aluguel ou parte dele', 'Paga pelo proprietário'],
        ['Comissão de venda', `${P}%`, 'CRECI-SP: 6% a 8% (referência)', 'Definida na autorização de venda'],
        ['Avaliação de imóvel', P, 'Gratuita para quem vai anunciar; laudo formal cobrado à parte', P],
        ['Vistoria', P, 'Varia', `Quem paga: ${P}`],
        ['Elaboração de contrato', P, 'Varia', 'Não pode ser cobrada do inquilino'],
        ['Garantias aceitas', P, 'Seguro fiança, fiador, caução (até 3 aluguéis), título de capitalização', 'Só uma garantia por contrato (Lei 8.245, art. 37)'],
        ['Seguradoras de seguro fiança', P, '—', P],
        ['Índice de reajuste padrão', P, 'IPCA ou IGP-M', '—'],
        ['Multa por rescisão antecipada', P, 'Proporcional ao tempo que falta (Lei 8.245, art. 4º)', `Isenção após ${P} meses, se prevista no contrato`]
      ]
    ),
    itens: [{ texto: 'A Lei 8.245 (art. 22) proíbe cobrar do inquilino as taxas de administração e de intermediação: quem paga é o proprietário.' }]
  },
  horarios: {
    descricao: 'O assistente do WhatsApp responde 24 horas; estes horários dizem quando uma pessoa da equipe assume.',
    linhas: linhas(
      ['periodo', 'horario', 'quem'],
      [
        ['Segunda a sexta', P, 'Equipe completa'],
        ['Sábado', P, P],
        ['Domingo e feriados', P, `Plantão: ${P}`],
        ['Visitas fora do horário', P, 'Corretor responsável'],
        ['Urgências de manutenção fora do horário', '24 h', P]
      ]
    ),
    itens: [
      { texto: `Feriados em que a imobiliária fecha (incluindo os municipais de Suzano): ${P}.` },
      { texto: `Mensagem que o assistente deve dar fora do horário: ${P}.` }
    ]
  },
  pendencias: {
    descricao: 'Itens que faltam para completar as regras do portal.',
    linhas: [],
    itens: [
      'Dia do repasse ao proprietário e o que acontece quando o inquilino atrasa (repasse garantido ou só após pagamento).',
      'Valor até o qual a Essense autoriza reparos sem consultar o proprietário.',
      'Lista de prestadores de serviço (encanador, eletricista, chaveiro) e quem aciona.',
      'Prazo para o inquilino apontar divergências na vistoria de entrada.',
      'Passo a passo da devolução das chaves (aviso, vistoria de saída, contas quitadas, acerto final).',
      'Metas de atendimento: tempo da primeira resposta e prazo para resolver cada tipo de pedido.',
      'Rotina de retorno para interessados em compra e locação (por exemplo, 1, 3 e 7 dias após o contato).',
      'Quem registra no portal os motivos de negócio perdido.',
      'Política de parcerias com outras imobiliárias e divisão de comissão.',
      'Mensagens prontas aprovadas para as situações mais comuns.'
    ].map((texto) => ({ texto, feito: false }))
  }
};

export type Registro = { secao: string; conteudo: string; editadoPor: string; updatedAt: string };

/** Junta a estrutura do código com o que foi salvo no n8n (ou o conteúdo inicial). */
export function montarSecoes(registros: Registro[]): Secao[] {
  const porId = new Map(registros.filter((r) => ehSecaoId(r.secao)).map((r) => [r.secao, r]));
  return SECOES_IDS.map((id) => {
    const r = porId.get(id);
    const salvo = r ? lerConteudo(r.conteudo) : null;
    return { ...ESTRUTURA[id], ...(salvo ?? INICIAL[id]), versao: r?.updatedAt ?? '', editadoPor: r?.editadoPor ?? '' };
  });
}

function lerConteudo(txt: string): Conteudo | null {
  try {
    return limparConteudo(JSON.parse(txt), null);
  } catch {
    return null;
  }
}

const texto = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\r/g, '').slice(0, max) : '');

/** Aceita só o formato esperado (colunas conhecidas, tamanhos limitados). */
export function limparConteudo(v: unknown, id: SecaoId | null): Conteudo | null {
  if (!v || typeof v !== 'object') return null;
  const o = v as Record<string, unknown>;
  const cols = id ? ESTRUTURA[id].colunas.map((c) => c.id) : null;
  const linhasV = Array.isArray(o.linhas) ? o.linhas.slice(0, 200) : [];
  const itensV = Array.isArray(o.itens) ? o.itens.slice(0, 100) : [];
  return {
    descricao: texto(o.descricao, 2000),
    linhas: linhasV
      .filter((l): l is Record<string, unknown> => !!l && typeof l === 'object')
      .map((l) => Object.fromEntries((cols ?? Object.keys(l)).map((c) => [c, texto(l[c], 600)]))),
    itens: itensV
      .filter((i): i is Record<string, unknown> => !!i && typeof i === 'object')
      .map((i) => ({ texto: texto(i.texto, 1000), feito: i.feito === true }))
  };
}

/** Campo ainda a preencher: vazio ou com o marcador [preencher]. */
export const pendente = (s: string) => !s.trim() || s.includes(PREENCHER);

export function contarPendentes(s: Pick<Secao, 'linhas' | 'itens' | 'descricao' | 'listaTipo'>) {
  let total = 0;
  let falta = 0;
  for (const l of s.linhas) for (const v of Object.values(l)) {
    total++;
    if (pendente(v)) falta++;
  }
  for (const i of s.itens) {
    total++;
    if (s.listaTipo === 'tarefas' ? !i.feito : i.texto.includes(PREENCHER)) falta++;
  }
  if (s.descricao.includes(PREENCHER)) {
    total++;
    falta++;
  }
  return { total, falta };
}
