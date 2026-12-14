import { workflow, node, trigger, newCredential, expr } from '@n8n/workflow-sdk';

// API usada pelo Portal da Equipe (site na Vercel).
// Protegida por Header Auth: o site manda o cabeçalho com o token guardado na Vercel.

const TABLE = { __rl: true, mode: 'id', value: 'fhoikGphNXmBqJXl', cachedResultName: 'Atendimentos Locacao' } as const;
// Aba "Organização" do portal: uma linha por seção (secao, conteudo em JSON, editadoPor).
const ORG = { __rl: true, mode: 'id', value: 'Zp9iXXJZnL14pvxF', cachedResultName: 'Organizacao Portal' } as const;
// Aba "Mensagens" do portal: textos de boas-vindas do WhatsApp (setor, mensagem1, mensagem2, editadoPor).
const MSG = { __rl: true, mode: 'id', value: 'CO0pKhVYSQudPPCR', cachedResultName: 'Mensagens WhatsApp' } as const;
// Painel de Financiamento: uma linha por semana (referencia, dados em JSON, resumo). Preenchida pelo workflow semanal.
const FIN = { __rl: true, mode: 'id', value: '7RglgU6rxu6Y1AkC', cachedResultName: 'Indicadores Financiamento' } as const;

function webhook(name: string, httpMethod: string, path: string, responseData: string) {
  return trigger({
    type: 'n8n-nodes-base.webhook',
    version: 2.2,
    config: {
      name,
      parameters: { httpMethod, path, authentication: 'headerAuth', responseMode: 'lastNode', responseData },
      credentials: { httpHeaderAuth: newCredential('Portal Equipe API') }
    }
  });
}

const listarPedidos = trigger({
  type: 'n8n-nodes-base.webhook',
  version: 2.2,
  config: {
    name: 'GET pedidos',
    parameters: {
      httpMethod: 'GET',
      path: 'portal-equipe/pedidos',
      authentication: 'headerAuth',
      responseMode: 'lastNode',
      responseData: 'allEntries'
    },
    credentials: { httpHeaderAuth: newCredential('Portal Equipe API') }
  }
});

const lerTabela = node({
  type: 'n8n-nodes-base.dataTable',
  version: 1.1,
  config: {
    name: 'Ler atendimentos',
    alwaysOutputData: true,
    parameters: {
      resource: 'row',
      operation: 'get',
      dataTableId: TABLE,
      returnAll: true,
      orderBy: true,
      orderByColumn: 'createdAt',
      orderByDirection: 'DESC'
    }
  }
});

const atualizarPedido = trigger({
  type: 'n8n-nodes-base.webhook',
  version: 2.2,
  config: {
    name: 'POST atualizar',
    parameters: {
      httpMethod: 'POST',
      path: 'portal-equipe/atualizar',
      authentication: 'headerAuth',
      responseMode: 'lastNode',
      responseData: 'firstEntryJson'
    },
    credentials: { httpHeaderAuth: newCredential('Portal Equipe API') }
  }
});

const gravarTabela = node({
  type: 'n8n-nodes-base.dataTable',
  version: 1.1,
  config: {
    name: 'Atualizar atendimento',
    parameters: {
      resource: 'row',
      operation: 'update',
      dataTableId: TABLE,
      matchType: 'allConditions',
      filters: {
        conditions: [{ keyName: 'id', condition: 'eq', keyValue: expr('{{ $json.body.id }}') }]
      },
      columns: {
        mappingMode: 'defineBelow',
        value: {
          status: expr('{{ $json.body.status }}'),
          responsavel: expr("{{ $json.body.responsavel ?? '' }}"),
          observacao: expr("{{ $json.body.observacao ?? '' }}")
        },
        matchingColumns: [],
        schema: [
          { id: 'status', displayName: 'status', required: false, defaultMatch: false, display: true, type: 'string', canBeUsedToMatch: true },
          { id: 'responsavel', displayName: 'responsavel', required: false, defaultMatch: false, display: true, type: 'string', canBeUsedToMatch: true },
          { id: 'observacao', displayName: 'observacao', required: false, defaultMatch: false, display: true, type: 'string', canBeUsedToMatch: true }
        ]
      }
    }
  }
});

const listarOrganizacao = trigger({
  type: 'n8n-nodes-base.webhook',
  version: 2.2,
  config: {
    name: 'GET organizacao',
    parameters: {
      httpMethod: 'GET',
      path: 'portal-equipe/organizacao',
      authentication: 'headerAuth',
      responseMode: 'lastNode',
      responseData: 'allEntries'
    },
    credentials: { httpHeaderAuth: newCredential('Portal Equipe API') }
  }
});

const lerOrganizacao = node({
  type: 'n8n-nodes-base.dataTable',
  version: 1.1,
  config: {
    name: 'Ler organizacao',
    alwaysOutputData: true,
    parameters: { resource: 'row', operation: 'get', dataTableId: ORG, returnAll: true }
  }
});

const salvarOrganizacao = trigger({
  type: 'n8n-nodes-base.webhook',
  version: 2.2,
  config: {
    name: 'POST organizacao',
    parameters: {
      httpMethod: 'POST',
      path: 'portal-equipe/organizacao-salvar',
      authentication: 'headerAuth',
      responseMode: 'lastNode',
      responseData: 'firstEntryJson'
    },
    credentials: { httpHeaderAuth: newCredential('Portal Equipe API') }
  }
});

const gravarOrganizacao = node({
  type: 'n8n-nodes-base.dataTable',
  version: 1.1,
  config: {
    name: 'Salvar organizacao',
    parameters: {
      resource: 'row',
      operation: 'upsert',
      dataTableId: ORG,
      matchType: 'allConditions',
      filters: {
        conditions: [{ keyName: 'secao', condition: 'eq', keyValue: expr('{{ $json.body.secao }}') }]
      },
      columns: {
        mappingMode: 'defineBelow',
        value: {
          secao: expr('{{ $json.body.secao }}'),
          conteudo: expr('{{ $json.body.conteudo }}'),
          editadoPor: expr("{{ $json.body.editadoPor ?? '' }}")
        },
        matchingColumns: [],
        schema: [
          { id: 'secao', displayName: 'secao', required: false, defaultMatch: false, display: true, type: 'string', canBeUsedToMatch: true },
          { id: 'conteudo', displayName: 'conteudo', required: false, defaultMatch: false, display: true, type: 'string', canBeUsedToMatch: true },
          { id: 'editadoPor', displayName: 'editadoPor', required: false, defaultMatch: false, display: true, type: 'string', canBeUsedToMatch: true }
        ]
      }
    }
  }
});

const listarMensagens = webhook('GET mensagens', 'GET', 'portal-equipe/mensagens', 'allEntries');

const lerMensagens = node({
  type: 'n8n-nodes-base.dataTable',
  version: 1.1,
  config: {
    name: 'Ler mensagens',
    alwaysOutputData: true,
    parameters: { resource: 'row', operation: 'get', dataTableId: MSG, returnAll: true }
  }
});

const salvarMensagens = webhook('POST mensagens', 'POST', 'portal-equipe/mensagens-salvar', 'firstEntryJson');

const gravarMensagens = node({
  type: 'n8n-nodes-base.dataTable',
  version: 1.1,
  config: {
    name: 'Salvar mensagens',
    parameters: {
      resource: 'row',
      operation: 'upsert',
      dataTableId: MSG,
      matchType: 'allConditions',
      filters: {
        conditions: [{ keyName: 'setor', condition: 'eq', keyValue: expr('{{ $json.body.setor }}') }]
      },
      columns: {
        mappingMode: 'defineBelow',
        value: {
          setor: expr('{{ $json.body.setor }}'),
          mensagem1: expr('{{ $json.body.mensagem1 }}'),
          mensagem2: expr("{{ $json.body.mensagem2 ?? '' }}"),
          editadoPor: expr("{{ $json.body.editadoPor ?? '' }}")
        },
        matchingColumns: [],
        schema: ['setor', 'mensagem1', 'mensagem2', 'editadoPor'].map((id) => ({
          id, displayName: id, required: false, defaultMatch: false, display: true, type: 'string', canBeUsedToMatch: true
        }))
      }
    }
  }
});

const listarFinanciamento = webhook('GET financiamento', 'GET', 'portal-equipe/financiamento', 'allEntries');

const lerFinanciamento = node({
  type: 'n8n-nodes-base.dataTable',
  version: 1.1,
  config: {
    name: 'Ler indicadores',
    alwaysOutputData: true,
    parameters: { resource: 'row', operation: 'get', dataTableId: FIN, returnAll: true }
  }
});

export default workflow('api-portal-equipe', 'API Portal da Equipe Essense')
  .add(listarPedidos)
  .to(lerTabela)
  .add(atualizarPedido)
  .to(gravarTabela)
  .add(listarOrganizacao)
  .to(lerOrganizacao)
  .add(salvarOrganizacao)
  .to(gravarOrganizacao)
  .add(listarMensagens)
  .to(lerMensagens)
  .add(salvarMensagens)
  .to(gravarMensagens)
  .add(listarFinanciamento)
  .to(lerFinanciamento);
