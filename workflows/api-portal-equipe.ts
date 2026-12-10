import { workflow, node, trigger, newCredential, expr } from '@n8n/workflow-sdk';

// API usada pelo Portal da Equipe (site na Vercel).
// Protegida por Header Auth: o site manda o cabeçalho com o token guardado na Vercel.

const TABLE = { __rl: true, mode: 'id', value: 'fhoikGphNXmBqJXl', cachedResultName: 'Atendimentos Locacao' } as const;
// Aba "Organização" do portal: uma linha por seção (secao, conteudo em JSON, editadoPor).
const ORG = { __rl: true, mode: 'id', value: 'Zp9iXXJZnL14pvxF', cachedResultName: 'Organizacao Portal' } as const;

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

export default workflow('api-portal-equipe', 'API Portal da Equipe Essense')
  .add(listarPedidos)
  .to(lerTabela)
  .add(atualizarPedido)
  .to(gravarTabela)
  .add(listarOrganizacao)
  .to(lerOrganizacao)
  .add(salvarOrganizacao)
  .to(gravarOrganizacao);
