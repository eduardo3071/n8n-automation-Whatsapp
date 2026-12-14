// Mensagens introdutórias que o assistente do WhatsApp envia (aba "Mensagens").
// Ficam na tabela "Mensagens WhatsApp" do n8n; os textos abaixo valem enquanto ninguém editar.

export type SetorMensagem = 'atendimento' | 'locacao' | 'vendas' | 'financiamento' | 'geral';

export type Mensagens = {
  setor: SetorMensagem;
  mensagem1: string;
  mensagem2: string;
  editadoPor: string;
  versao: string; // updatedAt da linha no n8n ('' = texto padrão, nunca salvo)
};

export type InfoSetor = {
  id: SetorMensagem;
  nome: string;
  emoji: string;
  cor: string;
  quando: string;
  depois: string;
};

export const SETORES_MENSAGEM: InfoSetor[] = [
  {
    id: 'atendimento',
    nome: 'Atendimento',
    emoji: '💬',
    cor: 'var(--atendimento)',
    quando: 'Primeiro contato do cliente (ou depois de 24 h sem conversa, ou quando ele digita “menu”).',
    depois:
      'O cliente responde com o número ou o assunto: 1 Locação (alugar, boleto…), 2 Vendas (comprar, vender), 3 Financiamento (financiar, FGTS, simulação) ou 4 Atendimento geral (falar com alguém, outros assuntos).'
  },
  {
    id: 'locacao',
    nome: 'Locação',
    emoji: '🔑',
    cor: 'var(--locacao)',
    quando: 'Logo depois que o cliente escolhe Locação.',
    depois: 'A partir daí o assistente responde as dúvidas com as regras de Locação e registra os pedidos no portal.'
  },
  {
    id: 'vendas',
    nome: 'Vendas',
    emoji: '🏡',
    cor: 'var(--vendas)',
    quando: 'Logo depois que o cliente escolhe Vendas (opção 2, ou escreve comprar, vender, avaliar, anunciar).',
    depois: 'O assistente para de responder e cria um pedido “Vendas” no portal: um corretor continua a conversa pelo WhatsApp.'
  },
  {
    id: 'financiamento',
    nome: 'Financiamento',
    emoji: '💰',
    cor: 'var(--financiamento)',
    quando: 'Logo depois que o cliente escolhe Financiamento (opção 3, ou escreve financiar, FGTS, simulação, Minha Casa Minha Vida).',
    depois: 'O assistente para de responder e cria um pedido “Financiamento” no portal: a equipe de crédito continua a conversa pelo WhatsApp.'
  },
  {
    id: 'geral',
    nome: 'Atendimento geral',
    emoji: '🙋',
    cor: 'var(--atendimento)',
    quando: 'Logo depois que o cliente escolhe Atendimento geral (opção 4, ou pede para falar com uma pessoa).',
    depois: 'O assistente para de responder e cria um pedido “Atendimento geral” no portal: alguém da equipe continua a conversa pelo WhatsApp.'
  }
];

export const PADRAO: Record<SetorMensagem, { mensagem1: string; mensagem2: string }> = {
  atendimento: {
    mensagem1: '{saudacao}, {nome}! 👋 Aqui é a assistente virtual da *Essense Imóveis*. Que bom ter você por aqui!',
    mensagem2:
      'Para eu te direcionar ao time certo, me conta: sobre o que você quer falar?\n\n*1* - Locação (alugar, boleto, manutenção, contrato)\n*2* - Vendas (comprar ou vender um imóvel)\n*3* - Financiamento (crédito, FGTS, simulação)\n*4* - Atendimento geral (outros assuntos)\n\nÉ só responder com o número ou escrever o assunto. 😊'
  },
  locacao: {
    mensagem1: 'Perfeito! Você está no atendimento de *Locação* da Essense. 🔑',
    mensagem2: 'Posso te ajudar com dúvidas sobre aluguel, garantias, documentos, vistoria, boleto, manutenção e rescisão. Me conta o que você precisa!'
  },
  vendas: {
    mensagem1: 'Ótimo! Você está no atendimento de *Vendas* da Essense. 🏡',
    mensagem2:
      'Um dos nossos corretores vai continuar a conversa por aqui assim que possível. Para adiantar, me conta: você quer *comprar* ou *vender*? Qual região e faixa de valor você procura?'
  },
  financiamento: {
    mensagem1: 'Certo! Você está no atendimento de *Financiamento* da Essense. 💰',
    mensagem2:
      'Nossa equipe de crédito vai continuar a conversa por aqui assim que possível. Para adiantar, me conta: o imóvel já está escolhido? Qual o valor aproximado do imóvel e quanto você tem de entrada (ou FGTS)?'
  },
  geral: {
    mensagem1: 'Combinado! Vou te passar para alguém da nossa equipe. 🙋',
    mensagem2: 'Enquanto isso, me conta em poucas palavras o que você precisa, assim a gente já chega com a resposta.'
  }
};

export const VARIAVEIS = [
  { chave: '{saudacao}', nome: 'Saudação', exemplo: 'Bom dia / Boa tarde / Boa noite, conforme a hora' },
  { chave: '{nome}', nome: 'Nome do cliente', exemplo: 'Primeiro nome do perfil do WhatsApp (some se o cliente não tiver nome)' }
];

export const LIMITE = 1000; // caracteres por mensagem (o WhatsApp aceita bem mais, mas mensagem longa ninguém lê)

export function ehSetorMensagem(v: unknown): v is SetorMensagem {
  return SETORES_MENSAGEM.some((s) => s.id === v);
}

export type Registro = { setor: string; mensagem1: string; mensagem2: string; editadoPor: string; updatedAt: string };

export function montarMensagens(registros: Registro[]): Mensagens[] {
  return SETORES_MENSAGEM.map(({ id }) => {
    const r = registros.find((x) => x.setor === id);
    return {
      setor: id,
      mensagem1: r ? r.mensagem1 : PADRAO[id].mensagem1,
      mensagem2: r ? r.mensagem2 : PADRAO[id].mensagem2,
      editadoPor: r?.editadoPor ?? '',
      versao: r?.updatedAt ?? ''
    };
  });
}

export function saudacao(d = new Date()): string {
  const h = Number(new Intl.DateTimeFormat('pt-BR', { hour: 'numeric', hour12: false, timeZone: 'America/Sao_Paulo' }).format(d));
  if (h >= 5 && h < 12) return 'Bom dia';
  if (h >= 12 && h < 18) return 'Boa tarde';
  return 'Boa noite';
}

/** Mesma troca de variáveis que o n8n faz antes de enviar. */
export function aplicarVariaveis(texto: string, nome: string, agora = new Date()): string {
  const primeiro = nome.trim().split(/\s+/)[0] ?? '';
  let t = texto.replace(/\{saudacao\}/gi, saudacao(agora));
  t = primeiro ? t.replace(/\{nome\}/gi, primeiro) : t.replace(/[ ,]*\{nome\}/gi, '');
  return t.replace(/[ \t]{2,}/g, ' ');
}

export function limparTexto(v: unknown): string {
  return String(v ?? '')
    .replace(/\r\n?/g, '\n')
    .replace(/\n{4,}/g, '\n\n\n')
    .trim()
    .slice(0, LIMITE);
}
