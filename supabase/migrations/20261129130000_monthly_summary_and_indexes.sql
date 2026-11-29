-- Resumo mensal calculado no banco + índice para consultas por período.
--
-- Antes: o MonthBar (Dashboard e Histórico) baixava todas as transações do ano,
-- página por página, só para colorir 12 abas. Agora o banco devolve 12 linhas prontas.
-- A regra de cálculo é a mesma de computeYearlySummary no front:
--   - transações com ignore_in_reports = true ficam de fora;
--   - entrada = valores >= 0 sem categoria ou em categoria de "Entrada Principal"
--     (exceto economias);
--   - saída = valores < 0 + estornos (>= 0) em categorias de despesa (exceto economias);
--   - saldo líquido = soma de tudo, inclusive economias.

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
      coalesce(c.is_savings, false) as is_savings,
      (c.id is null or coalesce(c.is_main_income, false)) as counts_as_income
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

revoke execute on function public.get_my_monthly_summary(integer, boolean) from public, anon;
grant execute on function public.get_my_monthly_summary(integer, boolean) to authenticated;

-- Consultas por período (dashboard, histórico, resumo mensal, deduplicação da importação).
-- O índice existente (user_id, account_id, date) não ajuda, porque o app não filtra por conta.
create index if not exists transactions_user_date_idx on public.transactions (user_id, date);

-- auth.uid() avaliado uma vez por consulta, e não uma vez por linha (mesma semântica).
alter policy "Users can manage their own accounts" on public.accounts
  using ((select auth.uid()) = user_id);
alter policy "Users can manage their own monthly state" on public.category_monthly_state
  using ((select auth.uid()) = user_id);
