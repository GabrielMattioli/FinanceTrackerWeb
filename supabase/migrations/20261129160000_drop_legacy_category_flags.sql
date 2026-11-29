-- Fase B: remove os booleanos antigos das categorias; `kind` é a única fonte.
--
-- Pré-requisitos (verificados antes de aplicar): o front publicado não lê nem grava
-- is_essential / is_savings / is_main_income / expected_amount, e nenhuma view ou
-- política depende delas. expected_amount estava vazio em todas as categorias.

-- 1) Funções que liam os booleanos passam a ler `kind` (mesma regra):
--    "conta como entrada" = sem categoria ou kind = 'income'; economia = kind = 'savings'.

create or replace function public.get_my_min_monthly_main_income()
returns numeric
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  min_income numeric;
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  select min(monthly_total)
  into min_income
  from (
    select to_char(t.date, 'YYYY-MM') as month, sum(t.amount) as monthly_total
    from public.transactions t
    left join public.categories c on t.category_id = c.id
    where t.user_id = uid
      and t.ignore_in_reports = false
      and t.amount >= 0
      and (c.id is null or c.kind = 'income')
    group by to_char(t.date, 'YYYY-MM')
  ) monthly
  where monthly_total > 0;

  return coalesce(min_income, 0);
end;
$$;

create or replace function public.get_my_monthly_summary(
  p_year integer,
  p_categorized_only boolean default false
)
returns table (
  month integer,
  total_income numeric,
  total_expense numeric,
  net_balance numeric,
  has_data boolean
)
language sql
stable
security invoker
set search_path = ''
as $$
  with tx as (
    select
      extract(month from t.date)::integer as month,
      t.amount,
      coalesce(c.kind = 'savings', false) as is_savings,
      (c.id is null or c.kind = 'income') as counts_as_income
    from public.transactions t
    left join public.categories c on c.id = t.category_id
    where t.user_id = (select auth.uid())
      and t.date >= make_date(p_year, 1, 1)
      and t.date < make_date(p_year + 1, 1, 1)
      and coalesce(t.ignore_in_reports, false) = false
      and (not p_categorized_only or t.category_id is not null)
  )
  select
    m.month,
    coalesce(sum(tx.amount) filter (
      where tx.amount >= 0 and not tx.is_savings and tx.counts_as_income
    ), 0) as total_income,
    coalesce(sum(-tx.amount) filter (
      where not tx.is_savings and (tx.amount < 0 or not tx.counts_as_income)
    ), 0) as total_expense,
    coalesce(sum(tx.amount), 0) as net_balance,
    count(tx.amount) > 0 as has_data
  from generate_series(1, 12) as m(month)
  left join tx on tx.month = m.month
  group by m.month
  order by m.month;
$$;

-- 2) Funções antigas de renda (já sem permissão de execução) que quebrariam sem as
--    colunas. As antigas de saldo não usam os booleanos e continuam como estão.
drop function if exists public.get_min_monthly_main_income(uuid);
drop function if exists public.get_account_min_monthly_main_income(uuid, uuid);

-- 3) Fim da transição: sai o gatilho de sincronização e as colunas antigas.
drop trigger if exists categories_sync_kind on public.categories;
drop function if exists public.sync_category_kind();

alter table public.categories
  drop column if exists is_essential,
  drop column if exists is_savings,
  drop column if exists is_main_income,
  drop column if exists expected_amount;
