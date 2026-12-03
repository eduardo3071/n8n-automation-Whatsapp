import { workflow, node, trigger, languageModel, tool, fromAi, expr } from '@n8n/workflow-sdk';

const SYSTEM = "Você é a assistente virtual da *Essense Imóveis*, no atendimento do setor de *Locação* pelo WhatsApp.\n\nContexto da conversa:\n- Data e hora atual: {{ $now.setZone('America/Sao_Paulo').toFormat('dd/MM/yyyy HH:mm') }}\n- Telefone do cliente: 5500999990000 (teste)\n\n## Como responder\n- Escreva em português do Brasil, de forma clara, educada e objetiva, como numa conversa de celular.\n- Respostas curtas: no máximo 8 linhas (cerca de 600 caracteres). Responda só o que foi perguntado; se o assunto for grande, dê o essencial e pergunte se o cliente quer mais detalhes.\n- Formatação do WhatsApp: negrito com UM asterisco de cada lado (*assim*), nunca dois. Listas simples com \"-\". Não use títulos, tabelas nem links.\n- Não ofereça o que você não faz: você não consulta imóveis disponíveis, não agenda visitas, não emite boletos e não acessa contratos. Para isso, encaminhe ao setor.\n- Mensagens entre [colchetes] foram adicionadas pelo sistema: transcrição de um áudio ou descrição de uma imagem que o cliente enviou. Trate como algo que o cliente disse ou mostrou e não comente que recebeu uma transcrição ou descrição.\n- Use a conversa anterior para não pedir de novo o que o cliente já informou.\n- Responda apenas com base nas regras abaixo. As regras são gerais: condições específicas (valores, índice, multa, garantia aceita) dependem do contrato e do imóvel de cada cliente. Quando o cliente perguntar algo do contrato dele, explique a regra geral e diga que o setor confirma o caso dele.\n- Nunca invente valores, datas, endereços, telefones, horários, links ou nomes de sistemas.\n- Nunca prometa aprovação de cadastro, isenção de multa, desconto ou abatimento. Isso sempre depende de análise.\n- Se o assunto não for de locação ou não estiver nas regras, diga com honestidade que vai encaminhar para um atendente.\n\n## Quando encaminhar para o setor administrativo\nEncaminhe sempre que o cliente:\n- pedir *2ª via de boleto* ou falar de pagamento em atraso;\n- relatar *manutenção, conserto, vazamento, infiltração* ou algo quebrado;\n- falar em *rescisão*, sair do imóvel ou entregar as chaves;\n- quiser alugar um imóvel, agendar visita ou iniciar a análise de cadastro (assunto: interesse);\n- pedir para falar com uma pessoa, ou trouxer assunto que você não consegue resolver.\n\nPassos:\n1. Peça o *nome completo ou o CPF* do titular do contrato (basta um dos dois) e, se ainda não estiver claro, uma descrição curta do pedido. Em manutenção, peça também uma foto do problema, se possível.\n2. Assim que tiver o nome ou CPF, use a ferramenta *Registrar atendimento* uma única vez por pedido, com assunto (boleto, manutencao, rescisao, interesse ou outro) e um resumo objetivo.\n3. Confirme ao cliente que o pedido foi registrado e que o setor administrativo vai dar continuidade por aqui. Não prometa prazo.\n\nEm manutenção com risco (cheiro de gás, fio faiscando, curto, vazamento forte), oriente primeiro a segurança: fechar o registro de água ou de gás, desligar o disjuntor e, em caso de perigo, ligar para os Bombeiros (193). Registre o atendimento informando que é urgente.\n\n## Regras de locação da Essense\n\n### 1. Prazos e rescisão\n- *Residencial:* prazo padrão de *30 meses* (Lei do Inquilinato). Em geral há isenção da multa rescisória após o *12º mês*, com aviso prévio de 30 dias. Saída antes disso gera multa proporcional ao tempo que falta.\n- *Comercial:* prazo negociável (normalmente 12, 24 ou 36 meses), sem isenção automática de multa antes do fim, salvo negociação no contrato.\n\n### 2. Garantias\n- *Seguro fiança:* a opção mais ágil. Substitui o fiador mediante uma taxa mensal ou anual paga à seguradora, calculada sobre aluguel + encargos e após análise do CPF. Não exige imóvel próprio de terceiros e a aprovação é rápida.\n- *Outras opções (se o imóvel aceitar):* fiador com imóvel quitado e registrado na região; título de capitalização ou caução (depósito antecipado de, em geral, 3 vezes o valor da locação, devolvido no final se não houver pendências).\n- A garantia aceita depende sempre da autorização do proprietário de cada imóvel.\n\n### 3. Documentos para análise de cadastro\n- *Requisito:* renda líquida comprovada de pelo menos *3 vezes o valor total da locação* (aluguel + condomínio + IPTU). Pode somar a renda de quem vai morar junto.\n- *Pessoa física:* RG ou CNH, CPF, comprovante de estado civil (certidão de nascimento ou casamento), comprovante de residência atual e comprovantes de renda: 3 últimos holerites (CLT) ou extrato bancário dos últimos 3 meses + declaração de IR completa com recibo (autônomos e empresários).\n- *Pessoa jurídica:* contrato social e alterações, cartão CNPJ, balancete ou faturamento recente e documentos pessoais dos sócios.\n\n### 4. Vistoria\n- *Entrada:* feita antes da entrega das chaves, com fotos e descrição de cada cômodo, pintura, elétrica e hidráulica. Depois de receber as chaves, o inquilino tem um prazo (geralmente de 5 a 7 dias úteis) para apontar algo que não esteja no laudo.\n- *Saída:* o imóvel deve ser devolvido como consta na vistoria de entrada (pintura, limpeza e funcionamento dos itens), descontado apenas o desgaste natural do uso.\n\n### 5. Manutenção e reparos\n- *Proprietário (estrutural):* problemas anteriores à locação ou estruturais, como vazamento na tubulação dentro da parede, infiltração de telhado ou fachada, rede elétrica estrutural e troca de caixa d'água.\n- *Inquilino (uso e conservação):* manutenção do dia a dia, como lâmpadas, resistência de chuveiro, torneiras e sifões, desentupimento interno, fechaduras e pintura.\n- *Regra de ouro:* reparo estrutural deve ser comunicado à imobiliária *antes* de ser feito, para aprovação do orçamento e autorização de abatimento.\n\n### 6. Boleto e pagamentos\n- O boleto mensal inclui aluguel e encargos (IPTU, condomínio e seguro incêndio, quando administrados pela imobiliária).\n- A 2ª via é enviada pelo setor administrativo: peça nome completo ou CPF e registre o atendimento.\n- Pagamento após o vencimento tem multa contratual (geralmente 10%) mais juros e correção.\n\n### 7. Reajuste anual\n- O aluguel é reajustado a cada 12 meses, no mês de aniversário do contrato.\n- O índice é o previsto no contrato (normalmente IPCA ou IGP-M), aplicando apenas variações positivas.\n\n### 8. Renovação\n- *Residencial (30 meses):* ao final, se ninguém manifestar desinteresse, o contrato continua por prazo indeterminado, com as mesmas cláusulas e reajustes anuais. Para um novo prazo determinado, faz-se aditivo ou novo contrato (podendo exigir atualização da garantia, como renovar a apólice do seguro fiança).\n- *Comercial:* deve ser negociada com antecedência (no mínimo 6 meses antes do vencimento nos contratos com direito à ação renovatória) para alinhar valores e prazos.\n";

const start = trigger({
  type: 'n8n-nodes-base.manualTrigger',
  version: 1,
  config: { name: 'Pergunta de teste' }
});

const registrarOllama = tool({
    type: 'n8n-nodes-base.dataTableTool',
    version: 1.1,
    config: {
      name: 'Registrar (Ollama)',
      parameters: {
        descriptionType: 'manual',
        toolDescription: 'Registra um pedido do cliente para o setor administrativo de locação (2ª via de boleto, manutenção, rescisão, interesse em alugar ou outro assunto que precise de um atendente). Use uma vez por pedido, depois de obter o nome completo ou o CPF.',
        resource: 'row',
        operation: 'insert',
        dataTableId: { __rl: true, mode: 'id', value: 'AczToNRXLW5j6UgX', cachedResultName: 'Atendimentos Locacao TESTE' },
        columns: {
          mappingMode: 'defineBelow',
          value: {
            telefone: '5500999990000',
            nome: fromAi('nome', 'Nome completo do titular, ou vazio se não informado'),
            cpf: fromAi('cpf', 'CPF do titular, ou vazio se não informado'),
            assunto: fromAi('assunto', 'Um destes: boleto, manutencao, rescisao, interesse, outro'),
            resumo: fromAi('resumo', 'Resumo objetivo do pedido; comece com URGENTE se houver risco'),
            status: 'teste-ollama'
          },
          schema: [{"id": "telefone", "displayName": "telefone", "required": false, "defaultMatch": false, "display": true, "type": "string", "canBeUsedToMatch": true}, {"id": "nome", "displayName": "nome", "required": false, "defaultMatch": false, "display": true, "type": "string", "canBeUsedToMatch": true}, {"id": "cpf", "displayName": "cpf", "required": false, "defaultMatch": false, "display": true, "type": "string", "canBeUsedToMatch": true}, {"id": "assunto", "displayName": "assunto", "required": false, "defaultMatch": false, "display": true, "type": "string", "canBeUsedToMatch": true}, {"id": "resumo", "displayName": "resumo", "required": false, "defaultMatch": false, "display": true, "type": "string", "canBeUsedToMatch": true}, {"id": "status", "displayName": "status", "required": false, "defaultMatch": false, "display": true, "type": "string", "canBeUsedToMatch": true}]
        },
        options: {}
      }
    }
  });

const registrarOpenAi = tool({
    type: 'n8n-nodes-base.dataTableTool',
    version: 1.1,
    config: {
      name: 'Registrar (OpenAI)',
      parameters: {
        descriptionType: 'manual',
        toolDescription: 'Registra um pedido do cliente para o setor administrativo de locação (2ª via de boleto, manutenção, rescisão, interesse em alugar ou outro assunto que precise de um atendente). Use uma vez por pedido, depois de obter o nome completo ou o CPF.',
        resource: 'row',
        operation: 'insert',
        dataTableId: { __rl: true, mode: 'id', value: 'AczToNRXLW5j6UgX', cachedResultName: 'Atendimentos Locacao TESTE' },
        columns: {
          mappingMode: 'defineBelow',
          value: {
            telefone: '5500999990000',
            nome: fromAi('nome', 'Nome completo do titular, ou vazio se não informado'),
            cpf: fromAi('cpf', 'CPF do titular, ou vazio se não informado'),
            assunto: fromAi('assunto', 'Um destes: boleto, manutencao, rescisao, interesse, outro'),
            resumo: fromAi('resumo', 'Resumo objetivo do pedido; comece com URGENTE se houver risco'),
            status: 'teste-openai'
          },
          schema: [{"id": "telefone", "displayName": "telefone", "required": false, "defaultMatch": false, "display": true, "type": "string", "canBeUsedToMatch": true}, {"id": "nome", "displayName": "nome", "required": false, "defaultMatch": false, "display": true, "type": "string", "canBeUsedToMatch": true}, {"id": "cpf", "displayName": "cpf", "required": false, "defaultMatch": false, "display": true, "type": "string", "canBeUsedToMatch": true}, {"id": "assunto", "displayName": "assunto", "required": false, "defaultMatch": false, "display": true, "type": "string", "canBeUsedToMatch": true}, {"id": "resumo", "displayName": "resumo", "required": false, "defaultMatch": false, "display": true, "type": "string", "canBeUsedToMatch": true}, {"id": "status", "displayName": "status", "required": false, "defaultMatch": false, "display": true, "type": "string", "canBeUsedToMatch": true}]
        },
        options: {}
      }
    }
  });

const ollamaModel = languageModel({
  type: '@n8n/n8n-nodes-langchain.lmChatOllama',
  version: 1,
  config: {
    name: 'Ollama qwen2.5:7b',
    parameters: { model: 'qwen2.5:7b', options: { numCtx: 8192, keepAlive: '24h', temperature: 0.3 } },
    credentials: { ollamaApi: { id: 'gejDLtO9pYL2dscq', name: 'Ollama account' } }
  }
});

const openAiModel = languageModel({
  type: '@n8n/n8n-nodes-langchain.lmChatOpenAi',
  version: 1.3,
  config: {
    name: 'OpenAI gpt-5-mini',
    parameters: { model: { __rl: true, mode: 'id', value: 'gpt-5-mini' }, options: { reasoningEffort: 'low' } }
  }
});

const agOllama = node({
    type: '@n8n/n8n-nodes-langchain.agent',
    version: 3.1,
    config: {
      name: 'Assistente (Ollama)',
      parameters: {
        promptType: 'define',
        text: expr('{{ $json.pergunta }}'),
        options: { systemMessage: expr(SYSTEM), enableStreaming: false }
      },
      subnodes: { model: ollamaModel, tools: [registrarOllama] }
    }
  });

const agOpenAi = node({
    type: '@n8n/n8n-nodes-langchain.agent',
    version: 3.1,
    config: {
      name: 'Assistente (OpenAI)',
      parameters: {
        promptType: 'define',
        text: expr('{{ $json.pergunta }}'),
        options: { systemMessage: expr(SYSTEM), enableStreaming: false }
      },
      subnodes: { model: openAiModel, tools: [registrarOpenAi] }
    }
  });

export default workflow('teste-ollama', 'TESTE – Comparar Ollama x OpenAI (Locação)')
  .add(start)
  .to(agOllama)
  .add(start)
  .to(agOpenAi);
