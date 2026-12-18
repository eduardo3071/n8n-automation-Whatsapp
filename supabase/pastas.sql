-- =====================================================================
-- Árvore de atendimento (abas Organização e Mensagens) — rode UMA vez no
-- SQL Editor do Supabase (projeto "n8n-whatsapp"). Pode rodar de novo: não apaga dados.
-- O conteúdo inicial (pastas e textos) é criado pela API na primeira vez que a
-- aba Organização é aberta, importando o que já estava salvo nas abas antigas.
-- =====================================================================

create table if not exists public.pastas (
  id uuid primary key default gen_random_uuid(),
  pai_id uuid references public.pastas(id) on delete cascade,
  slug text not null unique,
  nome text not null,
  icone text not null default '📁',
  ordem integer not null default 0,
  resumo text not null default '',
  palavras_chave text[] not null default '{}',
  responde text not null default 'herdar' check (responde in ('assistente', 'equipe', 'herdar')),
  assunto text not null default '',
  no_menu boolean not null default true,
  visivel_ia boolean not null default true,
  conteudo text not null default '',
  notas text not null default '',
  tabela jsonb,
  lista jsonb,
  mensagem1 text not null default '',
  mensagem2 text not null default '',
  editado_por text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists pastas_pai_id_ordem_idx on public.pastas(pai_id, ordem);

-- Em que pasta cada cliente está no WhatsApp.
alter table public.conversas add column if not exists pasta_id uuid;

drop trigger if exists pastas_updated_at on public.pastas;
create trigger pastas_updated_at before update on public.pastas for each row execute function public.tocar_updated_at();

-- Sem acesso público: só a API (Prisma) e o n8n (Secret key).
alter table public.pastas enable row level security;
revoke all on public.pastas from anon, authenticated;
grant all on public.pastas to service_role;
