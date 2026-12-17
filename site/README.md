# Portal da Equipe Essense

Site interno para as equipes de **Locação, Vendas, Financiamento e Atendimento**:

| Aba | O que tem |
|---|---|
| **Início** | resumo do dia, pedidos esperando alguém, atalhos por setor |
| **Pedidos** | pedidos que o assistente do WhatsApp registrou; mudar status, responsável e observação; abrir conversa no WhatsApp |
| **Regras** | base de regras por setor; em Financiamento, painel semanal com Selic, TR, IPCA, poupança e taxas de cada banco (Banco Central) |
| **Mensagens** | textos das 2 primeiras mensagens do WhatsApp em Atendimento (menu), Locação, Vendas, Financiamento e Atendimento geral; editáveis no site, com prévia de celular e botão Copiar |
| **Organização** | contatos e ramais, para onde direcionar o cliente, responsabilidades, régua de cobrança, taxas, horários e pendências; editável no próprio site |
| **Painel** | números: total, por status, por dia, por assunto, por responsável |
| **Links** | atalhos dos sistemas e contatos internos |

Feito em Next.js, publicado na Vercel. Os dados ficam no **Supabase** (projeto `n8n-whatsapp`), em tabelas sem nenhum acesso
público: só o servidor do portal e o n8n entram, com a Secret key. O navegador dos funcionários nunca vê a chave.

```
navegador ──senha da equipe──▶ Vercel (Next.js) ──Secret key──▶ Supabase (pedidos, conversas, mensagens, organização, indicadores)
                                                                   ▲
                                         n8n (assistente do WhatsApp e indicadores semanais) ──┘
```

As tabelas e as regras de segurança estão em [`../supabase/schema.sql`](../supabase/schema.sql).
O modo antigo (API no n8n e tabelas do n8n) foi desligado em 17/12/2026; sem as variáveis do Supabase o portal só funciona em modo demonstração.

## 1. Preparar o n8n

1. Abra o workflow **API Portal da Equipe Essense**.
2. Clique no nó **GET pedidos** → *Credential for Header Auth* → **Create new credential**:
   - **Name:** `X-Portal-Token`
   - **Value:** uma senha longa e aleatória (ex.: gere em um gerenciador de senhas, 40+ caracteres).
   - Salve com o nome **Portal Equipe API**.
3. No nó **POST atualizar**, escolha a mesma credencial.
4. **Publique** o workflow.
5. Anote o endereço base (sem `/pedidos`): `https://essenseimoveis.app.n8n.cloud/webhook/portal-equipe`

## 2. Publicar na Vercel

1. Entre em **vercel.com** com a conta do GitHub → **Add New → Project**.
2. Importe o repositório `n8n-automation-Whatsapp`.
3. Em **Root Directory**, escolha **`site`** (o framework Next.js é detectado sozinho).
4. Em **Environment Variables**, cadastre:

| Nome | Valor |
|---|---|
| `SITE_PASSWORD` | a senha que a equipe vai usar para entrar |
| `SUPABASE_URL` | `https://pimqhzjzrjbroksqxtwz.supabase.co` |
| `SUPABASE_SECRET_KEY` | Supabase → *Project Settings → API Keys* → **Secret key** (`sb_secret_…`) |
| `N8N_API_URL` | `https://essenseimoveis.app.n8n.cloud/webhook/portal-equipe` |
| `N8N_API_HEADER` | `X-Portal-Token` |
| `N8N_API_TOKEN` | o mesmo valor colocado na credencial do n8n |

5. **Deploy**. Em ~1 minuto sai o endereço (ex.: `portal-essense.vercel.app`).
   Dá para usar um domínio próprio em *Settings → Domains* (ex.: `equipe.essenseimoveis.com.br`).

As variáveis do n8n continuam necessárias para o botão **Atualizar agora** dos indicadores de financiamento.
Sem Supabase e sem `N8N_API_URL`, o portal abre em **modo demonstração**, com dados de exemplo.

Para tirar o acesso de alguém, troque `SITE_PASSWORD` na Vercel e faça *Redeploy*: todos precisam entrar de novo.

## 3. Editar conteúdo

| O quê | Arquivo |
|---|---|
| Regras de cada setor | [`content/regras.ts`](content/regras.ts) |
| Links e contatos | [`content/links.ts`](content/links.ts) |
| Nomes, cores e descrições dos setores | [`lib/setores.ts`](lib/setores.ts) |
| Colunas e texto inicial da aba Organização | [`lib/organizacao.ts`](lib/organizacao.ts) |

A aba **Organização** não precisa de GitHub: qualquer pessoa da equipe edita pelo site
(escreve o nome no topo → **Editar** na seção → **Salvar**). Cada seção fica salva na tabela
`organizacao` do Supabase (no modo antigo, na tabela **Organizacao Portal** do n8n).
Se duas pessoas editarem a mesma seção ao mesmo tempo, o site avisa em vez de apagar a alteração da outra.

### Mensagens do WhatsApp (aba Mensagens)

Também editadas pelo site. Ficam na tabela `mensagens_whatsapp` do Supabase (uma linha por setor:
`atendimento`, `locacao`, `vendas`, `financiamento`, `geral`).
O assistente do WhatsApp lê essa tabela a cada mensagem recebida, então a mudança vale na conversa seguinte:

1. Primeiro contato (ou mais de 24 h sem conversa, ou o cliente digita "menu") → mensagens 1 e 2 de **Atendimento**.
2. Cliente escolhe **1/Locação** → mensagens de **Locação**, e o assistente passa a responder as dúvidas.
3. Cliente escolhe **2/Vendas**, **3/Financiamento** ou **4/Atendimento geral** → mensagens do setor; o assistente fica quieto
   e cria um pedido na aba Pedidos (assunto `vendas`, `financiamento` ou `atendimento`) para alguém da equipe continuar a conversa.

O setor escolhido por cada telefone fica na tabela `conversas` do Supabase.
Variáveis aceitas: `{saudacao}` (Bom dia/Boa tarde/Boa noite) e `{nome}` (primeiro nome do perfil do WhatsApp).

### Indicadores de Financiamento (aba Regras → Financiamento)

O workflow **Indicadores de Financiamento (semanal)** ([`../workflows/indicadores-financiamento.ts`](../workflows/indicadores-financiamento.ts))
roda toda segunda às 07:40 (horário de Brasília): busca no Banco Central a Selic (SGS 432), TR (7811), IPCA 12 meses (13522),
poupança (195) e as taxas de financiamento imobiliário de cada banco, pede a uma IA um resumo do que mudou e grava uma linha
por semana na tabela `indicadores_financiamento` do Supabase. O botão **Atualizar agora** do painel chama
o webhook `POST /financiamento-atualizar` desse workflow e refaz a semana atual na hora. As taxas por banco saem com cerca de 1 mês de atraso no Banco Central.

### Arquivos

Edite pelo próprio GitHub (ícone de lápis), faça *commit* e a Vercel publica sozinha.
Não coloque senhas nesses arquivos: o repositório é público.
Ao mudar uma regra de Locação, mude também [`prompts/assistente-locacao.md`](../prompts/assistente-locacao.md), que é o que o assistente do WhatsApp usa.

## Rodar no computador

```bash
cd site
```

```bash
npm install
```

```bash
cp .env.example .env.local
```

Preencha `.env.local` e rode:

```bash
npm run dev
```
