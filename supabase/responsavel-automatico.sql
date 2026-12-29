-- Pedido novo já nasce com o responsável do setor.
-- A regra fica na aba Organização → "Contatos e ramais": a coluna "Assuntos do WhatsApp"
-- (id "assuntos") lista os assuntos de cada setor, separados por vírgula (boleto, manutencao,
-- rescisao, interesse, vendas, financiamento, atendimento, outro). O pedido vai para o
-- "Responsável" da primeira linha que tiver o assunto. Vale para todo pedido criado (assistente
-- do WhatsApp, API do portal ou pastas atendidas pela equipe), desde que chegue sem responsável.
create or replace function public.pedido_responsavel_do_setor()
returns trigger language plpgsql set search_path = public as $$
declare
  quem text;
begin
  if coalesce(trim(new.responsavel), '') <> '' then
    return new;
  end if;
  select trim(l->>'responsavel') into quem
  from pastas p, jsonb_array_elements(coalesce(p.tabela->'linhas', '[]'::jsonb)) with ordinality as x(l, n)
  where p.slug = 'contatos'
    and lower(coalesce(new.assunto, '')) = any (
      select trim(a) from unnest(string_to_array(lower(coalesce(l->>'assuntos', '')), ',')) as a
    )
    and coalesce(trim(l->>'responsavel'), '') not in ('', '[preencher]')
  order by n
  limit 1;
  if quem is not null then
    new.responsavel := left(quem, 80);
  end if;
  return new;
end $$;
revoke execute on function public.pedido_responsavel_do_setor() from public, anon, authenticated;

drop trigger if exists pedidos_responsavel on public.pedidos;
create trigger pedidos_responsavel before insert on public.pedidos
  for each row execute function public.pedido_responsavel_do_setor();
