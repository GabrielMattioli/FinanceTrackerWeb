-- Criar/editar uma regra e aplicá-la às transações pendentes numa única transação.
--
-- Antes: o front fazia duas chamadas (salvar regra, depois aplicar). Se a segunda
-- falhasse, a regra ficava salva sem ter sido aplicada. Agora é tudo ou nada.
--
-- Também impede palavras-chave repetidas por usuário (ignorando maiúsculas e espaços
-- nas pontas). Criar uma regra com uma palavra-chave que já existe atualiza a
-- categoria da regra existente em vez de duplicar.

create unique index if not exists category_rules_user_keyword_key
  on public.category_rules (user_id, lower(btrim(keyword)));

create or replace function public.save_category_rule(
  p_keyword text,
  p_category_id uuid,
  p_rule_id uuid default null
)
returns table (rule_id uuid, applied_count integer)
language plpgsql
security invoker
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  kw text := btrim(coalesce(p_keyword, ''));
  pattern text;
  saved_id uuid;
  applied integer;
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if kw = '' or length(kw) > 100 then
    raise exception 'A palavra-chave deve ter entre 1 e 100 caracteres.' using errcode = '22023';
  end if;
  -- Com RLS, só as categorias do próprio usuário são visíveis aqui.
  if not exists (select 1 from public.categories c where c.id = p_category_id) then
    raise exception 'Categoria não encontrada.' using errcode = '22023';
  end if;

  if p_rule_id is not null then
    update public.category_rules r
    set keyword = kw, category_id = p_category_id
    where r.id = p_rule_id
    returning r.id into saved_id;

    if saved_id is null then
      raise exception 'Regra não encontrada.' using errcode = '22023';
    end if;
  else
    insert into public.category_rules (keyword, category_id, user_id)
    values (kw, p_category_id, uid)
    on conflict (user_id, lower(btrim(keyword)))
      do update set keyword = excluded.keyword, category_id = excluded.category_id
    returning id into saved_id;
  end if;

  -- Mesmo critério do importador: a descrição contém a palavra-chave (sem diferenciar
  -- maiúsculas). %, _ e \ são escapados para serem comparados literalmente.
  pattern := '%' || replace(replace(replace(kw, '\', '\\'), '%', '\%'), '_', '\_') || '%';

  update public.transactions t
  set category_id = p_category_id
  where t.user_id = uid
    and t.category_id is null
    and t.description ilike pattern;
  get diagnostics applied = row_count;

  return query select saved_id, applied;
end;
$$;

revoke execute on function public.save_category_rule(text, uuid, uuid) from public, anon;
grant execute on function public.save_category_rule(text, uuid, uuid) to authenticated;
