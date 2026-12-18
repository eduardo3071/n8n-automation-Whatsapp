// Árvore de atendimento (abas Organização e Mensagens). Mesmas regras da API (backend/src/pastas/arvore.ts),
// para a prévia do WhatsApp mudar enquanto a equipe digita, antes de salvar.

export type Responde = 'assistente' | 'equipe' | 'herdar';
export type TipoLista = 'numerada' | 'marcadores' | 'tarefas';
export type Tabela = { colunas: { id: string; nome: string }[]; linhas: Record<string, string>[] };
export type Lista = { titulo: string; tipo: TipoLista; itens: { texto: string; feito: boolean }[] };

export type Pasta = {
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
  tabela: Tabela | null;
  lista: Lista | null;
  mensagem1: string;
  mensagem2: string;
  editadoPor: string;
  versao: string;
};

export type NoPasta = Pasta & {
  filhas: NoPasta[];
  respondeEfetivo: 'assistente' | 'equipe';
  iaVe: boolean;
  caminho: string[];
  tokensIa: number;
};

export const PREENCHER = '[preencher]';
export const LIMITE_MENSAGEM = 1000;

export const VARIAVEIS = [
  { chave: '{saudacao}', nome: 'Saudação', exemplo: 'vira Bom dia, Boa tarde ou Boa noite (horário de Brasília)' },
  { chave: '{nome}', nome: 'Nome', exemplo: 'vira o primeiro nome do cliente no WhatsApp (se não tiver, some junto com a vírgula)' },
  { chave: '{pasta}', nome: 'Pasta', exemplo: 'vira o nome desta pasta' },
  { chave: '{menu}', nome: 'Menu', exemplo: 'vira as opções numeradas das subpastas (com “0 - Voltar” fora do Início)' }
];

export const ASSUNTOS_PEDIDO = [
  { id: '', nome: 'Herdar da pasta de cima' },
  { id: 'interesse', nome: 'Quer alugar' },
  { id: 'boleto', nome: '2ª via de boleto' },
  { id: 'manutencao', nome: 'Manutenção' },
  { id: 'rescisao', nome: 'Rescisão' },
  { id: 'vendas', nome: 'Vendas' },
  { id: 'financiamento', nome: 'Financiamento' },
  { id: 'atendimento', nome: 'Atendimento geral' },
  { id: 'outro', nome: 'Outro' }
];

export const normalizar = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
export const pendente = (v: string) => !v.trim() || v.includes(PREENCHER);

export function indexar(raizes: NoPasta[]) {
  const porId = new Map<string, NoPasta>();
  const andar = (n: NoPasta) => {
    porId.set(n.id, n);
    n.filhas.forEach(andar);
  };
  raizes.forEach(andar);
  return porId;
}

export function acharPorSlugOuId(raizes: NoPasta[], chave?: string) {
  if (!chave) return null;
  for (const n of indexar(raizes).values()) if (n.id === chave || n.slug === chave) return n;
  return null;
}

/** Ids da pasta e de todas as mães (para abrir a árvore até ela). */
export function ancestrais(porId: Map<string, NoPasta>, id: string) {
  const ids: string[] = [];
  for (let n = porId.get(id); n; n = n.paiId ? porId.get(n.paiId) : undefined) ids.push(n.id);
  return ids;
}

export function opcoesMenu(n: Pick<NoPasta, 'filhas'>) {
  return n.filhas.filter((f) => f.noMenu);
}

export function textoMenu(n: Pick<NoPasta, 'filhas' | 'paiId'>) {
  const linhas = opcoesMenu(n).map((f, i) => `*${i + 1}* - ${f.nome}${f.resumo ? ` (${f.resumo})` : ''}`);
  if (!linhas.length) return '';
  if (n.paiId) linhas.push('', '*0* - Voltar · *menu* - Início');
  return linhas.join('\n');
}

export function saudacao(d = new Date()): string {
  const h = Number(new Intl.DateTimeFormat('pt-BR', { hour: 'numeric', hour12: false, timeZone: 'America/Sao_Paulo' }).format(d));
  if (h >= 5 && h < 12) return 'Bom dia';
  if (h >= 12 && h < 18) return 'Boa tarde';
  return 'Boa noite';
}

/** Troca as variáveis como o WhatsApp vai mostrar. */
export function aplicarVariaveis(t: string, n: Pick<NoPasta, 'nome' | 'filhas' | 'paiId'>, cliente: string, agora = new Date()) {
  const primeiro = cliente.trim().split(/\s+/)[0] ?? '';
  let x = t.replace(/\{saudacao\}/gi, saudacao(agora)).replace(/\{pasta\}/gi, n.nome).replace(/\{menu\}/gi, textoMenu(n));
  x = primeiro ? x.replace(/\{nome\}/gi, primeiro) : x.replace(/[ ,]*\{nome\}/gi, '');
  return x.replace(/[ \t]{2,}/g, ' ').trim();
}

const VARIAVEIS_OK = new Set(VARIAVEIS.map((v) => v.chave));
export function variaveisDesconhecidas(t: string) {
  return [...new Set((t.match(/\{[^}\s]{1,30}\}/g) ?? []).filter((v) => !VARIAVEIS_OK.has(v.toLowerCase())))];
}

/** O que o cliente escreve para chegar nesta pasta (para a prévia). */
export function comoChega(n: NoPasta, porId: Map<string, NoPasta>) {
  if (!n.paiId) return 'Oi, boa tarde!';
  const pai = porId.get(n.paiId);
  const i = pai ? opcoesMenu(pai).findIndex((f) => f.id === n.id) : -1;
  if (i >= 0) return String(i + 1);
  return n.palavrasChave[0] ?? n.nome;
}

/** Explica, em português, o que acontece depois que o cliente entra na pasta. */
export function oQueAcontece(n: NoPasta) {
  const opcoes = opcoesMenu(n).length;
  if (n.respondeEfetivo === 'equipe')
    return `O assistente fica em silêncio e cria um pedido${n.assunto ? ` “${n.assunto}”` : ''} no portal: alguém da equipe continua a conversa pelo WhatsApp.`;
  if (opcoes) return `O cliente escolhe uma das ${opcoes} opções (número ou palavra-chave) ou escreve a dúvida, e a IA responde com o que está nesta pasta.`;
  return 'A IA responde as dúvidas usando o conteúdo desta pasta (e das pastas de cima).';
}

/** Avisos sobre as mensagens de uma pasta. */
export function avisosMensagens(n: Pick<NoPasta, 'filhas' | 'paiId'>, m1: string, m2: string) {
  const avisos: string[] = [];
  const todas = `${m1}\n${m2}`;
  if (opcoesMenu(n).length && !/\{menu\}/i.test(todas)) avisos.push('Esta pasta tem subpastas no menu, mas as mensagens não têm {menu}: o cliente não vai ver as opções.');
  if (!opcoesMenu(n).length && /\{menu\}/i.test(todas)) avisos.push('{menu} fica vazio aqui: esta pasta não tem subpastas no menu.');
  const desconhecidas = variaveisDesconhecidas(todas);
  if (desconhecidas.length) avisos.push(`${desconhecidas.join(', ')} não é uma variável conhecida: o cliente vai ver exatamente assim.`);
  return avisos;
}

/** Conta campos “a preencher” na pasta (conteúdo, tabela e lista). */
export function contarPendentes(p: Pick<Pasta, 'conteudo' | 'tabela' | 'lista'>) {
  let falta = p.conteudo.includes(PREENCHER) ? 1 : 0;
  let total = 1;
  for (const l of p.tabela?.linhas ?? [])
    for (const c of p.tabela!.colunas) {
      total++;
      if (pendente(l[c.id] ?? '')) falta++;
    }
  for (const i of p.lista?.itens ?? []) {
    total++;
    if (p.lista!.tipo !== 'tarefas' && pendente(i.texto)) falta++;
  }
  return { falta, total };
}

/** Busca na árvore: devolve os ids que batem e as mães deles (para mostrar o caminho). */
export function filtrar(raizes: NoPasta[], busca: string) {
  const q = normalizar(busca.trim());
  if (!q) return null;
  const visiveis = new Set<string>();
  const porId = indexar(raizes);
  for (const n of porId.values()) {
    const texto = normalizar(
      [n.nome, n.resumo, n.palavrasChave.join(' '), n.conteudo, n.notas, JSON.stringify(n.tabela?.linhas ?? []), (n.lista?.itens ?? []).map((i) => i.texto).join(' ')].join(' ')
    );
    if (texto.includes(q)) ancestrais(porId, n.id).forEach((id) => visiveis.add(id));
  }
  return visiveis;
}
