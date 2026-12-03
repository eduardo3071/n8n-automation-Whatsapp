export type SetorId = 'locacao' | 'vendas' | 'financiamento' | 'atendimento';

export type Setor = {
  id: SetorId;
  nome: string;
  cor: string;
  descricao: string;
  emoji: string;
};

export const SETORES: Setor[] = [
  { id: 'locacao', nome: 'Locação', cor: 'var(--roxo)', emoji: '🔑', descricao: 'Contratos, garantias, vistorias, boletos e manutenção.' },
  { id: 'vendas', nome: 'Vendas', cor: 'var(--verde)', emoji: '🏡', descricao: 'Captação, visitas, propostas e fechamento.' },
  { id: 'financiamento', nome: 'Financiamento', cor: 'var(--rosa)', emoji: '💳', descricao: 'Simulações, crédito imobiliário e FGTS.' },
  { id: 'atendimento', nome: 'Atendimento', cor: 'var(--azul)', emoji: '💬', descricao: 'Primeiro contato, recepção e encaminhamentos.' }
];

export function getSetor(id: string | undefined): Setor {
  return SETORES.find((s) => s.id === id) ?? SETORES[0];
}
