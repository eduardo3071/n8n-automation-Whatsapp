# n8n – Assistente de Locação Essense (WhatsApp)

Assistente de WhatsApp do setor de **Locação** da Essense Imóveis, feito no n8n.
Responde dúvidas de inquilinos e interessados com as regras da empresa e registra os pedidos que precisam de um atendente.

- Workflow no n8n: `Assistente de Locação Essense (WhatsApp)` (id `7znBTFPNeHjJAr98`)
- Exportação: [`workflows/assistente-locacao-essense.json`](workflows/assistente-locacao-essense.json)
- Regras e prompt do assistente: [`prompts/assistente-locacao.md`](prompts/assistente-locacao.md)
- Painel da construção: [`docs/construcao.html`](docs/construcao.html)
- Portal da Equipe (site na Vercel): [`site/`](site/README.md) · lê e grava direto no Supabase. A antiga `API Portal da Equipe Essense` foi arquivada em 17/12/2026 (código guardado em [`workflows/api-portal-equipe.ts`](workflows/api-portal-equipe.ts))

## Fluxo

1. **WhatsApp Trigger** recebe a mensagem.
   **É mensagem do cliente?** descarta avisos de entrega/leitura e reações (👍), que a Meta também envia.
2. **Route by Message Type** separa por tipo:
   - Texto → usado direto.
   - Áudio → baixa e transcreve.
   - Imagem → baixa e descreve (útil para fotos de vazamentos, infiltrações etc.).
   - Vídeo, documento e outros → pede para o cliente mandar texto, áudio ou foto.
3. **Etapa (API)** pergunta à [API do portal](backend/README.md) em que pasta da árvore de atendimento o cliente está (menu numerado, `0` volta, `menu` recomeça, palavras-chave levam direto à pasta, tudo sem IA). A API salva a conversa, registra pedido quando a pasta é da equipe (Vendas, Financiamento…) e devolve as mensagens da pasta, que são enviadas em seguida.
4. Se o cliente fez uma pergunta numa pasta do assistente, **WhatsApp Assistant** responde com um prompt curto ([`prompts/assistente-locacao.md`](prompts/assistente-locacao.md)) mais só o conteúdo da pasta atual e um índice das outras (cerca de 400 a 900 tokens). Para outro assunto usa a ferramenta **Consultar pasta**. Lembra as últimas 6 mensagens de cada número.
5. Quando o cliente pede **2ª via de boleto, manutenção, rescisão, quer alugar** ou falar com uma pessoa, o assistente pede nome completo ou CPF e usa a ferramenta **Registrar atendimento**, que grava o pedido na tabela `pedidos` do Supabase (telefone, nome, CPF, assunto, resumo, status).
6. **Send WhatsApp Reply** envia a resposta. Se a API ou a IA falharem, **Avisar falha** pede ao cliente para tentar de novo em alguns minutos.

## Modelos

Por enquanto o assistente usa os **créditos de IA do próprio n8n** (OpenAI `gpt-5-mini`), sem chave própria.
A transcrição de áudio também usa esses créditos.
Um servidor Ollama próprio na Oracle foi testado e descartado: era ~80 vezes mais lento e mais caro no volume esperado (detalhes em [`oracle/README.md`](oracle/README.md)).

## Credenciais

| Credencial no n8n | Usada em |
|---|---|
| WhatsApp OAuth account | WhatsApp Trigger |
| WhatsApp account | Get Voice/Image URL, Download Voice/Image, Send WhatsApp Reply, Reply Media Not Supported, Avisar falha |
| Gateway credits (automática) | Modelo OpenAI, Transcribe Voice Note, Describe Image |
| Supabase account | Ler conversa, Ler mensagens, Salvar conversa, Registrar pedido da equipe, Registrar atendimento; Fin: Histórico e Fin: Salvar semana (indicadores); CRM: conversas/pedidos recentes |

## Antes de ir para produção

Feito em 07/12/2026: o assistente atende pelo número oficial **(11) 4748-8349**.

- App da Meta: `n8n-essense-oficial` (ID 992152166931290), no portfólio verificado Essense Imóveis (113089747832453).
- Conta do WhatsApp: Essense Negócios Imobiliários (161401208914020) · número 2859594044284325.
- Token permanente do usuário do sistema `n8n-oficial`, guardado só na credencial **WhatsApp account** do n8n.
- O número de teste dos EUA (+1 555) não serve para clientes do Brasil: a Meta bloqueia (erro 130497).

## Portal da Equipe

Site interno com os pedidos do WhatsApp, regras por setor, painel de números e links. Guia de publicação em [`site/README.md`](site/README.md).
Os dados (pedidos, conversas, mensagens, organização e indicadores) ficam no Supabase, projeto `n8n-whatsapp`; o schema está em [`supabase/schema.sql`](supabase/schema.sql). As colunas `responsavel` e `observacao` dos pedidos são preenchidas pelo portal.
Todo pedido novo já nasce com o responsável do setor: a regra está em Organização → *Contatos e ramais*, coluna "Assuntos do WhatsApp" (gatilho em [`supabase/responsavel-automatico.sql`](supabase/responsavel-automatico.sql)).

As conversas do WhatsApp ficam guardadas por 90 dias (tabela `mensagens`, apagadas sozinhas todo dia; [`supabase/mensagens-resumo.sql`](supabase/mensagens-resumo.sql)). Quando um pedido é criado, o n8n pede à IA um *resumo da conversa* (o que o cliente quer, o que já informou, o que falta, histórico e próximo passo), que aparece ao abrir o pedido na aba Pedidos.

A API do portal e do assistente fica em [`backend/`](backend/README.md) (NestJS + Prisma). É ela que guarda a **árvore de atendimento** (pastas e subpastas) que organiza o que a IA do WhatsApp sabe e as mensagens de cada etapa.

## Sistemas ligados

| Repositório | O que é |
| --- | --- |
| [`site-essense-imoveis`](https://github.com/eduardo3071/site-essense-imoveis) | Novo site público (réplica do site do Kenlo, em Next.js), gerado a partir do backup do Kenlo só com dados públicos dos anúncios. |
| [`Kenlo-Imob-Essense`](https://github.com/eduardo3071/Kenlo-Imob-Essense) | CRM da equipe (Supabase). O backup do Kenlo (clientes, imóveis, atendimentos, propostas e fechamentos) é importado com `npm run importar:kenlo`. |

### Indicadores de Financiamento

Também ficam dentro do assistente, no grupo **Indicadores de Financiamento** (nós `Fin: …`): toda segunda às 07:40 de Brasília (gatilho em 10:40 UTC) e pelo botão *Atualizar agora* do portal (webhook `portal-equipe/financiamento-atualizar`, credencial *Header Auth account*). Detalhes em [`site/README.md`](site/README.md).

### Sincronização com o CRM

Fica dentro do próprio *Assistente de Locação Essense (WhatsApp)*, no grupo **Sincronização com o CRM**: todo dia às 20h (Brasília; gatilho `CRM: todo dia 20h`, 23h UTC) ele lê no Supabase as conversas e os pedidos dos últimos 2 dias e manda em lote para `POST /api/leads` do CRM (`https://essense-crm.vercel.app`), que não duplica nada e acompanha o status dado no Portal. Usa a credencial **CRM Essense (token)** (Header Auth `Authorization: Bearer <LEADS_API_TOKEN>`). Para reenviar um período maior, aumente `dias` no nó `CRM: configuração` e execute o gatilho manualmente. O que cada item vira no CRM está no README do CRM.

O backup do Kenlo tem dados pessoais de clientes (LGPD): ele vai só para o banco do CRM, nunca para estes repositórios, que são públicos.

## Próximos passos sugeridos

- Avisar a equipe quando um atendimento for registrado (WhatsApp interno, e-mail ou Slack).
- Ler a tabela de atendimentos para o assistente informar o andamento ao cliente.
- Confirmar com a diretoria as regras gerais do prompt (multa, prazos de vistoria, índice de reajuste) antes de ir para produção.
