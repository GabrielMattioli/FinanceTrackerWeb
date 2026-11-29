-- Fase A: um único tipo por categoria (`kind`) no lugar de 3 booleanos.
--
-- Antes: is_main_income, is_essential e is_savings podiam ser marcados juntos, e cada
-- parte do código resolvia o conflito de um jeito. Em produção nenhuma categoria tem
-- mais de um marcado, então a conversão é direta.
--
-- Durante a transição, um gatilho mantém `kind` e os booleanos sincronizados nos dois
-- sentidos: o front antigo (que grava booleanos) e o novo (que grava `kind`) funcionam
-- ao mesmo tempo, e as funções do banco que leem os booleanos continuam corretas.
-- A fase B (remover os booleanos) fica para quando nada mais depender deles.

alter table public.categories add column if not exists kind text;

update public.categories
set kind = case
  when coalesce(is_main_income, false) then 'income'
  when coalesce(is_essential, false) then 'essential'
  when coalesce(is_savings, false) then 'savings'
  else 'variable'
end
where kind is null;

alter table public.categories
  alter column kind set default 'variable',
  alter column kind set not null;

alter table public.categories
  add constraint categories_kind_check
  check (kind in ('income', 'essential', 'savings', 'variable'));

create or replace function public.sync_category_kind()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  derived text := case
    when coalesce(new.is_main_income, false) then 'income'
    when coalesce(new.is_essential, false) then 'essential'
    when coalesce(new.is_savings, false) then 'savings'
    else 'variable'
  end;
begin
  if tg_op = 'INSERT' then
    -- O front antigo não envia `kind` (fica o default 'variable') e marca um booleano.
    if new.kind is null or (new.kind = 'variable' and derived <> 'variable') then
      new.kind := derived;
    end if;
  elsif new.kind is not distinct from old.kind
    and (new.is_main_income is distinct from old.is_main_income
      or new.is_essential is distinct from old.is_essential
      or new.is_savings is distinct from old.is_savings) then
    -- Só os booleanos mudaram (front antigo): o tipo acompanha.
    new.kind := derived;
  end if;

  -- Os booleanos sempre refletem o tipo (no máximo um marcado).
  new.is_main_income := new.kind = 'income';
  new.is_essential := new.kind = 'essential';
  new.is_savings := new.kind = 'savings';
  return new;
end;
$$;

drop trigger if exists categories_sync_kind on public.categories;
create trigger categories_sync_kind
  before insert or update on public.categories
  for each row execute function public.sync_category_kind();
