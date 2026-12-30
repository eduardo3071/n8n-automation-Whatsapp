-- Conversas do WhatsApp guardadas por 90 dias (LGPD) e resumo da conversa em cada pedido.
-- O resumo é escrito pela IA (n8n) quando o pedido é criado e aparece na aba Pedidos do portal
-- (e, depois, no app dos corretores).
create table if not exists public.mensagens (
  id bigint generated always as identity primary key,
  telefone text not null,
  autor text not null check (autor in ('cliente', 'assistente', 'equipe')),
  texto text not null,
  pasta text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists mensagens_telefone_idx on public.mensagens (telefone, created_at desc);
create index if not exists mensagens_data_idx on public.mensagens (created_at);
alter table public.mensagens enable row level security;
revoke all on public.mensagens from anon, authenticated;
grant all on public.mensagens to service_role;

alter table public.pedidos add column if not exists resumo_ia text not null default '';
alter table public.pedidos add column if not exists resumo_ia_em timestamptz;

-- Apaga as mensagens com mais de 90 dias, todo dia às 03:17 de Brasília.
create extension if not exists pg_cron;
select cron.unschedule(jobid) from cron.job where jobname = 'apagar-mensagens-antigas';
select cron.schedule('apagar-mensagens-antigas', '17 6 * * *', $$delete from public.mensagens where created_at < now() - interval '90 days'$$);
