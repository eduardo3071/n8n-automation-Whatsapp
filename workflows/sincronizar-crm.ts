import { workflow, node, trigger, newCredential, expr } from '@n8n/workflow-sdk';

// Sincronização WhatsApp/Portal -> CRM (Kenlo-Imob-Essense), a cada 15 minutos.
// Lê no Supabase do n8n as conversas e os pedidos dos últimos 3 dias e manda tudo, num lote,
// para POST /api/leads do CRM. O CRM não duplica (fonte + id_externo): só registra o que é novo
// e as mudanças de status feitas no Portal da Equipe (que também concluem a tarefa na agenda do CRM).
// Os leads do site vão direto do site para o CRM (CRM_LEADS_URL + LEADS_API_TOKEN na Vercel do site).

const CRED_SUPABASE = { supabaseApi: { id: 'yogbsyqHWH75cAeU', name: 'Supabase account' } };

const aCada15 = trigger({
  type: 'n8n-nodes-base.scheduleTrigger',
  version: 1.4,
  config: { name: 'A cada 15 minutos', parameters: { rule: { interval: [{ field: 'minutes', minutesInterval: 15 }] } } }
});

const config = node({
  type: 'n8n-nodes-base.set',
  version: 3.4,
  config: {
    name: 'Configuração',
    parameters: {
      mode: 'manual',
      assignments: {
        assignments: [
          { id: 'crm', name: 'crm_url', type: 'string', value: 'https://COLOQUE-O-ENDERECO-DO-CRM.vercel.app' },
          { id: 'dias', name: 'dias', type: 'number', value: 3 }
        ]
      },
      options: {}
    }
  }
});

const conversas = node({
  type: 'n8n-nodes-base.httpRequest',
  version: 4.2,
  config: {
    name: 'Conversas recentes',
    executeOnce: true,
    alwaysOutputData: true,
    retryOnFail: true,
    maxTries: 3,
    waitBetweenTries: 3000,
    parameters: {
      method: 'GET',
      url: expr("https://pimqhzjzrjbroksqxtwz.supabase.co/rest/v1/conversas?select=telefone,nome,setor,ultimo_contato&ultimo_contato=gte.{{ $now.minus({ days: $('Configuração').first().json.dias }).toISO() }}&order=ultimo_contato"),
      authentication: 'predefinedCredentialType',
      nodeCredentialType: 'supabaseApi',
      options: {}
    },
    credentials: CRED_SUPABASE
  }
});

const pedidos = node({
  type: 'n8n-nodes-base.httpRequest',
  version: 4.2,
  config: {
    name: 'Pedidos recentes',
    executeOnce: true,
    alwaysOutputData: true,
    retryOnFail: true,
    maxTries: 3,
    waitBetweenTries: 3000,
    parameters: {
      method: 'GET',
      url: expr("https://pimqhzjzrjbroksqxtwz.supabase.co/rest/v1/pedidos?select=id,telefone,nome,cpf,assunto,resumo,status,responsavel,observacao,created_at,updated_at&updated_at=gte.{{ $now.minus({ days: $('Configuração').first().json.dias }).toISO() }}&order=created_at"),
      authentication: 'predefinedCredentialType',
      nodeCredentialType: 'supabaseApi',
      options: {}
    },
    credentials: CRED_SUPABASE
  }
});

const montar = node({
  type: 'n8n-nodes-base.code',
  version: 2,
  config: {
    name: 'Montar lote para o CRM',
    parameters: {
      mode: 'runOnceForAllItems',
      language: 'javaScript',
      jsCode: "// Conversas viram contatos (sem negócio/tarefa); pedidos viram histórico + tarefa e, se for\n// compra/locação/financiamento, um negócio no funil. O status do Portal acompanha junto.\nconst SETOR = { locacao: 'Locação', vendas: 'Vendas', financiamento: 'Financiamento', atendimento: 'Atendimento' };\nconst ler = (n) => { try { return $(n).all().map((i) => i.json).filter((j) => j && j.telefone); } catch (e) { return []; } };\nconst itens = [];\nfor (const c of ler('Conversas recentes')) {\n  itens.push({ fonte: 'whatsapp', id_externo: 'conversa:' + c.telefone, origem: 'WhatsApp', nome: c.nome || 'Contato do WhatsApp',\n    telefone: c.telefone, criar_negocio: false, criar_tarefa: false,\n    mensagem: 'Conversou com o assistente do WhatsApp' + (SETOR[c.setor] ? ' (setor ' + SETOR[c.setor] + ')' : '') + '.' });\n}\nfor (const p of ler('Pedidos recentes')) {\n  itens.push({ fonte: 'whatsapp', id_externo: 'pedido:' + p.id, origem: 'WhatsApp', nome: p.nome || 'Contato do WhatsApp',\n    telefone: p.telefone, cpf: p.cpf || undefined, assunto: p.assunto || 'outro', mensagem: p.resumo || undefined,\n    status: p.status || 'aberto', responsavel: p.responsavel || undefined, observacao: p.observacao || undefined });\n}\nconst lotes = [];\nfor (let i = 0; i < itens.length; i += 150) lotes.push({ json: { itens: itens.slice(i, i + 150) } });\nreturn lotes;"
    }
  }
});

const enviar = node({
  type: 'n8n-nodes-base.httpRequest',
  version: 4.2,
  config: {
    name: 'Enviar ao CRM',
    retryOnFail: true,
    maxTries: 3,
    waitBetweenTries: 5000,
    parameters: {
      method: 'POST',
      url: expr("{{ $('Configuração').first().json.crm_url.replace(/\\/$/, '') }}/api/leads"),
      authentication: 'genericCredentialType',
      genericAuthType: 'httpHeaderAuth',
      sendBody: true,
      contentType: 'json',
      specifyBody: 'json',
      jsonBody: expr('{{ JSON.stringify({ itens: $json.itens }) }}'),
      options: { timeout: 120000 }
    },
    credentials: { httpHeaderAuth: newCredential('CRM Essense (token)') }
  }
});

export default workflow('sincronizar-crm', 'Sincronizar WhatsApp e Portal com o CRM')
  .add(aCada15)
  .to(config)
  .to(conversas)
  .to(pedidos)
  .to(montar)
  .to(enviar);
