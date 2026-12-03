# n8n – Assistente de Locação Essense (WhatsApp)

Assistente de WhatsApp do setor de **Locação** da Essense Imóveis, feito no n8n.
Responde dúvidas de inquilinos e interessados com as regras da empresa e registra os pedidos que precisam de um atendente.

- Workflow no n8n: `Assistente de Locação Essense (WhatsApp)` (id `7znBTFPNeHjJAr98`)
- Exportação: [`workflows/assistente-locacao-essense.json`](workflows/assistente-locacao-essense.json)
- Regras e prompt do assistente: [`prompts/assistente-locacao.md`](prompts/assistente-locacao.md)
- Painel da construção: [`docs/construcao.html`](docs/construcao.html)
- Portal da Equipe (site na Vercel): [`site/`](site/README.md) · API no n8n: `API Portal da Equipe Essense` (id `d7HMWahuw4IeTAPN`, código em [`workflows/api-portal-equipe.ts`](workflows/api-portal-equipe.ts))

## Fluxo

1. **WhatsApp Trigger** recebe a mensagem.
   **É mensagem do cliente?** descarta avisos de entrega/leitura e reações (👍), que a Meta também envia.
2. **Route by Message Type** separa por tipo:
   - Texto → usado direto.
   - Áudio → baixa e transcreve.
   - Imagem → baixa e descreve (útil para fotos de vazamentos, infiltrações etc.).
   - Vídeo, documento e outros → pede para o cliente mandar texto, áudio ou foto.
3. **WhatsApp Assistant** responde com as regras de locação (prazos, garantias, documentos, vistoria, manutenção, boleto, reajuste, renovação), lembrando as últimas 10 mensagens de cada número.
4. Quando o cliente pede **2ª via de boleto, manutenção, rescisão, quer alugar** ou falar com uma pessoa, o assistente pede nome completo ou CPF e usa a ferramenta **Registrar atendimento**, que grava o pedido na tabela **Atendimentos Locacao** do n8n (telefone, nome, CPF, assunto, resumo, status).
5. **Send WhatsApp Reply** envia a resposta. Se a IA falhar, **Avisar falha** pede ao cliente para tentar de novo em alguns minutos.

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

## Antes de ir para produção

1. Trocar o token temporário da Meta (24 h) por um token permanente de usuário do sistema.
2. Publicar o workflow e testar com o número de teste (texto, áudio, foto, vídeo).
3. Registrar o número oficial da Essense na Meta e trocar no app.

## Portal da Equipe

Site interno com os pedidos do WhatsApp, regras por setor, painel de números e links. Guia de publicação em [`site/README.md`](site/README.md).
A tabela **Atendimentos Locacao** ganhou as colunas `responsavel` e `observacao`, preenchidas pelo portal.

## Próximos passos sugeridos

- Avisar a equipe quando um atendimento for registrado (WhatsApp interno, e-mail ou Slack).
- Ler a tabela de atendimentos para o assistente informar o andamento ao cliente.
- Confirmar com a diretoria as regras gerais do prompt (multa, prazos de vistoria, índice de reajuste) antes de ir para produção.
