# n8n – Assistente de Locação Essense (WhatsApp)

Assistente de WhatsApp do setor de **Locação** da Essense Imóveis, feito no n8n.
Responde dúvidas de inquilinos e interessados com as regras da empresa e registra os pedidos que precisam de um atendente.

- Workflow no n8n: `Assistente de Locação Essense (WhatsApp)` (id `7znBTFPNeHjJAr98`)
- Exportação: [`workflows/assistente-locacao-essense.json`](workflows/assistente-locacao-essense.json)
- Regras e prompt do assistente: [`prompts/assistente-locacao.md`](prompts/assistente-locacao.md)
- Painel da construção: [`docs/construcao.html`](docs/construcao.html)

## Fluxo

1. **WhatsApp Trigger** recebe a mensagem.
2. **Route by Message Type** separa por tipo:
   - Texto → usado direto.
   - Áudio → baixa e transcreve.
   - Imagem → baixa e descreve (útil para fotos de vazamentos, infiltrações etc.).
   - Vídeo/outros → pede para o cliente mandar texto, áudio ou foto.
3. **WhatsApp Assistant** responde com as regras de locação (prazos, garantias, documentos, vistoria, manutenção, boleto, reajuste, renovação), lembrando as últimas 10 mensagens de cada número.
4. Quando o cliente pede **2ª via de boleto, manutenção, rescisão, quer alugar** ou falar com uma pessoa, o assistente pede nome completo ou CPF e usa a ferramenta **Registrar atendimento**, que grava o pedido na tabela **Atendimentos Locacao** do n8n (telefone, nome, CPF, assunto, resumo, status).
5. **Send WhatsApp Reply** envia a resposta.

## Modelos

Por enquanto o assistente usa os **créditos de IA do próprio n8n** (OpenAI `gpt-5-mini`), sem chave própria.
A transcrição de áudio também usa esses créditos.
Um servidor Ollama próprio na Oracle foi testado e descartado: era ~80 vezes mais lento e mais caro no volume esperado (detalhes em [`oracle/README.md`](oracle/README.md)).

## Configuração pendente

| Credencial | Usada em |
|---|---|
| WhatsApp OAuth (Trigger) | WhatsApp Trigger |
| WhatsApp API | Get Voice/Image URL, Download Voice/Image, Send WhatsApp Reply, Reply Media Not Supported |

Depois de criar as credenciais: ligar nos nós, testar com o número de teste da Meta e publicar o workflow.

## Próximos passos sugeridos

- Avisar a equipe quando um atendimento for registrado (WhatsApp interno, e-mail ou Slack).
- Ler a tabela de atendimentos para o assistente informar o andamento ao cliente.
- Confirmar com a diretoria as regras gerais do prompt (multa, prazos de vistoria, índice de reajuste) antes de ir para produção.
