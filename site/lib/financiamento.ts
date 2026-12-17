// Indicadores semanais de financiamento (grupo "Indicadores de Financiamento" do assistente no n8n).
// Cada linha da tabela "Indicadores Financiamento" é uma semana: dados (JSON) + resumo escrito pela IA.

export type Indicador = { id: string; nome: string; unidade: string; valor: number; data: string; explica: string };
export type TaxaBanco = { banco: string; aoMes: number; aoAno: number; anterior: number | null; principal: boolean };
export type Modalidade = { id: string; nome: string; destaque: boolean; bancos: TaxaBanco[] };

export type Semana = {
  referencia: string; // AAAA-MM-DD
  geradoEm: string;
  resumo: string;
  indicadores: Indicador[];
  taxas: { mes: string; mesNome: string; mesAnterior: string | null; mesAnteriorNome: string; modalidades: Modalidade[] };
  fontes: string[];
};

export type RegistroSemana = { referencia: string; dados: string; resumo: string };

const EXPLICA_MODALIDADE: Record<string, string> = {
  'sfh-tr': 'Imóveis de até R$ 2,25 milhões, com juros limitados e uso do FGTS. O saldo é corrigido pela TR. É a linha mais usada.',
  'mercado-tr': 'Taxa livre do banco, corrigida pela TR. Comum para imóveis acima do teto do SFH.',
  'sfh-pre': 'Juros regulados e parcela sem correção (prefixada).',
  'mercado-pre': 'Taxa livre e prefixada: a parcela não tem correção, mas a taxa costuma ser maior.',
  'sfh-ipca': 'Juros regulados menores, mas o saldo é corrigido pela inflação (IPCA): a parcela pode subir.',
  'mercado-ipca': 'Taxa livre com saldo corrigido pelo IPCA.'
};

export function explicaModalidade(id: string) {
  return EXPLICA_MODALIDADE[id] ?? '';
}

export function montarSemanas(registros: RegistroSemana[]): Semana[] {
  const semanas: Semana[] = [];
  for (const r of registros) {
    try {
      const d = JSON.parse(r.dados);
      if (!d || typeof d !== 'object') continue;
      semanas.push({
        referencia: String(d.referencia ?? r.referencia),
        geradoEm: String(d.geradoEm ?? ''),
        resumo: String(r.resumo ?? '').trim(),
        indicadores: Array.isArray(d.indicadores) ? d.indicadores : [],
        taxas: {
          mes: String(d.taxas?.mes ?? ''),
          mesNome: String(d.taxas?.mesNome ?? ''),
          mesAnterior: d.taxas?.mesAnterior ?? null,
          mesAnteriorNome: String(d.taxas?.mesAnteriorNome ?? ''),
          modalidades: Array.isArray(d.taxas?.modalidades) ? d.taxas.modalidades : []
        },
        fontes: Array.isArray(d.fontes) ? d.fontes : []
      });
    } catch {
      /* linha com JSON quebrado: ignora */
    }
  }
  return semanas.sort((a, b) => b.referencia.localeCompare(a.referencia));
}

export function dataBR(iso: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? '');
  return m ? `${m[3]}/${m[2]}/${m[1]}` : iso;
}

export function numBR(v: number | null | undefined, casas = 2) {
  if (v == null || !Number.isFinite(v)) return '—';
  return v.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });
}

// Exemplo para o modo demonstração (sem n8n configurado).
export function semanasDemo(): Semana[] {
  const bancos = (lista: [string, number, number | null, boolean][]) =>
    lista.map(([banco, aoAno, anterior, principal]) => ({ banco, aoAno, aoMes: Math.round((Math.pow(1 + aoAno / 100, 1 / 12) - 1) * 10000) / 100, anterior, principal }));
  const base = (ref: string, selic: number, tr: number, resumo: string): Semana => ({
    referencia: ref,
    geradoEm: `${ref}T10:40:00.000Z`,
    resumo,
    indicadores: [
      { id: 'selic', nome: 'Selic (meta)', unidade: '% ao ano', valor: selic, data: ref, explica: 'Taxa básica de juros.' },
      { id: 'tr', nome: 'TR', unidade: '% ao mês', valor: tr, data: '2026-12-01', explica: 'Corrige o saldo nos financiamentos + TR.' },
      { id: 'ipca12', nome: 'IPCA (12 meses)', unidade: '% em 12 meses', valor: 4.82, data: '2026-11-01', explica: 'Inflação oficial.' },
      { id: 'poupanca', nome: 'Poupança', unidade: '% ao mês', valor: 0.6109, data: ref, explica: 'Rendimento da poupança.' }
    ],
    taxas: {
      mes: '2026-10',
      mesNome: 'outubro/2026',
      mesAnterior: '2026-09',
      mesAnteriorNome: 'setembro/2026',
      modalidades: [
        {
          id: 'sfh-tr',
          nome: 'SFH (juros regulados) + TR',
          destaque: true,
          bancos: bancos([
            ['Caixa', 7.87, 7.98, true],
            ['Inter', 9.09, 9.2, true],
            ['Sicoob', 9.89, 9.8, true],
            ['Banco do Brasil', 10.56, 10.6, true],
            ['Sicredi', 10.64, 10.7, true],
            ['Bradesco', 11.78, 11.7, true],
            ['Santander', 11.86, 11.9, true],
            ['Itaú', 11.86, 11.8, true]
          ])
        },
        {
          id: 'mercado-tr',
          nome: 'Taxa de mercado + TR',
          destaque: true,
          bancos: bancos([
            ['Sicoob', 10.93, 10.9, true],
            ['Caixa', 11.97, 12.1, true],
            ['Itaú', 12.22, 12.3, true],
            ['Sicredi', 12.23, 12.2, true],
            ['Bradesco', 12.27, 12.3, true],
            ['Santander', 12.32, 12.4, true],
            ['Inter', 12.97, 13.0, true],
            ['Banco do Brasil', 14.42, 14.4, true]
          ])
        }
      ]
    },
    fontes: ['Banco Central do Brasil (exemplo)']
  });
  return [
    base(
      '2026-12-14',
      13.75,
      0.1705,
      '- Exemplo de resumo: a Selic seguiu em 13,75% e a TR subiu para 0,17% ao mês.\n- No SFH + TR, a Caixa segue com a menor taxa entre os grandes bancos.\n- A taxa final de cada cliente depende da análise de crédito.'
    ),
    base('2026-12-07', 13.75, 0.1196, '')
  ];
}
