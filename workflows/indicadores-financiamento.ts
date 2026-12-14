import { workflow, node, trigger, languageModel, newCredential, expr } from '@n8n/workflow-sdk';

// Indicadores de financiamento: toda segunda às 07:40 (e pelo botão do portal) busca no Banco Central
// Selic, TR, IPCA, poupança e as taxas de financiamento imobiliário de cada banco, escreve um resumo
// e grava na tabela "Indicadores Financiamento", lida pela aba Regras > Financiamento do portal.

const HIST = { __rl: true, mode: 'id', value: '7RglgU6rxu6Y1AkC', cachedResultName: 'Indicadores Financiamento' };

const semanal = trigger({
  type: 'n8n-nodes-base.scheduleTrigger',
  version: 1.4,
  config: {
    name: 'Toda segunda 07:40',
    parameters: { rule: { interval: [{ field: 'weeks', weeksInterval: 1, triggerAtDay: [1], triggerAtHour: 7, triggerAtMinute: 40 }] } }
  }
});

const pedidoPortal = trigger({
  type: 'n8n-nodes-base.webhook',
  version: 2.2,
  config: {
    name: 'Atualizar agora (portal)',
    parameters: {
      httpMethod: 'POST',
      path: 'portal-equipe/financiamento-atualizar',
      authentication: 'headerAuth',
      responseMode: 'lastNode',
      responseData: 'firstEntryJson',
      options: {}
    },
    credentials: { httpHeaderAuth: newCredential('Portal Equipe API') }
  }
});

const taxas = node({
  type: 'n8n-nodes-base.httpRequest',
  version: 4.2,
  config: {
    name: 'Taxas dos bancos',
    executeOnce: true,
    retryOnFail: true,
    maxTries: 3,
    waitBetweenTries: 5000,
    parameters: {
      method: 'GET',
      url: "https://olinda.bcb.gov.br/olinda/servico/taxaJuros/versao/v2/odata/TaxasJurosMensalPorMes?$format=json&$top=600&$orderby=anoMes%20desc&$filter=startswith(Modalidade,'Financiamento%20imobili')",
      options: {}
    }
  }
});

const selic = node({
  type: 'n8n-nodes-base.httpRequest',
  version: 4.2,
  config: {
    name: 'Selic',
    executeOnce: true,
    retryOnFail: true,
    maxTries: 3,
    waitBetweenTries: 5000,
    parameters: { method: 'GET', url: 'https://api.bcb.gov.br/dados/serie/bcdata.sgs.432/dados/ultimos/10?formato=json', options: {} }
  }
});

const tr = node({
  type: 'n8n-nodes-base.httpRequest',
  version: 4.2,
  config: {
    name: 'TR',
    executeOnce: true,
    retryOnFail: true,
    maxTries: 3,
    waitBetweenTries: 5000,
    parameters: { method: 'GET', url: 'https://api.bcb.gov.br/dados/serie/bcdata.sgs.7811/dados/ultimos/3?formato=json', options: {} }
  }
});

const ipca = node({
  type: 'n8n-nodes-base.httpRequest',
  version: 4.2,
  config: {
    name: 'IPCA 12 meses',
    executeOnce: true,
    retryOnFail: true,
    maxTries: 3,
    waitBetweenTries: 5000,
    parameters: { method: 'GET', url: 'https://api.bcb.gov.br/dados/serie/bcdata.sgs.13522/dados/ultimos/3?formato=json', options: {} }
  }
});

const poupanca = node({
  type: 'n8n-nodes-base.httpRequest',
  version: 4.2,
  config: {
    name: 'Poupança',
    executeOnce: true,
    retryOnFail: true,
    maxTries: 3,
    waitBetweenTries: 5000,
    parameters: { method: 'GET', url: 'https://api.bcb.gov.br/dados/serie/bcdata.sgs.195/dados/ultimos/10?formato=json', options: {} }
  }
});

const historico = node({
  type: 'n8n-nodes-base.dataTable',
  version: 1.1,
  config: {
    name: 'Histórico',
    executeOnce: true,
    alwaysOutputData: true,
    parameters: { resource: 'row', operation: 'get', dataTableId: HIST, returnAll: true }
  }
});

const montar = node({
  type: 'n8n-nodes-base.code',
  version: 2,
  config: {
    name: 'Montar dados',
    parameters: { mode: 'runOnceForAllItems', language: 'javaScript', jsCode: "// Junta as respostas do Banco Central num pacote s\u00f3 (dados da semana).\nconst hoje = $now.setZone('America/Sao_Paulo').toFormat('yyyy-MM-dd');\nconst num = (v) => { const n = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : null; };\nconst iso = (s) => { const [d, m, y] = String(s).split('/'); return `${y}-${m}-${d}`; };\n\nfunction serie(nome) {\n  let itens = [];\n  try { itens = $(nome).all().map((i) => i.json); } catch (e) { itens = []; }\n  return itens\n    .filter((x) => x && x.data && x.valor != null)\n    .map((x) => ({ data: iso(x.data), valor: num(x.valor) }))\n    .filter((x) => x.valor != null)\n    .sort((a, b) => a.data.localeCompare(b.data));\n}\nfunction atual(s) {\n  const ate = s.filter((x) => x.data <= hoje);\n  return ate.length ? ate[ate.length - 1] : s[s.length - 1] || null;\n}\n\nconst indicadores = [];\nconst add = (id, nome, unidade, ponto, explica) => {\n  if (ponto) indicadores.push({ id, nome, unidade, valor: ponto.valor, data: ponto.data, explica });\n};\n// A s\u00e9rie da Selic meta j\u00e1 lista os dias at\u00e9 a pr\u00f3xima reuni\u00e3o do Copom: o valor \u00e9 o vigente hoje.\nconst selic = atual(serie('Selic'));\nadd('selic', 'Selic (meta)', '% ao ano', selic && { valor: selic.valor, data: hoje }, 'Taxa b\u00e1sica de juros. Quando sobe, os bancos tendem a subir as taxas de financiamento.');\nadd('tr', 'TR', '% ao m\u00eas', atual(serie('TR')), 'Corrige o saldo devedor nos financiamentos \"+ TR\" (a maioria dos contratos SBPE e SFH).');\nadd('ipca12', 'IPCA (12 meses)', '% em 12 meses', atual(serie('IPCA 12 meses')), 'Infla\u00e7\u00e3o oficial. Corrige o saldo nos financiamentos \"+ IPCA\".');\nadd('poupanca', 'Poupan\u00e7a', '% ao m\u00eas', atual(serie('Poupan\u00e7a')), 'Rendimento da poupan\u00e7a, que \u00e9 a principal fonte de dinheiro do cr\u00e9dito imobili\u00e1rio (SBPE).');\n\n// Taxas por banco (Banco Central, m\u00e9dia do m\u00eas)\nconst BANCOS = {\n  '00360305': 'Caixa', '60701190': 'Ita\u00fa', '60746948': 'Bradesco', '90400888': 'Santander', '00000000': 'Banco do Brasil',\n  '00416968': 'Inter', '01181521': 'Sicredi', '02038232': 'Sicoob', '00655522': 'Poupex', '00000208': 'BRB',\n  '92702067': 'Banrisul', '28127603': 'Banestes', '04913711': 'Banpar\u00e1', '13009717': 'Banese', '33264668': 'XP'\n};\nconst PRINCIPAIS = ['Caixa', 'Ita\u00fa', 'Bradesco', 'Santander', 'Banco do Brasil', 'Inter', 'Sicredi', 'Sicoob'];\nconst titulo = (s) => String(s).toLowerCase().replace(/\\b(s\\.?a\\.?|s\\/a)\\b\\.?/g, '').replace(/\\bbco\\b/g, 'banco').replace(/\\s+/g, ' ').trim().replace(/(^|\\s)\\S/g, (c) => c.toUpperCase());\nconst nomeBanco = (l) => BANCOS[l.cnpj8] || titulo(l.InstituicaoFinanceira);\n\nconst MODALIDADES = [\n  { id: 'sfh-tr', busca: 'taxas reguladas - P\u00f3s-fixado referenciado em TR', nome: 'SFH (juros regulados) + TR', destaque: true },\n  { id: 'mercado-tr', busca: 'taxas de mercado - P\u00f3s-fixado referenciado em TR', nome: 'Taxa de mercado + TR', destaque: true },\n  { id: 'sfh-pre', busca: 'taxas reguladas - Prefixado', nome: 'SFH prefixado' },\n  { id: 'mercado-pre', busca: 'taxas de mercado - Prefixado', nome: 'Mercado prefixado' },\n  { id: 'sfh-ipca', busca: 'taxas reguladas - P\u00f3s-fixado referenciado em IPCA', nome: 'SFH + IPCA' },\n  { id: 'mercado-ipca', busca: 'taxas de mercado - P\u00f3s-fixado referenciado em IPCA', nome: 'Mercado + IPCA' }\n];\n\nlet linhas = [];\ntry { linhas = $('Taxas dos bancos').first().json.value || []; } catch (e) { linhas = []; }\nlinhas = linhas.filter((l) => num(l.TaxaJurosAoAno) > 0);\nconst porMes = {};\nfor (const l of linhas) porMes[l.anoMes] = (porMes[l.anoMes] || 0) + 1;\nconst meses = Object.keys(porMes).sort().reverse();\n// O m\u00eas mais recente \u00e0s vezes ainda est\u00e1 incompleto: usa-o s\u00f3 se j\u00e1 tiver pelo menos 70% dos bancos do m\u00eas anterior.\nlet mes = meses[0];\nif (meses[1] && porMes[meses[0]] < 0.7 * porMes[meses[1]]) mes = meses[1];\nconst mesAnterior = meses[meses.indexOf(mes) + 1] || null;\nconst NOMES_MES = ['janeiro', 'fevereiro', 'mar\u00e7o', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];\nconst nomeMes = (am) => (am ? `${NOMES_MES[Number(am.slice(5, 7)) - 1]}/${am.slice(0, 4)}` : '');\n\nconst modalidades = MODALIDADES.map((m) => {\n  const doMes = (am) => linhas.filter((l) => l.anoMes === am && String(l.Modalidade).includes(m.busca));\n  const antes = {};\n  for (const l of doMes(mesAnterior)) antes[nomeBanco(l)] = num(l.TaxaJurosAoAno);\n  const bancos = doMes(mes)\n    .map((l) => {\n      const banco = nomeBanco(l);\n      return { banco, aoMes: num(l.TaxaJurosAoMes), aoAno: num(l.TaxaJurosAoAno), anterior: antes[banco] ?? null, principal: PRINCIPAIS.includes(banco) };\n    })\n    .sort((a, b) => a.aoAno - b.aoAno);\n  return { id: m.id, nome: m.nome, destaque: !!m.destaque, bancos };\n}).filter((m) => m.bancos.length);\n\nconst dados = {\n  versao: 1,\n  referencia: hoje,\n  geradoEm: $now.toISO(),\n  indicadores,\n  taxas: { mes, mesNome: nomeMes(mes), mesAnterior, mesAnteriorNome: nomeMes(mesAnterior), modalidades },\n  fontes: ['Banco Central do Brasil: s\u00e9ries SGS 432, 7811, 13522 e 195', 'Banco Central do Brasil: taxas de juros por institui\u00e7\u00e3o financeira (m\u00e9dia mensal)']\n};\n\n// Semana anterior, para o resumo comparar\nlet anterior = null;\ntry {\n  const linhasHist = $('Hist\u00f3rico').all().map((i) => i.json).filter((r) => r && r.referencia && r.referencia < hoje);\n  linhasHist.sort((a, b) => String(b.referencia).localeCompare(String(a.referencia)));\n  if (linhasHist[0]) anterior = JSON.parse(linhasHist[0].dados);\n} catch (e) { anterior = null; }\n\nconst enxuto = (d) => d && ({\n  referencia: d.referencia,\n  indicadores: (d.indicadores || []).map((i) => `${i.nome}: ${i.valor} ${i.unidade} (${i.data})`),\n  taxas: (d.taxas?.modalidades || []).filter((m) => m.destaque).map((m) => ({\n    modalidade: m.nome,\n    mes: d.taxas.mesNome,\n    bancos: m.bancos.filter((b) => b.principal).map((b) => `${b.banco}: ${b.aoAno}% a.a.` + (b.anterior != null ? ` (m\u00eas anterior ${b.anterior}%)` : ''))\n  }))\n});\n\nif (!indicadores.length && !modalidades.length) throw new Error('O Banco Central n\u00e3o devolveu dados. Tente de novo mais tarde.');\n\nreturn [{ json: { referencia: hoje, dados: JSON.stringify(dados), atual: JSON.stringify(enxuto(dados)), anterior: anterior ? JSON.stringify(enxuto(anterior)) : 'N\u00e3o h\u00e1 semana anterior salva (primeira execu\u00e7\u00e3o).' } }];\n" }
  }
});

const modelo = languageModel({
  type: '@n8n/n8n-nodes-langchain.lmChatOpenAi',
  version: 1.3,
  config: {
    name: 'Modelo OpenAI',
    parameters: { model: { __rl: true, mode: 'list', value: 'gpt-6.1-terra' }, builtInTools: {}, options: {} }
  }
});

const resumo = node({
  type: '@n8n/n8n-nodes-langchain.chainLlm',
  version: 1.9,
  config: {
    name: 'Escrever resumo',
    onError: 'continueRegularOutput',
    parameters: { promptType: 'define', text: expr("Voc\u00ea ajuda a equipe de Financiamento da Essense Im\u00f3veis (Suzano/SP). Com os dados oficiais abaixo (Banco Central), escreva o resumo da semana para os corretores.\n\nRegras:\n- No m\u00e1ximo 5 t\u00f3picos, cada um come\u00e7ando com \"- \" e com at\u00e9 2 linhas.\n- Diga o que mudou em rela\u00e7\u00e3o \u00e0 semana anterior (Selic, TR, IPCA, poupan\u00e7a) e nas taxas dos bancos em rela\u00e7\u00e3o ao m\u00eas anterior. Se nada mudou, diga isso.\n- Cite os bancos com as menores taxas no SFH + TR e o que isso significa na pr\u00e1tica para o cliente.\n- Use s\u00f3 os n\u00fameros fornecidos. N\u00e3o invente nada. Sem t\u00edtulos, sem negrito, sem links.\n- O \u00faltimo t\u00f3pico lembra que a taxa final de cada cliente depende da an\u00e1lise de cr\u00e9dito e do relacionamento com o banco.\n\nDados desta semana:\n{{ $json.atual }}\n\nSemana anterior:\n{{ $json.anterior }}") },
    subnodes: { model: modelo }
  }
});

const salvar = node({
  type: 'n8n-nodes-base.dataTable',
  version: 1.1,
  config: {
    name: 'Salvar semana',
    parameters: {
      resource: 'row',
      operation: 'upsert',
      dataTableId: HIST,
      matchType: 'allConditions',
      filters: { conditions: [{ keyName: 'referencia', condition: 'eq', keyValue: expr("{{ $('Montar dados').first().json.referencia }}") }] },
      columns: {
        mappingMode: 'defineBelow',
        value: {
          referencia: expr("{{ $('Montar dados').first().json.referencia }}"),
          dados: expr("{{ $('Montar dados').first().json.dados }}"),
          resumo: expr("{{ $json.text ?? '' }}")
        },
        matchingColumns: [],
        schema: [
          { id: 'referencia', displayName: 'referencia', required: false, defaultMatch: false, display: true, type: 'string', canBeUsedToMatch: true },
          { id: 'dados', displayName: 'dados', required: false, defaultMatch: false, display: true, type: 'string', canBeUsedToMatch: true },
          { id: 'resumo', displayName: 'resumo', required: false, defaultMatch: false, display: true, type: 'string', canBeUsedToMatch: true }
        ]
      },
      options: {}
    }
  }
});

// No n8n: id zqToXFLlXJnU4JNN, fuso America/Sao_Paulo, modelo pelos créditos de IA do n8n.
export default workflow('indicadores-financiamento', 'Indicadores de Financiamento (semanal)')
  .add(semanal)
  .to(taxas)
  .to(selic)
  .to(tr)
  .to(ipca)
  .to(poupanca)
  .to(historico)
  .to(montar)
  .to(resumo)
  .to(salvar)
  .add(pedidoPortal)
  .to(taxas);
