import type { SetorId } from '@/lib/setores';

// Links e contatos internos. Para editar: mude aqui, faça commit e a Vercel publica sozinha.
// Deixe `url` vazio para mostrar o item como "a preencher".
// Não coloque senhas aqui: o repositório é público.

export type Link = { nome: string; descricao: string; url: string; setor?: SetorId };
export type Contato = { nome: string; funcao: string; setor: SetorId; telefone?: string; email?: string };

export const LINKS: Link[] = [
  { nome: 'n8n (automação)', descricao: 'Workflows do assistente e tabela de atendimentos', url: 'https://essenseimoveis.app.n8n.cloud' },
  { nome: 'WhatsApp Business (Meta)', descricao: 'Gerenciador do número e dos modelos de mensagem', url: 'https://business.facebook.com' },
  { nome: 'Site da Essense', descricao: 'Site público da imobiliária (imóveis à venda e para alugar)', url: 'https://www.essenseimoveis.com.br' },
  { nome: 'CRM Essense', descricao: 'Clientes, imóveis, funil de negócios, agenda e contratos (dados importados do Kenlo)', url: '' },
  { nome: 'Sistema da imobiliária', descricao: 'Contratos, boletos e cadastro de imóveis', url: '' },
  { nome: 'Seguradora (seguro fiança)', descricao: 'Portal para análise de cadastro', url: '', setor: 'locacao' },
  { nome: 'Modelos de contrato', descricao: 'Pasta com contratos e aditivos', url: '', setor: 'locacao' },
  { nome: 'Portais de anúncio', descricao: 'Onde os imóveis são anunciados', url: '', setor: 'vendas' },
  { nome: 'Simuladores de financiamento', descricao: 'Bancos parceiros (Caixa, BB, Itaú, Bradesco, Santander)', url: 'https://www.essenseimoveis.com.br/financiamento-e-bancos', setor: 'financiamento' },
  { nome: 'Agenda de visitas', descricao: 'Agenda compartilhada da equipe', url: '', setor: 'atendimento' }
];

export const CONTATOS: Contato[] = [
  { nome: 'A preencher', funcao: 'Coordenação de Locação', setor: 'locacao' },
  { nome: 'A preencher', funcao: 'Coordenação de Vendas', setor: 'vendas' },
  { nome: 'A preencher', funcao: 'Coordenação de Financiamento', setor: 'financiamento' },
  { nome: 'A preencher', funcao: 'Recepção / Atendimento', setor: 'atendimento' }
];
