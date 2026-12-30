# API do Portal Essense (NestJS + Prisma)

Backend do Portal da Equipe e do assistente do WhatsApp. Usa o mesmo banco do Supabase (projeto `n8n-whatsapp`) e roda na Vercel.

## Árvore de atendimento (pastas)

A organização do atendimento é uma árvore de **pastas** e **subpastas** (tabela `pastas`):

```
Início (raiz: boas-vindas + menu)
├── Locação
│   ├── Quero alugar ── Garantias · Documentos
│   ├── Já sou inquilino ── Boleto · Manutenção · Vistoria · Reajuste · Rescisão
│   └── Sou proprietário
├── Vendas · Financiamento · Outros assuntos   (a equipe responde)
├── Informações (fora do menu) ── Taxas · Horários
└── Interno (a IA não vê) ── Contatos · Direcionamento · Responsabilidades · Cobrança · Pendências
```

Cada pasta tem: nome, ícone, resumo, palavras-chave, quem responde (assistente, equipe ou herda da pasta de cima), assunto do pedido, se aparece no menu, se a IA vê, conteúdo (vai para a IA), notas (só a equipe), tabela, lista e as **mensagens 1 e 2** enviadas quando o cliente entra na pasta. As mensagens aceitam `{saudacao}`, `{nome}`, `{pasta}` e `{menu}` (as opções numeradas das subpastas, com *0 - Voltar* fora do início).

### Por que economiza tokens

- A navegação (número do menu, `0`, `menu` ou palavras-chave) é decidida pela API, sem chamar a IA.
- Quando a IA é chamada, ela recebe só o conteúdo do caminho atual (ex.: Início › Locação › Já sou inquilino › Boleto) e um índice curto das pastas. Se precisar de outra pasta, usa a ferramenta **Consultar pasta** (`GET /ia/pastas/:id`).
- Pastas da equipe (Vendas, Financiamento…) não chamam a IA: a API registra o pedido e o assistente fica em silêncio.
- Na prática, cerca de 400 a 900 tokens de contexto por mensagem, contra cerca de 1.800 do prompt antigo inteiro.

Na primeira vez, a API cria a árvore com os textos antigos da aba Organização e das Mensagens (o que a equipe já editou é mantido).

## Rotas

Documentação interativa (Swagger) na raiz da API. Todas as rotas, menos `/saude`, pedem o cabeçalho `X-Portal-Token: <PORTAL_API_TOKEN>`.

| Rota | O que faz |
| --- | --- |
| `GET /saude` | Verifica banco e configuração |
| `GET /pastas` · `GET /pastas/:id` | Árvore inteira · uma pasta com prévia das mensagens e o contexto da IA |
| `POST /pastas` · `PATCH /pastas/:id` · `POST /pastas/:id/mover` · `DELETE /pastas/:id` | Editar a árvore (com controle de edição simultânea por `versao`) |
| `POST /whatsapp/etapa` | Usada pelo n8n a cada mensagem: decide a pasta, as mensagens a enviar e se chama a IA |
| `GET /pastas/sugeridas` · `POST /pastas/sugeridas` | Pastas da aba Regras que ainda faltam na árvore · criar todas de uma vez (`{ editadoPor }`) |
| `GET /ia/pastas/:id` | Ferramenta *Consultar pasta* da IA |
| `GET/POST /pedidos` · `PATCH /pedidos/:id` | Pedidos para a equipe |
| `GET /financiamento` | Indicadores de financiamento |

## Rodar localmente

```bash
cd backend
npm install
cp .env.example .env   # preencha DATABASE_URL e PORTAL_API_TOKEN
npm run build && npm start
```

## Publicar (Vercel)

1. Rode [`supabase/pastas.sql`](../supabase/pastas.sql) no SQL Editor do projeto `n8n-whatsapp`. Depois, [`supabase/responsavel-automatico.sql`](../supabase/responsavel-automatico.sql) (responsável automático dos pedidos). E [`supabase/mensagens-resumo.sql`](../supabase/mensagens-resumo.sql) (conversas por 90 dias e resumo dos pedidos).
2. Na Vercel, crie um projeto a partir deste repositório com **Root Directory** `backend`.
3. Variáveis de ambiente (Production): `DATABASE_URL` (Supabase › Connect › *Transaction pooler*, porta 6543, terminando em `?pgbouncer=true`) e `PORTAL_API_TOKEN` (uma senha longa e aleatória).
4. Abra `https://<projeto>.vercel.app/saude` e confira `"banco": "ok"`.
