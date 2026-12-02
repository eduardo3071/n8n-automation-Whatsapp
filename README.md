# n8n – Assistente de WhatsApp (Ollama)

Workflow n8n que responde mensagens do WhatsApp (texto, áudio e imagem) usando modelos Ollama.

- Workflow no n8n: `WhatsApp Assistant (Ollama)` (id `7znBTFPNeHjJAr98`)
- Exportação: [`workflows/whatsapp-assistant-ollama.json`](workflows/whatsapp-assistant-ollama.json)

## Fluxo

1. **WhatsApp Trigger** recebe a mensagem.
2. **Route by Message Type** separa por tipo:
   - Texto → usado direto.
   - Áudio → baixa o arquivo e transcreve (créditos do n8n Gateway).
   - Imagem → baixa e descreve com um modelo de visão do Ollama.
   - Vídeo/outros → responde que não é suportado.
3. **WhatsApp Assistant** (AI Agent + Ollama + memória de 10 mensagens por número) gera a resposta.
4. **Send WhatsApp Reply** envia a resposta.

## Configuração pendente

| Credencial | Usada em |
|---|---|
| WhatsApp OAuth (Trigger) | WhatsApp Trigger |
| WhatsApp API | Get Voice/Image URL, Download Voice/Image, Send WhatsApp Reply, Reply Media Not Supported |
| Ollama (servidor próprio na Oracle Cloud, ver [`oracle/`](oracle/README.md)) | Ollama Chat Model, Describe Image |

Modelos configurados: `qwen2.5:7b` (conversa) e `gemma3:4b` (imagens).
