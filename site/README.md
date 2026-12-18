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
O modo antigo (API no n8n e tabelas do n8n) foi desligado em 17/12/2026; o portal precisa das variáveis do Supabase para funcionar.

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
| `PORTAL_API_URL` | endereço da API do portal (projeto `backend/`, ex.: `https://portal-essense-api.vercel.app`) |
| `PORTAL_API_TOKEN` | o mesmo `PORTAL_API_TOKEN` do projeto da API |
| `SITE_API_URL` | endereço da API do site público (ex.: `https://essenseimoveis-api.vercel.app`), para a aba **Imóveis do site** |
| `SITE_ADMIN_TOKEN` | o mesmo `ADMIN_API_TOKEN` do projeto da API do site |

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

### Imóveis do site

Com `SITE_API_URL` e `SITE_ADMIN_TOKEN` configurados, a aba **Imóveis do site** deixa a equipe cuidar dos anúncios
de [essenseimoveis.vercel.app](https://essenseimoveis.vercel.app) sem depender de ninguém:

- **Vendeu ou alugou:** *Tirar do site* (o anúncio sai na hora e não é apagado; *Voltar ao site* republica).
- **Destacar:** os destaques aparecem primeiro na página inicial.
- **Editar:** valores, tipo, finalidade, cidade/bairro/condomínio, medidas, título, descrição, características,
  condições (financiamento, FGTS, permuta) e corretor.
- **Fotos:** enviar várias de uma vez (o portal reduz no próprio navegador), mudar a ordem, escolher a capa,
  legenda e remover. As fotos novas ficam no Supabase Storage do projeto do site.
- **Novo imóvel:** o código é criado sozinho pelo tipo (ex.: CA0531). Depois de cadastrar, adicione as fotos e marque *Aparece no site*.

- **Fotos do Kenlo:** enquanto houver fotos antigas no Google do Kenlo, aparece o cartão *Copiar fotos do Kenlo*.
  Ele copia as fotos dos imóveis do site e da equipe para o Supabase Storage (WEBP 1280 px e 560 px) e troca os endereços.
  Rode antes de cancelar o Kenlo, com a página aberta; dá para pausar e continuar.

Se duas pessoas editarem o mesmo imóvel ao mesmo tempo, a segunda é avisada antes de sobrescrever.
O site atualiza na hora a cada mudança (a API do site chama `/api/revalidar`).

### Organização e Mensagens em pastas (com a API)

Com `PORTAL_API_URL` e `PORTAL_API_TOKEN` configurados, as duas abas usam a **árvore de atendimento**
da [API do portal](../backend/README.md): pastas principais (Locação, Vendas, Financiamento, Outros assuntos,
Informações, Interno) e várias subpastas (ex.: *Locação › Já sou inquilino › Boleto*).

- **Organização**: à esquerda a árvore, à direita a pasta escolhida. Cada pasta tem conteúdo (o que a IA sabe),
  notas internas (a IA não vê), tabela, lista, palavras-chave, quem responde (assistente ou equipe) e se aparece no menu.
  Dá para criar subpastas, reordenar (↑ ↓), mover para outra pasta e excluir. O botão *≈ N tokens para a IA* mostra
  exatamente o texto que a IA recebe quando o cliente está naquela pasta.
- **Mensagens**: a mesma árvore. Cada pasta tem as mensagens 1 e 2, enviadas quando o cliente entra nela.
  A prévia mostra a conversa inteira, do “Oi” até a pasta, com o menu de cada etapa. `{menu}` vira as opções
  numeradas das subpastas e se atualiza sozinho quando a equipe mexe na Organização.

Na primeira vez a API cria a árvore com o que já estava nas abas antigas (os textos editados são mantidos),
mais as pastas tiradas da aba **Regras** (≈ 57 pastas: comprar/vender, documentos, custos, FGTS, Minha Casa Minha Vida,
golpes, privacidade, emergência, *Manual da equipe*…). Numa árvore que já existia, a aba Organização mostra o cartão
**📚 pastas sugeridas a partir da aba Regras**: escreva seu nome e clique em *Adicionar pastas*. Só cria as que faltam;
nada do que a equipe já escreveu é apagado.
Sem essas variáveis, as abas continuam no modo antigo descrito abaixo.

### Modo antigo (sem a API)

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
Com a API, valem também `{pasta}` e `{menu}`.

### Indicadores de Financiamento (aba Regras → Financiamento)

O grupo **Indicadores de Financiamento** do workflow *Assistente de Locação Essense (WhatsApp)* (nós `Fin: …`)
roda toda segunda às 07:40 (horário de Brasília): busca no Banco Central a Selic (SGS 432), TR (7811), IPCA 12 meses (13522),
poupança (195) e as taxas de financiamento imobiliário de cada banco, pede a uma IA um resumo do que mudou e grava uma linha
por semana na tabela `indicadores_financiamento` do Supabase. O botão **Atualizar agora** do painel chama
o webhook `POST /portal-equipe/financiamento-atualizar` (nó `Fin: atualizar agora (portal)`) e refaz a semana atual na hora. As taxas por banco saem com cerca de 1 mês de atraso no Banco Central.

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
