# Ollama na Oracle Cloud (Always Free)

> **Resultado do teste (03/12/2026): não adotado.**
> Numa VM E3.Flex (1 OCPU, 16 GB, sem GPU) o `qwen2.5:7b` levou **8 min 35 s** para responder uma pergunta de locação,
> contra **6 s** do OpenAI `gpt-5-mini` pelos créditos do n8n, e errou mais as regras (citou holerite para autônomo, omitiu o seguro fiança).
> Pela conta de custo, os créditos do n8n saem de 3 a 6 vezes mais baratos no volume esperado, e a VM nunca chega ao ponto de empate,
> porque satura antes (~5 mil mensagens/mês). A VM foi encerrada. Este guia fica como referência caso um dia seja necessário rodar IA própria (com GPU).

Servidor próprio e gratuito para os modelos de IA do assistente de WhatsApp.
O n8n acessa o Ollama por HTTPS, protegido por uma chave de acesso.

```
n8n (nuvem)  ──HTTPS + chave──▶  Caddy :443  ──▶  Ollama 127.0.0.1:11434
                                  (VM Oracle ARM, 4 núcleos, 24 GB)
```

## 1. Criar a conta

1. Cadastre-se em **cloud.oracle.com** (pede cartão só para validação; o plano Always Free não cobra).
2. Escolha a **região** com cuidado: ela não pode ser trocada depois. Para o Brasil, `Brazil East (São Paulo)` ou `Brazil Southeast (Vinhedo)`.

> **Importante:** a Oracle pode recuperar máquinas grátis que ficam ociosas por 7 dias.
> Para evitar isso, converta a conta para **Pay As You Go** (Menu → Billing → Upgrade).
> Você continua sem pagar nada enquanto usar só recursos Always Free.

## 2. Criar a máquina

Menu → **Compute → Instances → Create instance**:

| Campo | Valor |
|---|---|
| Image | **Ubuntu 24.04** (ou 22.04) — *não* "Minimal" |
| Shape | **Ampere → VM.Standard.A1.Flex**, **4 OCPUs**, **24 GB** de memória |
| Networking | criar VCN nova, sub-rede **pública**, **atribuir IP público** |
| SSH keys | "Generate a key pair" e **baixe a chave privada** |
| Boot volume | 100 GB |

Se aparecer *"Out of capacity"*, tente outro *Availability Domain* ou tente de novo mais tarde.

## 3. Abrir as portas 80 e 443

Na página da instância → clique na **Subnet** → **Security Lists** → *Default Security List* → **Add Ingress Rules**:

| Source CIDR | IP Protocol | Destination Port |
|---|---|---|
| `0.0.0.0/0` | TCP | `80,443` |

A porta 80 é usada só para emitir o certificado HTTPS. O Ollama em si (11434) **não** fica exposto.

## 4. Rodar o script

No seu computador (PowerShell no Windows), conecte na máquina com a chave baixada:

```bash
ssh -i caminho/da/chave.key ubuntu@IP_PUBLICO
```

Na máquina:

```bash
curl -fsSLO https://raw.githubusercontent.com/eduardo3071/n8n-automation-Whatsapp/claude/festive-bell-qajxz8/oracle/setup.sh
```

```bash
sudo bash setup.sh
```

Se o repositório for privado, o download acima não funciona: copie o conteúdo de `oracle/setup.sh`,
crie o arquivo na VM com `nano setup.sh`, cole e salve.

Para usar um domínio próprio (ex.: `ia.essenseimoveis.com.br`), crie antes um registro **A** apontando
para o IP da máquina e rode `sudo DOMAIN=ia.essenseimoveis.com.br bash setup.sh`.
Sem isso, o script usa um endereço automático `IP.sslip.io`.

No final ele mostra a **Base URL** e a **API Key**.

## 5. Ligar no n8n

Credencial **Ollama** no n8n:

| Campo | Valor |
|---|---|
| Base URL | `https://<endereço mostrado pelo script>` |
| API Key | chave mostrada pelo script |

## Modelos

| Uso | Modelo padrão | Tamanho | Observação |
|---|---|---|---|
| Conversa | `qwen2.5:7b` | ~4,7 GB | bom em português, suporta ferramentas (agenda, busca de imóveis no futuro) |
| Imagens | `gemma3:4b` | ~3,3 GB | entende fotos e documentos |

Tudo roda em CPU, então as respostas levam alguns segundos (mais em mensagens longas e imagens).
Para respostas mais rápidas, use `gemma3:4b` para tudo:

```bash
sudo CHAT_MODEL=gemma3:4b bash setup.sh
```

## Manutenção

```bash
ollama list
```

```bash
sudo journalctl -u ollama -f
```

```bash
sudo cat /root/ollama-api-key.txt
```

Rodar o script de novo é seguro: ele mantém a mesma chave e só baixa o que faltar.
