export type Responde = "assistente" | "equipe" | "herdar";
export const RESPONDE: Responde[] = ["assistente", "equipe", "herdar"];

export type TabelaPasta = { colunas: { id: string; nome: string }[]; linhas: Record<string, string>[] };
export type TipoLista = "numerada" | "marcadores" | "tarefas";
export type ListaPasta = { titulo: string; tipo: TipoLista; itens: { texto: string; feito: boolean }[] };

/** Pasta como a API devolve (datas em ISO; "versao" = updatedAt para evitar sobrescrever edições). */
export type PastaDto = {
  id: string;
  paiId: string | null;
  slug: string;
  nome: string;
  icone: string;
  ordem: number;
  resumo: string;
  palavrasChave: string[];
  responde: Responde;
  assunto: string;
  noMenu: boolean;
  visivelIa: boolean;
  conteudo: string;
  notas: string;
  tabela: TabelaPasta | null;
  lista: ListaPasta | null;
  mensagem1: string;
  mensagem2: string;
  editadoPor: string;
  versao: string;
};

export type NoArvore = PastaDto & {
  filhas: NoArvore[];
  /** Calculados: quem responde de fato, se a IA vê, caminho legível. */
  respondeEfetivo: "assistente" | "equipe";
  iaVe: boolean;
  caminho: string[];
  /** Aproximação do tamanho do contexto que a IA recebe quando o cliente está nesta pasta. */
  tokensIa: number;
};
